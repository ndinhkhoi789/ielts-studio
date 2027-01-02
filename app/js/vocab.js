/* Từ vựng lấy từ Google Sheet "IELTS Vocabulary Tracker", trang "Vocabulary".
   Trang chỉ ghi vào hai chỗ: ô tick ở cột Remembered? của từ vừa bấm, và ô tick của khối vừa bấm ở tab Lộ trình 20-02. Mọi ô khác chỉ đọc.
   Có ba nguồn, bản mới nhất thắng: bản kèm trong data/vocab.js, bản lưu trên máy, bản lấy trực tiếp.
   - Trên claude.ai: đọc qua kết nối Google Sheets của người đang mở trang.
   - Mở ở nơi khác: đọc bằng link, chỉ được khi Sheet cho người có link xem.
     Ghi tick thì qua script của chủ Sheet (google-sheet/tick-script.gs). Link và khóa chỉ nằm trên máy người dùng. */
(function () {
  'use strict';
  const ID = '1rrLrlA6cF7ywkVlq57KMfdeZlzwkgsOteFTSptsZBxU', TAB = 'Vocabulary', GID = 1, KEY = 'ielts_vocab_live', PEND = 'ielts_vocab_ticks', BRIDGE = 'ielts_sheet_bridge', STEP = 600, FRESH = 600000;
  /* Tìm cột theo tên ở hàng đầu, nên chèn hay đổi chỗ cột trong Sheet vẫn chạy */
  const COLS = { en: /^english/i, syn: /^synonym/i, ipa: /^pronun/i, vi: /^tiếng việt/i, group: /^group/i, topic: /^topic/i, ex: /^example 1/i, exVi: /^dịch example 1/i, ex2: /^example 2/i, tick: /^remembered/i };
  const FIELDS = Object.keys(COLS);
  const hash = s => { let a = 5381, b = 52711; for (const c of s) { const n = c.codePointAt(0); a = (a * 33 ^ n) >>> 0; b = (b * 31 + n) >>> 0; } return a.toString(36) + b.toString(36); };
  /* Mã thẻ theo từ tiếng Anh: thêm, sắp xếp lại hay sửa nghĩa trong Sheet không làm mất lịch ôn */
  const idOf = en => 'W:' + hash(en.toLowerCase().replace(/\s+/g, ' ').trim());

  function table(values) {
    const head = (values[0] || []).map(x => String(x == null ? '' : x).trim()), at = {};
    FIELDS.forEach(f => { at[f] = head.findIndex(h => COLS[f].test(h)); });
    if (at.en < 0 || at.vi < 0) throw new Error('columns');
    const rows = values.slice(1).map(r => FIELDS.map(f => {
      const v = at[f] < 0 || r[at[f]] == null ? '' : String(r[at[f]]).trim();
      return f === 'tick' ? (/^true$/i.test(v) ? 1 : 0) : /^#(REF|N\/A|VALUE|NAME|ERROR)/.test(v) ? '' : v;
    })).filter(r => r[0] && r[3]);
    if (!rows.length) throw new Error('empty');
    return rows;
  }
  function csv(t) {
    const R = []; let r = [], c = '', q = false;
    for (let i = 0; i < t.length; i++) {
      const h = t[i];
      if (q) { if (h === '"') { if (t[i + 1] === '"') { c += '"'; i++; } else q = false; } else c += h; }
      else if (h === '"') q = true;
      else if (h === ',') { r.push(c); c = ''; }
      else if (h === '\n') { r.push(c.replace(/\r$/, '')); R.push(r); r = []; c = ''; }
      else c += h;
    }
    if (c || r.length) { r.push(c); R.push(r); }
    return R;
  }

  /* Tick chờ ghi: { khóa: { en, vi, v } }. Giữ trên máy cho tới khi Sheet nhận. */
  let pend = {}; try { pend = JSON.parse(localStorage.getItem(PEND) || '{}') || {}; } catch (e) { /* bỏ qua */ }
  const keep = () => { try { localStorage.setItem(PEND, JSON.stringify(pend)); } catch (e) { /* hết chỗ lưu */ } };
  const keyOf = (en, vi) => idOf(en) + '|' + vi, sent = {};
  let src = null; // bản dữ liệu đang dùng, để lưu lại sau khi tick
  const store = () => { try { localStorage.setItem(KEY, JSON.stringify(src)); } catch (e) { /* hết chỗ lưu: lần sau lấy lại */ } };

  const subs = [], tsubs = [];
  const X = {
    rows: [], byId: new Map(), at: 0, live: false, state: '', checked: 0, table, csv, idOf,
    url: `https://docs.google.com/spreadsheets/d/${ID}/edit?gid=${GID}#gid=${GID}`,
    onChange: f => subs.push(f), onTick: f => tsubs.push(f), ticking: '', word: '', get waiting() { return Object.keys(pend).length; }
  };
  function use(o, live, since) {
    src = o;
    X.at = o.at; X.live = live; X.byId = new Map();
    X.rows = o.rows.map((r, n) => { const w = { n }; FIELDS.forEach((f, k) => { w[f] = r[k]; }); w.id = idOf(w.en); w.key = keyOf(w.en, w.vi); const p = pend[w.key] || (since && sent[w.key] && sent[w.key].t >= since ? sent[w.key] : null); if (p) w.tick = r[FIELDS.length - 1] = p.v; if (!X.byId.has(w.id)) X.byId.set(w.id, w); return w; });
  }
  const say = (s, added) => { X.state = s; subs.forEach(f => f(s, added || 0)); };

  async function sheet() {
    if (!window.claude || !window.claude.use) throw Object.assign(new Error('no mcp'), { code: 'no_mcp' });
    const mcp = await window.claude.use('mcp');
    if (!mcp) throw Object.assign(new Error('no mcp'), { code: 'no_mcp' });
    const get = async range => {
      const r = await mcp.callTool('Google Sheets', 'get_values', { spreadsheetId: ID, range });
      let p = r && r.payload; if (typeof p === 'string') p = JSON.parse(p);
      if (p && p.content && p.content.values) p = p.content;
      if (!p || !Array.isArray(p.values)) throw new Error('shape');
      return p.values;
    };
    const set = (range, values) => mcp.callTool('Google Sheets', 'update_values', { spreadsheetId: ID, range, values });
    return { get, set };
  }
  /* Cầu nối ghi tick khi không ở claude.ai: { url, key } */
  let bridge = null; try { bridge = JSON.parse(localStorage.getItem(BRIDGE) || 'null'); } catch (e) { /* bỏ qua */ }
  const inClaude = () => !!(window.claude && window.claude.use);
  const send = async (b, o) => (await fetch(b.url, { method: 'POST', credentials: 'omit', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(Object.assign({ key: b.key }, o)) })).json();
  async function post(b, ticks) {
    const o = await send(b, { ticks });
    if (!o || !o.ok) throw Object.assign(new Error('bridge'), { code: o && o.error === 'key' ? 'denied' : (o && o.error) || 'error' });
    return o.done;
  }
  X.canBridge = () => !inClaude();
  Object.defineProperty(X, 'bridged', { get: () => !!bridge });
  X.call = o => bridge ? send(bridge, o) : Promise.reject(new Error('no bridge'));
  /* Link mở trên máy khác thì form nối đã điền sẵn. Phần sau dấu # không gửi lên máy chủ web, nhưng có chứa khóa */
  const URL0 = 'https://script.google.com/macros/s/';
  X.pairLink = () => bridge ? `${location.origin}${location.pathname}#noi=${bridge.url.slice(URL0.length, -5)}.${bridge.key}` : '';
  X.pairOf = h => { const m = /^noi=([\w-]+)\.([\w-]+)$/.exec(h); return m && { url: URL0 + m[1] + '/exec', key: m[2] }; };
  X.bridge = () => bridge && { url: bridge.url, key: bridge.key };
  X.stale = () => { X.checked = 0; };
  /* Thử link và khóa trước, được mới lưu. Trả về '' hoặc mã lỗi */
  X.connect = async (url, key) => {
    const b = { url: url.trim(), key: key.trim() };
    if (!/^https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec$/.test(b.url)) return 'url';
    if (!b.key) return 'denied';
    try { await post(b, []); } catch (e) { return e.code || 'net'; }
    bridge = b; try { localStorage.setItem(BRIDGE, JSON.stringify(b)); } catch (e) { return 'store'; }
    X.ticking = ''; push(); return '';
  };
  X.disconnect = () => { bridge = null; try { localStorage.removeItem(BRIDGE); } catch (e) { /* bỏ qua */ } };
  async function pushBridge() {
    const keys = Object.keys(pend).slice(0, 200), list = keys.map(k => pend[k]), done = await post(bridge, list.map(p => ({ en: p.en, vi: p.vi, v: !!p.v })));
    if (!Array.isArray(done) || done.length !== list.length) throw new Error('shape');
    let last = '', gone = '';
    keys.forEach((k, i) => {
      const p = list[i];
      if (done[i]) { last = p.en; sent[k] = { v: p.v, t: Date.now() }; } else gone = p.en;
      if (pend[k] === p) { delete pend[k]; keep(); }
    });
    store(); tsay(last ? 'ok' : 'gone', last || gone);
  }
  const why = e => { const c = String((e && e.code) || ''); return c === 'no_mcp' || /not_connected|not_found/.test(c) ? 'connect' : /denied|consent|unauth|forbidden/.test(c) ? 'denied' : 'error'; };

  /* Ghi các tick đang chờ. Tìm lại hàng theo từ và nghĩa ngay trước khi ghi, vì Sheet có thể vừa được sắp xếp lại. */
  let busy = null, timer = 0;
  const tsay = (s, word) => { X.ticking = s; X.word = word || ''; tsubs.forEach(f => f(s)); };
  function push() {
    clearTimeout(timer); timer = 0;
    if (busy || !X.waiting) return busy || Promise.resolve();
    busy = (async () => {
      tsay('saving');
      try {
        if (!inClaude() && bridge) { await pushBridge(); return; }
        const { get, set } = await sheet(), head = ((await get(`${TAB}!A1:Z1`))[0] || []).map(x => String(x == null ? '' : x).trim());
        const at = f => head.findIndex(h => COLS[f].test(h)), L = f => String.fromCharCode(65 + at(f));
        if (at('en') < 0 || at('vi') < 0 || at('tick') < 0) throw new Error('columns');
        const cell = r => String(r && r[0] != null ? r[0] : '').trim();
        const [E, N] = (await Promise.all([get(`${TAB}!${L('en')}1:${L('en')}`), get(`${TAB}!${L('vi')}1:${L('vi')}`)])).map(c => c.map(cell));
        let last = '', gone = '';
        for (const k of Object.keys(pend)) {
          const p = pend[k], id = idOf(p.en), same = [];
          for (let i = 1; i < E.length; i++) if (E[i] && idOf(E[i]) === id) same.push(i);
          let hit = same.filter(i => N[i] === p.vi); if (!hit.length && same.length === 1) hit = same; // nghĩa vừa được sửa
          for (const i of hit) await set(`${TAB}!${L('tick')}${i + 1}`, [[!!p.v]]);
          if (hit.length) { last = p.en; sent[k] = { v: p.v, t: Date.now() }; } else gone = p.en;
          if (pend[k] === p) { delete pend[k]; keep(); }
        }
        store(); tsay(last ? 'ok' : 'gone', last || gone);
      } catch (e) { tsay(why(e)); }
    })();
    return busy.then(() => { busy = null; if (X.waiting && (X.ticking === 'ok' || X.ticking === 'gone')) timer = setTimeout(push, 300); });
  }
  X.tick = (w, v) => {
    v = v ? 1 : 0; if (!w || !!w.tick === !!v) return;
    X.rows.forEach((x, i) => { if (x.key === w.key) { x.tick = v; src.rows[i][FIELDS.length - 1] = v; } });
    pend[w.key] = { en: w.en, vi: w.vi, v }; keep();
    clearTimeout(timer); timer = setTimeout(push, 1200);
  };
  document.addEventListener('visibilitychange', () => { if (document.hidden && timer) push(); });

  /* ---------- Dấu tick của lộ trình ----------
     Ghi list [{ d: '2027-01-02', c: 'A'…'F', v }], rồi trả về { rows: [[ngày, A…F]], old }. Ô không có tick là null.
     old: script của chủ Sheet là bản cũ, chỉ đọc được bằng link chứ chưa ghi. */
  const PTAB = 'Lộ trình 20-02', PGID = 3001, LET = 'ABCDEF';
  Object.defineProperty(X, 'planOn', { get: () => inClaude() || !!bridge });
  function planRows(v) {
    const h = v.findIndex(r => String(r[0]).trim() === 'Ngày'), at = h < 0 ? [] : LET.split('').map(c => v[h].findIndex(t => String(t).startsWith(c + '. ')));
    if (h < 0 || at.some(i => i < 0)) throw Object.assign(new Error('columns'), { code: 'columns' });
    return v.slice(h + 1).map((r, i) => {
      const m = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(String(r[0] || '').trim()); if (!m) return null;
      const o = [`${m[3]}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}`].concat(at.map(c => /^true$/i.test(r[c]) ? true : /^false$/i.test(r[c]) ? false : null));
      o.n = h + 1 + i; o.at = at; return o;
    }).filter(Boolean);
  }
  X.plan = async list => {
    if (inClaude()) {
      const { get, set } = await sheet(), rows = planRows(await get(`'${PTAB}'!A1:Q80`));
      for (const t of list) {
        const r = rows.find(x => x[0] === t.d), i = LET.indexOf(t.c); if (!r || r[i + 1] === null || r[i + 1] === t.v) continue;
        await set(`'${PTAB}'!${String.fromCharCode(65 + r.at[i])}${r.n + 1}`, [[t.v]]); r[i + 1] = t.v;
      }
      return { rows };
    }
    const o = await send(bridge, { plan: list });
    if (o && o.ok) return { rows: o.rows };
    if (!o || o.error !== 'request') throw Object.assign(new Error('plan'), { code: o && o.error === 'key' ? 'denied' : (o && o.error) || 'error' });
    const r = await fetch(`https://docs.google.com/spreadsheets/d/${ID}/gviz/tq?tqx=out:csv&headers=1&gid=${PGID}&range=A6:Q80`, { credentials: 'omit', cache: 'no-store' });
    if (!r.ok || !/csv/.test(r.headers.get('content-type') || '')) throw new Error('link');
    return { rows: planRows(csv(await r.text())), old: true };
  };

  async function viaClaude() {
    const { get } = await sheet();
    // cột English cho biết có bao nhiêu hàng, rồi lấy từng phần để không vượt cỡ cho phép
    const n = (await get(`${TAB}!B1:B`)).length, all = [];
    for (let a = 1; a <= n; a += STEP) {
      const b = Math.min(n, a + STEP - 1), part = await get(`${TAB}!A${a}:M${b}`);
      for (let k = 0; k <= b - a; k++) all.push(part[k] || []);
    }
    return all;
  }
  async function viaLink() {
    const r = await fetch(`https://docs.google.com/spreadsheets/d/${ID}/gviz/tq?tqx=out:csv&headers=1&gid=${GID}`, { credentials: 'omit', cache: 'no-store' });
    if (!r.ok || !/csv/.test(r.headers.get('content-type') || '')) throw new Error('link');
    return csv(await r.text());
  }
  X.refresh = async function (force) {
    if (X.state === 'loading' || (!force && Date.now() - X.checked < FRESH)) return;
    X.checked = Date.now(); say('loading');
    try {
      await push(); const since = Date.now();
      const rows = table(await (window.claude && window.claude.use ? viaClaude() : viaLink()));
      const had = new Set(X.byId.keys()), o = { at: Date.now(), rows };
      use(o, true, since); store();
      say('ok', Array.from(X.byId.keys()).filter(k => !had.has(k)).length);
    } catch (e) {
      say(why(e));
    }
  };

  const pack = (window.DATA && window.DATA.vocab) || { at: 0, rows: [] };
  let saved = null; try { saved = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { /* bỏ qua */ }
  use(saved && Array.isArray(saved.rows) && saved.at >= pack.at ? saved : pack, false);
  window.Vocab = X;
})();
