/**
 * IELTS Studio: writes the "Remembered?" ticks sent by the website.
 * It can open this spreadsheet only, and it changes that one column only.
 * @OnlyCurrentDoc
 */
const TAB = 'Vocabulary';
const MAX_TICKS = 500;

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

function same_(s) {
  return String(s == null ? '' : s).toLowerCase().replace(/\s+/g, ' ').trim();
}
