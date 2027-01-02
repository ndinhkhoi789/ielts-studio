/* Từ vựng lấy từ Google Sheet "IELTS Vocabulary Tracker", trang "Vocabulary".
   App chỉ ghi vào hai cột của từ bạn vừa học: Remembered? (ô tick) và My own sentence (câu tự đặt). Mọi ô khác chỉ đọc.
   Có ba nguồn, bản mới nhất thắng: bản kèm trong data/vocab.js, bản lưu trên máy, bản lấy trực tiếp. Việc ghi nằm ở js/sheet.js. */
(function () {
  'use strict';
  const S = window.Store, SH = window.Sheet, GID = 1, PGID = 3001, KEY = 'ielts_vocab_live3', FRESH = 600000;
  /* Tìm cột theo tên ở hàng đầu, nên chèn hay đổi chỗ cột trong Sheet vẫn chạy */
  const COLS = { en: /^english/i, syn: /^synonym/i, ipa: /^pronun/i, vi: /^tiếng việt/i, group: /^group/i, topic: /^topic/i, ex: /^example 1/i, exVi: /^dịch example 1/i, ex2: /^example 2/i, mine: /^my own/i, core: /^từ cốt lõi/i, tick: /^remembered/i };
  const FIELDS = Object.keys(COLS), CORE = (window.DATA && window.DATA.core) || {}, CI = FIELDS.indexOf('core'), hash = SH.hash;
  /* Mã thẻ theo từ tiếng Anh: thêm, sắp xếp lại hay sửa nghĩa trong Sheet không làm mất lịch ôn */
  const idOf = en => 'W:' + hash(en.toLowerCase().replace(/\s+/g, ' ').trim());
  const cellOf = w => w.id.slice(2) + '-' + hash(w.vi); // một hàng của Sheet: từ và nghĩa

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

  const subs = [], tsubs = [];
  const X = {
    rows: [], byId: new Map(), at: 0, live: false, state: '', checked: 0, table, csv: SH.csv, idOf, url: SH.url(GID),
    onChange: f => subs.push(f), onTick: f => tsubs.push(f), word: '',
    get ticking() { return SH.state; }, get waiting() { return SH.waiting; }, get bridged() { return SH.bridged; }, get planOn() { return SH.bridged; },
    canBridge: () => true, call: SH.call, pairLink: SH.pairLink, pairOf: SH.pairOf, bridge: SH.bridge, connect: SH.connect, disconnect: SH.disconnect, stale: () => { X.checked = 0; }
  };
  /* Dấu tick và câu app đang giữ đè lên bản đọc từ Sheet. Trả về số từ vừa đổi */
  function overlay() {
    let n = 0;
    X.rows.forEach(w => {
      const k = cellOf(w), t = SH.val('tick', k, X.at), m = SH.val('mine', k, X.at);
      if (t !== undefined && !!t !== !!w.tick) { w.tick = t ? 1 : 0; n++; }
      if (m !== undefined && m !== w.mine) { w.mine = m; n++; }
    });
    return n;
  }
  function use(o, live) {
    X.at = o.at; X.live = live; X.byId = new Map(); const hasCore = o.rows.some(r => r[CI]);
    X.rows = o.rows.map((r, n) => {
      const w = { n }; FIELDS.forEach((f, k) => { w[f] = r[k]; }); w.id = idOf(w.en); w.key = w.id + '|' + w.vi;
      const c = CORE[w.en.toLowerCase()]; if (!w.core && !hasCore && c) w.core = c[0]; w.freq = w.core ? (c ? c[1] : 3) : 0;
      if (!X.byId.has(w.id)) X.byId.set(w.id, w); return w;
    });
    overlay();
  }
  const say = (s, added) => { X.state = s; subs.forEach(f => f(s, added || 0)); };
  X.overlay = overlay;
  SH.on((s, r) => { X.word = r && r.p && r.p.en || ''; tsubs.forEach(f => f(s)); });

  X.tick = (w, v) => {
    v = v ? 1 : 0; if (!w || !!w.tick === !!v) return;
    X.rows.forEach(x => { if (x.key === w.key) x.tick = v; });
    SH.put('tick', cellOf(w), v, { en: w.en, vi: w.vi });
  };
  /* Câu tự đặt: ghi vào cột My own sentence của đúng từ đó */
  X.mine = (w, text) => {
    X.rows.forEach(x => { if (x.key === w.key) x.mine = text; });
    SH.put('mine', cellOf(w), text, { en: w.en, vi: w.vi });
  };
  /* Mỗi từ cốt lõi tính một lần, dù Sheet có hai hàng. Hàng nào đã tick hay có câu thì lấy hàng đó. */
  X.core = () => { const m = new Map(); X.rows.forEach(w => { if (!w.core) return; const o = m.get(w.id); if (!o) m.set(w.id, { w, tick: !!w.tick, mine: !!w.mine }); else { o.tick = o.tick || !!w.tick; o.mine = o.mine || !!w.mine; } }); return Array.from(m.values()).sort((a, b) => b.w.freq - a.w.freq); };

  /* ---------- Lộ trình ----------
     planRead đọc cả tab bằng link. plan ghi list [{ d: '2027-01-02', c: 'A'…'F', v }] rồi trả về { rows: [[ngày, A…F]] }. Ô không có tick là null. */
  const LET = 'ABCDEF', bad = () => Object.assign(new Error('columns'), { code: 'columns' });
  const NUM = { err: /^Lỗi đã đóng/, l: /^L đề mới/, r: /^R đề mới/, p2: /^Part 2/, p3: /^Hiểu Part 3/, note: /^Ghi chú/ };
  X.planRead = async () => {
    const v = await SH.read(PGID, 'A6:Q80'), h = v.findIndex(r => String(r[0]).trim() === 'Ngày'); if (h < 0) throw bad();
    const H = v[h].map(t => String(t).trim()), at = LET.split('').map(c => H.findIndex(t => t.startsWith(c + '. '))), c = {};
    if (at.some(i => i < 0)) throw bad();
    Object.keys(NUM).forEach(f => { c[f] = H.findIndex(t => NUM[f].test(t)); }); c.main = H.findIndex(t => /^Việc chính/.test(t)); c.ver = H.findIndex(t => /^Bản/.test(t)); c.ext = H.findIndex(t => /^Bổ trợ/.test(t));
    const out = { rows: [], days: {}, nums: {} };
    v.slice(h + 1).forEach(r => {
      const m = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(String(r[0] || '').trim()); if (!m) return;
      const k = `${m[3]}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}`, g = f => c[f] < 0 ? '' : String(r[c[f]] || '').trim();
      out.rows.push([k].concat(at.map(i => /^true$/i.test(r[i]) ? true : /^false$/i.test(r[i]) ? false : null)));
      out.days[k] = [g('main'), g('ver'), g('ext')]; out.nums[k] = {}; Object.keys(NUM).forEach(f => { out.nums[k][f] = g(f); });
    });
    if (!out.rows.length) throw bad();
    return out;
  };
  X.plan = async list => {
    const o = await SH.call({ plan: list });
    if (o && o.ok) return { rows: o.rows };
    throw Object.assign(new Error('plan'), { code: o && o.error === 'key' ? 'denied' : (o && o.error) || 'error' });
  };

  X.refresh = async function (force) {
    if (X.state === 'loading' || (!force && Date.now() - X.checked < FRESH)) return;
    X.checked = Date.now(); say('loading');
    try {
      await SH.push(); const at = Date.now(), had = new Set(X.byId.keys()), o = { at, rows: table(await SH.read(GID)) };
      use(o, true); try { localStorage.setItem(KEY, JSON.stringify(o)); } catch (e) { /* hết chỗ lưu: lần sau lấy lại */ }
      say('ok', Array.from(X.byId.keys()).filter(k => !had.has(k)).length);
    } catch (e) { say('error'); }
  };

  const pack = (window.DATA && window.DATA.vocab) || { at: 0, rows: [] };
  let saved = null; try { saved = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { /* bỏ qua */ }
  use(saved && Array.isArray(saved.rows) && saved.at >= pack.at ? saved : pack, false);
  /* Bản trước để dấu tick chờ ghi ở chỗ khác: chuyển sang một lần */
  try {
    const p = JSON.parse(localStorage.getItem('ielts_vocab_ticks') || '{}');
    Object.values(p).forEach(t => { if (t && t.en && t.v != null) SH.put('tick', idOf(t.en).slice(2) + '-' + hash(t.vi), t.v, { en: t.en, vi: t.vi }); });
    localStorage.removeItem('ielts_vocab_ticks'); localStorage.removeItem('ielts_vocab_live'); overlay();
  } catch (e) { /* bỏ qua */ }
  window.Vocab = X;
})();
