/* Thi thử Speaking (Part 1, 2, 3 có tính giờ) và luyện 4/3/2.
   Khoảng ngừng đo từ tiếng trong bản ghi (voice.js), tốc độ tính từ bản chép lời. */
(function () {
  'use strict';
  window.Oral = function ({ $, $$, esc, mmss, main, toast, runAI, feedback, cutTitle, did: counted }) {
    const S = window.Store, V = window.Voice, SP = window.DATA.speaking, st = S.st;
    /* Giây. Part 1 và Part 3 tối đa 5 phút mỗi phần, Part 2 chuẩn bị 1 phút và nói tối đa 2 phút */
    const T = window.Oral.T = { part: 300, a1: 60, a3: 90, prep: 60, a2: 120, drill: [240, 180, 120] };
    const LONG = V.LONG, dec = n => (Math.round(n * 10) / 10).toFixed(1).replace('.', ',');
    const wait = ms => new Promise(r => setTimeout(r, ms));
    let run = 0, on = false, press = null, tick = 0, lock = null, box = null;

    /* ---------- Số đo ---------- */
    const span = a => a.m ? Math.max(0, a.m.end - a.m.lead) : a.sec;
    function stats(list) {
      const w = list.filter(a => a.tx && span(a) > 0), p = list.filter(a => a.m), tw = w.reduce((s, a) => s + span(a), 0), tp = p.reduce((s, a) => s + span(a), 0);
      const n = p.reduce((s, a) => s + a.m.pauses.length, 0);
      return { sec: list.reduce((s, a) => s + (a.m ? span(a) : a.tx ? a.sec : 0), 0), wpm: tw >= 8 ? Math.round(w.reduce((s, a) => s + S.words(a.tx), 0) / tw * 60) : null, n: p.length ? n : null, per: tp >= 20 ? n / tp * 60 : null, max: Math.max(0, ...p.flatMap(a => a.m.pauses.map(x => x[1]))) };
    }
    const cell = (v, f) => v == null ? '<span class="soft">chưa đo được</span>' : f ? f(v) : v;
    const sRow = (name, s) => `<tr><th scope="row">${name}</th><td>${mmss(s.sec)}</td><td>${cell(s.wpm)}</td><td>${cell(s.n)}</td><td>${s.per == null ? '–' : dec(s.per)}</td></tr>`;
    const table = (first, body) => `<div class="tblw"><table class="otbl"><thead><tr><th>${first}</th><th>Thời gian nói</th><th>Chữ mỗi phút</th><th>Ngừng dài</th><th>Ngừng dài mỗi phút</th></tr></thead><tbody>${body}</tbody></table></div>`;
    const NOTE = `<details><summary>Các số này đo thế nào</summary><div class="stack"><p>Tốc độ là số chữ máy chép được chia cho thời gian từ lúc bạn mở lời đến lúc nói xong, gồm cả chỗ ngừng. Máy chép sót chữ thì tốc độ sẽ thấp hơn thực tế.</p><p>Ngừng dài là chỗ im từ ${LONG} giây trở lên giữa câu trả lời. Mốc này do web đặt, không phải quy định của IELTS.</p><p>IELTS không công bố tốc độ nói chuẩn. Hãy so với lần trước của chính bạn, đừng cố nói thật nhanh.</p></div></details>`;
    const slim = (row, x) => Object.assign({ tx: row.tx, sec: row.sec, err: row.err, m: row.m || null, rec: row.id }, x);
    const WHY = { unsupported: 'Trình duyệt này không chép lời được, nên chưa tính được tốc độ. Hãy dùng Chrome hoặc Edge.', network: 'Chép lời cần có mạng, nên câu này chưa có chữ.', off: 'Chép lời đang tắt trong Cài đặt.' };
    function answer(a, key) {
      const play = (at, t, c) => `<button type="button" class="${c}" data-a="o-play" data-key="${key}" data-rec="${a.rec}" data-at="${at}">${t}</button>`;
      const p = a.m ? a.m.pauses : [];
      return `<p>${a.tx ? `“${esc(a.tx)}”` : `<span class="soft">${WHY[a.err] || 'Máy không nghe ra chữ nào.'}</span>`}</p>
        <div class="row">${play(0, 'Nghe lại', 'btn quiet')}<span class="small soft">Dài ${mmss(a.sec)}${a.m ? `, mở lời sau ${dec(a.m.lead)} giây` : ''}</span></div>
        ${p.length ? `<div class="chips">${p.map(([at, len]) => play(Math.max(0, at - 2), `${mmss(at)} ngừng ${dec(len)} giây`, 'chip')).join('')}</div>` : a.m ? '<p class="small soft">Không có chỗ ngừng dài.</p>' : '<p class="small soft">Chưa đo được chỗ ngừng, vì tiếng quá nhỏ hoặc xung quanh quá ồn.</p>'}`;
    }

    /* ---------- Màn hình đang thi ---------- */
    function screen(name, body, btn) {
      main.innerHTML = `<div class="oral"><header class="rbar"><b class="rname">${name}</b><span class="clock" id="oclock"></span><div class="row"><button class="btn quiet" type="button" data-a="o-quit">Thoát</button></div></header>
        <div class="obody stack"><p class="ostate" id="ostate" role="status"></p>${body}<div class="row"><button class="btn main" type="button" id="omain" data-a="o-main">${btn}</button><span id="oextra" class="row"></span></div></div></div>`;
      document.body.classList.add('inroom'); scrollTo(0, 0); $('#omain').focus({ preventScroll: true });
    }
    const state = (t, live) => { const s = $('#ostate'); if (s) { s.textContent = t; s.classList.toggle('live', !!live); } };
    const label = (t, off) => { const b = $('#omain'); if (b) { b.textContent = t; b.disabled = !!off; } };
    const clock = s => { const c = $('#oclock'); if (c) c.textContent = mmss(s); };
    function countdown(sec) { clearInterval(tick); const end = Date.now() + sec * 1000, f = () => clock(Math.max(0, Math.ceil((end - Date.now()) / 1000))); f(); tick = setInterval(f, 200); return () => (end - Date.now()) / 1000; }
    const pressed = () => new Promise(r => { press = r; });

    async function begin() {
      const my = ++run; on = true;
      try { await V.hold(); } catch (e) {
        if (my === run) on = false;
        toast(e.name === 'NotFoundError' ? 'Không tìm thấy micro.' : e.name === 'Unsupported' ? 'Trình duyệt này không ghi âm được.' : 'Chưa dùng được micro. Hãy cho phép micro rồi bấm lại.'); return 0;
      }
      if (my !== run) { V.drop(); return 0; }
      // giữ màn hình điện thoại sáng trong lúc thi
      if (navigator.wakeLock) navigator.wakeLock.request('screen').then(l => { if (on && my === run) lock = l; else l.release(); }, () => {});
      return my;
    }
    function finish() { on = false; press = null; clearInterval(tick); V.drop(); if (lock) { lock.release().catch(() => {}); lock = null; } document.body.classList.remove('inroom'); }
    function abort() { if (!on) return; run++; finish(); }

    /* Đọc câu hỏi. Máy không có giọng đọc thì hiện chữ; giọng đọc bị kẹt thì tự đi tiếp */
    function ask(q) {
      return new Promise(done => {
        if (!V.list().length) { show(); const t = setTimeout(done, 1500 + q.length * 60); press = () => { clearTimeout(t); done(); }; return; }
        const t = setTimeout(() => { V.stop(); show(); done(); }, 5000 + q.length * 120 / (st.set.rate || 1));
        press = () => { clearTimeout(t); V.stop(); done(); };
        V.play([{ text: q }], () => { clearTimeout(t); done(); }, true);
      });
    }
    function show() { const q = $('#oq'); if (q) { q.hidden = false; const b = $('[data-a=o-show]'); if (b) b.remove(); } }
    /* Ghi một câu trả lời, trả về bản ghi đã đo */
    function listen(key, max) {
      return new Promise((ok, no) => {
        press = () => { label('Đang lưu…', true); V.stopRecord(); };
        V.record(key, { max, measure: true, start() {}, text() {}, time() {}, end: ok }).catch(no);
      });
    }

    /* ---------- Thi thử ---------- */
    const FIRST = /^(work or studies|home & accommodation|hometown|the area you live in)$/i;
    const mix = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
    function paper(fc) {
      const head = mix(SP.part1.filter(t => FIRST.test(t.title)))[0], rest = mix(SP.part1.filter(t => !FIRST.test(t.title) && (!fc || t.fc))).slice(0, 2);
      const cue = mix(SP.part23.filter(t => t.part3.length >= 4 && (!fc || t.fc)))[0];
      const qs = [head, ...rest].flatMap(t => t.questions.slice(0, 3).map(q => ({ p: 1, topic: t.title, q: q.q })));
      qs.push({ p: 2, topic: cutTitle(cue.title), q: cueOf(cue).join('\n'), cue: cueOf(cue) });
      cue.part3.forEach(q => qs.push({ p: 3, topic: cutTitle(cue.title), q: q.q }));
      return { id: cue.id, title: cutTitle(cue.title), qs };
    }
    const cueOf = t => {
      if (/^describe/i.test(t.cueCard[0])) return t.cueCard;
      let h = t.title.replace(/\s*\(PDF[^)]*\)/i, ''); if (h === h.toUpperCase()) h = h[0] + h.slice(1).toLowerCase();
      return [h, ...t.cueCard.join(' ').split(/\s*[;•]\s*/).filter(Boolean).map(x => '• ' + x)];
    };
    const cueHtml = c => `<div class="cue" lang="en">${c.map((x, k) => `<p${k ? '' : ' class="quest"'}>${esc(x)}</p>`).join('')}</div>`;
    const MT = i => 'MT:' + i;
    async function mock() {
      const my = await begin(); if (!my) return;
      const P = paper(st.set.mockFc !== 0), got = []; let part = 0, left = null;
      try {
        for (let i = 0; i < P.qs.length; i++) {
          const q = P.qs[i];
          if (q.p !== part) { part = q.p; left = null; clearInterval(tick); }
          if (q.p === 2) {
            screen('Part 2', cueHtml(q.cue) + '<label class="f">Ghi chú của bạn<textarea class="lines" id="onote" rows="4" placeholder="Chỉ ghi từ khóa"></textarea></label>', 'Nói luôn');
            state('Bạn có 1 phút để chuẩn bị.'); countdown(T.prep); $('#onote').focus({ preventScroll: true });
            const p = pressed(), t = setTimeout(() => press && press(), T.prep * 1000); await p; clearTimeout(t); if (my !== run) return;
            V.chime(); label('Xong Part 2', true); await wait(750); if (my !== run) return;
            label('Xong Part 2'); state('Đang ghi âm. Hãy nói từ 1 đến 2 phút.', true); countdown(T.a2);
            const r = await listen(MT(i), T.a2); if (my !== run) return;
            if (r.sec >= T.a2) V.chime(); got.push(slim(r, { p: 2, topic: q.topic, q: q.q, key: MT(i) })); continue;
          }
          if (left && left() <= 0) continue; // hết giờ của phần này
          const no = P.qs.slice(0, i + 1).filter(x => x.p === q.p).length;
          screen(`Part ${q.p}`, `<p class="soft">Câu ${no}. Chủ đề: ${esc(q.topic)}</p><p class="quest oq" id="oq" lang="en" hidden>${esc(q.q)}</p>`, 'Trả lời luôn');
          $('#oextra').innerHTML = '<button class="btn quiet" type="button" data-a="o-show">Hiện câu hỏi</button><button class="btn quiet" type="button" data-a="o-redo">Nghe lại câu hỏi</button>';
          if (!left) left = countdown(T.part);
          let r; do {
            redo = false; state('Giám khảo đang hỏi…'); label('Trả lời luôn');
            await ask(q.q); if (my !== run) return; if (redo) continue;
            state('Đang ghi âm. Mời bạn trả lời.', true); label('Xong, câu tiếp theo');
            r = await listen(MT(i), q.p === 1 ? T.a1 : T.a3); if (my !== run) return;
          } while (redo);
          got.push(slim(r, { p: q.p, topic: q.topic, q: q.q, key: MT(i) }));
          if (got.length === 1 && !r.m && !r.tx) toast('Chưa nghe rõ tiếng của bạn. Hãy kiểm tra micro.');
        }
      } catch (e) { if (my === run) { finish(); home(); toast('Micro bị ngắt giữa chừng. Bạn hãy thi lại nhé.'); } return; }
      finish();
      const old = st.draft.mock || {}, s = stats(got);
      S.put('draft', 'mock', { at: Date.now(), title: P.title, id: P.id, ans: got, hist: [{ at: Date.now(), title: P.title, wpm: s.wpm, n: s.n, per: s.per, sec: s.sec }, ...(old.hist || [])].slice(0, 10) });
      home(); scrollTo(0, 0);
    }
    let redo = false;
    const day = t => { const d = new Date(t); return `${d.getDate()}/${d.getMonth() + 1}`; };
    function home() {
      delete main.dataset.kind; document.body.classList.remove('inroom');
      const d = st.draft.mock || {}, ans = d.ans || [], fc = st.set.mockFc !== 0, two = ans.find(a => a.p === 2), sTwo = two && stats([two]).sec;
      const start = `<div class="seg oseg" role="group" aria-label="Nguồn đề">${[[1, 'Đề dự đoán'], [0, 'Tất cả đề']].map(([v, t]) => `<button type="button" data-a="o-src" data-v="${v}" aria-pressed="${fc === !!v}">${t}</button>`).join('')}</div>
        <div class="row"><button class="btn ${ans.length ? 'pencil' : 'main'}" type="button" data-a="o-start">${ans.length ? 'Thi lần nữa' : 'Bắt đầu thi thử'}</button><a class="btn quiet" href="#drill">Luyện nói 4/3/2</a></div>`;
      const how = `<ul class="olist"><li><b>Part 1:</b> tối đa 5 phút, 3 chủ đề. Mỗi câu nói tối đa 1 phút.</li><li><b>Part 2:</b> chuẩn bị 1 phút, nói tối đa 2 phút.</li><li><b>Part 3:</b> tối đa 5 phút, cùng chủ đề với Part 2.</li></ul><p class="soft">Máy đọc câu hỏi rồi tự ghi âm. Nói xong thì bấm “Xong, câu tiếp theo”. Hãy ngồi chỗ yên tĩnh để số đo đúng hơn. Bản ghi lần thi trước sẽ được thay bằng bản mới.</p>`;
      const rows = [1, 2, 3].map(p => [p, ans.filter(a => a.p === p)]).filter(x => x[1].length);
      main.innerHTML = `<div class="view wide wrap stack"><p><a href="#speaking">‹ Speaking</a></p>` + (ans.length ? `
        <div><h1>Kết quả thi thử</h1><p class="soft">Ngày ${day(d.at)}. Chủ đề Part 2: ${esc(d.title)}</p></div>
        ${table('Phần', rows.map(([p, a]) => sRow('Part&nbsp;' + p, stats(a))).join('') + sRow('Cả&nbsp;bài', stats(ans)))}
        ${two && two.m && sTwo < 60 ? `<p class="warn">Part 2 bạn nói ${mmss(sTwo)}. Đề yêu cầu nói từ 1 đến 2 phút, lần sau hãy thêm chi tiết hoặc một ví dụ.</p>` : ''}${NOTE}
        <div class="stack"><button class="btn main" type="button" data-a="o-ai">${d.fb ? 'Nhờ AI chấm lại cả bài' : 'Nhờ AI chấm cả bài'}</button><div class="fb" id="ofb" data-key="mock">${d.fb ? feedback(d.fb) : ''}</div></div>
        <section class="stack"><h2>Từng câu trả lời</h2><p class="small soft">Bấm vào chỗ ngừng để nghe lại từ 2 giây trước đó.</p>${rows.map(([p, a]) => `<details${p === 2 ? ' open' : ''}><summary>Part ${p}, ${a.length} câu</summary><div>${a.map(x => `<section class="oans"><p class="quest" lang="en">${esc(x.q).replace(/\n/g, '<br>')}</p>${answer(x, x.key)}</section>`).join('')}</div></details>`).join('')}</section>
        ${(d.hist || []).length > 1 ? `<section class="stack"><h2>Các lần thi thử</h2>${table('Ngày', d.hist.map(h => sRow(`${day(h.at)} <span class="small soft">${esc(h.title)}</span>`, h)).join(''))}</section>` : ''}
        <section class="stack"><h2>Thi lần nữa</h2>${start}<details><summary>Cách thi</summary><div class="stack">${how}</div></details></section>`
        : `<h1>Thi thử Speaking</h1>${how}${start}`) + '</div>';
    }
    function gradeAll() {
      const d = st.draft.mock, s = stats(d.ans), num = x => x == null ? 'not measured' : x;
      const question = 'This is ONE full mock test (Parts 1, 2 and 3). Give one set of bands for the whole test, not one per answer. The number before each answer matches the question number.\n' + d.ans.map((a, i) => `${i + 1}) [Part ${a.p}] ${a.q}`).join('\n') +
        `\n\nMEASURED FROM THE RECORDING (approximate; use only for fluency): ${num(s.wpm)} words per minute including pauses; ${num(s.n)} pauses of ${LONG} second or longer inside answers; Part 2 lasted ${Math.round(stats(d.ans.filter(a => a.p === 2)).sec)} seconds.`;
      runAI('SP', { question, answer: d.ans.map((a, i) => `${i + 1})${a.tx || '(no-transcript)'}`).join('\n') }, 'mock', $('#ofb'));
    }

    /* ---------- 4/3/2: cùng một bài, ba lượt, mỗi lượt ngắn hơn ---------- */
    const NAME = ['4 phút', '3 phút', '2 phút'], DK = id => 'drill:' + id;
    const rand = () => mix(SP.part23.filter(t => t.fc))[0].id;
    let did = '';
    function drill(id) {
      delete main.dataset.kind; document.body.classList.remove('inroom'); did = id;
      const t = SP.part23.find(x => x.id === id), d = st.draft[DK(id)] || {}, r = d.r || [], n = r.length;
      let sum = '';
      if (n === 3) {
        const a = stats([r[0]]), b = stats([r[2]]), out = [];
        if (a.wpm != null && b.wpm != null) out.push(b.wpm === a.wpm ? 'Tốc độ lượt 3 bằng lượt 1.' : `So với lượt 1, lượt 3 ${b.wpm > a.wpm ? 'nhanh' : 'chậm'} hơn ${Math.abs(b.wpm - a.wpm)} chữ mỗi phút.`);
        if (a.per != null && b.per != null) { const x = Math.round((b.per - a.per) * 10) / 10; out.push(x ? `Ngừng dài ${x < 0 ? 'ít' : 'nhiều'} hơn ${dec(Math.abs(x))} lần mỗi phút.` : 'Số lần ngừng dài mỗi phút không đổi.'); }
        sum = out.length ? `<p class="osum">${out.join(' ')}</p>` : '';
      }
      main.innerHTML = `<div class="view wide wrap stack"><p><a href="#speaking-2-${id}">‹ Về bài này</a></p><div><h1>Luyện nói 4/3/2</h1><p class="soft">Nói cùng một bài ba lượt: 4 phút, 3 phút, rồi 2 phút. Giữ nguyên ý, mỗi lượt nói gọn và trôi hơn. Hết ý sớm thì bấm dừng.</p></div>
        ${cueHtml(cueOf(t))}<div class="row"><a class="btn quiet" href="#drill">Đổi đề khác</a></div>
        ${n ? '' : `<label class="f">Ghi ý trước lượt 1<textarea class="lines" id="dplan" rows="4" placeholder="Chỉ ghi từ khóa">${esc(d.plan || '')}</textarea></label>`}
        <div class="row">${n < 3 ? `<button class="btn main" type="button" data-a="o-round">Bắt đầu lượt ${n + 1}, ${NAME[n]}</button>` : ''}${n ? `<button class="btn quiet" type="button" data-a="o-again">Làm lại từ lượt 1</button>` : ''}</div>
        ${n ? `<section class="stack"><h2>Kết quả</h2>${sum}${table('Lượt', r.map((a, i) => sRow(`Lượt&nbsp;${i + 1}<br><span class="small soft">${NAME[i]}</span>`, stats([a]))).join(''))}${NOTE}${r.map((a, i) => `<details><summary>Lượt ${i + 1}</summary><div class="oans">${answer(a, `DR:${id}:${i}`)}</div></details>`).join('')}</section>` : ''}</div>`;
      const p = $('#dplan'); if (p) p.oninput = () => { clearTimeout(box); box = setTimeout(() => keepPlan(id, p.value), 600); }; if (p) p.onblur = () => { clearTimeout(box); keepPlan(id, p.value); };
    }
    const keepPlan = (id, plan) => { const d = st.draft[DK(id)] || {}; if ((d.plan || '') !== plan) S.put('draft', DK(id), Object.assign({}, d, { plan })); };
    async function round() {
      const id = did, t = SP.part23.find(x => x.id === id), p = $('#dplan'); if (p) { clearTimeout(box); keepPlan(id, p.value); }
      const my = await begin(); if (!my) return;
      const d = st.draft[DK(id)] || {}, i = (d.r || []).length, max = T.drill[i];
      try {
        screen(`Lượt ${i + 1}`, cueHtml(cueOf(t)) + (i ? '' : d.plan ? `<p class="onotes">${esc(d.plan)}</p>` : ''), 'Dừng lượt này');
        clock(max); state('Chuẩn bị…'); label('Dừng lượt này', true); V.chime(); await wait(750); if (my !== run) return;
        state(`Đang ghi âm. Bạn có ${NAME[i]}.`, true); label('Dừng lượt này'); countdown(max);
        const r = await listen(`DR:${id}:${i}`, max); if (my !== run) return;
        if (r.sec >= max) V.chime(); finish();
        S.put('draft', DK(id), Object.assign({}, d, { r: [...(d.r || []), slim(r)] })); counted('drill');
      } catch (e) { if (my !== run) return; finish(); toast('Micro bị ngắt giữa chừng. Bạn hãy nói lại lượt này nhé.'); }
      drill(id); scrollTo(0, 0);
    }

    const A = {
      'o-start': mock, 'o-main': () => { const p = press; press = null; if (p) p(); },
      'o-show': show, 'o-redo': () => { const p = press; if (!p) return; press = null; redo = true; p(); },
      'o-src': b => { S.setOpt('mockFc', +b.dataset.v); $$('[data-a=o-src]').forEach(x => x.setAttribute('aria-pressed', x === b)); },
      'o-quit': b => { if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = 'Bấm lần nữa để thoát'; setTimeout(() => { delete b.dataset.sure; b.textContent = 'Thoát'; }, 4000); return; } abort(); V.stop(); if (location.hash === '#mock') home(); else drill(did); scrollTo(0, 0); },
      'o-play': async b => { const r = (await V.takes(b.dataset.key)).find(x => x.id === +b.dataset.rec); if (!r) { toast('Bản ghi này không còn trên máy đang dùng.'); return; } V.playBlob(r.blob, null, +b.dataset.at).catch(() => toast('Không phát được bản ghi.')); },
      'o-ai': gradeAll, 'o-round': round,
      'o-again': () => { const d = st.draft[DK(did)] || {}; S.put('draft', DK(did), { plan: d.plan || '' }); drill(did); scrollTo(0, 0); }
    };
    return { home, drill, rand, abort, A, get on() { return on; } };
  };
})();
