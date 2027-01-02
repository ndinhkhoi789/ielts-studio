/* Sổ lỗi: lấy các dòng chưa sửa từ tab "Error Log" của Sheet, che đáp án, tự viết lại rồi mới mở.
   Chỉ ghi vào một chỗ: ô Fixed? của đúng dòng vừa sửa được. */
(function () {
  'use strict';
  window.Errs = function ({ esc, main, redraw }) {
    const SH = window.Sheet, S = window.Store, GID = 6, KEY = 'ielts_errors_live';
    const COLS = { skill: /^Skill/i, type: /^Type/i, cause: /^Cause/i, test: /^Test/i, q: /^Q$/i, wrong: /^You wrote/i, right: /^Correct/i, rule: /^Rule/i, fixed: /^Fixed/i }, F = Object.keys(COLS);
    let rows = [], state = '', at = 0, tried = 0, skill = 'Writing', i = 0, open = false, text = '', done = 0;
    try { const c = JSON.parse(localStorage.getItem(KEY) || 'null'); if (c) { rows = c.rows; at = c.at; } } catch (e) { /* lấy lại từ Sheet */ }
    const id = r => SH.hash(r.wrong + '|' + r.right);
    const fixed = r => { const v = SH.val('fix', id(r), at); return v === undefined ? r.fixed : !!v; };
    async function read() {
      const v = await SH.read(GID), H = (v[0] || []).map(t => String(t || '').trim()), col = {};
      F.forEach(f => { col[f] = H.findIndex(t => COLS[f].test(t)); }); if (['skill', 'wrong', 'right', 'fixed'].some(f => col[f] < 0)) throw new Error('columns');
      rows = v.slice(1).map(r => { const o = {}; F.forEach(f => { o[f] = col[f] < 0 || r[col[f]] == null ? '' : String(r[col[f]]).trim(); }); o.fixed = /^true$/i.test(o.fixed); return o; }).filter(o => o.skill);
      at = Date.now(); try { localStorage.setItem(KEY, JSON.stringify({ rows, at })); } catch (e) { /* hết chỗ lưu */ }
    }
    async function load(force) {
      if (state === 'loading' || (!force && Date.now() - Math.max(at, tried) < 600000)) return;
      state = 'loading'; tried = Date.now(); if (force) redraw();
      const cur = list()[i], was = cur && id(cur);
      try { await read(); state = 'ok'; const j = list().findIndex(r => id(r) === was); if (j >= 0) i = j; else if (!text) i = 0; } catch (e) { state = e.message === 'columns' ? 'columns' : 'error'; }
      if (!text && !open) redraw(); else note();
    }
    const list = () => rows.filter(r => r.skill === skill && r.wrong && r.right && !fixed(r));
    const left = s => rows.filter(r => r.skill === s && r.wrong && r.right && !fixed(r)).length;
    const say = () => { const n = SH.count('fix'); return (state === 'loading' ? 'Đang đọc Error Log…' : state === 'columns' ? 'Tab Error Log đã đổi tên cột nên chưa đọc được.' : state === 'error' ? 'Chưa đọc được Sheet.' + (rows.length ? ' Đang dùng bản đọc lần trước.' : '') : at ? `Lấy từ tab Error Log lúc ${new Date(at).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })}.` : '') + (n ? ` ${n} dấu Fixed? đang chờ ghi sang Sheet.` : ''); };
    function note() { const e = document.getElementById('enote'); if (e) e.textContent = say(); }
    function view() {
      const sk = ['Writing', 'Speaking', 'Listening', 'Reading'].filter(s => rows.some(r => r.skill === s)), a = list(), r = a[i = Math.min(i, Math.max(0, a.length - 1))], w = skill === 'Writing' || skill === 'Speaking';
      main.innerHTML = `<div class="view wrap stack"><div class="row end"><h1>Sổ lỗi</h1><a class="btn quiet" href="#review">Về Ôn tập</a></div>
        ${sk.length ? `<div class="seg" role="group" aria-label="Kỹ năng">${sk.map(s => `<button type="button" data-a="e-skill" data-v="${s}" aria-pressed="${s === skill}">${s} ${left(s)}</button>`).join('')}</div>` : ''}
        ${r ? `<div class="task"><div class="hd"><b>Lỗi ${i + 1} / ${a.length}${done ? `, vừa sửa xong ${done}` : ''}</b><span>${esc([r.type, r.test, r.q && 'câu ' + r.q].filter(Boolean).join(' · '))}</span></div>
          <div><p class="soft">Lần trước bạn viết</p><p class="vi" lang="en">${esc(r.wrong)}</p></div>
          ${open ? `<div class="stack reveal">${text ? `<div><p class="soft">Lần này bạn viết</p><p lang="en">${esc(text)}</p></div>` : ''}<div><p class="soft">Đáp án</p><p class="vi yes" lang="en">${esc(r.right)}</p></div>${r.rule ? `<p>${esc(r.rule)}</p>` : ''}
            <div class="row"><button type="button" class="btn main" data-a="e-ok">Sửa được rồi</button><button type="button" class="btn" data-a="e-again">Chưa, để lại sau</button></div><p class="small soft">“Sửa được rồi” sẽ tick ô Fixed? của dòng này trong Sheet.</p></div>`
            : `<div class="stack"><textarea class="lines" id="etext" rows="3" lang="en" autocapitalize="off" autocomplete="off" spellcheck="false" aria-label="Viết lại cho đúng" placeholder="${w ? 'Viết lại cho đúng' : 'Đáp án đúng là gì, vì sao?'}">${esc(text)}</textarea><div class="row"><button type="button" class="btn main" data-a="e-open">Mở đáp án</button><button type="button" class="btn quiet" data-a="e-again">Bỏ qua</button></div></div>`}</div>`
          : `<p class="cue">${rows.length ? `Không còn lỗi ${esc(skill)} nào chưa sửa.` : state === 'loading' ? 'Đang đọc Error Log…' : 'Chưa đọc được tab Error Log. Hãy kiểm tra mạng rồi bấm Đọc lại Sheet.'}</p>`}
        <div class="row end"><p class="small soft" id="enote" role="status">${esc(say())}</p><button type="button" class="btn quiet" data-a="e-sync">Đọc lại Sheet</button></div></div>`;
      const t = document.getElementById('etext'); if (t) t.oninput = () => { text = t.value; };
    }
    const next = d => { const n = list().length; i = n ? (i + d) % n : 0; open = false; text = ''; redraw(); const t = document.getElementById('etext'); if (t) t.focus({ preventScroll: true }); };
    const A = {
      'e-skill': b => { skill = b.dataset.v; i = 0; done = 0; open = false; text = ''; redraw(); },
      'e-open': () => { open = true; redraw(); const b = main.querySelector('[data-a=e-ok]'); if (b) b.focus({ preventScroll: true }); },
      'e-ok': () => { const r = list()[i]; if (!r) return; done++; SH.put('fix', id(r), 1, { w: r.wrong, c: r.right, q: r.q, t: r.test }); S.tick(); next(0); },
      'e-again': () => next(1), 'e-sync': () => load(true)
    };
    SH.on(note);
    /* Số lỗi theo nguyên nhân, cho trang Dashboard */
    const causes = s => { const m = new Map(); rows.forEach(r => { if (r.skill === s && r.cause) { const x = m.get(r.cause) || { k: r.cause, n: 0 }; x.n++; m.set(r.cause, x); } }); return Array.from(m.values()).sort((a, b) => b.n - a.n); };
    const count = s => { const a = rows.filter(r => r.skill === s && r.wrong && r.right); return { n: a.length, ok: a.filter(fixed).length }; };
    return { view, load, A, causes, count, left: () => left('Writing'), has: () => rows.length > 0, get busy() { return !!text || open; } };
  };
})();
