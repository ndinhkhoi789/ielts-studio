/* Tài khoản: đăng nhập bằng Google qua Firebase, mọi máy cùng một tiến độ.
   Mỗi bản ghi tiến độ là một tài liệu users/<uid>/rec/<mã>, kèm giờ máy chủ nhận (s). Máy chỉ nghe những bản ghi mới hơn lần trước,
   nên ít tốn lượt đọc. Bản ghi mới hơn thắng, giống phần gộp trong store.js. Ai đọc được gì do firebase/firestore.rules quyết định. */
(function () {
  'use strict';
  const S = window.Store, W = window.Vocab, CFG = window.FIREBASE, KEY = 'ielts_account', OVERLAP = 300000;
  const SDK = (CFG && CFG.sdk) || 'https://www.gstatic.com/firebasejs/13.5.1/';
  /* Nhớ trên máy: uid đã gộp, since: giờ máy chủ của bản ghi mới nhất đã nhận, dirty: các bản ghi chưa gửi */
  let mem = { uid: '', since: 0, dirty: [] }; try { mem = Object.assign(mem, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) { /* bỏ qua */ }
  const dirty = new Set(mem.dirty);
  const keep = () => { mem.dirty = Array.from(dirty); try { localStorage.setItem(KEY, JSON.stringify(mem)); } catch (e) { /* hết chỗ lưu */ } };
  const subs = [], changes = [];
  let fb = null, loading = null, user = null, ready = false, busy = false, timer = 0, stop = null, status = CFG ? 'out' : 'none', confirmMerge = () => Promise.resolve(true);
  const say = s => { status = s; subs.forEach(f => f(s)); };
  const on = () => !!CFG && W.canBridge();

  function load() {
    return loading || (loading = Promise.all(['app', 'auth', 'firestore'].map(m => import(`${SDK}firebase-${m}.js`))).then(([a, u, f]) => {
      const app = a.initializeApp(CFG), auth = u.getAuth(app); auth.languageCode = 'vi';
      fb = { u, f, auth, db: f.getFirestore(app) };
      return new Promise(done => u.onAuthStateChanged(auth, x => { enter(x).then(done, done); }));
    }).catch(e => { loading = null; throw e; }));
  }

  const mark = (b, id) => { dirty.add(b + '|' + id); };
  const markAll = () => S.each((b, id) => mark(b, id));
  const docId = k => encodeURIComponent(k).replace(/\./g, '%2E');
  const ver = (b, r) => r ? (b === 'log' ? r.n || 0 : r.t || 0) : -1;

  async function enter(x) {
    if (stop) { stop(); stop = null; } ready = false; user = null;
    if (!x) { say('out'); return; }
    if (mem.uid !== x.uid) {
      if (mem.uid && !await confirmMerge(x.email || '')) { await fb.u.signOut(fb.auth); return; }
      mem = { uid: x.uid, since: 0, dirty: [] }; dirty.clear(); markAll(); keep();
    }
    user = { uid: x.uid, name: x.displayName || '', email: x.email || '' }; say('saving');
    sheetLink(); listen();
  }
  function listen() {
    const { f, db } = fb, all = f.collection(db, 'users', user.uid, 'rec');
    stop = f.onSnapshot(mem.since ? f.query(all, f.where('s', '>', f.Timestamp.fromMillis(mem.since - OVERLAP))) : all, { includeMetadataChanges: true }, snap => {
      const inc = {}; let top = mem.since;
      snap.docChanges().forEach(c => {
        if (c.type === 'removed' || c.doc.metadata.hasPendingWrites) return;
        const d = c.doc.data(); let r; try { r = JSON.parse(d.r); } catch (e) { return; }
        if (d.s) top = Math.max(top, d.s.toMillis());
        const mine = S.st[d.b] && S.st[d.b][d.id], k = d.b + '|' + d.id;
        if (ver(d.b, mine) > ver(d.b, r)) { dirty.add(k); return; } // máy chủ đang giữ bản cũ hơn: gửi lại
        dirty.delete(k); (inc[d.b] = inc[d.b] || {})[d.id] = r;
      });
      const ch = S.absorb(inc);
      if (!snap.metadata.fromCache) { mem.since = top; if (!ready) { ready = true; } }
      keep(); if (ch) changes.forEach(g => g());
      if (ready && !busy) { if (dirty.size) later(0); else say('ok'); }
    }, e => { ready = false; stop = null; fail(e); });
  }
  function fail(e) {
    const c = String((e && e.code) || '');
    if (/permission|unauth/.test(c)) { say('denied'); return; }
    const full = /exhausted/.test(c); say(full ? 'quota' : 'wait');
    setTimeout(() => { if (!user) return; if (!stop) listen(); else later(0); }, full ? 600000 : 30000);
  }
  function later(ms) { if (user && ready && !timer) timer = setTimeout(push, ms == null ? 1000 : ms); }
  async function push() {
    clearTimeout(timer); timer = 0; if (!user || !ready || busy || !dirty.size) return;
    busy = true; say(navigator.onLine === false ? 'wait' : 'saving'); const uid = user.uid;
    try {
      const { f, db } = fb, list = Array.from(dirty).slice(0, 400), sent = [], batch = f.writeBatch(db);
      list.forEach(k => {
        const i = k.indexOf('|'), b = k.slice(0, i), id = k.slice(i + 1), r = S.st[b] && S.st[b][id];
        if (!r) { dirty.delete(k); return; }
        sent.push([k, b, id, ver(b, r)]);
        batch.set(f.doc(db, 'users', uid, 'rec', docId(k)), { b, id, t: +r.t || 0, r: JSON.stringify(r), s: f.serverTimestamp() });
      });
      if (sent.length) await batch.commit();
      if (!user || user.uid !== uid) { busy = false; return; }
      sent.forEach(([k, b, id, v]) => { if (ver(b, S.st[b][id]) === v) dirty.delete(k); });
      keep(); busy = false;
      if (dirty.size) later(0); else say('ok');
    } catch (e) { busy = false; keep(); fail(e); }
  }

  /* Link và khóa của script trong Sheet cũng theo tài khoản, để máy mới chỉ cần đăng nhập. Chỉ chủ tài khoản đọc được. */
  const sheetDoc = () => fb.f.doc(fb.db, 'users', user.uid, 'private', 'sheet');
  async function sheetLink() {
    try {
      const d = (await fb.f.getDoc(sheetDoc())).data(), mine = W.bridge();
      if (d && (!mine || mine.url !== d.url || mine.key !== d.key) && !await W.connect(d.url, d.key)) { changes.forEach(g => g()); return; }
      if (mine && (!d || mine.url !== d.url || mine.key !== d.key)) await saveSheet();
    } catch (e) { /* lần mở sau thử lại */ }
  }
  async function saveSheet() { const b = W.bridge(); if (user && b) await fb.f.setDoc(sheetDoc(), { url: b.url, key: b.key }); }

  S.onPut((b, id) => { if (!on() || !mem.uid) return; if (b) mark(b, id); else markAll(); keep(); later(); });
  document.addEventListener('visibilitychange', () => { if (document.hidden && dirty.size) push(); });
  addEventListener('online', () => { if (user) { if (!stop) listen(); else later(0); } });

  /* Trả về '' hoặc mã lỗi. Phải load() xong trước khi bấm, nếu không trình duyệt chặn cửa sổ đăng nhập */
  async function login() {
    try { await load(); await fb.u.signInWithPopup(fb.auth, new fb.u.GoogleAuthProvider()); return ''; }
    catch (e) { return String((e && e.code) || 'net').replace('auth/', ''); }
  }
  async function logout() { if (user && dirty.size && navigator.onLine !== false) await Promise.race([push(), new Promise(r => setTimeout(r, 4000))]); await fb.u.signOut(fb.auth); }

  window.Account = {
    get on() { return on(); }, get user() { return user; }, get status() { return status; }, get waiting() { return dirty.size; },
    load, login, logout, saveSheet, onStatus: g => subs.push(g), onChange: g => changes.push(g), askMerge: g => { confirmMerge = g; },
    /* Mở trang: chỉ tải Firebase khi máy này đã từng đăng nhập */
    start: () => { if (on() && mem.uid) load().catch(() => { say('wait'); }); }
  };
})();
