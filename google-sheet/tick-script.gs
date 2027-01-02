/**
 * IELTS Studio: writes the "Remembered?" ticks and the study plan ticks sent by the website, and keeps
 * one shared copy of the study progress so that every device shows the same.
 * It can open this spreadsheet only. It changes only: the Remembered? and My own sentence columns of Vocabulary, the tick boxes
 * and the day's numbers of the plan, the Fixed? column of Error Log, and the Đã nhớ column of Paraphrase.
 * The progress is kept in this script's own storage (Script properties), not in the sheet.
 * @OnlyCurrentDoc
 */
const TAB = 'Vocabulary';
const PLAN = 'Lộ trình 20-02';
const MAX_TICKS = 500;
const CHUNK = 8000;        // one property holds 9 KB at most
const MAX_PACKED = 220000; // two copies must fit in the 500 KB a script may store

/** Run this once. The key appears in the Execution log. Running it again makes a new key and stops the old one. */
function createKey() {
  const key = (Utilities.getUuid() + Utilities.getUuid()).replace(/-/g, '');
  PropertiesService.getScriptProperties().setProperty('KEY', key);
  SpreadsheetApp.getActiveSpreadsheet().getName();
  console.log('Your key: ' + key);
}

function doPost(e) {
  let out;
  try {
    out = handle_(JSON.parse(e.postData.contents));
  } catch (err) {
    console.error(err);
    out = { ok: false, error: 'server' };
  }
  return ContentService.createTextOutput(JSON.stringify(out)).setMimeType(ContentService.MimeType.JSON);
}

function handle_(body) {
  const key = PropertiesService.getScriptProperties().getProperty('KEY');
  if (!key || !body || body.key !== key) return { ok: false, error: 'key' };
  if (body.sync) return sync_(body);
  if (Array.isArray(body.plan)) return plan_(body.plan);
  if (Array.isArray(body.cells)) return cells_(body.cells);
  const ticks = body.ticks;
  if (!Array.isArray(ticks) || ticks.length > MAX_TICKS) return { ok: false, error: 'request' };

  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(TAB);
    if (!sheet) return { ok: false, error: 'columns' };
    const head = sheet.getRange(1, 1, 1, sheet.getLastColumn()).getDisplayValues()[0].map(function (x) { return x.trim(); });
    const col = function (re) { return head.findIndex(function (h) { return re.test(h); }) + 1; };
    const en = col(/^english/i), vi = col(/^tiếng việt/i), tick = col(/^remembered/i);
    if (!en || !vi || !tick) return { ok: false, error: 'columns' };

    const last = sheet.getLastRow();
    const read = function (c) { return sheet.getRange(1, c, last, 1).getDisplayValues().map(function (r) { return r[0].trim(); }); };
    const E = read(en).map(same_), N = read(vi);
    const done = ticks.map(function (t) {
      const want = same_(t.en), rows = [];
      for (let i = 1; i < E.length; i++) if (want && E[i] === want) rows.push(i);
      let hit = rows.filter(function (i) { return N[i] === String(t.vi).trim(); });
      if (!hit.length && rows.length === 1) hit = rows; // the meaning was edited
      hit.forEach(function (i) { sheet.getRange(i + 1, tick).setValue(!!t.v); });
      return hit.length > 0;
    });
    SpreadsheetApp.flush();
    return { ok: true, done: done };
  } finally {
    lock.releaseLock();
  }
}

