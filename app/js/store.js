/* Lưu tiến độ, đồng bộ, lịch ôn ngắt quãng, chấm từng từ.
   Mỗi bản ghi có mốc thời gian t; khi gộp hai máy, bản ghi mới hơn thắng. */
(function () {
  'use strict';
  const KEY = 'ielts_studio_v1';
  const BUCKETS = ['sent', 'srs', 'done', 'star', 'log', 'draft'];
  const DAY = 86400000;

  const DEFAULT_SET = {
    accent: 'en-GB', voice: '', rate: 1, pause: 0, loop: false, path: 'help', step: 'a', cover: 0, hideVi: false,
    asr: true, strict: false, threshold: 100, examDate: '', last: '', cur: null
  };
  const st = { set: Object.assign({}, DEFAULT_SET) };
  BUCKETS.forEach(b => { st[b] = {}; });

  let persistent = true;
  function load() {
    try {
      const o = JSON.parse(localStorage.getItem(KEY) || 'null');
      if (!o) return;
      BUCKETS.forEach(b => { if (o[b] && typeof o[b] === 'object') st[b] = o[b]; });
      Object.assign(st.set, o.set || {});
    } catch (e) { persistent = false; }
  }
  let saveT = 0;
  function flush() {
    clearTimeout(saveT); saveT = 0;
    try { localStorage.setItem(KEY, JSON.stringify(st)); persistent = true; } catch (e) { persistent = false; }
  }
  function save() { if (!saveT) saveT = setTimeout(flush, 250); }
  addEventListener('pagehide', flush);
  document.addEventListener('visibilitychange', () => { if (document.hidden) flush(); });

  const puts = []; // ai cần biết khi có bản ghi mới
  function put(bucket, id, rec) {
    // mốc luôn lớn hơn bản đang có, để đồng hồ hai máy lệch nhau thì lần sửa sau vẫn thắng
    st[bucket][id] = Object.assign({}, rec, { t: Math.max(Date.now(), ((st[bucket][id] || {}).t || 0) + 1) });
    save(); cloud.dirty(bucket, id); puts.forEach(f => f(bucket, id));
  }
  /* Cài đặt đi theo tài khoản: mỗi mục một bản ghi draft['set:<tên>'] = { v }. Giọng đọc, tốc độ... thì riêng từng máy. */
  const SYNCED = ['path', 'examDate', 'step', 'last', 'cur', 'vw'], same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  function setOpt(k, v) {
    st.set[k] = v; save();
    if (SYNCED.includes(k)) { const r = st.draft['set:' + k]; if (!r || !same(r.v, v)) put('draft', 'set:' + k, { v }); }
  }
  function fromRec() { SYNCED.forEach(k => { const r = st.draft['set:' + k]; if (r && 'v' in r) st.set[k] = r.v; }); }
  /* Máy đã dùng bản cũ: đưa cài đặt sẵn có vào bản ghi với mốc thời gian rất cũ, để không đè lên máy kia */
  function seed() {
    SYNCED.forEach(k => { const id = 'set:' + k; if (st.draft[id] || st.set[k] == null || same(st.set[k], DEFAULT_SET[k])) return; st.draft[id] = { v: st.set[k], t: 1 }; puts.forEach(f => f('draft', id)); });
    save();
  }

  /* ---------- Ngày giờ địa phương ---------- */
  function dayKey(d) {
    d = d || new Date();
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }
  function midnight(addDays) {
    const d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() + (addDays || 0)); return d.getTime();
  }
  function tick(n) {
    const k = dayKey(), cur = st.log[k] || { n: 0 };
    put('log', k, { n: cur.n + (n || 1) });
  }
  function streak() {
    let n = 0, i = st.log[dayKey()] ? 0 : -1;
    for (;; i--) { if (!st.log[dayKey(new Date(midnight(i) + 12 * 3600000))]) break; n++; }
    return n;
  }

  /* ---------- Ôn tập ngắt quãng (SM-2 rút gọn) ---------- */
  function plan(c, g) {
    c = c || {};
    let ef = c.ef || 2.5, iv = c.iv || 0, reps = c.reps || 0, lapses = c.lapses || 0;
    if (g === 0) { ef = Math.max(1.3, ef - 0.2); iv = 0; reps = 0; lapses++; }
    else if (g === 1) { ef = Math.max(1.3, ef - 0.15); iv = Math.max(1, Math.round(iv * 1.2)); reps++; }
    else if (g === 2) { iv = reps === 0 ? 2 : reps === 1 ? Math.max(5, iv) : Math.round(Math.max(iv, 1) * ef); reps++; }
    else { ef = Math.min(3, ef + 0.1); iv = reps === 0 ? 4 : Math.round(Math.max(iv, 1) * ef * 1.3); reps++; }
    iv = Math.min(iv, 180);
    return { ef: +ef.toFixed(2), iv, reps, lapses, due: iv === 0 ? Date.now() + 600000 : midnight(iv) };
  }
  function inSrs(id) { const c = st.srs[id]; return !!(c && !c.off); }
  function rate(id, g) { const c = st.srs[id]; put('srs', id, Object.assign({}, c, plan(c, g), { off: 0 })); }
  /* Thêm thẻ; nếu đã có và lần này làm sai thì kéo về ôn ngay */
  function enroll(id, extra, wrong) {
    const c = st.srs[id];
    if (c && !c.off) {
      if (wrong) put('srs', id, Object.assign({}, c, { due: Date.now(), iv: 0, reps: 0, lapses: (c.lapses || 0) + 1 }, extra || {}));
      return false;
    }
    put('srs', id, Object.assign({ ef: 2.5, iv: 0, reps: 0, lapses: wrong ? 1 : 0, due: Date.now() }, extra || {}));
    return true;
  }
  function unenroll(id) { const c = st.srs[id]; if (c) put('srs', id, Object.assign({}, c, { off: 1 })); }
  function cards() { return Object.keys(st.srs).filter(k => !st.srs[k].off); }
  function due() { const now = Date.now(); return cards().filter(k => st.srs[k].due <= now).sort((a, b) => st.srs[a].due - st.srs[b].due); }

  /* ---------- Gộp dữ liệu ---------- */
  function mergeBucket(b, inc) {
    let changed = false;
    Object.keys(inc || {}).forEach(k => {
      const a = st[b][k], x = inc[k];
      if (!x || typeof x !== 'object') return;
      if (b === 'log') { if (!a || (x.n || 0) > a.n) { st.log[k] = { n: +x.n || 0, t: +x.t || 0 }; changed = true; } return; }
      if (!a || (x.t || 0) > (a.t || 0)) { st[b][k] = JSON.parse(JSON.stringify(x)); changed = true; }
    });
    return changed;
  }
  /* Cho phần đồng bộ: bản đầy đủ, gộp bản nhận về, và máy này có gì mới hơn bản đó không */
  const snapshot = () => { const o = {}; BUCKETS.forEach(b => { o[b] = st[b]; }); return JSON.stringify(o); };
  function absorb(all) { let ch = false; BUCKETS.forEach(b => { if (mergeBucket(b, all[b])) ch = true; }); if (ch) { fromRec(); flush(); } return ch; }
  const ahead = all => BUCKETS.some(b => Object.keys(st[b]).some(k => { const x = (all[b] || {})[k], a = st[b][k]; return !x || (b === 'log' ? (a.n || 0) > (x.n || 0) : (a.t || 0) > (x.t || 0)); }));
  const each = f => BUCKETS.forEach(b => Object.keys(st[b]).forEach(id => f(b, id)));
  function exportData() {
    const o = { app: 'IELTS_Studio', version: 1, exportedAt: new Date().toISOString(), data: {} };
    BUCKETS.forEach(b => { o.data[b] = st[b]; });
    return JSON.stringify(o);
  }
  /* Nhận cả file sao lưu của Writing Task 2 Studio cũ */
  function importData(text) {
    const o = JSON.parse(text), d = (o && o.data) || o;
    if (!d || typeof d !== 'object') throw new Error('bad');
    if (o.app === 'IELTS_Task2_Studio' || d.errorBook) {
      const inc = { sent: {}, srs: {}, draft: {} };
      Object.entries(d.completed || {}).forEach(([k, v]) => {
        inc.sent['T2:' + k] = { best: v.bestScore || 0, n: v.attempts || 1, t: v.lastCheckedAt || 1 };
      });
      Object.values(d.errorBook || {}).forEach(e => {
        inc.srs['T2:' + e.key] = { ef: 2.5, iv: 0, reps: 0, lapses: e.errorCount || 1, due: Date.now(), last: e.lastWrongText || '', t: e.updatedAt || 1 };
      });
      Object.entries(d.examDrafts || {}).forEach(([k, v]) => {
        if (v && v.text) inc.draft['T2:' + k] = { text: v.text, left: v.remainingSec == null ? 2400 : v.remainingSec, sub: v.submitted ? 1 : 0, t: 1 };
      });
      Object.keys(inc).forEach(b => mergeBucket(b, inc[b]));
      flush(); cloud.dirtyAll();
      puts.forEach(f => f());
      return 'old:' + Object.keys(inc.sent).length + ':' + Object.keys(inc.srs).length;
    }
    if (o.app !== 'IELTS_Studio') throw new Error('bad');
    BUCKETS.forEach(b => mergeBucket(b, d[b]));
    fromRec(); flush(); cloud.dirtyAll(); puts.forEach(f => f());
    return 'new';
  }

  /* ---------- Đồng bộ qua claude.ai (nếu có) ----------
     Mỗi người một vùng riêng: data/users/<id>/<bucket>. Bài thi thử lưu mỗi bài một tài liệu. */
  const cloud = (function () {
    let col = null, ready = false, busy = false, timer = 0, status = 'off';
    const todo = new Set(), subs = [];
    function say(s) { status = s; subs.forEach(f => f(s)); }
    const docOf = (b, id) => b === 'draft' ? 'draft-' + id : b;
    const body = name => name.startsWith('draft-')
      ? { id: name.slice(6), rec: st.draft[name.slice(6)] || null } : { map: st[name] };
    function dirty(b, id) { todo.add(docOf(b, id)); kick(); }
    function dirtyAll() { BUCKETS.forEach(b => b === 'draft' ? Object.keys(st.draft).forEach(i => todo.add('draft-' + i)) : todo.add(b)); kick(); }
    function kick() { if (ready && !timer && !busy) timer = setTimeout(push, 2500); }
    function absorb(snap) {
      if (!snap.exists) return false;
      const d = snap.data();
      if (snap.id.startsWith('draft-')) return d.rec ? mergeBucket('draft', { [d.id]: d.rec }) : false;
      return BUCKETS.includes(snap.id) ? mergeBucket(snap.id, d.map) : false;
    }
    async function push() {
      timer = 0; if (busy || !ready) return; busy = true; say('saving');
      try {
        for (const name of Array.from(todo)) {
          todo.delete(name);
          try {
            // đọc bản mới nhất rồi gộp, để máy kia không bị ghi đè
            const s = await col.doc(name).get(); absorb(s);
            await col.doc(name).set(JSON.parse(JSON.stringify(body(name))));
          } catch (e) { todo.add(name); throw e; }
        }
        say('ok');
      } catch (e) {
        if (e && (e.code === 'unavailable' || e.code === 'resource_exhausted')) { say('wait'); setTimeout(kick, 30000); }
        else { ready = false; say('denied'); }
      }
      busy = false; save(); if (todo.size) kick();
    }
    async function start(onChange) {
      if (!window.claude || !window.claude.use) return;
      try {
        const [db, user] = await Promise.all([window.claude.use('db'), window.claude.use('user')]);
        const id = db && user && await user.id();
        if (!id) return;
        col = db.collection('data/users/' + id);
        const all = await col.get();
        let ch = false; all.docs.forEach(d => { if (absorb(d)) ch = true; });
        ready = true; save(); say('ok');
        if (ch) onChange();
        const have = new Set(all.docs.map(d => d.id));
        BUCKETS.forEach(b => { if (b !== 'draft' && Object.keys(st[b]).length && !have.has(b)) todo.add(b); });
        Object.keys(st.draft).forEach(i => { if (!have.has('draft-' + i)) todo.add('draft-' + i); });
        if (todo.size) kick();
      } catch (e) { say('denied'); }
    }
    return { start, dirty, dirtyAll, onStatus: f => subs.push(f), get status() { return status; } };
  })();

  /* ---------- Chấm từng từ (LCS, giữ thuật toán của Writing Studio) ---------- */
  function norm(s) {
    return String(s || '').replace(/[\u2018\u2019\u201B\u0060]/g, "'").replace(/[\u201C\u201D]/g, '"').replace(/[\u00A0\s]+/g, ' ').trim();
  }
  function toks(s, strict) {
    const n = norm(s); if (!n) return [];
    return n.split(' ').map(raw => {
      if (strict) return { raw, key: raw };
      const k = raw.replace(/^[^a-zA-Z0-9]+|[^a-zA-Z0-9]+$/g, '').toLowerCase();
      return { raw, key: k };
    }).filter(x => x.key); // dấu gạch đứng riêng không tính là từ
  }
  function diff(user, ref, strict) {
    const u = toks(user, strict), r = toks(ref, strict), m = u.length, n = r.length;
    const dp = Array.from({ length: m + 1 }, () => new Uint16Array(n + 1));
    for (let i = m - 1; i >= 0; i--) for (let j = n - 1; j >= 0; j--)
      dp[i][j] = u[i].key === r[j].key ? 1 + dp[i + 1][j + 1] : Math.max(dp[i + 1][j], dp[i][j + 1]);
    const ops = []; let i = 0, j = 0, ok = 0;
    while (i < m && j < n) {
      if (u[i].key === r[j].key) { ops.push(['=', r[j].raw]); ok++; i++; j++; }
      else if (dp[i + 1][j] >= dp[i][j + 1]) ops.push(['-', u[i++].raw]);
      else ops.push(['+', r[j++].raw]);
    }
    while (i < m) ops.push(['-', u[i++].raw]);
    while (j < n) ops.push(['+', r[j++].raw]);
    const den = Math.max(m, n);
    return { score: den ? Math.round(ok / den * 100) : 100, ops, ok, ref: n };
  }
  function prefixLen(user, ref) {
    const u = toks(user), r = toks(ref); let k = 0;
    while (k < u.length && k < r.length && u[k].key === r[k].key) k++;
    return k;
  }
  const words = s => { const t = String(s || '').trim(); return t ? t.split(/\s+/).length : 0; };

  load(); fromRec();
  window.Store = {
    st, put, setOpt, seed, flush, tick, streak, dayKey, midnight, plan, rate, enroll, unenroll, inSrs, cards, due,
    exportData, importData, snapshot, absorb, ahead, each, onPut: f => puts.push(f), cloud, diff, prefixLen, toks, words, DAY,
    get persistent() { return persistent; }
  };
})();
