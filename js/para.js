/* Học paraphrase từ bài đã làm: lấy từ tab "Paraphrase" của Sheet, chia theo bài.
   Cặp thường: nhìn cụm trong câu hỏi, nhớ ra cụm trong bài, rồi mới mở đáp án. Cặp có nhãn TRUE, FALSE, NOT GIVEN: chọn Đúng, Sai, Không có.
   Lịch ôn lưu ở st.srs['P:<mã>'], nên cặp quên tự quay lại trang Ôn tập. Cặp đã nhớ tick vào cột Đã nhớ của Sheet. */
(function () {
  'use strict';
  window.Para = function ({ esc, main, redraw, planTxt, toast, drawNav }) {
    const SH = window.Sheet, S = window.Store, st = S.st, GID = 2, KEY = 'ielts_para_live', SET = 10;
    const COLS = { a: /^In the text/i, y: /^Giải thích/i, v: /^Tiếng Việt/i, g: /^Group/i, topic: /^Topic/i, ok: /^Đã nhớ/i }, F = Object.keys(COLS);
    const LAB = { TRUE: 'T', T: 'T', YES: 'T', Y: 'T', FALSE: 'F', NO: 'F', NG: 'N', 'NOT GIVEN': 'N' }, TFN = { T: 'Đúng', F: 'Sai', N: 'Không có' };
    let rows = [], byId = new Map(), at = 0, tried = 0, state = '', q = '', all = false;
    let D = null; // bài đang luyện: { g: nhóm hoặc 'tf', ids, i, open, me, pick, ok }
    function use(list, when) {
      at = when; byId = new Map();
      rows = list.filter(r => r[0] && r[1] && r[4]).map(r => {
        const p = { raw: r[0], src: r[1], q: r[0], a: r[1].replace('(no mention of money) ', ''), y: r[2].replace(/\s*Đoạn [A-H] .*$/, ''), v: r[3], g: r[4], topic: r[5], ok: !!r[6], s: '' };
        const m = /^Q\d+[a-z]?\s*(?:\(([^)]*)\))?\s*:\s*/.exec(p.q); if (m) { p.q = p.q.slice(m[0].length); p.s = LAB[(m[1] || '').trim()] || ''; }
        p.id = 'P:' + SH.hash(p.raw + '|' + p.src); if (!byId.has(p.id)) byId.set(p.id, p); return p;
      });
    }
    const pack = (window.DATA && window.DATA.para) || { at: 0, rows: [] };
    let c = null; try { c = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { /* dùng bản kèm theo */ }
    if (c && c.at >= pack.at) use(c.rows, c.at); else use(pack.rows, pack.at);
    async function load(force) {
      if (state === 'loading' || (!force && Date.now() - Math.max(at, tried) < 600000)) return;
      state = 'loading'; tried = Date.now();
      try {
        const v = await SH.read(GID), H = (v[0] || []).map(t => String(t || '').trim()), col = {}; F.forEach(f => { col[f] = H.findIndex(t => COLS[f].test(t)); });
        if (['a', 'g'].some(f => col[f] < 0)) throw new Error('columns');
        const g = (r, f) => col[f] < 0 || r[col[f]] == null ? '' : String(r[col[f]]).trim();
        const list = v.slice(1).map(r => [String(r[0] || '').trim(), g(r, 'a'), g(r, 'y'), g(r, 'v'), g(r, 'g'), g(r, 'topic'), /^true$/i.test(g(r, 'ok')) ? 1 : 0]).filter(r => r[0] && r[1] && r[4]);
        if (!list.length) throw new Error('empty');
        use(list, Date.now()); state = 'ok'; try { localStorage.setItem(KEY, JSON.stringify({ at, rows: list })); } catch (e) { /* hết chỗ lưu */ }
        if (!D) redraw();
      } catch (e) { state = 'error'; }
    }
    const known = p => { const v = SH.val('para', p.id.slice(2), at); return v === undefined ? p.ok : !!v; };
    const seen = p => S.inSrs(p.id), uniq = () => Array.from(byId.values());
    const of = g => uniq().filter(p => g === 'tf' ? p.s : p.g === g);
    const keep = () => S.put('draft', 'pdeck', D ? { g: D.g, ids: D.ids, i: D.i, ok: D.ok } : { g: '' });
    /* Chưa học trước, rồi cặp đến hạn hoặc chưa nhớ, cuối cùng mới tới cặp đã nhớ */
    function start(g) {
      const now = Date.now(), rank = p => !seen(p) && !known(p) ? 0 : seen(p) && st.srs[p.id].due <= now ? 1 : known(p) ? 3 : 2;
      const a = of(g).map((p, i) => [rank(p), i, p]).sort((x, y) => x[0] - y[0] || x[1] - y[1]).slice(0, g === 'tf' ? 20 : SET).map(x => x[2].id);
      if (!a.length) return; D = { g, ids: a, i: 0, ok: [], open: false, me: '', pick: '' }; keep();
    }
    /* Máy kia đang học tiếp bài này: theo vị trí mới hơn */
    function adopt() {
      const r = st.draft.pdeck; if (!r || r.t === adopt.t) return false; const mine = D && { g: D.g, ids: D.ids, i: D.i, ok: D.ok }; adopt.t = r.t;
      if (!r.g) { if (!D) return false; D = null; return true; }
      if (mine && JSON.stringify(mine) === JSON.stringify({ g: r.g, ids: r.ids, i: r.i, ok: r.ok })) return false;
      D = { g: r.g, ids: r.ids.filter(id => byId.has(id)), i: r.i, ok: r.ok || [], open: false, me: '', pick: '' }; return true;
    }
    adopt.t = (st.draft.pdeck || {}).t; { const r = st.draft.pdeck; if (r && r.g && r.i < r.ids.length) D = { g: r.g, ids: r.ids.filter(id => byId.has(id)), i: r.i, ok: r.ok || [], open: false, me: '', pick: '' }; }
    const name = g => g === 'tf' ? 'Đúng, Sai, Không có' : g;
    function list() {
      const G = new Map(); uniq().forEach(p => { const x = G.get(p.g) || { k: p.g, n: 0, ok: 0, seen: 0 }; x.n++; if (known(p)) x.ok++; if (seen(p)) x.seen++; G.set(p.g, x); });
      const f = q.toLowerCase().trim(), a = Array.from(G.values()).reverse().filter(x => !f || x.k.toLowerCase().includes(f)), show = all || f ? a : a.slice(0, 8);
      return a.length ? `<ul class="gl">${show.map(x => `<li><button type="button" class="gname" data-a="q-go" data-v="${esc(x.k)}"><b>${esc(x.k)}</b><span class="small soft">${x.ok ? `Nhớ ${x.ok} / ${x.n} cặp` : x.seen ? `Đã học ${x.seen} / ${x.n} cặp` : `${x.n} cặp, chưa học`}</span></button></li>`).join('')}</ul>${show.length < a.length ? `<button type="button" class="btn quiet" data-a="q-all">Xem cả ${a.length} bài</button>` : ''}` : '<p class="soft">Không có bài nào khớp.</p>';
    }
    /* Phần thân của trang Từ vựng khi chọn Paraphrase */
    function home() {
      const tf = of('tf'), u = uniq(), ok = u.filter(known).length;
      return `<div class="vstart"><section><div class="sugs"><button type="button" class="sug" data-a="q-go" data-v="tf"><small>Dạng bạn sai nhiều trong Reading</small><b>Đúng, Sai hay Không có?</b><span>${tf.length} câu lấy từ bài đã làm</span></button></div>
        <div class="meter" style="margin-top:20px"><span>Cặp đã nhớ</span><b>${ok} / ${u.length}</b><div class="bar"><i class="g" style="width:${ok / (u.length || 1) * 100}%"></i></div></div></section>
        <section><h2>Chọn bài đã làm</h2><p class="small soft">Nhìn cụm trong câu hỏi, nhớ ra cụm trong bài, rồi mới mở đáp án. Mỗi lần ${SET} cặp.</p><input type="search" id="pq" placeholder="Tìm bài" aria-label="Tìm bài" value="${esc(q)}"><div id="plist">${list()}</div></section></div>`;
    }
    const face = (p, shown, me) => `<div class="pair"><p><span class="small soft">${p.s ? 'Câu hỏi nói' : 'Trong câu hỏi'}</span><b lang="en">${esc(p.q)}</b></p>${p.v && (!p.s || D.pick) ? `<p class="soft">${esc(p.v)}</p>` : ''}${shown ? `<hr><div class="reveal"><p><span class="small soft">${p.s ? 'Bài đọc viết' : 'Trong bài là'}</span><b class="${p.s ? '' : 'yes'}" lang="en">${esc(p.a)}</b></p>${me ? `<p class="small">Bạn nhớ là: <span lang="en">${esc(me)}</span></p>` : ''}</div>` : ''}</div>`;
    function play() {
      const p = byId.get(D.ids[D.i]);
      if (!p) {
        const ok = D.ok.length, bad = D.ids.filter(id => !D.ok.includes(id)).map(id => byId.get(id)).filter(Boolean);
        main.innerHTML = `<div class="view wide wrap stack"><h1 tabindex="-1">${D.g === 'tf' ? 'Đúng' : 'Nhớ'} ${ok} / ${D.ids.length} ${D.g === 'tf' ? 'câu' : 'cặp'}</h1><p class="soft">${bad.length ? 'Các cặp chưa nhớ đã vào phần Ôn tập.' : 'Bạn nhớ hết bộ này.'}</p>
          <div class="row"><button type="button" class="btn main" data-a="q-go" data-v="${esc(D.g)}">Học bộ tiếp</button><button type="button" class="btn quiet" data-a="q-exit">Chọn bài khác</button></div>
          ${bad.length ? `<ul class="tlist">${bad.map(x => `<li><b lang="en">${esc(x.q)}</b><span class="yes" lang="en">${esc(x.a)}</span>${x.y ? `<span class="small">${esc(x.y)}</span>` : ''}</li>`).join('')}</ul>` : ''}</div>`;
        return;
      }
      const s = st.srs[p.id];
      main.innerHTML = `<div class="view wide wrap vv"><div class="vbar"><button type="button" class="btn quiet" data-a="q-exit">← Thoát</button><h1 class="vname">${esc(name(D.g))}</h1><span class="small soft">${D.i + 1} / ${D.ids.length}</span></div><div class="bar"><i style="width:${D.i / D.ids.length * 100}%"></i></div>
        ${p.s ? `${face(p, true)}<p><b>Câu hỏi so với bài thì sao?</b></p><div class="g3">${['T', 'F', 'N'].map(k => D.pick ? `<button type="button" class="btn ${k === p.s ? 'good' : k === D.pick ? 'wrong' : ''}" disabled>${TFN[k]}${k === p.s ? ' ✓' : k === D.pick ? ' ✗' : ''}</button>` : `<button type="button" class="btn" data-a="q-tf" data-v="${k}">${TFN[k]}</button>`).join('')}</div>
          ${D.pick ? `<div class="reveal stack"><p><b class="${D.pick === p.s ? 'yes' : 'verdict'}">${D.pick === p.s ? 'Đúng rồi.' : 'Chưa đúng.'}</b> ${esc(p.y)}</p><div><button type="button" class="btn main" data-a="q-next">Câu tiếp</button></div></div>` : ''}`
          : `${face(p, D.open, D.me)}${D.open ? `${p.y ? `<p class="reveal">${esc(p.y)}</p>` : ''}<div class="g3 grade3">${['Quên', 'Gần đúng', 'Nhớ'].map((t, g) => `<button type="button" class="btn" data-a="q-rate" data-v="${g}">${t}<small>${planTxt(S.plan(s, g))}</small></button>`).join('')}</div>`
            : `<form class="stack" data-para><label class="f">Trong bài, người ta viết thế nào?<input type="text" id="pme" lang="en" autocapitalize="off" autocomplete="off" spellcheck="false" placeholder="Gõ hoặc nói thầm cụm bạn nhớ" value="${esc(D.me)}"></label><div><button class="btn main">Xem đáp án</button></div></form>`}`}</div>`;
      const f = document.getElementById('pme') || main.querySelector('[data-a=q-next]') || main.querySelector('[data-a=q-rate][data-v="2"]'); if (f) f.focus({ preventScroll: true });
      const m = document.getElementById('pme'); if (m) m.oninput = () => { D.me = m.value; };
    }
    /* g = -1: thẻ đã được chấm ở trang Ôn tập, chỉ cần tick vào Sheet */
    function grade(id, g) { if (g >= 0) { S.rate(id, g); S.tick(); } if (g >= 2 || g < 0) { const p = byId.get(id); if (p && !known(p)) SH.put('para', id.slice(2), 1, { q: p.raw, a: p.src }); } drawNav(); }
    function step() { D.i++; D.open = false; D.me = ''; D.pick = ''; keep(); redraw(); scrollTo(0, 0); }
    const A = {
      'q-go': b => { start(b.dataset.v); redraw(); scrollTo(0, 0); },
      'q-exit': () => { D = null; keep(); redraw(); scrollTo(0, 0); },
      'q-all': () => { all = true; document.getElementById('plist').innerHTML = list(); },
      'q-rate': b => { const g = +b.dataset.v, id = D.ids[D.i]; grade(id, g); if (g === 2) D.ok.push(id); step(); },
      'q-tf': b => { const id = D.ids[D.i], p = byId.get(id); D.pick = b.dataset.v; if (D.pick === p.s) D.ok.push(id); grade(id, D.pick === p.s ? 2 : 0); play(); },
      'q-next': step
    };
    document.addEventListener('submit', e => { if (e.target.matches('[data-para]')) { e.preventDefault(); D.open = true; play(); } });
    document.addEventListener('input', e => { if (e.target.id === 'pq') { q = e.target.value; document.getElementById('plist').innerHTML = list(); } });
    return { load, home, play, A, adopt, known: () => { const u = uniq(); return { ok: u.filter(known).length, n: u.length }; }, grade, get on() { return !!D; }, get busy() { return !!D && (D.open || !!D.me || !!D.pick); }, at: () => D && { i: D.i, n: D.ids.length, name: name(D.g) },
      card: id => { const p = byId.get(id); return p ? { kind: 'flip', label: 'Paraphrase', front: p.q + (p.v ? '\n' + p.v : ''), back: p.a, vi: (p.s ? `Câu hỏi so với bài: ${TFN[p.s]}. ` : '') + p.y, src: p.g, href: '#paraphrase', say: 1 } : null; } };
  };
})();