/** Sets the plan ticks [{ d: '2027-01-02', c: 'A', v: true }], then returns every day as [date, A, B, C, D, E, F]. null: no tick box there. */
function plan_(ticks) {
  if (ticks.length > MAX_TICKS) return { ok: false, error: 'request' };
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const book = SpreadsheetApp.getActiveSpreadsheet(), sheet = book.getSheetByName(PLAN);
    if (!sheet) return { ok: false, error: 'columns' };
    const all = sheet.getDataRange().getValues(), zone = book.getSpreadsheetTimeZone();
    const h = all.findIndex(function (r) { return String(r[0]).trim() === 'Ngày'; });
    if (h < 0) return { ok: false, error: 'columns' };
    const at = {};
    'ABCDEF'.split('').forEach(function (c) { at[c] = all[h].findIndex(function (t) { return String(t).indexOf(c + '. ') === 0; }); });
    if (Object.keys(at).some(function (c) { return at[c] < 0; })) return { ok: false, error: 'columns' };
    const rows = [], byDay = {};
    for (let i = h + 1; i < all.length; i++) {
      if (!(all[i][0] instanceof Date)) continue;
      const d = Utilities.formatDate(all[i][0], zone, 'yyyy-MM-dd');
      byDay[d] = i;
      rows.push(d);
    }
    ticks.forEach(function (t) {
      const i = byDay[t.d], c = at[t.c];
      if (i === undefined || c === undefined || typeof all[i][c] !== 'boolean' || all[i][c] === !!t.v) return;
      sheet.getRange(i + 1, c + 1).setValue(!!t.v);
      all[i][c] = !!t.v;
    });
    SpreadsheetApp.flush();
    return { ok: true, rows: rows.map(function (d) { return [d].concat('ABCDEF'.split('').map(function (c) { const v = all[byDay[d]][at[c]]; return typeof v === 'boolean' ? v : null; })); }) };
  } finally {
    lock.releaseLock();
  }
}

/**
 * Writes single cells that the website asks for, and returns for each one whether its row was found:
 * { k: 'mine', en, vi, v: text }   Vocabulary, My own sentence
 * { k: 'fix', w, c, v: bool }      Error Log, Fixed? (w = You wrote, c = Correct)
 * { k: 'para', q, a, v: bool }     Paraphrase, Đã nhớ (q = column A, a = In the text)
 * { k: 'num', d, f, v }            the plan: f is err, l, r, p2, p3 (numbers) or note (text)
 */
function cells_(list) {
  if (list.length > MAX_TICKS) return { ok: false, error: 'request' };
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const book = SpreadsheetApp.getActiveSpreadsheet(), zone = book.getSpreadsheetTimeZone(), open = {};
    const norm = function (s) { return String(s == null ? '' : s).replace(/\s+/g, ' ').trim(); };
    /* Each tab is read once. cols: the columns found by their header, 'A' is the first column */
    const tab = function (name, headText, cols) {
      if (open[name]) return open[name];
      const sheet = book.getSheetByName(name);
      if (!sheet) return null;
      const all = sheet.getDataRange().getDisplayValues(), h = headText ? all.findIndex(function (r) { return r[0].trim() === headText; }) : 0;
      if (h < 0) return null;
      const at = {};
      Object.keys(cols).forEach(function (c) { at[c] = cols[c] === 'A' ? 0 : all[h].findIndex(function (t) { return cols[c].test(t.trim()); }); });
      return open[name] = { sheet: sheet, all: all, h: h, at: at };
    };
    const text = function (cell, s) { // always plain text, so that a sentence starting with = never becomes a formula
      if (s) cell.setRichTextValue(SpreadsheetApp.newRichTextValue().setText(s).build()); else cell.clearContent();
    };
    const find = function (t, test) { const out = []; for (let i = t.h + 1; i < t.all.length; i++) if (test(t.all[i])) out.push(i); return out; };
    const LIMIT = { err: 99, l: 40, r: 40, p2: 600, p3: 5 };
    const one = function (x) {
      let t, rows, col, v;
      if (x.k === 'mine') {
        t = tab(TAB, '', { en: /^english/i, vi: /^tiếng việt/i, out: /^my own/i });
        if (!t || t.at.en < 0 || t.at.vi < 0 || t.at.out < 0) return false;
        rows = find(t, function (r) { return same_(r[t.at.en]) === same_(x.en); });
        const exact = rows.filter(function (i) { return norm(t.all[i][t.at.vi]) === norm(x.vi); });
        rows = exact.length ? exact : rows.length === 1 ? rows : [];
        v = norm(x.v).slice(0, 500);
      } else if (x.k === 'fix') {
        t = tab('Error Log', '', { w: /^you wrote/i, c: /^correct/i, out: /^fixed/i });
        if (!t || t.at.w < 0 || t.at.c < 0 || t.at.out < 0) return false;
        rows = find(t, function (r) { return norm(r[t.at.w]) === norm(x.w) && norm(r[t.at.c]) === norm(x.c); });
        v = !!x.v;
      } else if (x.k === 'para') {
        t = tab('Paraphrase', '', { q: 'A', a: /^in the text/i, out: /^đã nhớ/i });
        if (!t || t.at.a < 0 || t.at.out < 0) return false;
        rows = find(t, function (r) { return norm(r[0]) === norm(x.q) && norm(r[t.at.a]) === norm(x.a); });
        v = !!x.v;
      } else if (x.k === 'num') {
        t = tab(PLAN, 'Ngày', { err: /^Lỗi đã đóng/, l: /^L đề mới/, r: /^R đề mới/, p2: /^Part 2/, p3: /^Hiểu Part 3/, note: /^Ghi chú/ });
        if (!t || !Object.prototype.hasOwnProperty.call(t.at, x.f) || t.at[x.f] < 0) return false;
        const days = t.days || (t.days = t.sheet.getRange(1, 1, t.all.length, 1).getValues().map(function (r) { return r[0] instanceof Date ? Utilities.formatDate(r[0], zone, 'yyyy-MM-dd') : ''; }));
        const i = days.indexOf(String(x.d));
        if (i <= t.h) return false;
        rows = [i];
        col = t.at[x.f];
        if (x.f === 'note') v = norm(x.v).slice(0, 300);
        else if (x.v === '') v = '';
        else { v = Number(x.v); if (!(v >= 0 && v <= LIMIT[x.f])) return false; }
      } else return false;
      if (col === undefined) col = t.at.out;
      rows.forEach(function (i) {
        const cell = t.sheet.getRange(i + 1, col + 1);
        if (typeof v === 'string') text(cell, v); else cell.setValue(v);
      });
      return rows.length > 0;
    };
    const done = list.map(function (x) { return !!x && one(x); });
    SpreadsheetApp.flush();
    return { ok: true, done: done };
  } finally {
    lock.releaseLock();
  }
}

