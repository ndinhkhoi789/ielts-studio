/* Đọc mẫu, ghi âm, chép lời. */
(function () {
  'use strict';
  const S = window.Store, synth = window.speechSynthesis || null;
  let voices = [], run = 0, wait = 0;
  function loadVoices() { voices = synth ? synth.getVoices() || [] : []; Voice.onvoices && Voice.onvoices(); }

  const lang = v => v.lang.toLowerCase().replace('_', '-');
  function pick() {
    const o = S.st.set, ex = o.voice && voices.find(v => v.voiceURI === o.voice);
    if (ex) return ex;
    const m = voices.filter(v => lang(v).startsWith(o.accent.toLowerCase()));
    return m.find(v => /google|natural|enhanced|premium|daniel|samantha|serena|arthur|martha/i.test(v.name)) || m[0] || voices.find(v => /^en/i.test(v.lang)) || null;
  }
  function clearMarks() { document.querySelectorAll('.speaking').forEach(e => e.classList.remove('speaking')); }
  function stop() { run++; clearTimeout(wait); if (synth) synth.cancel(); clearMarks(); Voice.onstate && Voice.onstate(false); }

  function say(text, el, done) {
    const id = run, o = S.st.set, u = new SpeechSynthesisUtterance(text), v = pick();
    if (v) u.voice = v;
    u.lang = v ? v.lang : o.accent; u.rate = o.rate;
    u.onstart = () => {
      if (id !== run) return; clearMarks();
      if (el) { el.classList.add('speaking'); el.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }
    };
    u.onend = () => { if (id === run && done) done(); };
    u.onerror = () => { if (id === run) stop(); };
    say.keep = u; // giữ tham chiếu, Chrome có thể dọn mất và không gọi onend
    synth.speak(u);
  }
  /* items: [{text, el}] */
  function play(items, done, once) {
    stop();
    if (!synth) { Voice.warn && Voice.warn('Trình duyệt này không đọc được giọng mẫu.'); return; }
    const id = run; let i = 0;
    Voice.onstate && Voice.onstate(true);
    (function next() {
      if (id !== run) return;
      if (i >= items.length) {
        if (S.st.set.loop && items.length === 1 && !once) { i = 0; wait = setTimeout(next, Math.max(700, S.st.set.pause)); return; }
        stop(); done && done(); return;
      }
      const it = items[i++];
      say(it.text, it.el, () => { wait = setTimeout(next, i < items.length ? S.st.set.pause : 0); });
    })();
  }

  /* ---------- Kho bản ghi (IndexedDB, chỉ trên máy này) ---------- */
  let dbp = null; const mem = [];
  function idb() {
    if (!dbp) dbp = new Promise(res => {
      try {
        const q = indexedDB.open('ielts_studio_rec', 1);
        q.onupgradeneeded = () => q.result.createObjectStore('rec', { keyPath: 'id' }).createIndex('key', 'key');
        q.onsuccess = () => res(q.result); q.onerror = () => res(null);
      } catch (e) { res(null); }
    });
    return dbp;
  }
  async function tx(mode, fn) {
    const db = await idb(); if (!db) return null;
    return new Promise(res => { const t = db.transaction('rec', mode), r = fn(t.objectStore('rec')); t.oncomplete = () => res(r ? r.result : true); t.onerror = t.onabort = () => res(null); });
  }
  async function takes(key) {
    const a = await tx('readonly', s => s.index('key').getAll(key));
    return (a || mem.filter(r => r.key === key)).sort((x, y) => y.id - x.id);
  }
  async function remove(id) { const i = mem.findIndex(r => r.id === id); if (i >= 0) mem.splice(i, 1); await tx('readwrite', s => s.delete(id)); }
  async function keep(row) {
    if (await tx('readwrite', s => s.put(row)) === null) mem.push(row);
    for (const old of (await takes(row.key)).slice(/^(MT|DR):/.test(row.key) ? 1 : 3)) await remove(old.id); // giữ 3 bản mới nhất mỗi mục, thi thử và 4/3/2 giữ 1
  }

  /* ---------- Đo khoảng ngừng từ tiếng trong bản ghi ----------
     Chia thành khung 20 ms, so độ lớn với tiếng nền và tiếng nói của chính bản ghi đó.
     Trả về null khi tiếng quá nhỏ hoặc nền quá ồn, để không báo số sai. */
  const LONG = 1;
  async function measure(blob) {
    const C = window.OfflineAudioContext || window.webkitOfflineAudioContext; if (!C) return null;
    try {
      const raw = await blob.arrayBuffer(), ctx = new C(1, 1, 16000);
      const a = await new Promise((ok, no) => { const p = ctx.decodeAudioData(raw, ok, no); if (p && p.catch) p.catch(no); });
      return pauses(a.getChannelData(0), a.sampleRate);
    } catch (e) { return null; }
  }
  function pauses(x, rate) {
    const n = Math.round(rate * 0.02), F = Math.floor(x.length / n), db = new Float32Array(F); if (F < 50) return null;
    for (let i = 0; i < F; i++) { let s = 0; for (let j = i * n, z = j + n; j < z; j++) s += x[j] * x[j]; db[i] = Math.max(-80, 10 * Math.log10(s / n + 1e-12)); }
    const o = Float32Array.from(db).sort(), low = o[Math.floor(F * 0.1)], high = o[Math.floor(F * 0.97)];
    if (high - low < 12 || high < -55) return null;
    const cut = Math.max(low + 8, high - 30), seg = [];
    for (let i = 0; i < F;) { if (db[i] <= cut) { i++; continue; } let j = i; while (j < F && db[j] > cut) j++; if (j - i >= 3) seg.push([i, j]); i = j; } // tiếng lách cách dưới 60 ms thì bỏ
    if (!seg.length) return null;
    const r1 = v => Math.round(v * 0.2) / 10, out = [];
    for (let k = 1; k < seg.length; k++) { const g = seg[k][0] - seg[k - 1][1]; if (g * 0.02 >= LONG) out.push([r1(seg[k - 1][1]), r1(g)]); }
    return { lead: r1(seg[0][0]), end: r1(seg[seg.length - 1][1]), pauses: out };
  }

  /* ---------- Ghi âm + chép lời ---------- */
  let held = null; // thi thử mở micro một lần cho cả buổi
  async function hold() { stop(); if (!navigator.mediaDevices || !window.MediaRecorder) throw { name: 'Unsupported' }; if (!held) held = await navigator.mediaDevices.getUserMedia({ audio: true }); }
  function drop() { stopRecord(); if (held) held.getTracks().forEach(t => t.stop()); held = null; }
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  let live = null;
  async function record(key, ui) {
    if (live) return;
    stop();
    if (!navigator.mediaDevices || !window.MediaRecorder) throw { name: 'Unsupported' };
    const me = live = { key, fin: '', mid: '', err: '', on: true };
    try { me.stream = held || await navigator.mediaDevices.getUserMedia({ audio: true }); } catch (e) { live = null; throw e; }
    if (!me.on) { me.stream.getTracks().forEach(t => t.stop()); live = null; return; }
    const mime = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4'].find(m => MediaRecorder.isTypeSupported(m)) || '';
    const rec = me.rec = new MediaRecorder(me.stream, mime ? { mimeType: mime } : undefined), chunks = [];
    me.at = Date.now();
    rec.ondataavailable = e => e.data.size && chunks.push(e.data);
    me.done = new Promise(res => {
      rec.onstop = async () => {
        if (!me.end) me.end = Date.now(); me.on = false;
        if (me.stream !== held) me.stream.getTracks().forEach(t => t.stop()); clearInterval(me.tick);
        const blob = new Blob(chunks, { type: rec.mimeType || 'audio/webm' });
        const [m] = await Promise.all([ui.measure ? measure(blob) : null, new Promise(r => setTimeout(r, me.sr ? 700 : 0))]); // chờ chữ cuối cùng
        const row = { id: Date.now(), key, sec: Math.round((me.end - me.at) / 1000), tx: (me.fin + ' ' + me.mid).trim(), err: me.err, blob }; if (m) row.m = m;
        live = null;
        if (chunks.length) { await keep(row); S.tick(); }
        ui.end(row); res(row);
      };
    });
    if (S.st.set.asr && SR) {
      const sr = me.sr = new SR(); sr.lang = S.st.set.accent; sr.continuous = true; sr.interimResults = true;
      sr.onresult = e => {
        let mid = '';
        for (let i = e.resultIndex; i < e.results.length; i++) { const r = e.results[i]; if (r.isFinal) me.fin += (me.fin ? ' ' : '') + r[0].transcript.trim(); else mid += r[0].transcript; }
        me.mid = mid; ui.text((me.fin + ' ' + mid).trim());
      };
      sr.onerror = e => { if (e.error !== 'no-speech' && e.error !== 'aborted') { me.err = e.error; me.sr = null; } };
      sr.onend = () => { if (me.on && me.sr) try { sr.start(); } catch (e) {} };
      try { sr.start(); } catch (e) { me.err = 'start'; }
    } else me.err = SR ? 'off' : 'unsupported';
    me.tick = setInterval(() => { const s = Math.floor((Date.now() - me.at) / 1000); ui.time(s); if (s >= (ui.max || 180)) stopRecord(); }, 250);
    rec.start(1000); ui.start();
  }
  function stopRecord() {
    if (!live) return; const me = live; if (!me.on) return; me.on = false; me.end = Date.now();
    if (me.sr) try { me.sr.stop(); } catch (e) {}
    if (me.rec && me.rec.state !== 'inactive') me.rec.stop();
  }

  let audio = null, url = '';
  function playBlob(blob, done, from) {
    stop(); if (audio) audio.pause(); if (url) URL.revokeObjectURL(url);
    url = URL.createObjectURL(blob); audio = new Audio(url); audio.onended = () => done && done(); if (from) audio.currentTime = from;
    return audio.play();
  }
  function stopBlob() { if (audio) audio.pause(); }

  function chime() {
    try {
      const c = new (window.AudioContext || window.webkitAudioContext)(), o = c.createOscillator(), g = c.createGain();
      o.frequency.value = 880; g.gain.setValueAtTime(0.12, c.currentTime); g.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + 0.65);
      o.connect(g); g.connect(c.destination); o.start(); o.stop(c.currentTime + 0.65);
    } catch (e) {}
  }

  const Voice = window.Voice = {
    LONG, measure, pauses, hold, drop, play, stop, record, stopRecord, takes, remove, playBlob, stopBlob, chime,
    list: () => voices.filter(v => /^en[-_]/i.test(v.lang)), get live() { return live; }, canTranscribe: !!SR
  };
  if (synth) { loadVoices(); synth.onvoiceschanged = loadVoices; }
})();
