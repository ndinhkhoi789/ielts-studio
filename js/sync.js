/* Đồng bộ tiến độ giữa các máy qua script trong Sheet của người dùng (google-sheet/tick-script.gs).
   Script chỉ giữ một bản chung kèm số rev. Máy tự gộp: lấy bản chung, bản ghi mới hơn thắng, rồi gửi lại nếu máy này có gì mới.
   Trong lúc gộp mà máy khác vừa gửi, script từ chối vì rev đã đổi; khi đó lấy lại và gộp lần nữa. */
(function () {
  'use strict';
  const S = window.Store, W = window.Vocab, WAIT = 2500, POLL = 8000, IDLE = 600000;
  let rev = -1, dirty = true, busy = null, timer = 0, last = 0, used = Date.now(), status = 'off';
  const subs = [], changes = [];
  const say = s => { status = s; subs.forEach(f => f(s)); };

  async function round() {
    for (let k = 0; k < 4; k++) {
      const got = await W.call({ sync: 'get', have: rev });
      if (!got.ok) throw got;
      const all = got.data ? JSON.parse(got.data) : {};
      if (got.data && S.absorb(all)) changes.forEach(f => f());
      // got.data là null khi bản chung chưa đổi từ lần trước: chỉ gửi nếu máy này vừa có gì mới
      if (got.data === null ? !dirty : !S.ahead(all)) { rev = got.rev; dirty = false; return; }
      dirty = false;
      const put = await W.call({ sync: 'put', rev: got.rev, data: S.snapshot() }).catch(e => { dirty = true; throw e; });
      if (put.ok) { rev = put.rev; return; }
      dirty = true; rev = -1;
      if (put.error !== 'rev') throw put;
    }
    throw { error: 'busy' };
  }
  function run() {
    clearTimeout(timer); timer = 0;
    if (!W.bridged || !W.canBridge() || (window.Account && window.Account.user)) { // đã đăng nhập thì tài khoản lo phần này
      say('off'); return Promise.resolve(); }
    if (busy) return busy;
    last = Date.now(); if (dirty || status !== 'ok') say('saving');
    busy = round().then(() => say('ok'), e => say({ request: 'old', key: 'denied', full: 'full' }[e && e.error] || 'wait'))
      .then(() => { busy = null; if (dirty && status === 'ok') later(); });
    return busy;
  }
  const later = () => { if (!timer && W.bridged && !(window.Account && window.Account.user)) timer = setTimeout(run, WAIT); };

  S.onPut(() => { dirty = true; later(); });
  document.addEventListener('visibilitychange', () => { if (document.hidden ? dirty : Date.now() - last > 3000) run(); });
  /* Đang mở trang thì cứ khoảng 8 giây hỏi một lần xem máy kia có gì mới. Bỏ trang đó 10 phút thì thôi hỏi */
  ['pointerdown', 'keydown', 'scroll'].forEach(k => addEventListener(k, () => { const back = Date.now() - used > IDLE; used = Date.now(); if (back) run(); }, { passive: true, capture: true }));
  setInterval(() => { if (W.bridged && !document.hidden && !busy && !timer && Date.now() - used < IDLE && Date.now() - last > POLL) run(); }, 2000);
  addEventListener('online', () => run());
  window.Sync = { run, reset: () => { rev = -1; dirty = true; }, onStatus: f => subs.push(f), onChange: f => changes.push(f), get status() { return W.bridged ? status : 'off'; } };
})();