/** get: returns the shared copy, or null if the caller already has it. put: replaces it, but only if nobody else did since. */
function sync_(body) {
  const store = PropertiesService.getScriptProperties();
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const now = JSON.parse(store.getProperty('PROGRESS') || '{"rev":0,"n":0}');
    if (body.sync === 'get') {
      if (body.have === now.rev) return { ok: true, rev: now.rev, data: null };
      let packed = '';
      for (let i = 0; i < now.n; i++) packed += store.getProperty('P' + now.rev + '_' + i);
      return { ok: true, rev: now.rev, data: packed ? Utilities.ungzip(Utilities.newBlob(Utilities.base64Decode(packed), 'application/x-gzip')).getDataAsString() : '' };
    }
    if (body.sync !== 'put' || typeof body.data !== 'string') return { ok: false, error: 'request' };
    if (body.rev !== now.rev) return { ok: false, error: 'rev' };
    JSON.parse(body.data); // never store something the website cannot read back
    const packed = Utilities.base64Encode(Utilities.gzip(Utilities.newBlob(body.data)).getBytes());
    if (packed.length > MAX_PACKED) return { ok: false, error: 'full' };
    const rev = now.rev + 1, parts = {};
    let n = 0;
    for (let i = 0; i < packed.length; i += CHUNK) parts['P' + rev + '_' + n++] = packed.slice(i, i + CHUNK);
    store.setProperties(parts);
    store.setProperty('PROGRESS', JSON.stringify({ rev: rev, n: n })); // the new copy counts only from here
    store.getKeys().forEach(function (k) { if (/^P\d+_\d+$/.test(k) && k.indexOf('P' + rev + '_') !== 0) store.deleteProperty(k); });
    return { ok: true, rev: rev };
  } finally {
    lock.releaseLock();
  }
}

function same_(s) {
  return String(s == null ? '' : s).toLowerCase().replace(/\s+/g, ' ').trim();
}
