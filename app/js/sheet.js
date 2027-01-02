/* Cửa vào Google Sheet "IELTS Vocabulary Tracker".
   Đọc: bằng link (Sheet cho người có link xem). Ghi: qua script của chủ Sheet (google-sheet/tick-script.gs).
   Mỗi thay đổi cần ghi là một bản ghi st.draft['x:<loại>:<mã>'] = { v, p, s }: v là giá trị mới, p là chỗ cần ghi, s là lúc Sheet đã nhận.
   Bản ghi đi theo tài khoản, nên máy kia thấy ngay mà không cần đợi Sheet, và máy nào nối được Sheet cũng ghi hộ được. */
(function () {
  'use strict';
  const S = window.Store, st = S.st, ID = '1rrLrlA6cF7ywkVlq57KMfdeZlzwkgsOteFTSptsZBxU', BRIDGE = 'ielts_sheet_bridge', SLACK = 120000, OTHERS = 60000, MAX = 200;
  const URL0 = 'https://script.google.com/macros/s/';
  const fail = code => Object.assign(new Error(code), { code });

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
  async function read(gid, range) {
    const r = await fetch(`https://docs.google.com/spreadsheets/d/${ID}/gviz/tq?tqx=out:csv&headers=1&gid=${gid}${range ? '&range=' + range : ''}`, { credentials: 'omit', cache: 'no-store' });
    if (!r.ok || !/csv/.test(r.headers.get('content-type') || '')) throw fail('link');
    return csv(await r.text());
  }

  /* ---------- Cầu nối để ghi: { url, key } ---------- */
  let bridge = null; try { bridge = JSON.parse(localStorage.getItem(BRIDGE) || 'null'); } catch (e) { /* bỏ qua */ }
  const send = async (b, o) => (await fetch(b.url, { method: 'POST', credentials: 'omit', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(Object.assign({ key: b.key }, o)) })).json();
  async function done(b, o) {
    const r = await send(b, o);
    if (!r || !r.ok) throw fail(r && r.error === 'key' ? 'denied' : (r && r.error) || 'error');
    return r.done;
  }

  /* ---------- Việc chờ ghi ---------- */
  const own = new Set(), subs = [];
  const kind = id => id.split(':')[1];
  const wait = () => Object.keys(st.draft).filter(id => id.startsWith('x:') && !st.draft[id].s);
  const say = (s, r) => { X.state = s; subs.forEach(f => f(s, r)); };
  let busy = null, timer = 0, old = 0;
  const later = ms => { clearTimeout(timer); timer = setTimeout(push, ms); };
  function put(k, key, v, p) { const id = `x:${k}:${key}`; own.add(id); S.put('draft', id, { v, p }); later(1000); }
  /* Giá trị app đang giữ cho một ô: có khi chưa ghi xong, hoặc Sheet được đọc (at) trước lúc ghi. Ngoài ra thì theo Sheet */
  function val(k, key, at) { const r = st.draft[`x:${k}:${key}`]; return r && (!r.s || r.s > (at || 0) - SLACK) ? r.v : undefined; }

  async function batch(ids, ticks) {
    const list = ids.map(id => [id, st.draft[id]]), cell = ([id, r]) => Object.assign({}, r.p, { v: r.v }, ticks ? null : { k: kind(id) });
    const ok = await done(bridge, { [ticks ? 'ticks' : 'cells']: list.map(cell) });
    if (!Array.isArray(ok) || ok.length !== list.length) throw fail('shape');
    /* s = -1: Sheet không còn dòng này */
    list.forEach(([id, r], i) => { own.delete(id); if (st.draft[id] === r) S.put('draft', id, { v: r.v, p: r.p, s: ok[i] ? Date.now() : -1 }); else later(1000); });
    const hit = list[list.length - 1][1], miss = list.find((_, i) => !ok[i]);
    say(miss ? 'gone' : 'ok', miss ? miss[1] : hit);
  }
  function push() {
    clearTimeout(timer); timer = 0;
    if (busy) return busy;
    const now = Date.now(), ids = wait().filter(id => own.has(id) || now - st.draft[id].t > OTHERS);
    if (!ids.length) return Promise.resolve();
    if (!bridge) { say('connect'); return Promise.resolve(); }
    busy = (async () => {
      say('saving');
      try {
        const t = ids.filter(id => kind(id) === 'tick').slice(0, MAX), c = ids.filter(id => kind(id) !== 'tick').slice(0, MAX);
        if (t.length) await batch(t, true);
        if (c.length && now - old > 3600000) { try { await batch(c); old = 0; } catch (e) { if (e.code !== 'request') throw e; old = now; say('old'); } }
      } catch (e) { say(e.code === 'denied' ? 'denied' : 'error'); }
    })();
    return busy.then(() => { busy = null; });
  }
  document.addEventListener('visibilitychange', () => { if (document.hidden ? timer : wait().length) push(); });
  addEventListener('online', () => push());
  setInterval(() => { if (!document.hidden && wait().length) push(); }, 30000);
  addEventListener('load', () => later(4000));

  const X = window.Sheet = {
    id: ID, url: gid => `https://docs.google.com/spreadsheets/d/${ID}/edit?gid=${gid}#gid=${gid}`, csv, read, put, val, push, state: '',
    get waiting() { return wait().length; }, count: k => wait().filter(id => kind(id) === k).length, get old() { return !!old; },
    on: f => subs.push(f),
    hash: s => { let a = 5381, b = 52711; for (const c of s) { const n = c.codePointAt(0); a = (a * 33 ^ n) >>> 0; b = (b * 31 + n) >>> 0; } return a.toString(36) + b.toString(36); },
    get bridged() { return !!bridge; }, bridge: () => bridge && { url: bridge.url, key: bridge.key },
    call: o => bridge ? send(bridge, o) : Promise.reject(fail('connect')),
    /* Link mở trên máy khác thì form nối đã điền sẵn. Phần sau dấu # không gửi lên máy chủ web, nhưng có chứa khóa */
    pairLink: () => bridge ? `${location.origin}${location.pathname}#noi=${bridge.url.slice(URL0.length, -5)}.${bridge.key}` : '',
    pairOf: h => { const m = /^noi=([\w-]+)\.([\w-]+)$/.exec(h); return m && { url: URL0 + m[1] + '/exec', key: m[2] }; },
    /* Thử link và khóa trước, được mới lưu. Trả về '' hoặc mã lỗi */
    async connect(url, key) {
      const b = { url: url.trim(), key: key.trim() };
      if (!/^https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec$/.test(b.url)) return 'url';
      if (!b.key) return 'denied';
      try { await done(b, { ticks: [] }); } catch (e) { return e.code || 'net'; }
      bridge = b; try { localStorage.setItem(BRIDGE, JSON.stringify(b)); } catch (e) { return 'store'; }
      old = 0; push(); return '';
    },
    disconnect() { bridge = null; try { localStorage.removeItem(BRIDGE); } catch (e) { /* bỏ qua */ } }
  };
})();
