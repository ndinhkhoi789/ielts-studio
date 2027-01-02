/**
 * IELTS Studio: writes the "Remembered?" ticks and the study plan ticks sent by the website, and keeps
 * one shared copy of the study progress so that every device shows the same.
 * It can open this spreadsheet only, and it changes only that column and the tick boxes of the plan. The progress is kept in
 * this script's own storage (Script properties), not in the sheet.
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
