/* Các màn hình và điều hướng. */
(function () {
  'use strict';
  const S = window.Store, V = window.Voice, AI = window.AI, D = window.DATA, W = window.Vocab, WD = window.Words, SH = window.Sheet, SY = window.Sync, AC = window.Account, st = S.st;
  const $ = (q, r) => (r || document).querySelector(q), $$ = (q, r) => Array.from((r || document).querySelectorAll(q));
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const mmss = s => { s = Math.max(0, Math.round(s)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
  const main = $('#main'), dlg = $('#dlg');

  /* ---------- Dữ liệu ---------- */
  D.task1.forEach(e => { e.T = 'T1'; e.made = /TỰ DỰNG/.test(e.caption + e.read.join(' ')); });
  D.task2.essays.forEach(e => { e.T = 'T2'; e.focus = /^F/.test(e.id); });
  const gname = {}; D.task2.groups.forEach(g => { gname[g.code] = g.name; });
  const SETS = { T1: D.task1, T2: D.task2.essays };
  const essays = new Map([...D.task1, ...D.task2.essays].map(e => [e.id, e]));
  const p1 = new Map(D.speaking.part1.map(t => [t.id, t])), p2 = new Map(D.speaking.part23.map(t => [t.id, t]));
  const cutTitle = t => t.replace(/^Describe (a |an |the )?/i, '').replace(/^./, c => c.toUpperCase());
  const flat = e => e.flat || (e.flat = e.paragraphs.flatMap((p, pi) => p.sentences.map((s, si) => ({ p: pi, s: si, sent: s, para: p, key: `${e.T}:${e.id}:${pi}:${si}` }))));
  const lvl = k => { const r = st.sent[k]; return r ? r.lv || 3 : 0; };
  const pct = e => { const d = st.draft[e.T + ':' + e.id]; if (d && d.sub) return 100; if (e.lite) return 0; const f = flat(e); return Math.round(f.reduce((n, x) => n + Math.min(3, lvl(x.key)), 0) / (f.length * 3) * 100); };
  const isDone = id => !!(st.done[id] && st.done[id].v), isStar = id => !!(st.star[id] && st.star[id].v);

  function sentences(text) {
    return String(text || '').replace(/\s+/g, ' ').trim()
      .replace(/\b(St|Mr|Mrs|Ms|Dr|Prof|vs|etc|e\.g|i\.e|a\.m|p\.m|No)\.\s/g, '$1.\u0001')
      .replace(/([.!?]["”’)]?)\s+(?=[A-Z“"‘'0-9])/g, '$1\n').split('\n').map(x => x.replace(/\u0001/g, ' ').trim()).filter(Boolean);
  }

  /* Một thẻ ôn từ mã thẻ */
  function card(id) {
    const a = id.split(':');
    if (a[0] === 'T1' || a[0] === 'T2') {
      const e = essays.get(a[1]), p = e && e.paragraphs[a[2]], s = p && p.sentences[a[3]];
      return s && { kind: 'write', label: 'Viết', front: s.vi, back: s.en, src: `${a[0] === 'T1' ? 'Task 1' : 'Task 2'} · ${e.title}`, href: '#essay-' + e.id };
    }
    if (a[0] === 'Q') {
      const t = (a[1] === '1' ? p1 : p2).get(a[2]); if (!t) return null;
      const q = a[1] === '1' ? t.questions[a[3]] : a[1] === '3' ? t.part3[a[3]] : { q: t.cueCard.join('\n'), en: t.answerEn.join(' '), vi: t.answerVi.join('\n') };
      return q && { kind: 'flip', label: 'Nói', front: q.q, back: q.en, vi: q.vi, src: `Speaking Part ${a[1]} · ${cutTitle(t.title)}`, href: `#speaking-${a[1]}-${a[2]}`, say: 1 };
    }
    if (a[0] === 'V') {
      const t = p2.get(a[1]) || p1.get(a[1]), v = t && t.vocab && t.vocab[a[2]];
      return v && { kind: 'flip', label: 'Từ vựng', front: v.meaning, back: v.term, vi: v.ipa, src: cutTitle(t.title), href: `#speaking-${a[1][1]}-${a[1]}`, say: 1 };
    }
    if (a[0] === 'W') {
      const w = W.byId.get(id);
      return w ? { kind: 'flip', label: 'Từ vựng', front: w.vi, back: w.en, vi: [w.ipa, w.syn && 'Đồng nghĩa: ' + w.syn, w.ex, w.mine && 'Câu của bạn: ' + w.mine].filter(Boolean).join('\n'), src: w.group, href: '#vocab', say: 1 } : null;
    }
    if (a[0] === 'P') return PA.card(id);
    const c = st.srs[id] && st.srs[id].c;
    return c ? { kind: 'flip', label: 'Thẻ riêng', front: c.front, back: c.back, vi: c.note, src: 'Thẻ riêng', say: 1 } : null;
  }
  const dueCards = () => S.due().filter(card);

  /* ---------- Khung chung ---------- */
  let toastT = 0;
  function toast(m) { const t = $('#toast'); t.textContent = m; t.classList.add('show'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('show'), 3200); }
  V.warn = toast;
  const NAV = [['home', 'Hôm nay'], ['vocab', 'Từ vựng'], ['speaking', 'Speaking'], ['writing', 'Writing'], ['review', 'Ôn tập']];
  function drawNav() {
    const n = dueCards().length, h = RD.left(), wr = route.tab === 'task1' || route.tab === 'task2';
    $('#nav').innerHTML = NAV.map(([k, t]) => `<a href="#${k === 'writing' ? st.set.wt === 'task1' ? 'task1' : 'task2' : k}"${route.tab === k || (k === 'writing' && wr) ? ' aria-current="page"' : ''}>${t}${k === 'review' && n ? ` <b>${n > 99 ? '99+' : n}</b>` : ''}${k === 'home' && h ? ` <b title="Còn ${h} khối trong lộ trình hôm nay">${h}</b>` : ''}</a>`).join('');
    const p = $('#btnProg'); if (route.tab === 'dash') p.setAttribute('aria-current', 'page'); else p.removeAttribute('aria-current');
  }
  async function saveFile(name, blob) {
    if (window.claude && window.claude.use) {
      const d = await window.claude.use('downloads').catch(() => null);
      if (!d) { toast('Không tải được file ở đây.'); return; }
      try { await d.save({ filename: name, data: blob }); } catch (e) { toast('Chưa lưu file.'); }
      return;
    }
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  }
  function copy(text) { navigator.clipboard.writeText(text).then(() => toast('Đã chép. Dán vào Claude hoặc ChatGPT.'), () => toast('Trình duyệt không cho chép.')); }
  function open(title, html, cls) {
    dlg.className = cls || '';
    dlg.innerHTML = `<header><h2 id="dlgTitle">${esc(title)}</h2><button class="btn quiet" data-a="close" type="button">Đóng</button></header><div>${html}</div>`;
    if (!dlg.open) dlg.showModal(); dlg.scrollTop = 0;
  }
  dlg.addEventListener('click', e => { if (e.target === dlg) dlg.close(); });
  dlg.addEventListener('close', () => { if (route.tab === 'home' && !loginTip() === !!$('.tip')) home(); });

  /* ---------- Hôm nay ---------- */
  const meter = (t, n, m) => `<div class="meter"><span>${t}</span><b>${n} / ${m}</b><div class="bar"><i style="width:${m ? n / m * 100 : 0}%"></i></div></div>`;
  const coreMeters = () => { const c = W.core(); return meter('Nhớ nghĩa', c.filter(x => x.tick).length, c.length) + meter('Đã tự đặt câu', c.filter(x => x.mine).length, c.length); };
  /* Mỗi lần học một bộ 10 từ, ưu tiên từ cốt lõi */
  const perDay = () => Math.min(SET, new Set(W.rows.filter(w => vState(w) === 'new').map(w => w.id)).size);
  /* Việc đang làm dở, mới nhất trên bất kỳ máy nào: bộ từ, bộ paraphrase hoặc bài đang mở */
  function going() {
    const o = [], d = st.draft.deck, L0 = st.set.last, q = st.draft.pdeck, l = lastInfo(L0), pa = PA.at();
    if (T && !T.end) o.push([d ? d.t : 0, '#vocab', `Test ${T.name}, câu ${T.i + 1} / ${T.qs.length}`]);
    else if (L && K && !K.pick) o.push([d ? d.t : 0, '#vocab', K.i < K.q.length ? `${L.v || 'Từ mới'}, thẻ ${K.i + 1} / ${K.q.length}` : `Test từ vừa học, ${L.v || 'từ mới'}`]);
    if (pa && pa.i < pa.n) o.push([q ? q.t : 0, '#paraphrase', `Paraphrase ${pa.name}, ${pa.i + 1} / ${pa.n}`]);
    if (l) o.push([(st.draft['set:last'] || {}).t || 0, '#' + L0, l]);
    return o.sort((a, b) => b[0] - a[0])[0];
  }
  const more = (small, name, sub, act) => `<div class="cont"><div><span class="small">${small}</span><b>${esc(name)}</b>${sub ? `<span class="small">${esc(sub)}</span>` : ''}</div>${act}</div>`;
  const loginTip = () => AC.on && !AC.user && AC.status === 'out' ? '<div class="tip"><p><b>Đăng nhập để máy tính và điện thoại luôn giống nhau.</b> Làm tới đâu ở máy này, mở máy kia học tiếp từ đó.</p><button type="button" class="btn main" data-a="acc">Đăng nhập</button></div>' : '';
  function home() {
    const g = going(), streak = S.streak();
    main.innerHTML = `<div class="home"><div class="stack">${loginTip()}${g ? more('Đang học dở', g[2], '', `<a class="btn pencil" href="${g[1]}">Học tiếp</a>`) : ''}${RD.html()}</div><aside>${RD.path()}
      <section><div class="row end"><h2>Từ cốt lõi</h2><a href="#dashboard">Xem Dashboard</a></div><p class="small soft">Từ trong Sheet của bạn mà bài mẫu Writing và Speaking dùng nhiều nhất.</p>${coreMeters()}</section>
      ${streak > 1 ? `<section><p class="soft">Bạn đã học ${streak} ngày liên tiếp.</p></section>` : ''}</aside></div>`;
  }

  /* ---------- Dashboard: học tới đâu, yếu ở đâu, làm gì tiếp ---------- */
  const CAUSES = { 't/f/ng': 'Đúng, Sai, Không có', technique: 'cách làm bài', matching: 'nối thông tin', grammar: 'loại từ, số nhiều', distractor: 'dính bẫy', trap: 'dính bẫy', spelling: 'chính tả', 'left blank': 'bỏ trống', listening: 'nghe sai từ', comprehension: 'hiểu sai ý', 'word type': 'sai loại từ', mcq: 'trắc nghiệm', 'missed it': 'nghe sót', vocabulary: 'từ vựng', number: 'con số', format: 'cách ghi' };
  const CAUSE = s => CAUSES[String(s).toLowerCase()] || s;
  function dash() {
    const last = st.set.last, R0 = RD.stats(), core = W.core(), cOk = core.filter(x => x.tick).length, all = W.rows.length, ok = W.rows.filter(w => w.tick).length, pa = PA.known(), er = ER.count('Writing'), due = dueCards().length;
    const hb = (t, v, m, href) => `<li><a class="hb" href="${href}"><span>${t}</span><b>${num(v)} / ${num(m)}</b><div class="bar"><i class="g" style="width:${m ? v / m * 100 : 0}%"></i></div></a></li>`;
    const hc = (t, n, top, unit) => `<li class="hb"><span>${esc(t)}</span><b>${n}${unit || ''}</b><div class="bar"><i style="width:${top ? n / top * 100 : 0}%"></i></div></li>`;
    const rd = ER.causes('Reading'), ls = ER.causes('Listening'), top = Math.max(1, ...rd.concat(ls).map(x => x.n)), tf = rd[0] && /T\/?F|NG|Y\/N|TRUE|đúng.*sai/i.test(rd[0].k);
    const topics = tally('topic').filter(x => x.k && x.n >= 20).map(x => [x, x.ok / x.n]).sort((a, b) => a[1] - b[1]).slice(0, 5);
    const need = core.length - cOk, next = due >= 20 ? ['#review', `Ôn ${due} thẻ đến hạn`, 'Thẻ để lâu càng dễ quên, nên ôn trước khi học từ mới.'] : tf && pa.ok < 20 ? ['#paraphrase', 'Luyện Đúng, Sai, Không có', `Nhóm này gây ${rd[0].n} lỗi Reading, nhiều nhất trong sổ lỗi.`] : need ? ['#vocab', 'Học tiếp từ cốt lõi', `Còn ${need} từ, khoảng ${Math.max(1, Math.ceil(need / Math.max(1, R0.days)))} từ mỗi ngày là kịp ngày thi.`] : ['#errors', 'Sửa lỗi Writing trong sổ lỗi', `Còn ${ER.left()} lỗi chưa sửa.`];
    const line = (name, a) => a.length ? `<div class="sc"><span>${name}</span><div class="pts" role="img" aria-label="${name}: ${a.map(x => x.d + ' được ' + x.v).join(', ')}">${a.slice(-10).map(x => `<span><b>${x.v}</b><i style="height:${Math.max(4, x.v / 40 * 72)}px"></i><small>${x.d}</small></span>`).join('')}</div></div>` : '';
    const sl = RD.scores('l'), sr = RD.scores('r');
    const bub = (href, n, name, p) => `<a class="bub${p >= 100 ? ' full' : ''}${href.slice(1) === last ? ' now' : ''}" style="--p:${p}%" href="${href}" title="${esc(name)}" aria-label="${esc(name)}, ${p >= 100 ? 'đã xong' : p + '%'}">${n}</a>`;
    const sec = (name, href, items) => `<section class="sec"><div><h3><a href="${href}">${name}</a></h3><p><span class="n">${items.filter(x => x[3] >= 100).length}</span> <span class="soft">/ ${items.length} bài xong</span></p></div><div class="bubs">${items.map(x => bub(...x)).join('')}</div></section>`;
    const days = Array.from({ length: 28 }, (_, i) => { const d = new Date(S.midnight(i - 27) + S.DAY / 2), k = S.dayKey(d); return [d, st.log[k] ? st.log[k].n : 0]; }), mx = Math.max(10, ...days.map(d => d[1])), tot = days.reduce((s, d) => s + d[1], 0), f = d => d.getDate() + '/' + (d.getMonth() + 1);
    main.innerHTML = `<div class="view wide wrap dboard"><div class="row end"><h1>Dashboard</h1><p class="soft">Còn ${R0.days} ngày tới ngày thi 20/02</p></div>
      ${more('Nên làm tiếp', next[1], next[2], `<a class="btn pencil" href="${next[0]}">Mở</a>`)}
      <div class="d2"><section><h2>Đã nhớ</h2><ul class="hbs">${hb('Từ cốt lõi', cOk, core.length, '#vocab')}${hb('Tất cả từ', ok, all, '#vocab')}${hb('Cặp paraphrase', pa.ok, pa.n, '#paraphrase')}${er.n ? hb('Lỗi Writing đã sửa', er.ok, er.n, '#errors') : ''}</ul></section>
      <section><h2>Lộ trình</h2><p class="dbig"><b>${R0.full}</b> / ${R0.past} ngày đã làm đủ</p><p>${R0.left ? `Hôm nay còn ${R0.left} việc.` : 'Hôm nay đã xong.'} <a href="#home">Mở hôm nay</a></p>${RD.week() ? `<p class="small soft">Lỗi đích tuần này: ${esc(RD.week()[1])}. Writing: ${esc(RD.week()[2])}.</p>` : ''}</section>
      <section><h2>Lỗi Reading và Listening</h2>${rd.length || ls.length ? `<p class="small soft">Số lỗi theo nguyên nhân, từ tab Error Log.</p><ul class="hbs">${rd.slice(0, 3).map(x => hc('Reading: ' + CAUSE(x.k), x.n, top)).join('')}${ls.slice(0, 3).map(x => hc('Listening: ' + CAUSE(x.k), x.n, top)).join('')}</ul>` : '<p class="soft">Đang đọc Error Log. Nếu đang mất mạng, phần này sẽ hiện khi có mạng lại.</p>'}</section>
      <section><h2>Chủ đề còn yếu</h2><p class="small soft">Phần trăm từ đã nhớ, thấp nhất đứng trước.</p><ul class="hbs">${topics.map(([x, v]) => hc(x.k, Math.round(v * 100), 100, '%')).join('')}</ul><p><a href="#vocab" data-a="v-stat">Xem mọi chủ đề và nhóm</a></p></section>
      <section class="wide2"><h2>Điểm đề mới, trên 40</h2>${sl.length || sr.length ? line('Listening', sl) + line('Reading', sr) : `<p class="soft">Chưa có điểm nào. Làm xong một đề mới thì bấm Ghi số để thấy mình lên hay xuống.</p>`}<button type="button" class="btn quiet" data-a="l-num" data-v="${S.dayKey()}">Ghi số hôm nay</button></section></div>
      ${DY.lower()}
      <section class="block"><h2>${tot ? `${tot} lượt tập trong 28 ngày qua` : 'Lượt tập trong 28 ngày'}</h2>
      ${tot ? `<div class="days" role="img" aria-label="Số lượt tập mỗi ngày trong 28 ngày, cao nhất ${Math.max(...days.map(d => d[1]))} lượt">${days.map(([d, n]) => `<i class="${n ? '' : 'z'}" style="height:${n / mx * 100}%" title="${f(d)}: ${n} lượt"></i>`).join('')}</div><p class="row end small soft"><span>${f(days[0][0])}</span><span>Hôm nay</span></p>`
        : '<p class="soft">Chưa có lượt nào. Mỗi câu viết, bản ghi âm và thẻ ôn được tính là một lượt.</p>'}</section>
      <section class="block"><div class="row end"><h2>Các bài đã làm</h2><span class="soft small">Ô đậm: đã xong. Ô vàng: bài mở gần nhất.</span></div><div class="prog">
      ${sec('Speaking Part 1', '#speaking-1', D.speaking.part1.map(x => [`#speaking-1-${x.id}`, x.num, x.title, isDone(x.id) ? 100 : 0]))}
      ${sec('Speaking Part 2, 3', '#speaking-2', D.speaking.part23.map(x => [`#speaking-2-${x.id}`, x.num, cutTitle(x.title), isDone(x.id) ? 100 : 0]))}
      ${sec('Writing Task 1', '#task1', D.task1.map((e, i) => ['#essay-' + e.id, i + 1, e.title, pct(e)]))}
      ${sec('Writing Task 2', '#task2', D.task2.essays.map((e, i) => ['#essay-' + e.id, i + 1, e.title, pct(e)]))}</div></section></div>`;
  }
  /* Hai lối học, dùng chung cho mọi bài */
  const PATHS = [['help', 'Mớm chữ', 'Có trợ giúp từng câu, bớt dần cho đến khi tự viết được.'], ['self', 'Tự làm', 'Chỉ có đề bài. Bạn tự nghĩ, tự làm, rồi nhờ AI chấm.']];
  const self = () => st.set.path === 'self';
  const pathPick = () => `<div class="paths" role="group" aria-label="Cách học">${PATHS.map(([k, t, d]) => `<button type="button" data-a="path" data-v="${k}" aria-pressed="${st.set.path === k}"><b>${t}</b><span>${d}</span></button>`).join('')}</div>`;
  function lastInfo(h) {
    let m;
    if ((m = /^essay-(.+)$/.exec(h || '')) && essays.has(m[1])) return essays.get(m[1]).title;
    if ((m = /^speaking-[123]-(.+)$/.exec(h || ''))) { const t = p1.get(m[1]) || p2.get(m[1]); if (t) return cutTitle(t.title); }
    return '';
  }

  /* ---------- Danh sách bên trái ---------- */
  const F = { q: '', f: 'all' };
  const FILT = [['all', 'Tất cả'], ['todo', 'Chưa xong'], ['star', 'Đã lưu'], ['fc', 'Dự đoán']];
  function side(kind, sel) {
    const sp = kind[0] === 's', part = sp ? +kind[1] : 0;
    const head = sp ? `<div class="seg">${[1, 2, 3].map(n => `<a href="#speaking-${n}${n > 1 && part > 1 && sel ? '-' + sel : ''}"${n === part ? ' aria-current="true"' : ''}>Part ${n}</a>`).join('')}</div>`
      : `<div class="row nw whead"><div class="seg"><a href="#task1"${kind === 'T1' ? ' aria-current="true"' : ''}>Task 1</a><a href="#task2"${kind === 'T2' ? ' aria-current="true"' : ''}>Task 2</a></div><button class="btn quiet" data-a="ref" type="button">Sổ tay</button></div>`;
    return `<aside class="side"><div class="tools">${head}${sp ? '<div class="row two"><a class="btn pencil" href="#mock">Thi thử</a><a class="btn quiet" href="#drill">Luyện 4/3/2</a></div>' : ''}<input type="search" id="q" placeholder="Tìm bài" aria-label="Tìm bài" value="${esc(F.q)}">
      <div class="seg">${FILT.filter(([k]) => sp || k !== 'fc').map(([k, t]) => `<button type="button" data-a="filter" data-v="${k}" aria-pressed="${F.f === k || (!sp && F.f === 'fc' && k === 'all')}">${t}</button>`).join('')}</div></div>
      <ul class="list" id="list">${rows(kind, sel)}</ul></aside>`;
  }
  function rows(kind, sel) {
    const plain = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/gi, 'd').toLowerCase(), q = plain(F.q.trim());
    const keep = (id, text, done, fc) => (!q || plain(text).includes(q)) && (F.f === 'all' || F.f === 'fc' ? F.f === 'all' || kind[0] !== 's' || !!fc : F.f === 'todo' ? !done : isStar(id));
    const li = (href, id, n, title, p, extra) => `<li><a href="${href}"${id === sel ? ' aria-current="true"' : ''}><span class="small">${n}</span><span>${esc(title)}${extra ? ` <span class="small">· ${extra}</span>` : ''}</span><span class="dot${p >= 100 ? ' full' : ''}" style="--p:${p}%"></span></a></li>`;
    const tile = (e, n, p) => `<li><a class="tile" href="#essay-${e.id}"${e.id === sel ? ' aria-current="true"' : ''}><img src="${e.img}" alt="" loading="lazy"><span><span class="small">${n}.</span> ${esc(e.title)}</span><span class="dot${p >= 100 ? ' full' : ''}" style="--p:${p}%"></span></a></li>`;
    let out = '';
    if (kind[0] === 's') {
      const part = kind[1];
      (part === '1' ? D.speaking.part1 : D.speaking.part23).forEach(t => {
        const qs = (part === '1' ? t.questions : t.part3).map(x => x.q).join(' ');
        if (keep(t.id, t.title + ' ' + qs, isDone(t.id), t.fc)) out += li(`#speaking-${part}-${t.id}`, t.id, t.num, cutTitle(t.title), isDone(t.id) ? 100 : 0, t.fc ? 'dự đoán' : '');
      });
    } else {
      const by = new Map();
      SETS[kind].forEach((e, i) => { const g = kind === 'T1' ? e.group : gname[e.group]; if (!by.has(g)) by.set(g, []); by.get(g).push([e, i + 1]); });
      by.forEach((list, g) => {
        const h = list.filter(([e]) => keep(e.id, [e.title, e.promptEn, e.promptVi, g].join(' '), pct(e) >= 100)).map(([e, i]) => kind === 'T1' ? tile(e, i, pct(e)) : li('#essay-' + e.id, e.id, i, e.title, pct(e), e.focus ? 'trọng tâm' : e.rep > 1 ? `đã lặp ${e.rep} lần` : '')).join('');
        if (h) out += `<li><h3>${esc(g)}</h3></li>` + h;
      });
    }
    return out || '<li class="soft" style="padding:16px 8px">Không có bài nào khớp. Thử bỏ bớt bộ lọc.</li>';
  }
  function layout(kind, sel, body) {
    const old = $('.side'), y = old ? old.scrollTop : 0, same = main.dataset.kind === kind && !$('.gal');
    main.innerHTML = `<div class="split ${sel ? 'hassel' : kind === 'T1' ? 'nosel gal' : 'nosel'}">${side(kind, sel)}<div class="view stack">${body}</div></div>`;
    main.dataset.kind = kind; if (same) $('.side').scrollTop = y;
    else { const c = $('.list [aria-current]'), sd = $('.side'); if (c && innerWidth > 859 && c.offsetTop > sd.clientHeight - 80) sd.scrollTop = c.offsetTop - 200; }
  }
  const headRow = (id, title, sub, back, prev, next) => `<a class="back" href="${back}">‹ Danh sách</a>
    <div><p class="soft">${esc(sub)}</p><h1>${esc(title)}</h1></div>
    <div class="row"><button class="btn quiet" type="button" data-a="star" data-v="${esc(id)}" aria-pressed="${isStar(id)}">${isStar(id) ? 'Đã lưu' : 'Lưu bài'}</button>
    ${prev ? `<a class="btn quiet" href="${prev}">Bài trước</a>` : ''}${next ? `<a class="btn quiet" href="${next}">Bài sau</a>` : ''}`;
  const srsBtn = (id, off, on) => `<button class="btn quiet" type="button" data-a="srs" data-v="${esc(id)}" data-off="${esc(off || 'Thêm vào ôn tập')}" aria-pressed="${S.inSrs(id)}">${S.inSrs(id) ? on || 'Đang ôn' : off || 'Thêm vào ôn tập'}</button>`;

  /* ---------- Speaking ---------- */
  const playbar = () => {
    const o = st.set, tg = (k, t) => `<button class="btn quiet" type="button" data-a="tog" data-v="${k}" aria-pressed="${!!o[k]}">${t}</button>`;
    const sel = (k, l, opts) => `<select id="o-${k}" data-opt="${k}" aria-label="${l}">${opts.map(([v, t]) => `<option value="${v}"${String(o[k]) === String(v) ? ' selected' : ''}>${t}</option>`).join('')}</select>`;
    return `<div class="playbar"><button class="btn" type="button" data-a="stop">Dừng</button>${sel('rate', 'Tốc độ đọc', [0.7, 0.8, 0.9, 1, 1.1, 1.2].map(r => [r, 'Tốc độ ' + r]))}${sel('pause', 'Nghỉ giữa câu', [[0, 'Đọc liền'], [2000, 'Nghỉ 2 giây'], [4000, 'Nghỉ 4 giây'], [7000, 'Nghỉ 7 giây']])}${tg('loop', 'Lặp câu')}${sel('cover', 'Mức che câu mẫu', [[0, 'Hiện cả câu'], [1, 'Che vài chữ'], [2, 'Chỉ chữ đầu'], [3, 'Che hết']])}${tg('hideVi', 'Ẩn bản dịch')}</div>`;
  };
  /* Từ trong Sheet nằm trong câu: gạch chân, chạm để xem nghĩa */
  const gloss = s => { let o = '', p = 0; WD.scan(s).forEach(m => { o += esc(s.slice(p, m.a)) + `<span class="g${m.w.tick ? ' known' : ''}" data-a="gloss" data-v="${esc(m.w.id)}">${esc(s.slice(m.a, m.z))}</span>`; p = m.z; }); return o + esc(s.slice(p)); };
  const wordList = texts => {
    const m = new Map(); texts.forEach(t => WD.scan(t).forEach(x => m.set(x.w.id, x.w)));
    return m.size ? `<details class="wl"><summary>${m.size} từ trong Sheet của bạn có ở bài mẫu</summary><div><p class="small soft">Trong bài mẫu, chạm vào từ gạch chân để xem nghĩa. Gạch mờ là từ bạn đã nhớ.</p><div class="chips">${Array.from(m.values()).map(w => `<button type="button" class="chip" data-a="gloss" data-v="${esc(w.id)}">${esc(w.en)}</button>`).join('')}</div></div></details>` : '';
  };
  const sentRows = text => sentences(text).map((s, i) => `<button type="button" class="sent" data-a="say" data-say="${esc(s)}"><i>${i + 1}</i><span class="full">${gloss(s)}</span><span class="cv"></span></button>`).join('');
  const recBox = id => `<div class="rec" data-key="${id}"></div>`;
  const lock = (id, en, vi) => `<details class="lock"><summary>Xem bài mẫu sau khi đã tự nói</summary><div class="qa" style="border:0;margin:0!important;padding:0 0 16px"><div class="row"><button class="btn quiet" type="button" data-a="playall">Nghe bài mẫu</button>${srsBtn(id)}</div>${en.map(p => `<div class="ans">${sentRows(p)}</div>`).join('')}${vi.map(p => `<p class="tr">${esc(p)}</p>`).join('')}</div></details>`;
  const qaSelf = (id, n, q) => `<section class="qa"><div class="quest">${n}. ${esc(q.q)}</div><div class="row"><button class="btn quiet" type="button" data-a="say" data-say="${esc(q.q)}">Nghe câu hỏi</button></div>${recBox(id + ':self')}${lock(id, [q.en], [q.vi])}</section>`;
  const qa = (id, n, q) => self() ? qaSelf(id, n, q) : `<section class="qa"><div class="quest">${n}. ${esc(q.q)}</div>
    <div class="row"><button class="btn quiet" type="button" data-a="say" data-say="${esc(q.q)}">Nghe câu hỏi</button><button class="btn main" type="button" data-a="playall">Nghe cả câu trả lời</button>${srsBtn(id)}</div>
    <div class="ans">${sentRows(q.en)}</div><p class="tr">${esc(q.vi)}</p>${recBox(id)}</section>`;
  const vocabBox = t => { const v = t.vocab || [], all = v.length && v.every((_, k) => S.inSrs(`V:${t.id}:${k}`)); return v.length ? `<section class="qa"><h2>Từ vựng</h2><div class="row"><button class="btn quiet" type="button" data-a="vocab" data-v="${t.id}" ${all ? 'disabled' : ''}>${all ? 'Đang ôn cả bộ từ' : `Thêm ${v.length} từ vào ôn tập`}</button></div>
      <table><tbody>${t.vocab.map(v => `<tr><td><button type="button" class="sent" style="display:block" data-a="say" data-say="${esc(v.term)}"><span class="k"><b>${esc(v.term)}</b><br><span class="small">${esc(v.ipa)}</span></span></button></td><td>${esc(v.meaning)}</td></tr>`).join('')}</tbody></table></section>` : ''; };
  const MADE = 'Claude soạn câu trả lời này. Chi tiết cá nhân là hư cấu, hãy thay bằng chuyện của bạn.';
  function speaking(part, id) {
    const list = part === 1 ? D.speaking.part1 : D.speaking.part23, i = list.findIndex(t => t.id === id), t = list[i];
    if (!t) { layout('s' + part, '', '<h1>Chọn một chủ đề</h1><p class="soft">Nghe từng câu, nói theo, rồi ghi âm để so với bài mẫu.</p>'); return; }
    const href = x => x ? `#speaking-${part}-${x.id}` : '';
    let body = headRow(t.id, cutTitle(t.title), `Speaking Part ${part} · chủ đề ${t.num}${t.fc ? ' · dự đoán tháng 1–4/2027' : ''}`, '#speaking-' + part, href(list[i - 1]), href(list[i + 1])) +
      `<button class="btn quiet" type="button" data-a="done" data-v="${t.id}" aria-pressed="${isDone(t.id)}">${isDone(t.id) ? 'Đã xong' : 'Đánh dấu xong'}</button></div>` + pathPick() + (self() ? '' : playbar()) + (t.made ? `<p class="warn">${MADE}</p>` : '') + (self() ? '' : wordList(part === 1 ? t.questions.map(q => q.en) : part === 3 ? t.part3.map(q => q.en) : t.answerEn));
    if (part === 1) body += t.questions.map((q, k) => (q.made && !t.made && !(t.questions[k - 1] || {}).made ? `<p class="warn">Từ câu này trở đi do Claude soạn. Chi tiết cá nhân là hư cấu, hãy thay bằng chuyện của bạn.</p>` : '') + qa(`Q:1:${t.id}:${k}`, k + 1, q)).join('') + (self() ? '' : vocabBox(t));
    else if (part === 3) body += t.part3.length ? t.part3.map((q, k) => qa(`Q:3:${t.id}:${k}`, k + 1, q)).join('') : '<p>Chủ đề này chưa có câu Part 3.</p>';
    else {
      const mine = self(), qid = `Q:2:${t.id}`;
      body += `<div class="cue">${t.cueCard.map((c, k) => k ? `<p>${esc(c)}</p>` : `<p class="quest">${esc(c)}</p>`).join('')}</div>
      <div class="row"><span class="clock" id="clock">2:00</span><button class="btn" type="button" data-a="timer" data-v="60">Chuẩn bị 1 phút</button><button class="btn" type="button" data-a="timer" data-v="120">Nói 2 phút</button><button class="btn quiet" type="button" data-a="timer" data-v="0">Đặt lại</button><a class="btn quiet" href="#drill-${t.id}">Luyện 4/3/2 với đề này</a></div>
      ${mine ? `<label class="f">Ghi ý trong 1 phút chuẩn bị<textarea class="lines" id="p2plan" rows="4" data-key="${qid}:self" placeholder="Ở đâu, khi nào, ai, cảm xúc. Chỉ ghi từ khóa.">${esc((st.draft[qid + ':self'] || {}).plan || '')}</textarea></label>${recBox(qid + ':self')}${lock(qid, t.answerEn, t.answerVi)}` : `${recBox(qid)}
      <section class="qa"><h2>Bài mẫu</h2><div class="row"><button class="btn main" type="button" data-a="playall">Nghe cả bài</button>${srsBtn(qid)}</div>
      ${t.isHypothetical ? '<p class="warn">Bài mẫu này là tình huống giả định.</p>' : ''}
      ${t.answerEn.map(p => `<div class="ans">${sentRows(p)}</div>`).join('')}<div class="tr">${t.answerVi.map(p => `<p>${esc(p)}</p>`).join('')}</div></section>
`}${mine ? '' : `      ${vocabBox(t)}
      ${t.structures.length ? `<details><summary>Cấu trúc dùng lại được</summary><div>${t.structures.map(x => `<div class="ref-card"><b>${esc(x.en)}</b><br><span class="soft">${esc(x.vi)}</span></div>`).join('')}</div></details>` : ''}
      ${t.notes ? `<details><summary>Ghi chú</summary><div>${String(t.notes).split('\n•').map(x => `<p>${esc(x.replace(/^•\s*/, '').replace(/\n/g, ' '))}</p>`).join('')}</div></details>` : ''}`}`;
    }
    layout('s' + part, t.id, body); marks(); $$('.rec', main).forEach(drawRec);
  }
  function marks() { const v = $('.view'); if (v) { const c = self() ? 0 : +st.set.cover; v.classList.toggle('hidevi', !self() && !!st.set.hideVi);
    $$('.sent', v).forEach(b => { const x = $('.cv', b); if (!x) return; b.classList.toggle('covered', c > 0); b.classList.remove('peek'); x.textContent = c === 1 ? gapText(b.dataset.say) : c === 2 ? skeleton(b.dataset.say) : c === 3 ? 'Bấm để nghe và xem câu này' : ''; }); } }

  /* Đồng hồ Part 2 */
  let tm = 0;
  function timer(sec) {
    clearInterval(tm); const c = $('#clock'); if (!c) return;
    if (!sec) { c.textContent = '2:00'; return; }
    const end = Date.now() + sec * 1000; c.textContent = mmss(sec);
    tm = setInterval(() => { const l = Math.ceil((end - Date.now()) / 1000); if (!c.isConnected) return clearInterval(tm); c.textContent = mmss(l); if (l <= 0) { clearInterval(tm); V.chime(); toast(sec === 60 ? 'Hết giờ chuẩn bị. Bắt đầu nói.' : 'Hết 2 phút.'); } }, 200);
  }

  /* Ghi âm */
  const STOPW = new Set('a an the and or but so of to in on at for with from by is am are was were be been it its i you he she we they my your our this that these those as if do did does have has had will would can could not no there than then very just me'.split(' '));
  const low = s => S.toks(s).map(x => x.key);
  async function drawRec(el) {
    const key = el.dataset.key, live = V.live && V.live.key === key, list = await V.takes(key), fb = st.draft[key];
    if (!el.isConnected) return;
    const c = card(key), mine = key.endsWith(':self');
    el.innerHTML = `<div class="row"><button class="btn${live ? ' on' : ''}" type="button" data-a="rec">${live ? 'Dừng ghi' : 'Ghi âm câu của bạn'}</button><b class="clk"></b>
      ${list.length || !mine ? '' : `<button class="btn quiet" type="button" data-a="typed">Gõ câu trả lời</button>`}</div><p class="tx" aria-live="off"></p>` +
      list.map((r, i) => {
        const d = r.tx ? S.diff(r.tx, c.back) : null;
        const miss = d ? [...new Set(d.ops.filter(o => o[0] === '+').flatMap(o => low(o[1])))].filter(w => w.length > 2 && !STOPW.has(w)) : [];
        const why = r.err === 'unsupported' ? 'Trình duyệt này không chép lời được. Hãy dùng Chrome hoặc Edge.' : r.err === 'network' ? 'Chép lời cần có mạng. Bản ghi âm vẫn được giữ.' : r.err === 'off' ? 'Chép lời đang tắt trong Cài đặt.' : 'Máy không nghe ra chữ nào. Thử nói gần micro hơn.';
        return `<div class="take" data-id="${r.id}"><div class="row"><b>${mmss(r.sec)}</b><button class="btn quiet" type="button" data-a="take-play">Nghe lại</button>${mine ? '' : '<button class="btn quiet" type="button" data-a="take-cmp">Nghe mẫu rồi nghe mình</button>'}<button class="btn quiet" type="button" data-a="take-dl">Tải về</button><button class="btn quiet" type="button" data-a="take-del">Xóa</button></div>` +
          (i ? '' : r.tx ? `<p style="margin-top:10px">“${esc(r.tx)}”</p>${mine ? '' : `<details><summary>Trùng ${Math.round(d.ok / d.ref * 100)}% số từ của bài mẫu</summary><div><p class="diff">${diffHtml(d.ops)}</p>${miss.length ? `<p class="small soft">Từ mẫu chưa nghe thấy. Bấm để nghe:</p><div class="chips">${miss.slice(0, 30).map(w => `<button type="button" class="chip" data-a="say" data-say="${esc(w)}">${esc(w)}</button>`).join('')}</div>` : ''}<p class="small soft">Đây là chữ máy nghe được, không phải điểm phát âm.</p></div></details>`}
          ${mine ? '<div class="row"><button class="btn main" type="button" data-a="ai-sp">Nhờ AI chấm</button><button class="btn quiet" type="button" data-a="typed">Sửa chữ rồi chấm</button></div>' : ''}` : `<p class="soft">${why}</p>${mine ? '<button class="btn quiet" type="button" data-a="typed">Gõ câu trả lời để chấm</button>' : ''}`) + '</div>';
      }).join('') + `<div class="fb">${mine && fb && fb.fb ? feedback(fb.fb) : ''}</div>`;
  }
  async function toggleRec(el) {
    if (V.live) { V.stopRecord(); return; }
    try {
      await V.record(el.dataset.key, {
        start: () => drawRec(el), time: s => { const c = $('.clk', el); if (c) c.textContent = mmss(s); },
        text: t => { const c = $('.tx', el); if (c) c.textContent = t; }, end: r => { if (r.sec >= 3) DY.did('rec'); drawRec(el); drawNav(); }
      });
    } catch (e) {
      toast(e.name === 'NotFoundError' ? 'Không tìm thấy micro.' : e.name === 'Unsupported' ? 'Trình duyệt này không ghi âm được.' : 'Chưa dùng được micro. Hãy cho phép micro rồi bấm lại.');
    }
  }

  /* ---------- AI chấm ---------- */
  const CONF = { low: 'thấp', medium: 'vừa', high: 'cao' }, SEEN = { image: 'AI đã xem hình của đề.', data: 'AI đối chiếu với bảng số liệu, không xem được hình.', none: 'AI không xem được hình, nên chưa kiểm tra số liệu.' };
  const vnum = n => String(Math.round(n * 1000) / 1000).replace('.', ',');
  function feedback(f) {
    const part = (h, b) => b ? `<div><h3>${h}</h3>${b}</div>` : '', p = x => x ? `<p>${esc(x)}</p>` : '', li = (k, x) => x ? `<p><b>${k}:</b> ${esc(x)}</p>` : '';
    const notes = [f.words ? f.words + ' chữ.' : '', f.mean ? `Trung bình ${f.crit.length} tiêu chí là ${vnum(f.mean)}, làm tròn đến nửa band.` : '', f.conf ? `Độ chắc chắn: ${CONF[f.conf]}.` : '', f.confWhy || '', SEEN[f.seen] || ''].filter(Boolean).join(' ');
    return `<section class="stack"><div class="row end"><h2>AI ước lượng</h2><span class="score">${f.band.toFixed(1)}</span></div>
      <p class="small soft">${f.kind === 'SP' ? 'Chưa tính phát âm, vì AI chỉ đọc bản chép lời. ' : ''}Đây là điểm tham khảo, không phải điểm thi.${f.src ? ' Chấm theo ' + esc(f.src) + '.' : ''}${notes ? '<br>' + esc(notes) : ''}</p>
      ${part('Nhận định chung', p(f.verdict) + p(f.task))}
      ${f.priorities && f.priorities.length ? part('Ưu tiên luyện tiếp', `<ol class="prio">${f.priorities.map(x => `<li>${esc(x)}</li>`).join('')}</ol>`) : ''}
      ${part('So với bản trước', p(f.progress))}
      <div>${f.crit.map(c => `<div class="crit"><b>${esc(c.name)}</b><b>${c.band.toFixed(1)}</b><div class="bar"><i style="width:${c.band / 9 * 100}%"></i></div>${p(c.why)}${li('Làm được', c.good)}${li('Giữ điểm lại', c.limits)}${(c.evidence || []).map(q => `<p class="quote" lang="en">${esc(q)}</p>`).join('')}${li('Để lên band', c.next)}</div>`).join('')}</div>
      ${f.good.length ? part('Điểm tốt', f.good.map(p).join('')) : ''}
      ${f.errors.length ? `<div><div class="row end"><h3>Lỗi nên sửa</h3><button class="btn quiet" type="button" data-a="fb-srs">Đưa ${f.errors.length} lỗi vào ôn tập</button></div>${f.errors.map(e => `<div class="err">${e.type ? `<p class="small"><b>${esc(e.type)}</b></p>` : ''}<p class="no">${esc(e.wrong)}</p><p class="yes">${esc(e.fix)}</p><p class="small soft">${esc(e.why)}</p>${e.natural ? `<p class="small">Tự nhiên hơn: <span lang="en">${esc(e.natural)}</span></p>` : ''}</div>`).join('')}</div>` : ''}
      ${f.dropped ? `<p class="small soft">Đã bỏ ${f.dropped} lỗi vì câu AI trích không có trong bài của bạn.</p>` : ''}
      ${part('Tập tiếp', p(f.next))}
      ${f.corrected ? `<details><summary>Bài của bạn sau khi sửa lỗi</summary><div class="stack" lang="en">${f.corrected.split(/\n+/).map(p).join('')}</div><p class="small soft">Đây là bài của bạn đã sửa lỗi, không phải bài mẫu.</p></details>` : ''}
      ${part('Bản viết lại', p(f.rewrite))}</section>`;
  }
  let ctl = null;
  function essayAsk(e, text) {
    const pl = draft(e).plan || {};
    return { question: e.promptEn, answer: text, image: e.img, prev: draft(e).fb, plan: PLAN[e.T].map(([k, q]) => pl[k] ? q + ' ' + pl[k] : '').filter(Boolean).join('\n'), model: e.paragraphs.map(p => p.sentences.map(s => s.en).join(' ')).join('\n\n'), data: e.T === 'T1' ? e.facts.map(t => t.map(r => r.join(': ')).join('\n')).join('\n') : '' };
  }
  async function runAI(kind, ask, key, box, keepRec) {
    if (S.words(ask.answer) < 5) { toast('Câu trả lời quá ngắn để chấm.'); return; }
    if (!AI.on) {
      box.innerHTML = `<div class="stack"><p>AI chấm ngay trong trang chỉ chạy khi mở web trên claude.ai. Ở đây bạn chép prompt rồi dán vào Claude hoặc ChatGPT.${kind === 'T1' ? ' Nhớ đính kèm hình của đề để AI kiểm tra số liệu.' : ''}</p><button class="btn main" type="button" id="cp">Chép prompt chấm bài</button></div>`;
      $('#cp', box).onclick = () => copy(AI.prompt(kind, ask)); box.scrollIntoView({ block: 'nearest' }); return;
    }
    if (ctl) ctl.abort(); const my = ctl = new AbortController();
    box.innerHTML = '<div class="row"><p role="status">Claude đang đọc bài. Thường mất khoảng một phút.</p><button class="btn quiet" type="button" id="aiStop">Dừng</button></div>';
    $('#aiStop', box).onclick = () => my.abort();
    try {
      const f = await AI.grade(kind, ask, my.signal, () => { const p = $('p', box); if (p) p.textContent = 'Claude đang viết nhận xét…'; });
      S.put('draft', key, Object.assign({}, st.draft[key], keepRec || {}, { fb: f })); S.tick();
      if (box.isConnected) box.innerHTML = feedback(f);
    } catch (e) {
      if (!box.isConnected) return;
      if (e && e.code === 'cancelled') { box.innerHTML = ''; return; }
      box.innerHTML = `<div class="stack"><p class="warn">${esc(AI.message(e))}</p><button class="btn quiet" type="button" id="cp">Chép prompt để tự dán</button></div>`;
      $('#cp', box).onclick = () => copy(AI.prompt(kind, ask));
    }
  }
  const hash = s => { let h = 5381; for (const c of s) h = (h * 33 ^ c.charCodeAt(0)) >>> 0; return h.toString(36); };

  /* ---------- Writing ---------- */
  const MODES = [['o', 'Dàn ý'], ['a', 'Ghép cụm'], ['b', 'Điền chữ'], ['1', 'Viết có gợi ý'], ['2', 'Viết không gợi ý']], NEED = { a: 1, b: 2, 1: 3, 2: 3 };
  let P = {};
  const diffHtml = ops => ops.map(([t, w]) => `<span class="${t === '=' ? 'm' : t === '-' ? 'd' : 'i'}">${esc(w)}</span>`).join(' ');
  function openEssay(e) {
    if (P.id === e.id) return;
    if (e.lite) { P = { id: e.id, mode: 'o', i: 0 }; return; }
    const m = st.set.step || 'a', f = flat(e), c = st.set.cur, i = f.findIndex(x => lvl(x.key) < NEED[m]);
    const fresh = !f.some(x => st.sent[x.key]) && !(c && c.id === e.id);
    P = { id: e.id, mode: fresh ? 'o' : m, i: i < 0 ? 0 : i, text: '', hint: 0, more: false, res: null, re: false };
    if (c && c.id === e.id && f[c.i]) { P.i = c.i; P.text = c.text || ''; }
  }
  const remember = () => S.setOpt('cur', { id: P.id, i: P.i, text: P.res ? '' : P.text });
  function essay(id) {
    const e = essays.get(id); openEssay(e);
    const set = SETS[e.T], i = set.indexOf(e), href = x => x ? '#essay-' + x.id : '', tab = e.T === 'T1' ? 'task1' : 'task2';
    const sub = e.T === 'T1' ? `Task 1 · ${e.group}` : `Task 2 · ${e.type} · ${gname[e.group]}`;
    let b = headRow(e.id, e.title, sub, '#' + tab, href(set[i - 1]), href(set[i + 1])) + '</div>' +
      `<div><p class="quest">${esc(e.promptEn)}</p><p class="soft">${esc(e.promptVi)}</p></div>`;
    if (e.img) b += `<div><button type="button" class="chart" data-a="zoom" aria-label="Phóng to biểu đồ"><img src="${e.img}" alt="${esc(e.caption.replace(/^SỐ LIỆU TỰ DỰNG[\s\S]*?con số\.\s*/, '') || e.title)}"></button></div>`;
    if (e.made) b += '<p class="warn">Số liệu trong hình là tự dựng cho khớp đề đã thi. Hãy học cách nhóm và nối câu, đừng học con số.</p>';
    b += pathPick();
    if (!self() && !e.lite) b += `<div class="seg steps" role="group" aria-label="Mức trợ giúp">${MODES.map(([k, t]) => `<button type="button" data-a="mode" data-v="${k}" aria-pressed="${P.mode === k}">${t}</button>`).join('')}</div>`;
    b += self() ? exam(e) : (P.mode === '4' ? modelHtml(e) : P.mode === 'o' ? outlineStep(e) : warm(e) + '<div id="task"></div><button class="btn quiet" type="button" data-a="mode" data-v="4">Đọc cả bài mẫu</button>');
    layout(e.T, e.id, b);
    if (self()) bindExam(e); else if (P.mode !== '4' && P.mode !== 'o') drawTask(e);
  }
  /* Dàn ý kiểu: lập trường, nhượng bộ, phản biện, khung câu mở đoạn */
  function outlineHtml(e, ask) {
    const t1 = e.T === 'T1', o = t1 ? null : D.outline.T2[e.id], cut = s => s.slice(s.indexOf(' — ') + 3), nm = s => s.slice(0, s.indexOf(' — '));
    const li = a => `<ul class="ol">${a.map(([k, x]) => `<li>${k ? `<b>${esc(k)}:</b> ` : ''}${esc(x)}</li>`).join('')}</ul>`, first = k => e.paragraphs[k].sentences[0].en, whole = k => e.paragraphs[k].sentences.map(s => s.en).join(' ');
    const parts = t1 ? [
      ['Thì', 'Hình này dùng thì nào?', li([['', D.outline.tense(e.id)]])],
      ['Cách chia nhóm', 'Bạn sẽ chia hình thành hai nhóm nào?', li([['', e.outlineNote[0].replace(/^Chia theo:?\s*/, '').replace(/^./, c => c.toUpperCase())], ['Vì sao', e.outlineNote[1]]])],
      ['Overview', 'Nét lớn nhất của hình là gì?', li([['', cut(e.outline[1])]])],
      ['Thân bài 1', 'Nhóm đầu tiên gồm những gì?', li([['', cut(e.outline[2])]])],
      ['Thân bài 2', 'Nhóm còn lại gồm những gì?', li([['', cut(e.outline[3])]])],
      ['Mẹo tránh bẫy', 'Hình này dễ sai ở đâu?', li([['', e.outlineNote[2]]])],
      ['Khung câu mở đoạn', 'Bạn sẽ mở từng đoạn bằng câu nào?', frame([['Mở bài', whole(0)], ['Overview', whole(1)], ['Thân bài 1', first(2)], ['Thân bài 2', first(3)]])]
    ] : [
      ['Đọc đề', 'Đề hỏi gì, từ nào dễ bỏ sót?', li([['Dạng đề', e.type.split(' · ').filter(x => !/^(KT|Cấu trúc)/.test(x)).join(' · ')], ...(o.note ? [['Lưu ý', o.note]] : [])])],
      ['Lập trường', 'Bạn đứng về phía nào, trong điều kiện nào?', li([['', o.pos]])],
      ['Thân bài 1', 'Ý đầu tiên là gì? Giải thích và ví dụ ra sao?', li(o.b1)],
      ['Thân bài 2', 'Ý thứ hai là gì? Có phản biện lại thân bài 1 không?', li(o.b2)],
      ['Khung câu mở đoạn', 'Bạn sẽ mở từng đoạn bằng câu nào?', frame(o.fr || [['Mở bài', whole(0)], ['Thân bài 1', first(1)], ['Thân bài 2', first(2)], ['Kết bài', first(3)]])]
    ];
    function frame(a) { return `<div class="frame">${a.map(([k, x]) => `<p><b>${k}.</b> <span lang="en">${esc(x)}</span></p>`).join('')}</div>`; }
    return ask ? parts.map(([h, q, b], i) => `<details class="step"${i ? '' : ' open'}><summary>${h}<span>${q}</span></summary>${b}</details>`).join('')
      : `<div class="stack">${parts.map(([h, , b]) => `<div><h3>${h}</h3>${b}</div>`).join('')}</div>`;
  }
  const outlineStep = e => `<div class="stack" id="ostep"><div class="row end"><div><h2>${e.lite ? 'Dàn ý mẫu' : 'Dàn ý của bài mẫu'}</h2><p class="soft">Đọc câu hỏi, nghĩ câu trả lời của mình rồi bấm mở từng phần.</p></div><button class="btn quiet" type="button" data-a="openall">Mở hết</button></div>
    <div>${outlineHtml(e, true)}</div>${e.T === 'T2' ? '<p class="small soft">Mỗi ý nên đi theo chuỗi: luận điểm → lý do → cơ chế → hệ quả → ví dụ → giới hạn.</p>' : ''}
    <div class="row">${e.lite ? '<button class="btn main" type="button" data-a="path" data-v="self">Tự viết bài này</button><span class="soft">Đề này chưa có bài mẫu.</span>' : '<button class="btn main" type="button" data-a="mode" data-v="a">Sang bước ghép cụm</button>'}</div></div>`;
  function warm(e) {
    const t1 = e.T === 'T1';
    return `<details><summary>Khởi động: ${t1 ? 'đọc hình và dàn ý' : 'bẫy dịch và dàn ý'}</summary><div class="stack">
      ${e.traps.length ? `<table><thead><tr><th>Ý tiếng Việt</th><th>Đừng viết</th><th>Nên viết</th></tr></thead><tbody>${e.traps.map(t => `<tr><td>${esc(t.vi)}</td><td class="no">${esc(t.bad)}</td><td class="yes">${esc(t.good)}</td></tr>`).join('')}</tbody></table>` : ''}
      ${t1 ? e.facts.map(t => `<table><tbody>${t.map(r => `<tr>${r.map((c, k) => k ? `<td>${esc(c)}</td>` : `<th>${esc(c)}</th>`).join('')}</tr>`).join('')}</tbody></table>`).join('') : ''}
      ${outlineHtml(e)}
      ${e.keyLine ? `<div class="cue"><p class="quest">${esc(e.keyLine.en)}</p><p>${esc(e.keyLine.vi)}</p></div>` : ''}</div></details>`;
  }
  const skeleton = s => s.split(' ').map(w => w.replace(/[A-Za-z][A-Za-z'’]*/g, m => m[0] + '_'.repeat(Math.max(0, m.length - 1)))).join(' ');
  function drawTask(e) {
    const f = flat(e), x = f[P.i], s = x.sent, box = $('#task'), m1 = P.mode === '1', r = P.res;
    if (!box) return;
    if (P.mode === 'a' || P.mode === 'b') return drawHelp(e, x, box);
    const hints = m1 || P.more ? s.hints : s.hints.slice(0, s.hints.length <= 3 ? 2 : 3);
    const shown = P.hint ? s.en.split(' ').slice(0, P.hint).join(' ') + (P.hint < s.en.split(' ').length ? ' …' : '') : '';
    const need = r && +st.set.threshold && r.score < +st.set.threshold && !P.re;
    box.innerHTML = `<div class="task"><div class="hd"><b>Câu ${P.i + 1} / ${f.length}</b><span>${esc(x.para.name)}${s.lbl ? ' · ' + esc(s.lbl.toLowerCase()) : ''}</span></div>
      <div class="bar"><i style="width:${f.filter(y => lvl(y.key) >= 3).length / f.length * 100}%"></i></div>
      <div><p class="vi">${esc(s.vi)}</p>
      ${hints.length ? `<div class="chips">${hints.map(h => `<span class="chip">${esc(h)}</span>`).join('')}</div>` : ''}
      ${!s.hints.length && (m1 || P.more) ? `<p class="skel" aria-label="Chữ cái đầu của từng từ">${esc(skeleton(s.en))}</p>` : ''}
      ${m1 && s.trapNote ? `<p class="small soft" style="margin-top:10px">${esc(s.trapNote)}</p>` : ''}
      ${shown ? `<p style="margin-top:10px"><b>${esc(shown)}</b></p>` : ''}</div>
      ${r ? `<div class="stack"><div class="row end"><span class="score">${r.shown ? 'Đã xem đáp án' : r.score + '%'}</span><button class="btn quiet" type="button" data-a="say" data-say="${esc(s.en)}">Nghe câu mẫu</button></div>
        ${r.shown ? `<p class="diff">${esc(s.en)}</p>` : `<p class="diff">${diffHtml(r.ops)}</p>${r.score < 100 ? `<p class="small soft">Gạch ngang là từ sai hoặc thừa. Gạch chân là từ còn thiếu.</p>` : ''}`}
        ${need ? `<label class="f">Gõ lại câu đúng để nhớ<textarea class="lines" id="retype" rows="3" lang="en" autocapitalize="off" autocomplete="off" spellcheck="false"></textarea></label><p id="reMsg" class="small" role="status"></p>` : ''}
        <div class="row">${need ? `<button class="btn main" type="button" data-a="recheck">Kiểm tra lại</button>` : ''}<button class="btn${need ? ' quiet' : ' main'}" type="button" data-a="next">${P.i + 1 < f.length ? 'Câu tiếp' : 'Xem cả bài'}</button><button class="btn quiet" type="button" data-a="again">Làm lại câu này</button>${srsBtn(x.key)}</div></div>`
      : `<div class="stack"><textarea class="lines" id="answer" rows="3" lang="en" autocapitalize="off" autocomplete="off" spellcheck="false" aria-label="Viết câu tiếng Anh" placeholder="Viết câu tiếng Anh ở đây">${esc(P.text)}</textarea>
        <div class="row"><button class="btn main" type="button" data-a="check">Kiểm tra</button><button class="btn quiet" type="button" data-a="hint">Mở thêm 1 từ</button>${!m1 && !P.more ? '<button class="btn quiet" type="button" data-a="more">Hiện gợi ý</button>' : ''}<button class="btn quiet" type="button" data-a="reveal">Xem đáp án</button></div></div>`}
      <div class="row end"><button class="btn quiet" type="button" data-a="jump" data-v="${P.i - 1}" ${P.i ? '' : 'disabled'}>Câu trước</button><button class="btn quiet" type="button" data-a="jump" data-v="${P.i + 1}" ${P.i + 1 < f.length ? '' : 'disabled'}>Bỏ qua</button></div></div>`;
    const inp = $('#retype') || $('#answer');
    if (inp && P.focus) inp.focus({ preventScroll: true }); else if (r && P.focus) { const n = $('[data-a=next]', box); n && n.focus({ preventScroll: true }); }
  }
  function finish(e, score, shown, ops) {
    const x = flat(e)[P.i], o = st.sent[x.key];
    S.put('sent', x.key, { best: Math.max(score, o ? o.best : 0), n: (o ? o.n : 0) + 1, lv: 3 }); S.tick();
    P.res = { score, ops, shown }; P.re = false; P.focus = true;
    if (shown || score < 85) { const isNew = S.enroll(x.key, P.text ? { last: P.text.slice(0, 400) } : null, true); if (isNew) toast('Câu này đã vào phần Ôn tập.'); }
    remember(); drawTask(e); drawNav(); $('#list').innerHTML = rows(e.T, e.id); if (!shown) DY.did('write');
  }
  /* Hai bậc đầu của lối mớm chữ: ghép cụm và điền chữ */
  function chunks(s) {
    const w = s.split(' '), size = Math.max(w.length < 7 ? 1 : 2, Math.ceil(w.length / 8)), out = []; let c = [];
    w.forEach(x => { c.push(x); if (c.length >= size || /[,;:.]$/.test(x)) { out.push(c.join(' ')); c = []; } });
    if (c.length) out.push(c.join(' ')); return out;
  }
  const WORD = /^([^A-Za-z]*)([A-Za-z][A-Za-z'’-]*)(.*)$/;
  /* Chọn khoảng một phần ba số từ để che, ưu tiên từ mang nghĩa */
  function gaps(s) {
    const w = s.split(' '), ok = w.map((x, i) => { const m = WORD.exec(x); return m && m[2].length > 3 && !STOPW.has(m[2].toLowerCase()) ? i : -1; }).filter(i => i >= 0);
    const want = Math.max(1, Math.round(w.length / 3)), step = Math.max(1, ok.length / want), out = new Set();
    for (let k = 0; k < ok.length && out.size < want; k += step) out.add(ok[Math.floor(k)]);
    if (!out.size) out.add(w.reduce((b, x, i) => x.length > w[b].length ? i : b, 0));
    return out;
  }
  const gapText = s => { const g = gaps(s); return s.split(' ').map((x, i) => g.has(i) ? skeleton(x) : x).join(' '); };
  function drawHelp(e, x, box) {
    const f = flat(e), s = x.sent, build = P.mode === 'a';
    if (P.for !== P.mode + x.key) {
      P.for = P.mode + x.key; P.ok = false; P.built = []; P.bad = -1;
      const parts = chunks(s.en); P.bank = parts.slice();
      for (let k = 0; k < 5 && (k === 0 || (P.bank.join() === parts.join() && parts.length > 1)); k++)
        for (let i = P.bank.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [P.bank[i], P.bank[j]] = [P.bank[j], P.bank[i]]; }
    }
    const g = build ? null : gaps(s.en);
    const work = P.ok ? `<p class="diff yes">${esc(s.en)}</p>${s.trapNote ? `<p class="small soft">${esc(s.trapNote)}</p>` : ''}<div class="row"><button class="btn main" type="button" data-a="next">${P.i + 1 < f.length ? 'Câu tiếp' : build ? 'Sang bước điền chữ' : 'Sang bước tự viết'}</button><button class="btn quiet" type="button" data-a="say" data-say="${esc(s.en)}">Nghe câu này</button><button class="btn quiet" type="button" data-a="again">Làm lại</button>${srsBtn(x.key)}</div>`
      : build ? `<div class="built" aria-label="Câu đang ghép">${P.built.map((b, k) => `<button type="button" class="piece${P.bad >= 0 && k >= P.bad ? ' off' : ''}" data-a="unpick" data-v="${k}">${esc(P.bank[b])}</button>`).join('') || '<span class="soft">Bấm các cụm bên dưới theo đúng thứ tự</span>'}</div>
        <div class="chips">${P.bank.map((t, k) => P.built.includes(k) ? '' : `<button type="button" class="piece" data-a="piece" data-v="${k}">${esc(t)}</button>`).join('')}</div>
        <p class="small" role="status">${P.bad >= 0 ? 'Các cụm bị gạch chưa đúng chỗ. Bấm vào cụm để lấy ra.' : ''}</p>
        <div class="row"><button class="btn pencil" type="button" data-a="feed">Mớm 1 cụm</button><button class="btn quiet" type="button" data-a="again">Xếp lại từ đầu</button></div>`
      : `<p class="gap">${s.en.split(' ').map((w, i) => { if (!g.has(i)) return esc(w); const m = WORD.exec(w), r = m[2].slice(1); return `<span class="nb">${esc(m[1] + m[2][0])}<input type="text" id="g${i}" data-r="${esc(r)}" data-w="${esc(m[2])}" style="width:${r.length + 1.5}ch" lang="en" autocapitalize="off" autocomplete="off" spellcheck="false" aria-label="Từ bắt đầu bằng ${esc(m[2][0])}, ${m[2].length} chữ cái">${esc(m[3])}</span>`; }).join(' ')}</p>
        <p class="small" id="gMsg" role="status"></p><div class="row"><button class="btn main" type="button" data-a="gcheck">Kiểm tra</button><button class="btn pencil" type="button" data-a="feed">Mớm 1 chữ</button></div>`;
    box.innerHTML = `<div class="task"><div class="hd"><b>Câu ${P.i + 1} / ${f.length}</b><span>${esc(x.para.name)}${s.lbl ? ' · ' + esc(s.lbl.toLowerCase()) : ''}</span></div>
      <div class="bar"><i style="width:${f.filter(y => lvl(y.key) >= NEED[P.mode]).length / f.length * 100}%"></i></div>
      <div><p class="vi">${esc(s.vi)}</p>${s.hints.length && !build ? `<div class="chips">${s.hints.map(h => `<span class="chip">${esc(h)}</span>`).join('')}</div>` : ''}</div>
      <div class="stack">${work}</div>
      <div class="row end"><button class="btn quiet" type="button" data-a="jump" data-v="${P.i - 1}" ${P.i ? '' : 'disabled'}>Câu trước</button><button class="btn quiet" type="button" data-a="jump" data-v="${P.i + 1}" ${P.i + 1 < f.length ? '' : 'disabled'}>Bỏ qua</button></div></div>`;
    if (P.ok) $('[data-a=next]', box).focus({ preventScroll: true });
    else if (!build && P.focus) { const n = $('.gap input', box); n && n.focus({ preventScroll: true }); }
  }
  function helped(e) {
    const x = flat(e)[P.i], o = st.sent[x.key];
    S.put('sent', x.key, { best: o ? o.best : 0, n: (o ? o.n : 0) + 1, lv: Math.max(lvl(x.key), NEED[P.mode]) }); S.tick(); if (P.mode === 'b') DY.did('fill');
    P.ok = true; drawTask(e); $('#list').innerHTML = rows(e.T, e.id);
  }
  function tryBuild(e) {
    const en = flat(e)[P.i].sent.en, parts = chunks(en), now = P.built.map(i => P.bank[i]);
    if (now.length < parts.length) { P.bad = -1; return drawTask(e); }
    P.bad = now.findIndex((t, i) => t !== parts[i]);
    if (P.bad < 0) helped(e); else drawTask(e);
  }
  const gapOk = i => { const v = i.value.trim().toLowerCase().replace(/’/g, "'"), n = s => s.toLowerCase().replace(/’/g, "'"); return v === n(i.dataset.r) || v === n(i.dataset.w); };
  function goto(e, i) {
    const nx = { a: 'b', b: '1' }[P.mode];
    if (i >= flat(e).length && nx) { P.mode = nx; S.setOpt('step', nx); P.i = 0; P.res = null; P.text = ''; remember(); essay(e.id); $('#task').scrollIntoView({ block: 'center' }); toast(nx === 'b' ? 'Bước 2: điền chữ còn thiếu.' : 'Bước 3: tự viết cả câu, vẫn có gợi ý.'); return; }
    P.for = '';
    const f = flat(e); if (i >= f.length) { P.mode = '4'; P.i = 0; P.res = null; P.text = ''; remember(); essay(e.id); scrollTo(0, 0); return; }
    Object.assign(P, { i: Math.max(0, i), text: '', hint: 0, more: false, res: null, re: false }); remember(); drawTask(e);
  }
  function modelHtml(e) {
    return `${self() ? '' : '<div class="row"><button class="btn main" type="button" data-a="path" data-v="self">Thử tự làm bài này</button></div>'}<div class="row end"><h2>Bài mẫu, ${flat(e).reduce((n, x) => n + S.words(x.sent.en), 0)} chữ</h2><button class="btn main" type="button" data-a="playall">Nghe cả bài</button></div>
      <details><summary>Dàn ý của bài mẫu</summary>${outlineHtml(e)}</details><p class="soft small">Bấm vào một câu để tập lại câu đó.</p>${wordList(flat(e).map(x => x.sent.en))}<div class="ans">${e.paragraphs.map((p, pi) => `<div class="para"><h3>${esc(p.name)}</h3><p style="margin:6px 0">${p.sentences.map((s, si) => `<button type="button" data-a="pick" data-v="${pi}:${si}" data-say="${esc(s.en)}">${gloss(s.en)}</button>`).join(' ')}</p><p class="soft">${esc(p.sentences.map(s => s.vi).join(' '))}</p>${p.note ? `<p class="small" style="margin-top:6px"><b>Ghi chú.</b> ${esc(p.note)}</p>` : ''}</div>`).join('')}</div>`;
  }

  /* Thi thử */
  const CHECK = [['spell', 'Đã soát chính tả, số ít và số nhiều, đuôi -ed và -ing'], ['be', 'Không thiếu động từ be trước tính từ'], ['comma', 'Không nối hai mệnh đề độc lập chỉ bằng dấu phẩy']];
  const CHECK2 = { T1: [['over', 'Có overview nêu nét lớn, không kèm số lẻ'], ['data', 'Mọi con số khớp với hình, đúng đơn vị']], T2: [['ex', 'Mỗi thân bài có ít nhất một ví dụ cụ thể'], ['end', 'Kết bài chốt rõ lập trường']] };
  const PLAN = {
    T1: [['tense', 'Dùng thì nào, vì sao?'], ['main', 'Overview: nét lớn nhất của hình là gì?'], ['g1', 'Thân bài 1: nhóm 1 gồm những gì, vì sao?'], ['g2', 'Thân bài 2: nhóm 2 gồm những gì, vì sao?']],
    T2: [['ask', 'Đề hỏi gì, từ nào dễ bỏ sót?'], ['pos', 'Lập trường: bạn đứng về phía nào, trong điều kiện nào?'], ['b1', 'Thân bài 1: luận điểm → lý do → ví dụ → giới hạn'], ['b2', 'Thân bài 2: luận điểm hoặc phản biện → lý do → ví dụ']]
  };
  let X = { key: '', run: false, end: 0, h: 0 };
  const dkey = e => e.T + ':' + e.id, full = e => e.T === 'T1' ? 1200 : 2400, minW = e => e.T === 'T1' ? 150 : 250;
  const draft = e => st.draft[dkey(e)] || { text: '', left: full(e), sub: 0 };
  const TASK = { T1: ['WRITING TASK 1', 'You should spend about 20 minutes on this task.', 'Summarise the information by selecting and reporting the main features, and make comparisons where relevant.', 'Write at least 150 words.'],
    T2: ['WRITING TASK 2', 'You should spend about 40 minutes on this task. Write about the following topic:', 'Give reasons for your answer and include any relevant examples from your own knowledge or experience.', 'Write at least 250 words.'] };
  /* Phòng thi: chiếm cả màn hình, dùng chung bài nháp và đồng hồ với trang đề */
  function room(e) {
    openEssay(e); const d = draft(e), t = TASK[e.T], w = +st.set.split || 50;
    delete main.dataset.kind;
    main.innerHTML = `<div class="room" style="--l:${w}%"><header class="rbar"><b class="rname">${e.T === 'T1' ? 'Task 1' : 'Task 2'}</b><span class="clock" id="xclock">${mmss(xleft(e))}</span>
      <div class="row"><button class="btn pencil" type="button" data-a="xrun">${d.left != null && d.left < full(e) ? 'Tính giờ tiếp' : 'Bắt đầu tính giờ'}</button><button class="btn main" type="button" data-a="xsub">${d.sub ? 'Nộp lại' : 'Nộp bài'}</button><a class="btn quiet" href="#essay-${e.id}">Thoát</a></div></header>
      <section class="rq stack" aria-label="Đề bài" tabindex="0" lang="en"><h1>${t[0]}</h1><p>${t[1]}</p><p class="cue rprompt" id="xprompt">${esc(e.promptEn)}</p><p>${t[2]}</p><p>${t[3]}</p>${e.img ? `<button type="button" class="chart" data-a="zoom" aria-label="Phóng to biểu đồ"><img src="${e.img}" alt="Biểu đồ của đề"></button>` : ''}</section>
      <div class="rbarx" id="rsplit" role="separator" tabindex="0" aria-orientation="vertical" aria-label="Kéo để đổi độ rộng hai bên" aria-valuemin="30" aria-valuemax="70" aria-valuenow="${w}"></div>
      <section class="ra" aria-label="Bài viết"><textarea id="xtext" lang="en" autocomplete="off" autocapitalize="sentences" spellcheck="false" aria-label="Bài viết của bạn" placeholder="Viết bài ở đây">${esc(d.text || '')}</textarea><footer class="rfoot"><p id="xwords" role="status"></p><div id="xcopy"></div></footer></section></div>`;
    bindExam(e); bindSplit(); if (innerWidth > 859) $('#xtext').focus({ preventScroll: true });
  }
  function bindSplit() {
    const b = $('#rsplit'), box = $('.room');
    const to = (v, save) => { v = Math.max(30, Math.min(70, Math.round(v))); box.style.setProperty('--l', v + '%'); b.setAttribute('aria-valuenow', v); if (save) S.setOpt('split', v); return v; };
    b.onpointerdown = e => { b.setPointerCapture(e.pointerId); let v = 0; const r = box.getBoundingClientRect(); b.onpointermove = m => { v = to((m.clientX - r.left) / r.width * 100); }; b.onpointerup = b.onpointercancel = () => { b.onpointermove = b.onpointerup = b.onpointercancel = null; if (v) to(v, true); }; e.preventDefault(); };
    b.onkeydown = e => { const k = { ArrowLeft: -5, ArrowRight: 5 }[e.key]; if (k) { e.preventDefault(); to(+b.getAttribute('aria-valuenow') + k, true); } };
  }
  /* Giám khảo không tính phần chép nguyên từ đề, nên trừ khỏi số chữ và chỉ ra chỗ chép */
  function drawCopy(e, text) {
    const src = e.promptEn, c = WD.copied(text, src), n = c.reduce((s, m) => s + S.words(text.slice(m.a, m.z)), 0), box = $('#xcopy'), pr = $('#xprompt');
    const html = c.length ? `<div class="warn copyw"><p><b>Chép từ đề: ${n} chữ.</b> Hãy viết lại bằng lời của bạn, vì giám khảo không tính phần này.</p>${uniq(c.map(m => text.slice(m.a, m.z))).map(x => `<p lang="en">“${esc(x)}”</p>`).join('')}</div>` : '';
    if (box && box.innerHTML !== html) box.innerHTML = html;
    if (pr) { const on = new Uint8Array(src.length); c.forEach(m => on.fill(1, m.pa, m.pz)); let o = '', i = 0; while (i < src.length) { let j = i; while (j < src.length && on[j] === on[i]) j++; o += on[i] ? `<mark>${esc(src.slice(i, j))}</mark>` : esc(src.slice(i, j)); i = j; } pr.innerHTML = o; }
    return n;
  }
  function exam(e) {
    const d = draft(e);
    return `<div class="row"><a class="btn main" href="#exam-${e.id}">Mở màn hình thi</a><span class="small soft">Đề bên trái, bài viết bên phải, giống thi trên máy tính.</span></div><details${d.sub ? '' : ' open'}><summary>Lập ý trước khi viết</summary><div class="exam plan">${PLAN[e.T].map(([k, q]) => `<label class="f">${q}<textarea class="lines" id="pl-${k}" data-plan="${k}" rows="2">${esc((d.plan || {})[k] || '')}</textarea></label>`).join('')}</div></details>
      <div class="exam"><div class="stack"><div class="row end"><span class="clock" id="xclock">${mmss(d.left == null ? full(e) : d.left)}</span><span id="xwords"></span></div>
      <textarea class="lines big" id="xtext" lang="en" autocomplete="off" spellcheck="false" aria-label="Bài viết của bạn" placeholder="Viết cả bài ở đây">${esc(d.text || '')}</textarea><div id="xcopy"></div>
      <div class="row"><button class="btn pencil" type="button" data-a="xrun">${X.run && X.key === dkey(e) ? 'Tạm dừng' : 'Bắt đầu tính giờ'}</button><button class="btn main" type="button" data-a="xsub">${d.sub ? 'Nộp lại' : 'Nộp bài'}</button><button class="btn quiet" type="button" data-a="xnew">Viết lại từ đầu</button></div></div>
      ${d.sub ? `<div class="stack" id="selfchk"><h2>Tự soát</h2><div>${[...CHECK2[e.T], ...CHECK].map(([k, t]) => `<label class="c"><input type="checkbox" id="chk-${k}" data-chk="${k}"${d.chk && d.chk[k] ? ' checked' : ''}>${t}</label>`).join('')}</div>
        <button class="btn main" type="button" data-a="ai-w">${d.fb ? 'Nhờ AI chấm lại' : 'Nhờ AI chấm'}</button><details><summary>${e.lite ? 'So với dàn ý mẫu' : 'So với bài mẫu'}</summary>${e.lite ? outlineHtml(e) : modelHtml(e).replace(/data-a="pick"/g, 'data-a="say"')}</details></div>` : ''}</div>
      <div class="fb" id="fb">${d.fb ? feedback(d.fb) : ''}</div>`;
  }
  let dT = 0;
  function keepDraft(e, extra) { clearTimeout(dT); dT = 0; const t = $('#xtext'), pl = {}; $$('[data-plan]').forEach(p => { pl[p.dataset.plan] = p.value; }); S.put('draft', dkey(e), Object.assign({}, draft(e), t ? { text: t.value } : {}, $('[data-plan]') ? { plan: pl } : {}, { left: xleft(e) }, extra)); }
  const xleft = e => X.run && X.key === dkey(e) ? Math.max(0, Math.round((X.end - Date.now()) / 1000)) : (draft(e).left == null ? full(e) : draft(e).left);
  function xstop(e) { if (!X.run) return; const l = xleft(e); clearInterval(X.h); X.run = false; keepDraft(e, { left: l }); }
  function bindExam(e) {
    const t = $('#xtext'), w = $('#xwords');
    let cT = 0;
    const copy1 = () => { cT = 0; if (!t.isConnected) return; const c = drawCopy(e, t.value), n = S.words(t.value) - c; w.textContent = c ? `${n} / ${minW(e)} chữ, đã trừ ${c} chữ chép từ đề` : `${n} / ${minW(e)} chữ`; w.className = n >= minW(e) ? 'yes' : 'soft'; };
    const cnt = () => { if (!cT) cT = setTimeout(copy1, 250); };
    t.oninput = () => { cnt(); if (!dT) dT = setTimeout(() => { if (t.isConnected) keepDraft(e); }, 2000); };
    t.onblur = () => { if (t.isConnected && t.value !== (draft(e).text || '')) keepDraft(e); };
    $$('[data-plan]').forEach(p => { p.oninput = () => { if (!dT) dT = setTimeout(() => { if (t.isConnected) keepDraft(e); }, 2000); }; p.onchange = () => { if (t.isConnected) keepDraft(e); }; });
    copy1();
  }
  function xrun(e) {
    if (X.run) { xstop(e); $('[data-a=xrun]').textContent = 'Tính giờ tiếp'; return; }
    let l = xleft(e); if (l <= 0) l = full(e);
    X = { key: dkey(e), run: true, end: Date.now() + l * 1000, h: 0 };
    X.h = setInterval(() => {
      const c = $('#xclock'), n = xleft(e); if (c) c.textContent = mmss(n);
      if (n <= 0) { xstop(e); V.chime(); toast('Hết giờ. Hãy nộp bài.'); const b = $('[data-a=xrun]'); if (b) b.textContent = 'Bắt đầu tính giờ'; }
    }, 500);
    $('[data-a=xrun]').textContent = 'Tạm dừng'; $('#xtext').focus();
  }

  /* ---------- Ôn tập ---------- */
  let R = null; const RF = { q: '', k: 'all' };
  const inDays = c => { const n = Math.round((c.due - S.midnight(0)) / S.DAY); return c.due <= Date.now() ? 'Đến hạn' : n <= 0 ? 'Hôm nay' : n === 1 ? 'Ngày mai' : `Sau ${n} ngày`; };
  const planTxt = p => p.iv === 0 ? '10 phút' : p.iv < 30 ? p.iv + ' ngày' : Math.round(p.iv / 30) + ' tháng';
  function review() {
    const due = dueCards();
    if (R && R.q.length) return reviewCard();
    const all = S.cards().filter(card);
    main.innerHTML = `<div class="view wide wrap stack"><h1>${due.length ? `${due.length} thẻ đến hạn` : R ? `Xong ${R.n} thẻ` : all.length ? 'Chưa có thẻ nào đến hạn' : 'Chưa có thẻ ôn'}</h1>
      <p class="soft">${all.length ? `Bạn đang giữ ${all.length} thẻ. Thẻ nhớ tốt sẽ quay lại thưa dần, thẻ quên quay lại sau 10 phút.` : 'Câu viết dưới 85% tự vào đây. Ở Speaking, bấm “Thêm vào ôn tập” để ôn câu trả lời hoặc bộ từ.'}</p>
      <div class="row">${due.length ? `<button class="btn main" type="button" data-a="r-start">Ôn ${Math.min(20, due.length)} thẻ</button>` : ''}<button class="btn" type="button" data-a="r-add">Tạo thẻ riêng</button></div>
      <a class="errlink" href="#errors"><b>Sổ lỗi từ Error Log</b><span class="soft">${ER.has() ? `Còn ${ER.left()} lỗi Writing chưa sửa. Che đáp án, viết lại, rồi tick thẳng vào Sheet.` : 'Che đáp án, viết lại câu sai cũ, rồi tick thẳng vào Sheet.'}</span></a>
      ${all.length ? `<section class="qa"><h2>Các thẻ đang giữ</h2><div class="exam" style="gap:10px"><input type="search" id="rq" placeholder="Tìm thẻ" aria-label="Tìm thẻ" value="${esc(RF.q)}"><select id="rk" aria-label="Loại thẻ">${['all', 'Viết', 'Nói', 'Từ vựng', 'Paraphrase', 'Thẻ riêng'].map(k => `<option value="${k}"${RF.k === k ? ' selected' : ''}>${k === 'all' ? 'Tất cả loại thẻ' : k}</option>`).join('')}</select></div><div id="rlist"></div></section>` : ''}</div>`;
    drawCards();
  }
  function drawCards() {
    const box = $('#rlist'); if (!box) return; const q = RF.q.toLowerCase();
    const a = S.cards().map(id => [id, card(id), st.srs[id]]).filter(([, c]) => c && (RF.k === 'all' || c.label === RF.k) && (!q || (c.front + c.back + c.src).toLowerCase().includes(q))).sort((x, y) => (y[2].lapses || 0) - (x[2].lapses || 0) || x[2].due - y[2].due);
    box.innerHTML = a.slice(0, 100).map(([id, c, s]) => `<div class="err"><p><b>${esc(c.front.length > 160 ? c.front.slice(0, 159) + '…' : c.front)}</b></p><p>${esc(c.back.length > 200 ? c.back.slice(0, 199) + '…' : c.back)}</p>${s.last ? `<p class="small no">${esc(s.last)}</p>` : ''}
      <div class="row end small"><span class="soft">${esc(c.src)} · ${inDays(s)}${s.lapses ? ` · sai ${s.lapses} lần` : ''}</span><span class="row">${c.href ? `<a href="${c.href}">Mở bài</a>` : ''}<button class="btn quiet" type="button" data-a="r-del" data-v="${esc(id)}">Bỏ thẻ</button></span></div></div>`).join('') + (a.length > 100 ? `<p class="soft">Còn ${a.length - 100} thẻ nữa. Dùng ô tìm để lọc.</p>` : '') || '<p class="soft" style="margin-top:14px">Không có thẻ nào khớp.</p>';
  }
  function reviewCard() {
    const id = R.q[0], c = card(id), s = st.srs[id], ask = id.slice(0, 2) === 'W:' && VW.mode !== 'flip' && c ? askOf(W.byId.get(id)) : null;
    if (!c || !s) { R.q.shift(); return review(); }
    const total = R.n + R.q.length, r = R.res, hot = r && r.ops ? (r.score === 100 ? 3 : r.score >= 85 ? 2 : r.score >= 60 ? 1 : 0) : ask && R.open ? R.hot : -1;
    const grades = `<div class="grade">${['Quên', 'Khó', 'Nhớ', 'Dễ'].map((t, g) => `<button class="btn${g === hot ? ' hot' : ''}" type="button" data-a="r-rate" data-v="${g}">${t}<small>${planTxt(S.plan(s, g))}</small></button>`).join('')}</div>`;
    main.innerHTML = `<div class="view wrap stack"><div class="row end"><b>Thẻ ${R.n + 1} / ${total}</b><button class="btn quiet" type="button" data-a="r-end">Dừng ôn</button></div>
      <div class="task"><div class="hd"><b>${c.label === 'Nói' ? 'Trả lời thành tiếng' : c.label === 'Viết' ? 'Viết câu tiếng Anh' : ask ? (ask.need ? 'Điền từ còn thiếu' : 'Gõ từ tiếng Anh') : c.label === 'Từ vựng' ? 'Nói từ tiếng Anh' : 'Nhớ lại'}</b><span class="soft">${esc(c.src)}</span></div>
      <div class="face">${ask ? `<div class="askcard stack">${ask.html}${R.open ? '' : askForm(ask, R)}</div>` : `<p class="vi" style="white-space:pre-line">${esc(c.front)}</p>`}</div>
      ${r || R.open ? `<div class="stack">${ask ? resLine(ask, R) : ''}${r && r.ops ? `<span class="score">${r.score}%</span><p class="diff">${diffHtml(r.ops)}</p>` : `<p class="diff">${esc(c.back)}</p>${c.vi ? `<p class="soft" style="white-space:pre-line">${esc(c.vi)}</p>` : ''}`}
        <button class="btn quiet" type="button" data-a="say" data-say="${esc(c.back)}">Nghe mẫu</button>${grades}</div>`
        : c.kind === 'write' ? `<div class="stack"><textarea class="lines" id="rtext" rows="3" lang="en" autocapitalize="off" autocomplete="off" spellcheck="false" aria-label="Viết câu tiếng Anh"></textarea><div class="row"><button class="btn main" type="button" data-a="r-check">Kiểm tra</button><button class="btn quiet" type="button" data-a="r-open">Xem đáp án</button></div></div>`
          : ask ? '' : `<div><button class="btn main" type="button" data-a="r-open">Xem đáp án</button></div>`}</div></div>`;
    const f = $('#rtext') || $('#vans') || (r || R.open ? $('.grade .hot') : $('[data-a=r-open]')); if (f) f.focus({ preventScroll: true });
  }

  /* ---------- Từ vựng: thẻ lật ---------- */
  const VW = Object.assign({ topic: '', group: '', st: 'new', dir: 'en', order: 'new', mode: 'flip', last: '' }, st.set.vw, { q: '', tab: 'learn', filt: false });
  const SET = 10; // học 10 từ rồi test một lần
  let L = null; // phần đang học: { f: 'group' | 'topic' | '', v, kind: 'new' | 'srs' | 'all' }. null: màn hình chọn bài
  let K = null; // bộ thẻ đang học: { q: [từ], i, open, n: số lượt chấm, done: mã các từ đã chấm, left: số từ còn lại ngoài bộ này, pick: mở từ Danh sách }
  let served = new Set(); // từ đã đưa vào các bộ trước, để bộ sau không lặp lại
  const vState = w => w.tick ? 'tick' : S.inSrs(w.id) ? 'srs' : 'new';
  const vIn = (w, s) => s === 'all' || (s === 'tick' ? !!w.tick : s === 'srs' ? S.inSrs(w.id) : vState(w) === 'new');
  const vTick = (id, g, w) => { if (g >= 2 && id.slice(0, 2) === 'W:') W.tick(w || W.byId.get(id), 1); if (g >= 2 && id.slice(0, 2) === 'P:') PA.grade(id, -1); }; // Nhớ hoặc Dễ: tick luôn vào Sheet
  /* Gõ từ và điền câu: dùng chung cho trang Từ vựng và trang Ôn tập */
  const HOT = { right: 2, form: 1, near: 1, no: 0 };
  function askOf(w) {
    const g = VW.mode === 'gap' ? WD.gap(w) : null;
    return { w, need: g ? g.word : '', answer: g ? g.word : WD.target(w.en),
      html: g ? `<p class="gapq" lang="en">${esc(g.before)}<b aria-label="chỗ trống">______</b>${esc(g.after)}</p>${g.vi ? `<p class="soft">${esc(g.vi)}</p>` : ''}<p><b>Nghĩa của từ:</b> ${esc(w.vi)}</p>`
        : `<p class="w vn">${esc(w.vi)}</p>${VW.mode === 'gap' ? '<p class="soft small">Câu ví dụ không chứa đúng từ này, nên thẻ này chuyển sang gõ từ.</p>' : ''}` };
  }
  const askForm = (a, x) => `<form class="ask" data-ask><input type="text" id="vans" lang="en" autocapitalize="off" autocomplete="off" spellcheck="false" aria-label="${a.need ? 'Từ còn thiếu trong câu' : 'Gõ từ tiếng Anh'}" placeholder="${a.need ? 'Điền từ còn thiếu' : 'Gõ từ tiếng Anh'}" value="${esc(x.text || '')}">
    <p class="small" id="vmsg" role="status">${x.hint ? hintText(a, x.hint) : x.msg || ''}</p><div class="row"><button class="btn main">Kiểm tra</button><button class="btn quiet" type="button" data-a="v-hint">Gợi ý</button><button class="btn quiet" type="button" data-a="v-show">Xem đáp án</button></div></form>`;
  /* Gợi ý 1: chữ đầu mỗi từ. Từ gợi ý 2: hiện dần thêm chữ. */
  const hintText = (a, n) => 'Gợi ý: <b lang="en" class="hint">' + esc(a.answer.replace(/[A-Za-z']+/g, m => m.slice(0, n) + '_'.repeat(Math.max(0, m.length - n)))) + '</b>';
  function checkAsk(a, x) {
    x.text = $('#vans').value; const r = WD.check(x.text, a.w, a.need), say = m => { x.msg = m; $('#vmsg').textContent = m; $('#vans').focus(); };
    if (r === 'empty') { say('Hãy gõ từ trước, hoặc bấm Gợi ý.'); return false; }
    if (r === 'syn') { say('Đúng nghĩa rồi, nhưng thẻ này cần một từ khác. Thử lại nhé.'); return false; }
    x.res = r; x.hot = r === 'right' && x.hint ? 1 : HOT[r]; return true;
  }
  const resLine = (a, x) => !x.res ? '' : `<p class="${x.res === 'right' ? 'yes' : 'verdict'}">${{ right: x.hint ? 'Đúng, có dùng gợi ý.' : 'Đúng rồi.', form: 'Đúng từ, nhưng câu này cần dạng khác.', near: 'Gần đúng, sai chính tả.', no: 'Chưa đúng.' }[x.res]}</p>${x.res === 'right' ? '' : `<p>Bạn gõ <span class="no" lang="en">${esc(x.text)}</span>, đáp án là <span class="yes" lang="en">${esc(a.answer)}</span></p>`}`;
  /* Trạng thái thẻ đang mở ở trang nào thì dùng của trang đó */
  const askNow = () => route.tab === 'review' ? { w: W.byId.get(R.q[0]), x: R, draw: reviewCard } : { w: K.q[K.i], x: K, draw: vFlipTo };
  const clearAsk = x => { x.text = ''; x.msg = ''; x.hint = 0; x.res = null; x.hot = -1; };
  function vMatch(search) {
    const q = search ? VW.q.toLowerCase().trim() : '';
    return W.rows.filter(w => (!VW.topic || w.topic === VW.topic) && (!VW.group || w.group === VW.group) && vIn(w, VW.st) && (!q || (w.en + ' ' + w.vi + ' ' + w.syn).toLowerCase().includes(q)));
  }
  const deck = (q, left, more) => Object.assign({ q, i: 0, open: false, n: 0, done: new Set(), left }, more);
  /* Từ cốt lõi, một nhóm bài, một chủ đề, hoặc tất cả */
  const CORE = 'Từ cốt lõi', inL = (w, f, v) => !f || (f === 'core' ? !!w.core : w[f] === v);
  /* Bắt đầu một phần học: từ chưa học trước, rồi từ đang ôn, rồi tất cả */
  function learn(f, v) {
    const a = W.rows.filter(w => inL(w, f, v));
    L = { f, v, kind: a.some(w => vState(w) === 'new') ? 'new' : a.some(w => vState(w) === 'srs') ? 'srs' : 'all' };
    if (f === 'group') { VW.last = v; vSave(); }
    T = null; VW.tab = 'learn'; vDeck();
  }
  /* Một bộ 10 từ. next: lấy bộ kế tiếp, không lặp từ của bộ trước. Học theo nhóm thì đi theo thứ tự trong Sheet */
  function vDeck(next) {
    if (!next) served = new Set();
    const all = once(W.rows.filter(w => inL(w, L.f, L.v) && (L.kind === 'all' || vState(w) === L.kind)));
    let a = all.filter(w => !served.has(w.id));
    if (!a.length && all.length) { served = new Set(); a = all; }
    if (L.f === 'core') a.sort((x, y) => y.freq - x.freq); else if (L.f !== 'group') a.reverse();
    const q = a.slice(0, SET); q.forEach(w => served.add(w.id));
    K = deck(q, a.length - q.length);
  }
  /* Sheet vừa có bản mới: đang học dở thì giữ nguyên bộ, chỉ thay nội dung từ */
  function vRenew() {
    const o = K; if (!o || !L) return;
    const by = new Map(W.rows.map(w => [w.key, w])), now = o.q.map(w => by.get(w.key) || W.byId.get(w.id));
    if (!now.some(Boolean)) { L = K = null; return; }
    const gone = o.i < now.length && !now[o.i];
    K = Object.assign({}, o, { q: now.filter(Boolean), i: now.slice(0, o.i).filter(Boolean).length });
    if (gone) { K.open = false; clearAsk(K); }
  }
  /* Bộ từ và bài test đang làm dở đi theo tài khoản: bản ghi draft.deck. Vẽ xong màn hình nào thì lưu chỗ đó, máy kia nhận rồi mở đúng chỗ này. */
  let deckT = 0, deckS = '';
  const deckNow = () => T && T.end || !L && !T || K && K.pick ? { off: 1 } : {
    L, K: K && { q: K.q.map(w => w.id), i: K.i, n: K.n, done: Array.from(K.done), left: K.left }, served: Array.from(served),
    T: T && { name: T.name, group: T.group, mini: T.mini, i: T.i, qs: T.qs.map(q => ({ w: q.w.id, kind: q.kind, opts: q.opts && q.opts.map(o => o.id), text: q.text, pick: q.pick })) } };
  function deckKeep() {
    const o = deckNow(), s = JSON.stringify(o); if (s === deckS || (o.off && (!st.draft.deck || st.draft.deck.off || K && K.pick))) return;
    deckS = s; S.put('draft', 'deck', o); deckT = st.draft.deck.t;
  }
  /* Nhận chỗ học của máy kia. Trả về true nếu màn hình cần vẽ lại */
  function deckAdopt() {
    const r = st.draft.deck; if (!r || r.t === deckT) return false; deckT = r.t;
    const was = JSON.stringify(deckNow()), at = id => (r.L && r.L.f === 'group' && W.rows.find(w => w.id === id && w.group === r.L.v)) || W.byId.get(id);
    if (r.off) { if (!L && !T || T && T.end) return false; L = K = T = null; deckS = JSON.stringify(deckNow()); return true; }
    L = r.L; served = new Set(r.served || []); VW.tab = 'learn';
    const q = r.K ? r.K.q.map(at) : []; K = r.K ? deck(q.filter(Boolean), r.K.left, { i: Math.min(r.K.i, q.filter(Boolean).length), n: r.K.n, done: new Set(r.K.done) }) : null;
    const qs = r.T ? r.T.qs.map(x => { const w = at(x.w), g = w && x.kind === 'gap' ? WD.gap(w) : null; return w && Object.assign({ w, kind: x.kind === 'gap' && !g ? 'type' : x.kind, text: x.text || '', pick: x.pick || '', res: '' }, x.opts ? { opts: x.opts.map(at).filter(Boolean) } : {}, g ? { need: g.word, before: g.before, after: g.after, vi: g.vi } : {}); }).filter(Boolean) : [];
    T = qs.length ? { name: r.T.name, group: r.T.group, mini: r.T.mini, qs, i: Math.min(r.T.i, qs.length - 1), msg: '', end: false } : null;
    if (L && K && !K.q.length) L = K = null;
    deckS = JSON.stringify(deckNow()); return deckS !== was;
  }
  const uniq = a => Array.from(new Set(a)).filter(Boolean);
  const ST = [['new', 'Chưa học'], ['srs', 'Đang ôn'], ['tick', 'Đã nhớ (tick trong Sheet)'], ['all', 'Tất cả']];
  /* ---------- Test nhóm bài: mỗi từ một câu, làm hết mới xem đáp án ---------- */
  let T = null; // { name, group, qs: [{ w, kind, opts, need, before, after, vi, text, pick, res }], i, msg, end, was }
  const KIND = { mean: 'Chọn nghĩa', type: 'Gõ từ', gap: 'Điền câu' };
  const mix = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const once = a => { const seen = new Set(); return a.filter(w => w && !seen.has(w.id) && seen.add(w.id)); };
  const ofGroup = g => once(W.rows.filter(w => w.group === g));
  const score = g => st.done['VT:' + g]; // điểm lần gần nhất: { ok, of, best }
  const tPct = (a, b) => b ? Math.round(a / b * 100) : 0;
  function testStart(words, name, group, mini) {
    const senses = w => w.vi.toLowerCase().split(/[,;/]/).map(x => x.trim()).filter(Boolean);
    const far = (a, b) => { const A = senses(a); return a.id !== b.id && !senses(b).some(x => A.includes(x)) && !a.syn.toLowerCase().includes(b.en.toLowerCase()) && !b.syn.toLowerCase().includes(a.en.toLowerCase()); };
    const pool = group ? ofGroup(group) : words;
    const qs = mix(words.slice()).map((w, n) => {
      const g = n % 3 === 2 ? WD.gap(w) : null, q = { w, kind: n % 3 === 0 ? 'mean' : g ? 'gap' : 'type', text: '', pick: '', res: '' };
      if (g) Object.assign(q, { need: g.word, before: g.before, after: g.after, vi: g.vi });
      if (q.kind === 'mean') {
        const o = [w]; // ba nghĩa gây nhiễu, ưu tiên từ cùng nhóm
        for (const x of mix(pool.slice()).concat(mix(W.rows.slice()))) { if (o.length === 4) break; if (o.every(y => far(x, y))) o.push(x); }
        q.opts = mix(o);
      }
      return q;
    });
    T = { name, group: group || '', mini: !!mini, qs, i: 0, msg: '', end: false }; V.stop(); vocab(); scrollTo(0, 0);
  }
  function testGo(d) {
    T.i += d; T.msg = '';
    if (T.i >= T.qs.length) testEnd(); else testView();
    scrollTo(0, 0);
  }
  function testEnd() {
    T.qs.forEach(q => { q.res = q.kind === 'mean' ? (!q.pick ? 'empty' : q.pick === q.w.id ? 'right' : 'no') : WD.check(q.text, q.w, q.need); });
    T.end = true; const ok = T.qs.filter(q => q.res === 'right').length, of = T.qs.length;
    if (T.group) { T.was = score(T.group); S.put('done', 'VT:' + T.group, { v: 0, ok, of, best: Math.max(tPct(ok, of), (T.was && T.was.best) || 0) }); }
    T.qs.forEach(q => { if (q.res !== 'right') S.enroll(q.w.id, {}, true); }); // từ sai: ôn lại ngay
    S.tick(of); drawNav(); testView();
  }
  function testView() {
    deckKeep();
    if (T.end) { testResult(); return; }
    const q = T.qs[T.i], w = q.w, last = T.i === T.qs.length - 1;
    const form = `<form class="tform" data-test><input type="text" id="tans" lang="en" autocapitalize="off" autocomplete="off" spellcheck="false" aria-label="${q.kind === 'gap' ? 'Từ còn thiếu trong câu' : 'Gõ từ tiếng Anh'}" placeholder="${q.kind === 'gap' ? 'Điền từ còn thiếu' : 'Gõ từ tiếng Anh'}" value="${esc(q.text)}"><button class="btn main">${last ? 'Nộp bài' : 'Câu tiếp'}</button></form><p class="small" id="tmsg" role="status">${esc(T.msg)}</p>`;
    main.innerHTML = `<div class="view wide wrap vv"><h1 class="sr">Test ${esc(T.name)}</h1>
      <div class="vprog"><button class="btn quiet" type="button" data-a="t-back" aria-label="Câu trước"${T.i ? '' : ' disabled'}>←</button><div><span class="small soft">Test ${esc(T.name)}: câu ${T.i + 1} / ${T.qs.length}</span><div class="bar"><i style="width:${tPct(T.i, T.qs.length)}%"></i></div></div><button class="btn quiet" type="button" data-a="t-quit">Thoát</button></div>
      <div class="tcard" tabindex="-1"><p class="small soft">${KIND[q.kind]}</p>${q.kind === 'mean' ? `<p class="w" lang="en">${esc(w.en)}</p>${w.ipa ? `<p class="soft">${esc(w.ipa)}</p>` : ''}<div class="topts">${q.opts.map((o, n) => `<button type="button" data-a="t-pick" data-v="${esc(o.id)}" aria-pressed="${q.pick === o.id}"><b>${n + 1}</b><span>${esc(o.vi)}</span></button>`).join('')}</div>`
        : q.kind === 'gap' ? `<p class="gapq" lang="en">${esc(q.before)}<b aria-label="chỗ trống">______</b>${esc(q.after)}</p>${q.vi ? `<p class="soft">${esc(q.vi)}</p>` : ''}<p><b>Nghĩa của từ:</b> ${esc(w.vi)}</p>${form}`
          : `<p class="w vn">${esc(w.vi)}</p><p class="soft">Bắt đầu bằng chữ <b lang="en">${esc((WD.target(w.en).match(/[A-Za-z0-9]/) || [''])[0])}</b></p>${form}`}
        <button class="btn quiet" type="button" data-a="t-skip">Không nhớ</button></div></div>`;
    const f = $('#tans'); if (f) f.oninput = () => { q.text = f.value; }; (f || $('.tcard')).focus({ preventScroll: true });
  }
  function testResult() {
    const ok = T.qs.filter(q => q.res === 'right').length, of = T.qs.length, bad = of - ok, was = T.was;
    const tell = q => {
      if (q.res === 'right') return '';
      if (q.res === 'empty') return 'Bạn không nhớ từ này.';
      if (q.kind === 'mean') { const o = q.opts.find(x => x.id === q.pick); return `Bạn chọn “${esc(o.vi)}”. Đó là nghĩa của <b lang="en">${esc(o.en)}</b>.`; }
      const o = W.byId.get(W.idOf(q.text)), you = `Bạn gõ <span class="no" lang="en">${esc(q.text)}</span>. `;
      return you + ({ near: 'Gần đúng, nhưng sai chính tả.', form: 'Đúng từ, nhưng câu này cần dạng khác.', syn: 'Đó là từ đồng nghĩa, không phải từ của nhóm này.' }[q.res] || (o ? `Từ đó nghĩa là “${esc(o.vi)}”.` : ''));
    };
    const item = q => `<li><p><span class="${q.res === 'right' ? 'yes' : 'verdict'}">${q.res === 'right' ? 'Đúng' : 'Sai'}</span> <span class="small soft">${KIND[q.kind]}</span></p>
      <p><b lang="en" class="tw">${esc(q.w.en)}</b> <span class="soft">${esc(q.w.ipa)}</span> <button class="btn quiet" type="button" data-a="say" data-say="${esc(q.w.en)}" aria-label="Nghe từ ${esc(q.w.en)}">Nghe</button></p><p>${esc(q.w.vi)}</p>
      ${q.need && q.res !== 'right' ? `<p>Đáp án trong câu: <span class="yes" lang="en">${esc(q.need)}</span></p>` : ''}${tell(q) ? `<p>${tell(q)}</p>` : ''}${q.w.ex ? `<p lang="en">${esc(q.w.ex)}</p>${q.w.exVi ? `<p class="soft">${esc(q.w.exVi)}</p>` : ''}` : ''}</li>`;
    const step = T.mini && L && K ? nextBtn('main') : ''; // test ngắn xong thì học tiếp
    const part = (name, a) => a.length ? `<section class="qa"><h2>${name} (${a.length})</h2><ol class="tlist">${a.map(item).join('')}</ol></section>` : '';
    main.innerHTML = `<div class="view wide wrap stack"><h1 tabindex="-1">Nhớ ${ok} / ${of} từ</h1>
      <p><span class="score">${tPct(ok, of)}%</span> <span class="soft">${esc(T.name)}</span></p>
      <p>${Object.keys(KIND).map(k => { const a = T.qs.filter(q => q.kind === k); return a.length ? `${KIND[k]}: <b>${a.filter(q => q.res === 'right').length}/${a.length}</b>` : ''; }).filter(Boolean).join(' · ')}</p>
      ${was && was.of ? `<p class="soft">Lần trước ${tPct(was.ok, was.of)}%, cao nhất ${was.best}%.</p>` : ''}
      <p class="soft">${bad ? `${bad} từ sai đã vào phần Ôn tập. ` : 'Bạn nhớ hết các từ trong bài này. '}Câu chọn nghĩa có thể đoán trúng, nên điểm gõ từ và điền câu cho biết chính xác hơn.</p>
      <div class="row">${step}${bad ? `<button class="btn ${step ? 'quiet' : 'main'}" type="button" data-a="t-learn">Học lại từ sai</button><button class="btn quiet" type="button" data-a="t-wrong">Test lại từ sai</button>` : ''}<button class="btn ${bad || step ? 'quiet' : 'main'}" type="button" data-a="t-close">Chọn nhóm khác</button></div>
      ${part('Từ sai', T.qs.filter(q => q.res !== 'right'))}${part('Từ đúng', T.qs.filter(q => q.res === 'right'))}</div>`;
    $('h1').focus({ preventScroll: true });
  }
  let PX = false; // đang ở phần Paraphrase
  const vKind = () => `<div class="seg kind" role="group" aria-label="Học gì"><a href="#vocab"${PX ? '' : ' aria-current="true"'}>Từ</a><a href="#paraphrase"${PX ? ' aria-current="true"' : ''}>Paraphrase</a></div>`;
  function vocab() {
    if (T) { testView(); return; }
    if (PX) { if (PA.on) PA.play(); else { main.innerHTML = `<div class="view wide wrap vv"><div class="row end"><h1>Từ vựng</h1>${vKind()}</div>${PA.home()}</div>`; } return; }
    if (L && !K) vDeck();
    const list = VW.tab === 'list', dash = VW.tab === 'dash', play = VW.tab === 'learn' && !!L, more = $('.vmore'), wasOpen = more && more.open;
    const topics = uniq(W.rows.map(w => w.topic)).sort((a, b) => a.localeCompare(b)), groups = uniq(W.rows.filter(w => !VW.topic || w.topic === VW.topic).map(w => w.group)).reverse();
    const opt = (k, opts) => opts.map(([v, t]) => `<option value="${esc(v)}"${String(VW[k]) === v ? ' selected' : ''}>${esc(t)}</option>`).join('');
    const sel = (k, name, opts) => `<label class="f">${name}<select data-vw="${k}">${opt(k, opts)}</select></label>`;
    const pick = (k, name, opts, hide) => `<label class="f"${hide ? ' hidden' : ''}>${name}<select data-vm="${k}">${opt(k, opts)}</select></label>`;
    const now = [ST.find(x => x[0] === VW.st)[1].replace(/ \(.*/, ''), VW.group || VW.topic].filter(Boolean).join(', ');
    const menu = `<details class="vmore"${wasOpen ? ' open' : ''}><summary aria-label="Tùy chọn: cách học, cập nhật từ Sheet, phím tắt"><span aria-hidden="true">⋯</span><b id="vwait" hidden></b></summary><div>
          ${VW.tab === 'learn' ? pick('mode', 'Cách học', [['flip', 'Lật thẻ'], ['type', 'Gõ từ'], ['gap', 'Điền câu']]) + pick('dir', 'Mặt trước của thẻ', [['en', 'Anh → Việt'], ['vi', 'Việt → Anh']], VW.mode !== 'flip') : ''}
          <p class="small" id="vinfo" role="status"></p>
          <button class="btn quiet" type="button" data-a="v-sync">Cập nhật từ Sheet</button><a class="btn quiet" href="${W.url}" target="_blank" rel="noopener">Mở Sheet</a>${W.canBridge() ? `<button class="btn quiet" type="button" data-a="v-link">${W.bridged ? 'Đồng bộ các máy' : 'Nối để đồng bộ'}</button>` : ''}
          ${play ? '<p class="small soft vkeys"><b>Phím tắt</b><br>Phím cách: lật thẻ<br>1, 2, 3, 4: Quên, Khó, Nhớ, Dễ<br>← →: thẻ trước, bỏ qua</p>' : ''}</div></details>`;
    main.innerHTML = play ? `<div class="view wide wrap vv"><div class="vbar"><button class="btn quiet" type="button" data-a="v-exit">← Thoát</button><h1 class="vname">${esc(L.v || (K.pick ? 'Từ đã chọn' : 'Từ mới'))}</h1>${menu}</div><div id="flip"></div></div>`
      : `<div class="view wide wrap vv"><div class="row end"><h1>Từ vựng</h1>${vKind()}</div>
      <div class="vbar"><div class="seg" role="group" aria-label="Phần của trang">${[['learn', 'Học'], ['list', 'Danh sách'], ['dash', 'Thống kê']].map(([k, t]) => `<button type="button" data-a="v-tab" data-v="${k}" aria-pressed="${VW.tab === k}">${t}</button>`).join('')}</div>
        ${list ? `<button class="btn quiet vfb" type="button" data-a="v-filt" aria-expanded="${VW.filt}" aria-controls="vfilt"><span>Bộ lọc<i>: ${esc(now)}</i></span></button>` : ''}${menu}</div>
      ${dash ? dashHtml() : list ? `<div class="vset" id="vfilt"${VW.filt ? '' : ' hidden'}>${sel('topic', 'Chủ đề', [['', 'Tất cả chủ đề']].concat(topics.map(t => [t, t])))}${sel('group', 'Nhóm bài', [['', 'Tất cả nhóm']].concat(groups.map(t => [t, t])))}${sel('st', 'Hiện từ nào', ST)}${sel('order', 'Thứ tự', [['new', 'Mới thêm trước'], ['old', 'Theo Sheet']])}</div>
      <input type="search" id="vq" placeholder="Tìm từ hoặc nghĩa" aria-label="Tìm từ hoặc nghĩa" value="${esc(VW.q)}"><div id="vlist"></div>` : startHtml()}</div>`;
    if (!play && VW.tab === 'learn') gList();
    vInfo(); vCard(); vList(); if (!L) deckKeep();
  }
  /* ---------- Màn hình chọn bài: gợi ý, rồi danh sách nhóm ---------- */
  const GF = { q: '', all: false };
  function vGroups() { // mới thêm đứng trước; left: số từ chưa học
    const m = new Map(); W.rows.forEach(w => { if (!w.group) return; const x = m.get(w.group) || { k: w.group, n: 0, left: 0 }; x.n++; if (vState(w) === 'new') x.left++; m.set(w.group, x); });
    return Array.from(m.values()).reverse();
  }
  const dueWords = () => dueCards().filter(id => id.slice(0, 2) === 'W:');
  function startHtml() {
    const G = vGroups(), on = G.find(x => x.k === VW.last && x.left) || G.find(x => x.left && x.left < x.n), due = dueWords().length, fresh = G.find(x => x.left === x.n && x !== on), full = G.find(x => !x.left && !score(x.k));
    const c = (a, v, t, name, d) => `<button type="button" class="sug" data-a="${a}" data-v="${esc(v)}"><small>${t}</small><b>${esc(name)}</b><span>${d}</span></button>`;
    const left = W.core().filter(x => !x.tick && !S.inSrs(x.w.id)).length;
    const all = [left && c('v-core', '', 'Nên học trước', CORE, `Còn ${left} từ mà bài mẫu Writing và Speaking dùng nhiều`), on && c('v-learn', on.k, 'Học tiếp', on.k, `Còn ${on.left} / ${on.n} từ chưa học`), due && c('v-due', '', 'Ôn lại', `${due} từ đến hạn`, `Ôn ${Math.min(20, due)} từ chờ lâu nhất`), fresh && c('v-learn', fresh.k, 'Nhóm mới', fresh.k, `${fresh.n} từ`), full && c('t-group', full.k, 'Test cả nhóm', full.k, `Đã học hết ${full.n} từ, chưa test`)].filter(Boolean).slice(0, 3);
    return `<div class="vstart"><section><h2>Gợi ý hôm nay</h2><div class="sugs">${all.join('')}</div></section>
      <section><h2>Chọn nhóm</h2><p class="small soft">Học 10 từ thì test một lần. Học hết nhóm thì test cả nhóm.</p><input type="search" id="gq" placeholder="Tìm nhóm" aria-label="Tìm nhóm" value="${esc(GF.q)}"><div id="glist"></div></section></div>`;
  }
  function gList() {
    const box = $('#glist'); if (!box) return; const q = GF.q.toLowerCase().trim(), G = vGroups().filter(x => !q || x.k.toLowerCase().includes(q)), a = G.filter(x => x.left).concat(G.filter(x => !x.left)), show = GF.all || q ? a : a.slice(0, 6);
    box.innerHTML = a.length ? `<ul class="gl">${show.map(x => { const sc = score(x.k); return `<li><button type="button" class="gname" data-a="v-learn" data-v="${esc(x.k)}"><b>${esc(x.k)}</b><span class="small soft">${x.left ? `Đã học ${x.n - x.left} / ${x.n} từ` : `Đã học hết ${x.n} từ`}${sc ? `, test ${tPct(sc.ok, sc.of)}%` : ''}</span></button><button type="button" class="btn quiet" data-a="t-group" data-v="${esc(x.k)}" aria-label="Test cả nhóm ${esc(x.k)}">Test</button></li>`; }).join('')}</ul>${show.length < a.length ? `<button type="button" class="btn quiet" data-a="g-all">Xem cả ${a.length} nhóm</button>` : ''}` : '<p class="soft">Không có nhóm nào khớp.</p>';
  }
  /* Nút cho bước kế tiếp: bộ 10 từ nữa, test cả nhóm, hoặc chọn nhóm khác */
  const nextBtn = (cls, skip) => K.left ? `<button class="btn ${cls}" type="button" data-a="v-again">${skip ? 'Bỏ qua test, học tiếp' : `Học ${Math.min(SET, K.left)} từ tiếp`}</button>`
    : L.f === 'group' ? `<button class="btn ${cls}" type="button" data-a="t-group" data-v="${esc(L.v)}">Test cả nhóm (${ofGroup(L.v).length} từ)</button>` : skip ? '' : `<button class="btn ${cls}" type="button" data-a="v-exit">Chọn nhóm khác</button>`;
  /* ---------- Dashboard: cùng cách đếm với trang Dashboard trong Sheet, mỗi hàng là một từ ---------- */
  const DF = { k: 'part' }, num = n => n.toLocaleString('vi-VN');
  const DK = [['part', 'Đang học dở'], ['none', 'Chưa bắt đầu'], ['full', 'Đã nhớ hết'], ['all', 'Tất cả nhóm']];
  /* Làm tròn nhưng không báo 100% khi còn từ, hay 0% khi đã nhớ được vài từ */
  const dPct = x => x.ok === x.n ? 100 : x.ok ? Math.max(1, Math.min(99, tPct(x.ok, x.n))) : 0;
  function tally(f) { const m = new Map(); W.rows.forEach(w => { const k = w[f] || '', x = m.get(k) || { k, n: 0, ok: 0 }; x.n++; if (w.tick) x.ok++; m.set(k, x); }); return Array.from(m.values()); }
  function dRow(f, x) {
    const p = dPct(x), name = x.k || (f === 'topic' ? 'Chưa xếp chủ đề' : 'Chưa xếp nhóm'), sc = f === 'group' && score(x.k);
    const body = `<span class="dn"><b>${esc(name)}</b>${sc ? `<small>Test gần nhất ${tPct(sc.ok, sc.of)}%</small>` : ''}</span><span class="dbar" aria-hidden="true"><i style="width:${x.ok / x.n * 100}%"></i></span><span class="dc">${num(x.ok)} / ${num(x.n)} từ</span><b class="dp">${p}%</b>`;
    return `<li>${x.k ? `<button type="button" data-a="d-go" data-f="${f}" data-v="${esc(x.k)}" title="Học ${esc(name)}">${body}</button>` : `<div>${body}</div>`}</li>`;
  }
  function dashHtml() {
    const all = { n: W.rows.length, ok: W.rows.filter(w => w.tick).length }, p = dPct(all), due = dueWords().length;
    const kind = x => x.ok === x.n ? 'full' : x.ok ? 'part' : 'none', groups = tally('group').reverse(), show = groups.filter(x => DF.k === 'all' || kind(x) === DF.k);
    const stat = (t, v) => `<div><dt>${t}</dt><dd>${v}</dd></div>`;
    return `<div class="dash"><section class="dsum" aria-label="Tổng quan"><div class="ring" role="img" aria-label="Đã nhớ ${p}% số từ"><svg viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="60" r="50"/><circle class="on" cx="60" cy="60" r="50" pathLength="100" stroke-dasharray="${all.ok / all.n * 100} 100"/></svg><div><b>${p}%</b><span>đã nhớ</span></div></div>
        <dl>${stat('Tổng số từ', num(all.n))}${stat('Đã nhớ', num(all.ok))}${stat('Chưa nhớ', num(all.n - all.ok))}${stat('Đến hạn ôn', num(due))}</dl></section>
      <section><h2>Theo chủ đề</h2><p class="small soft">Chủ đề còn nhiều từ chưa nhớ đứng trước. Bấm vào để học.</p><ul class="dl">${tally('topic').sort((a, b) => (b.n - b.ok) - (a.n - a.ok)).map(x => dRow('topic', x)).join('')}</ul></section>
      <section><div class="row end"><h2>Theo nhóm bài</h2><select id="dk" aria-label="Hiện nhóm nào">${DK.map(([k, t]) => `<option value="${k}"${DF.k === k ? ' selected' : ''}>${t} (${k === 'all' ? groups.length : groups.filter(x => kind(x) === k).length})</option>`).join('')}</select></div>
        ${show.length ? `<p class="small soft">Nhóm mới thêm đứng trước. Bấm vào để học.</p><ul class="dl">${show.map(x => dRow('group', x)).join('')}</ul>` : '<p class="cue">Không có nhóm nào ở mục này.</p>'}</section></div>`;
  }
  function vInfo() {
    const e = $('#vinfo'); if (!e) return;
    const when = new Date(W.at).toLocaleString('vi-VN', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
    e.textContent = `${W.rows.length.toLocaleString('vi-VN')} từ, lấy từ Sheet lúc ${when}. ` + ({ loading: 'Đang lấy bản mới…', error: 'Chưa lấy được bản mới, đang dùng bản đã lưu.' }[W.state] || '') + ({ saving: ' Đang tick vào Sheet…', ok: ` Đã ghi vào Sheet: ${W.word}.`, gone: ` Không thấy từ "${W.word}" trong Sheet nên chưa tick.`, connect: ` ${W.waiting} thay đổi chờ ghi vào Sheet, vì máy này chưa nối. Bấm Nối để đồng bộ.`, denied: ` ${W.waiting} thay đổi chờ ghi vào Sheet, vì trang chưa được phép sửa Sheet.`, old: ' Script trong Sheet là bản cũ nên câu, điểm và dấu Paraphrase đang chờ ghi.', error: ` ${W.waiting} thay đổi chưa ghi được vào Sheet, trang sẽ thử lại.` }[W.ticking] || '');
    const b = $('[data-a=v-sync]'); if (b) b.disabled = W.state === 'loading';
    const n = $('#vwait'); n.hidden = !W.waiting; n.textContent = W.waiting; n.setAttribute('aria-label', `${W.waiting} thay đổi chờ ghi vào Sheet`);
  }
  function vCard() {
    deckKeep();
    const box = $('#flip'); if (!box) return;
    if (K.i >= K.q.length) {
      const d = once(K.q).filter(w => K.done.has(w.id)).length;
      box.innerHTML = `<div class="cue stack"><p class="quest">${d ? `Xong ${d} từ. Test nhanh xem bạn nhớ được bao nhiêu.` : 'Bạn chưa chấm từ nào trong bộ này.'}</p><div class="row">${d ? `<button class="btn main" type="button" data-a="t-set">Test ${d} từ vừa học</button>${nextBtn('quiet', true)}` : nextBtn('main')}</div></div>`;
      $('.btn.main', box).focus({ preventScroll: true }); return;
    }
    const w = K.q[K.i], ask = VW.mode === 'flip' ? null : askOf(w), en = !ask && VW.dir === 'en', s = st.srs[w.id];
    const word = `<p class="w" lang="en">${esc(w.en)}</p>${w.ipa ? `<p class="soft">${esc(w.ipa)}</p>` : ''}`, mean = `<p class="w vn">${esc(w.vi)}</p>`;
    const tool = (a, t, x) => `<button class="btn quiet" type="button" data-a="${a}"${x || ''}>${t}</button>`;
    box.innerHTML = `<div class="vprog">${K.i ? tool('v-go', '←', ' data-v="-1" aria-label="Thẻ trước"') : ''}<div><span class="small soft">Thẻ ${K.i + 1} / ${K.q.length}</span><div class="bar"><i style="width:${Math.round(K.i / K.q.length * 100)}%"></i></div></div>
        <div class="vtools">${en || K.open ? tool('say', 'Nghe từ', ` data-say="${esc(w.en)}"`) : ''}${K.open && w.ex ? tool('say', 'Nghe câu', ` data-say="${esc(w.ex)}"`) : ''}${K.open ? tool('v-flip', ask ? 'Làm lại' : 'Lật lại') + tool('v-tick', w.tick ? 'Đã nhớ ✓' : 'Tick đã nhớ', ` aria-pressed="${!!w.tick}"`) : ''}</div>${tool('v-go', 'Bỏ qua →', ' data-v="1"')}</div>
      <div class="flip${ask ? ' quiz' : ''}${K.open ? ' on' : ''}">${ask ? `<div class="f1 askcard"${K.open ? ' inert' : ''}>${ask.html}${askForm(ask, K)}</div>` : `<button type="button" class="f1" data-a="v-flip"${K.open ? ' tabindex="-1" aria-hidden="true"' : ''}>${en ? word : mean}${L.f === 'group' ? '' : `<span class="soft small">${esc(w.group)}</span>`}</button>`}
      <div class="f2"${K.open ? '' : ' inert'}${ask ? '' : ' data-a="v-flip"'}><div>${ask ? resLine(ask, K) : ''}${en ? mean + word : word + mean}</div>${w.syn || w.ex || w.ex2 ? `<div>${w.syn ? `<p><b>Đồng nghĩa:</b> ${esc(w.syn)}</p>` : ''}${w.ex ? `<p lang="en">${esc(w.ex)}</p>${w.exVi ? `<p class="soft">${esc(w.exVi)}</p>` : ''}` : ''}${w.ex2 ? `<p lang="en">${esc(w.ex2)}</p>` : ''}</div>` : ''}</div></div>
      ${K.open ? `<div class="grade">${['Quên', 'Khó', 'Nhớ', 'Dễ'].map((t, g) => `<button class="btn${ask && K.hot === g ? ' hot' : ''}" type="button" data-a="v-rate" data-v="${g}">${t}<small>${planTxt(S.plan(s, g))}</small></button>`).join('')}</div>` + useBox(w) : ask ? '' : '<button class="btn main vshow" type="button" data-a="v-flip">Lật thẻ</button>'}`;
    const t = $('#vans'); if (t) t.oninput = () => { K.text = t.value; };
    const u = $('#utext'); if (u) u.oninput = () => { K.use.text = u.value; };
  }
  /* Tự đặt câu: bước chuyển từ nhận ra sang dùng được. Câu lưu vào cột My own sentence của Sheet. */
  function useBox(w) {
    if (!K.use || K.use.id !== w.id) K.use = { id: w.id, text: w.mine || '' };
    return `<section class="use"><label class="f"><span>Câu của bạn với <span lang="en">${esc(WD.target(w.en))}</span> (không bắt buộc)</span><textarea id="utext" rows="2" lang="en" autocomplete="off" spellcheck="false" maxlength="400" placeholder="Một câu thật về bạn">${esc(K.use.text)}</textarea></label>
      <div class="row"><button type="button" class="btn quiet" data-a="u-save">${w.mine && w.mine === K.use.text.trim() ? 'Đã lưu' : 'Lưu câu'}</button><button type="button" class="btn quiet" data-a="u-ai">Chép để nhờ AI sửa</button></div></section>`;
  }
  function uKeep(w, text, quiet) { text = String(text || '').replace(/\s+/g, ' ').trim(); if (S.words(text) < 3) { if (!quiet) toast('Hãy viết cả câu trước.'); return false; } if (text !== w.mine) { W.mine(w, text); toast('Đã lưu câu của bạn.'); } return true; }
  function vFlipTo() { K.open = !K.open; if (!K.open) clearAsk(K); vCard(); const c = $('.flip'); c.classList.toggle('on', !K.open); void c.offsetWidth; c.classList.toggle('on', K.open); const f = K.open ? $('.grade .hot') || $('[data-a=v-rate][data-v="2"]') : $('#vans') || $('.f1'); if (f) f.focus({ preventScroll: true }); }
  function vList() {
    const box = $('#vlist'); if (!box) return; const a = vMatch(true); if (VW.order === 'new') a.reverse();
    box.innerHTML = a.slice(0, 60).map(w => `<button type="button" class="wrow" data-a="v-pick" data-v="${esc(w.id)}"><b lang="en">${esc(w.en)}</b><span>${esc(w.vi)}</span><span class="soft small">${{ srs: 'Đang ôn', tick: 'Đã nhớ', new: '' }[vState(w)]}</span></button>`).join('') + (a.length > 60 ? `<p class="soft">Còn ${(a.length - 60).toLocaleString('vi-VN')} từ nữa. Dùng ô tìm hoặc chọn nhóm để lọc.</p>` : '') || '<p class="soft">Không có từ nào khớp.</p>';
  }
  function vSave() { S.setOpt('vw', { topic: VW.topic, group: VW.group, st: VW.st, dir: VW.dir, order: VW.order, mode: VW.mode, last: VW.last }); }
  const vFocus = () => { const f = $('#vans') || $('.f1'); if (f) f.focus({ preventScroll: true }); };
  const vMove = d => { K.i = Math.max(0, Math.min(K.q.length, K.i + d)); if (K.pick && K.i >= K.q.length) { L = K = null; VW.tab = 'list'; V.stop(); vocab(); return; } K.open = false; clearAsk(K); V.stop(); vCard(); const f = $('#vans') || $('.f1'); if (f) f.focus({ preventScroll: true }); };
  W.onTick(s => { vInfo(); if (s === 'gone') toast('Một dòng không còn trong Sheet nên chưa ghi được.'); else if (s === 'old') toast('Script trong Sheet cần bản mới để ghi câu, điểm và dấu Paraphrase. App vẫn nhớ.'); if (s === 'ok' && route.tab === 'home' && $('#rmsg')) $('#rmsg').innerHTML = RD.note(); });
  W.onChange((s, added) => {
    if (s !== 'ok') { vInfo(); return; }
    vRenew();
    if (route.tab === 'vocab' && !T && !PX) { const q = document.activeElement && document.activeElement.id; vocab(); const e = q === 'vq' || q === 'vans' || q === 'gq' ? $('#' + q) : null; if (e) { e.focus({ preventScroll: true }); e.setSelectionRange(e.value.length, e.value.length); } }
    if (added) toast(`Đã thêm ${added} từ mới từ Sheet.`); drawNav();
  });

  /* ---------- Cài đặt, sổ tay ---------- */
  const SYNC = { off: 'Tiến độ lưu trên trình duyệt này. Muốn chuyển sang máy khác, hãy xuất file rồi nhập ở máy đó.', saving: 'Đang đồng bộ với tài khoản Claude của bạn.', ok: 'Tiến độ đã đồng bộ với tài khoản Claude của bạn. Bản ghi âm chỉ ở máy này.', wait: 'Chưa đồng bộ được. Trang sẽ tự thử lại.', denied: 'Không đồng bộ được với tài khoản này. Tiến độ chỉ lưu trên trình duyệt này.' };
  function settings() {
    const o = st.set, sel = (k, opts) => `<select id="s-${k}" data-opt="${k}">${opts.map(([v, t]) => `<option value="${esc(v)}"${String(o[k]) === String(v) ? ' selected' : ''}>${esc(t)}</option>`).join('')}</select>`;
    const chk = (k, t) => `<label class="c"><input type="checkbox" id="s-${k}" data-opt="${k}"${o[k] ? ' checked' : ''}>${t}</label>`;
    open('Cài đặt', `<div class="stack"><div class="exam" style="gap:14px"><label class="f">Giọng đọc${sel('accent', [['en-GB', 'Anh Anh'], ['en-US', 'Anh Mỹ'], ['en-AU', 'Anh Úc']])}</label>
      <label class="f">Người đọc${sel('voice', [['', 'Tự chọn']].concat(V.list().map(v => [v.voiceURI, v.name])))}</label>
      <label class="f">Bắt gõ lại khi điểm dưới${sel('threshold', [[100, '100%'], [90, '90%'], [80, '80%'], [0, 'Không bắt gõ lại']])}</label>
      <label class="f">Ngày thi<input type="date" id="s-examDate" data-opt="examDate" value="${esc(o.examDate)}"></label></div>
      <div>${chk('asr', V.canTranscribe ? 'Chép lời khi ghi âm. Chrome và Edge gửi âm thanh lên máy chủ của họ để nhận dạng.' : 'Chép lời khi ghi âm. Trình duyệt này không hỗ trợ.')}${chk('strict', 'Chấm cả viết hoa và dấu câu')}</div>
      <h3>Tiến độ</h3><p id="sync">${esc(S.persistent ? syncTxt() : 'Trình duyệt đang chặn lưu dữ liệu. Tiến độ sẽ mất khi đóng trang.')}</p>
      <div class="row">${W.canBridge() ? `<button class="btn quiet" type="button" data-a="v-link">${W.bridged ? 'Đồng bộ các máy' : 'Nối để đồng bộ'}</button>` : ''}<button class="btn quiet" type="button" data-a="export">Xuất file tiến độ</button><label class="btn quiet" for="imp">Nhập file tiến độ</label><input type="file" id="imp" accept=".json,application/json" style="position:absolute;opacity:0;width:1px;height:1px"></div>
      <p class="small soft">Nhập được cả file sao lưu của Writing Task 2 Studio cũ. Dữ liệu được gộp, không ghi đè bài mới hơn.</p></div>`);
  }
  const SYNC2 = { off: 'Tiến độ lưu trên trình duyệt này. Muốn mọi máy giống nhau, hãy bấm Nối để đồng bộ.', saving: 'Đang đồng bộ…', ok: 'Đã đồng bộ tick, lịch ôn, điểm test và bài viết. Bản ghi âm chỉ ở máy này.', wait: 'Chưa đồng bộ được. Trang sẽ tự thử lại khi bạn mở lại trang.', old: 'Tick đã đồng bộ. Lịch ôn, điểm test và bài viết thì chưa: script trong Sheet cần cập nhật.', denied: 'Khóa không còn đúng. Hãy ngắt kết nối rồi nối lại.', full: 'Tiến độ quá lớn nên script không lưu được. Tick vẫn ghi vào Sheet.' };
  const SYNC3 = { saving: 'Đang đồng bộ với tài khoản của bạn…', ok: 'Đã đồng bộ. Mọi máy đăng nhập tài khoản này có cùng tiến độ. Bản ghi âm chỉ ở máy này.', wait: 'Chưa có mạng. Tiến độ vẫn lưu trên máy này và sẽ tự gửi khi có mạng.', quota: 'Hôm nay đã dùng hết lượt miễn phí của Firebase. Tiến độ vẫn lưu trên máy này, trang sẽ tự thử lại.', denied: 'Tài khoản này chưa được phép lưu. Hãy kiểm tra Rules của Firestore.' };
  const LOGIN = { 'popup-blocked': 'Trình duyệt chặn cửa sổ đăng nhập. Hãy cho phép cửa sổ bật lên rồi bấm lại.', 'popup-closed-by-user': 'Bạn đã đóng cửa sổ đăng nhập. Bấm lại khi sẵn sàng.', 'cancelled-popup-request': '', 'unauthorized-domain': 'Địa chỉ trang này chưa có trong Authorized domains của Firebase.', 'operation-not-allowed': 'Firebase chưa bật đăng nhập bằng Google.' };
  const accDraw = () => {
    const b = $('#btnAcc'), u = AC.user; b.hidden = !AC.on; b.textContent = u ? 'Tài khoản' : 'Đăng nhập';
    const e = $('#accst'); if (e) { if (!!u !== !!e.dataset.in) accOpen(); else if (u) e.textContent = SYNC3[AC.status] || ''; }
  };
  function accOpen() {
    const u = AC.user;
    open('Tài khoản', u ? `<div class="stack"><p><b>${esc(u.name || u.email)}</b>${u.name ? `<br><span class="soft">${esc(u.email)}</span>` : ''}</p><p id="accst" data-in="1" role="status">${esc(SYNC3[AC.status] || '')}</p><div class="row"><button class="btn quiet" type="button" data-a="acc-out">Đăng xuất</button></div><p class="small soft">Đăng xuất thì tiến độ vẫn còn trên máy này.</p></div>`
      : `<div class="stack"><p>Đăng nhập để điện thoại và máy tính có cùng tiến độ: lịch ôn, điểm test, kế hoạch, bài viết và kết nối với Sheet.</p><div class="row"><button class="btn main" type="button" data-a="acc-in" disabled>Đăng nhập bằng Google</button></div><p id="accst" role="status">Đang chuẩn bị…</p></div>`);
    if (!u) AC.load().then(() => { const b = $('[data-a=acc-in]'); if (b) { b.disabled = false; $('#accst').textContent = ''; } }, () => { const e = $('#accst'); if (e) e.textContent = 'Chưa tải được phần đăng nhập. Kiểm tra mạng rồi mở lại khung này.'; });
  }
  AC.onStatus(s => { accDraw(); syncDraw(); if (route.tab === 'home' && (s === 'out') !== !!$('.tip') && !dlg.open && !typing()) home(); });
  AC.askMerge(mail => Promise.resolve(confirm(`Máy này đang có tiến độ của một tài khoản khác. Gộp tiến độ đó vào ${mail}?`)));
  const syncTxt = () => AC.user ? SYNC3[AC.status] || '' : W.canBridge() ? SYNC2[SY.status] : SYNC[S.cloud.status];
  const syncDraw = () => { const e = $('#sync'); if (e) e.textContent = syncTxt(); };
  S.cloud.onStatus(syncDraw); SY.onStatus(syncDraw);
  function refBook(i) {
    const r = D.ref[i];
    open('Sổ tay', `<div class="row" style="margin-bottom:18px;gap:6px">${D.ref.map((x, k) => `<button class="btn quiet" type="button" data-a="ref" data-v="${k}" aria-pressed="${k === i}">${esc(x.name)}</button>`).join('')}</div>${r.html}`);
  }

  /* ---------- Ô nghĩa khi chạm một từ ---------- */
  const gbox = document.createElement('div'); gbox.id = 'gloss'; gbox.hidden = true; gbox.setAttribute('role', 'dialog'); gbox.setAttribute('aria-label', 'Nghĩa của từ'); document.body.append(gbox);
  let gfrom = null;
  function glossOff(back) { if (gbox.hidden) return; gbox.hidden = true; if (back && gfrom && gfrom.isConnected && gfrom.tagName === 'BUTTON') gfrom.focus({ preventScroll: true }); gfrom = null; }
  function glossAt(el) {
    const id = el.dataset.v, a = W.rows.filter(w => w.id === id), w = a[0]; if (!w) { toast('Từ này không còn trong Sheet.'); return; }
    gfrom = el;
    gbox.innerHTML = `<div class="row end"><b class="gw" lang="en">${esc(w.en)}</b><button class="btn quiet" type="button" data-a="gloss-x">Đóng</button></div>${w.ipa ? `<p class="soft">${esc(w.ipa)}</p>` : ''}${uniq(a.map(x => x.vi)).map(v => `<p class="gm">${esc(v)}</p>`).join('')}${w.syn ? `<p class="small"><b>Đồng nghĩa:</b> ${esc(w.syn)}</p>` : ''}${w.ex ? `<p class="small" lang="en">${esc(w.ex)}</p>${w.exVi ? `<p class="small soft">${esc(w.exVi)}</p>` : ''}` : ''}<p class="small soft">Nghĩa lấy từ Sheet, có thể khác một chút trong câu này.</p><div class="row"><button class="btn quiet" type="button" data-a="say" data-say="${esc(WD.target(w.en))}">Nghe từ</button>${srsBtn(id)}</div>`;
    gbox.hidden = false;
    const r = el.getBoundingClientRect(), W0 = document.documentElement.clientWidth, h = gbox.offsetHeight, wd = gbox.offsetWidth, low = innerWidth < 860 ? 80 : 12;
    gbox.style.left = Math.max(12, Math.min(W0 - wd - 12, r.left)) + scrollX + 'px';
    gbox.style.top = (r.bottom + 8 + h < innerHeight - low || r.top - h - 8 < 68 ? r.bottom + 8 : r.top - h - 8) + scrollY + 'px';
    const over = gbox.getBoundingClientRect().bottom - (innerHeight - low); if (over > 0) scrollBy(0, Math.min(over, Math.max(0, r.top - 140)));
    $('[data-a=gloss-x]', gbox).focus({ preventScroll: true });
  }
  document.addEventListener('pointerdown', e => { if (!gbox.hidden && !gbox.contains(e.target) && !e.target.closest('[data-a=gloss]')) glossOff(); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') glossOff(true); });
  const moreOff = back => { const m = $('.vmore[open]'); if (m) { m.open = false; if (back) $('summary', m).focus(); } };
  document.addEventListener('keydown', e => { if (e.key === 'Escape') moreOff(true); });
  document.addEventListener('click', e => { if (!e.target.closest('.vmore')) moreOff(); });

  /* ---------- Bấm nút ---------- */
  const cur = () => essays.get(P.id);
  const A = {
    close: () => dlg.close(), settings, stop: () => { V.stop(); V.stopBlob(); },
    ref: b => refBook(b.dataset.v ? +b.dataset.v : route.tab === 'task2' ? 1 : 0),
    zoom: () => { const e = cur(); open(e.title, `<img src="${e.img}" alt="${esc(e.title)}" style="background:#fff;width:100%">`, 'img'); },
    filter: b => { F.f = b.dataset.v; $$('[data-a=filter]').forEach(x => x.setAttribute('aria-pressed', x === b)); $('#list').innerHTML = rows(main.dataset.kind, route.id); },
    star: b => { const id = b.dataset.v, v = isStar(id) ? 0 : 1; S.put('star', id, { v }); b.setAttribute('aria-pressed', !!v); b.textContent = v ? 'Đã lưu' : 'Lưu bài'; $('#list').innerHTML = rows(main.dataset.kind, route.id); },
    done: b => { const id = b.dataset.v, v = isDone(id) ? 0 : 1; S.put('done', id, { v }); b.setAttribute('aria-pressed', !!v); b.textContent = v ? 'Đã xong' : 'Đánh dấu xong'; $('#list').innerHTML = rows(main.dataset.kind, route.id); },
    srs: b => { const id = b.dataset.v, on = S.inSrs(id); on ? S.unenroll(id) : S.enroll(id); b.setAttribute('aria-pressed', !on); b.textContent = on ? b.dataset.off : 'Đang ôn'; drawNav(); },
    vocab: b => { (p2.get(b.dataset.v) || p1.get(b.dataset.v)).vocab.forEach((_, k) => S.enroll(`V:${b.dataset.v}:${k}`)); b.disabled = true; b.textContent = 'Đang ôn cả bộ từ'; drawNav(); },
    tog: b => { const k = b.dataset.v; S.setOpt(k, !st.set[k]); b.setAttribute('aria-pressed', !!st.set[k]); marks(); },
    say: b => { if (b.classList.contains('covered')) b.classList.toggle('peek'); V.play([{ text: b.dataset.say, el: b.classList.contains('sent') ? b : null }]); },
    playall: b => { const sc = b.closest('.qa') || b.closest('details') || $('.view'); V.play($$('.ans [data-say]', sc).map(el => ({ text: el.dataset.say, el }))); },
    timer: b => timer(+b.dataset.v),
    rec: b => toggleRec(b.closest('.rec')),
    'take-play': async b => { const r = await take(b); if (r) V.playBlob(r.blob).catch(() => toast('Không phát được bản ghi.')); },
    'take-cmp': async b => { const r = await take(b), c = card(b.closest('.rec').dataset.key); if (r) V.play(sentences(c.back).map(text => ({ text })), () => V.playBlob(r.blob).catch(() => {})); },
    'take-dl': async b => { const r = await take(b); if (r) saveFile('ghi-am-' + b.closest('.rec').dataset.key.replace(/\W+/g, '-') + (r.blob.type.includes('mp4') ? '.mp4' : '.webm'), r.blob); },
    'take-del': async b => { const el = b.closest('.rec'); await V.remove(+b.closest('.take').dataset.id); drawRec(el); },
    typed: async b => {
      const el = b.closest('.rec'), last = (await V.takes(el.dataset.key))[0], prev = st.draft[el.dataset.key], fb = $('.fb', el);
      fb.innerHTML = `<div class="stack"><label class="f">Câu trả lời của bạn<textarea class="lines" rows="4" lang="en" spellcheck="false" id="spText">${esc((last && last.tx) || (prev && prev.text) || '')}</textarea></label><button class="btn main" type="button" data-a="ai-typed">Nhờ AI chấm</button></div>`; $('#spText').focus();
    },
    'ai-typed': b => { const el = b.closest('.rec'), k = el.dataset.key, text = $('#spText').value; runAI('SP', { question: card(k).front, model: card(k).back, answer: text, plan: (old(k)).plan }, k, $('.fb', el), { text }); },
    'ai-sp': async b => { const el = b.closest('.rec'), k = el.dataset.key, r = (await V.takes(k))[0]; if (r) runAI('SP', { question: card(k).front, model: card(k).back, answer: r.tx, plan: (old(k)).plan }, k, $('.fb', el), { text: r.tx }); },
    'fb-srs': b => {
      const el = b.closest('[data-key]'), f = (st.draft[el ? el.dataset.key : dkey(cur())] || {}).fb; if (!f) return;
      f.errors.forEach(e => S.enroll('X:' + hash(e.wrong + e.fix), { c: { front: 'Sửa câu này: ' + e.wrong, back: e.fix, note: e.why } })); b.disabled = true; b.textContent = 'Đã thêm vào ôn tập'; drawNav();
    },
    path: b => {
      const y = scrollY, e = route.id && essays.get(route.id); if (e) { xstop(e); if ($('#xtext')) keepDraft(e); }
      if (V.live) V.stopRecord(); V.stop(); S.setOpt('path', b.dataset.v); if (P.mode === '4') P.mode = st.set.step || 'a';
      if (route.tab === 'home') home(); else if (e) essay(e.id); else if (route.tab === 'speaking') go();
      scrollTo(0, y);
    },
    openall: b => { const d = $$('#ostep details'), all = d.every(x => x.open); d.forEach(x => { x.open = !all; }); b.textContent = all ? 'Mở hết' : 'Đóng hết'; },
    piece: b => { P.built.push(+b.dataset.v); tryBuild(cur()); },
    unpick: b => { P.built.splice(+b.dataset.v, 1); P.bad = -1; drawTask(cur()); },
    feed: () => {
      const e = cur();
      if (P.mode === 'a') {
        const parts = chunks(flat(e)[P.i].sent.en); let k = 0; while (k < P.built.length && P.bank[P.built[k]] === parts[k]) k++;
        P.built.length = k; P.built.push(P.bank.findIndex((t, i) => t === parts[k] && !P.built.includes(i))); tryBuild(e);
      } else { const i = $$('.gap input').find(x => !gapOk(x)); if (i) { i.value = i.dataset.r; i.className = 'good'; const n = $$('.gap input').find(x => !gapOk(x)); if (n) n.focus(); else A.gcheck(); } }
    },
    gcheck: () => {
      const all = $$('.gap input'), bad = all.filter(i => !gapOk(i)); all.forEach(i => { i.className = gapOk(i) ? 'good' : 'wrong'; });
      if (!bad.length) helped(cur()); else { $('#gMsg').textContent = `Còn ${bad.length} chữ chưa đúng.`; bad[0].focus(); }
    },
    mode: b => { const e = cur(); xstop(e); P.mode = b.dataset.v; P.for = ''; P.res = null; if (P.mode !== '4' && P.mode !== 'o') S.setOpt('step', P.mode); const y = scrollY; essay(e.id); scrollTo(0, y); },
    check: () => { const e = cur(); P.text = $('#answer').value; if (!P.text.trim()) { toast('Hãy viết câu của bạn trước.'); return; } const d = S.diff(P.text, flat(e)[P.i].sent.en, st.set.strict); finish(e, d.score, false, d.ops); },
    reveal: () => { P.text = $('#answer').value; finish(cur(), 0, true, []); },
    hint: () => { const e = cur(), en = flat(e)[P.i].sent.en; P.text = $('#answer').value; P.hint = Math.min(en.split(' ').length, Math.max(P.hint, S.prefixLen(P.text, en)) + 1); P.focus = true; drawTask(e); },
    more: () => { P.text = $('#answer').value; P.more = true; drawTask(cur()); },
    recheck: () => {
      const e = cur(), d = S.diff($('#retype').value, flat(e)[P.i].sent.en, st.set.strict);
      if (d.score === 100) { P.re = true; drawTask(e); toast('Đúng cả câu.'); } else $('#reMsg').innerHTML = `Chưa khớp, ${d.score}%. <span class="diff">${diffHtml(d.ops)}</span>`;
    },
    next: () => { P.focus = true; goto(cur(), P.i + 1); }, again: () => { P.focus = true; goto(cur(), P.i); }, jump: b => goto(cur(), +b.dataset.v),
    pick: b => { const [p, s] = b.dataset.v.split(':').map(Number), e = cur(); P.mode = st.set.step; P.for = ''; Object.assign(P, { i: flat(e).findIndex(x => x.p === p && x.s === s), text: '', hint: 0, res: null, more: false, re: false }); essay(e.id); $('#task').scrollIntoView(); },
    xrun: () => xrun(cur()),
    xsub: () => { const e = cur(); if (S.words($('#xtext').value) < 20) { toast('Bài còn quá ngắn để nộp.'); return; } xstop(e); keepDraft(e, { sub: 1 }); S.tick(); if ($('.room')) { location.hash = '#essay-' + e.id; setTimeout(() => { const c = $('#selfchk'); if (c) c.scrollIntoView({ block: 'center' }); }, 120); } else essay(e.id); },
    xnew: b => { if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = 'Bấm lần nữa để xóa bài này'; return; } const e = cur(); xstop(e); clearTimeout(dT); dT = 0; S.put('draft', dkey(e), { text: '', left: full(e), sub: 0 }); essay(e.id); },
    'ai-w': () => { const e = cur(); keepDraft(e); runAI(e.T, essayAsk(e, $('#xtext').value), dkey(e), $('#fb')); $('#fb').scrollIntoView({ block: 'center' }); },
    'go-review': () => { startReview(); if (location.hash === '#review') review(); },
    'r-start': () => { startReview(); review(); }, 'r-end': () => { R = null; review(); },
    'r-open': () => { R.open = true; reviewCard(); },
    'r-check': () => { const t = $('#rtext').value; if (!t.trim()) { toast('Hãy viết câu của bạn trước.'); return; } R.res = S.diff(t, card(R.q[0]).back, st.set.strict); if (R.res.score < 100) S.put('srs', R.q[0], Object.assign({}, st.srs[R.q[0]], { last: t.slice(0, 400) })); reviewCard(); },
    'r-rate': b => { const id = R.q.shift(), g = +b.dataset.v; DY.did('card'); S.rate(id, g); vTick(id, g); S.tick(); if (g === 0) R.q.push(id); else R.n++; clearAsk(R); R.open = false; V.stop(); drawNav(); review(); scrollTo(0, 0); },
    'r-del': b => { S.unenroll(b.dataset.v); drawCards(); drawNav(); toast('Đã bỏ thẻ.'); },
    'r-add': () => { open('Tạo thẻ riêng', `<form id="addCard" class="stack"><label class="f">Mặt trước, ví dụ nghĩa tiếng Việt<input type="text" id="cf" required maxlength="400"></label><label class="f">Mặt sau, tiếng Anh<input type="text" id="cb" required maxlength="600"></label><label class="f">Ghi chú<input type="text" id="cn" maxlength="400"></label><button class="btn main">Lưu thẻ</button></form>`); $('#cf').focus(); },
    'v-flip': b => { if (b && b.matches('.f2') && String(getSelection())) return; vFlipTo(); }, // đang bôi đen chữ thì không lật
    'v-tab': b => { VW.tab = b.dataset.v; vocab(); scrollTo(0, 0); $(`[data-a=v-tab][data-v=${VW.tab}]`).focus({ preventScroll: true }); },
    'd-go': b => { learn(b.dataset.f, b.dataset.v); vocab(); scrollTo(0, 0); vFocus(); },
    'v-learn': b => { learn('group', b.dataset.v); vocab(); scrollTo(0, 0); vFocus(); },
    'v-exit': () => { V.stop(); VW.tab = K && K.pick ? 'list' : 'learn'; L = K = null; vocab(); scrollTo(0, 0); },
    'v-due': () => { R = { q: dueWords().slice(0, 20), n: 0, res: null, open: false }; location.hash = '#review'; },
    'g-all': () => { GF.all = true; gList(); },
    'v-filt': b => { VW.filt = !VW.filt; b.setAttribute('aria-expanded', VW.filt); $('#vfilt').hidden = !VW.filt; },
    'v-hint': () => { const { w, x } = askNow(), a = askOf(w); x.hint = (x.hint || 0) + 1; $('#vmsg').innerHTML = hintText(a, x.hint); $('#vans').focus(); },
    'v-show': () => { const { x, draw } = askNow(); x.res = null; x.hot = 0; if (x === R) R.open = true; draw(); },
    gloss: b => glossAt(b), 'gloss-x': () => glossOff(true),
    'v-go': b => vMove(+b.dataset.v),
    'v-rate': b => { const w = K.q[K.i], g = +b.dataset.v, u = K.use; if (u && u.id === w.id && u.text.trim() && u.text.trim() !== w.mine) uKeep(w, u.text, true); DY.did('word'); S.rate(w.id, g); vTick(w.id, g, w); S.tick(); K.n++; K.done.add(w.id); if (g === 0) K.q.push(w); drawNav(); vMove(1); vInfo(); },
    'v-tick': b => { const w = K.q[K.i]; W.tick(w, !w.tick); b.setAttribute('aria-pressed', !!w.tick); b.textContent = w.tick ? 'Đã nhớ ✓' : 'Tick đã nhớ'; },
    'u-save': b => { const w = K.q[K.i]; if (uKeep(w, K.use.text)) b.textContent = 'Đã lưu'; },
    'u-ai': () => { const w = K.q[K.i], x = K.use.text.trim(); if (S.words(x) < 3) { toast('Hãy viết cả câu trước.'); $('#utext').focus(); return; } copy(`Tôi đang học từ "${w.en}" (${w.vi}) cho IELTS. Câu của tôi: "${x}". Hãy cho biết câu có đúng ngữ pháp và dùng từ đúng nghĩa không, sửa lại nếu cần, rồi giải thích ngắn bằng tiếng Việt.`); },
    'v-core': () => { learn('core', CORE); vocab(); scrollTo(0, 0); vFocus(); },
    'v-stat': () => { L = K = T = null; VW.tab = 'dash'; },
    'v-again': () => { T = null; vDeck(true); vocab(); scrollTo(0, 0); vFocus(); },
    'v-pick': b => { L = { f: '', v: '', kind: 'all' }; K = deck([W.byId.get(b.dataset.v)], 0, { pick: true, open: VW.mode === 'flip' }); VW.tab = 'learn'; vocab(); scrollTo(0, 0); const f = $('#vans') || $('[data-a=v-rate][data-v="2"]'); if (f) f.focus({ preventScroll: true }); },
    't-group': b => testStart(ofGroup(b.dataset.v), 'nhóm ' + b.dataset.v, b.dataset.v),
    't-set': () => { const a = once(K.q).filter(w => K.done.has(w.id)); testStart(a, a.length + ' từ vừa học', '', true); },
    't-wrong': () => testStart(T.qs.filter(q => q.res !== 'right').map(q => q.w), 'từ sai', '', T.mini),
    't-learn': () => { const q = T.qs.filter(x => x.res !== 'right').map(x => x.w), left = T.mini && K ? K.left : 0; if (T.group) L = { f: 'group', v: T.group, kind: 'all' }; else if (!L) L = { f: '', v: '', kind: 'all' }; T = null; VW.tab = 'learn'; K = deck(q, left); vocab(); scrollTo(0, 0); vFocus(); },
    't-close': () => { T = L = K = null; VW.tab = 'learn'; vocab(); scrollTo(0, 0); },
    't-quit': b => { if (T.qs.some(q => q.text || q.pick) && !b.dataset.sure) { b.dataset.sure = 1; b.textContent = 'Bấm lần nữa để bỏ bài'; return; } T = null; vocab(); scrollTo(0, 0); },
    't-back': () => testGo(-1),
    't-skip': () => { const q = T.qs[T.i]; q.text = ''; q.pick = ''; testGo(1); },
    't-pick': b => { T.qs[T.i].pick = b.dataset.v; testGo(1); },
    'v-link': (b, pair) => {
      moreOff();
      open('Đồng bộ các máy', W.bridged && !pair ? `<div class="stack"><p id="sync" role="status">${esc(syncTxt())}</p><p>Nối thêm điện thoại hoặc máy khác: chép link dưới đây, gửi cho chính bạn, rồi mở link trên máy đó. Link có chứa khóa, nên đừng gửi cho ai khác.</p><div class="row"><button class="btn main" type="button" data-a="v-pair">Chép link nối máy khác</button><button class="btn quiet" type="button" data-a="v-now">Đồng bộ ngay</button><button class="btn quiet" type="button" data-a="v-unlink">Ngắt kết nối trên máy này</button></div></div>`
        : `<form id="linkSheet" class="stack" autocomplete="off"><p>${pair ? 'Link và khóa đã điền sẵn. Chỉ bấm nút nối khi chính bạn đã gửi link này.' : 'Cách nhanh: trên máy đã nối, bấm Đồng bộ các máy, chép link rồi mở link đó ở đây. Hoặc dán link và khóa từ script trong Sheet.'}</p><label class="f">Link ứng dụng web<input type="text" id="lurl" required spellcheck="false" autocapitalize="off" placeholder="https://script.google.com/macros/s/…/exec"></label><label class="f">Khóa<input type="password" id="lkey" required autocomplete="off"></label><p id="lmsg" role="status"></p><button class="btn main">Kiểm tra và nối</button></form>`);
      if (pair) { $('#lurl').value = pair.url; $('#lkey').value = pair.key; }
    },
    acc: () => accOpen(),
    'acc-in': b => { b.disabled = true; AC.login().then(c => { b.disabled = false; if (!c) { toast('Đã đăng nhập.'); return; } const e = $('#accst'); if (e) e.textContent = c in LOGIN ? LOGIN[c] : 'Chưa đăng nhập được. Nếu đang mở trong Zalo hay Facebook, hãy mở trang bằng Safari hoặc Chrome.'; }); },
    'acc-out': b => { b.disabled = true; AC.logout().then(() => toast('Đã đăng xuất.')); },
    'v-pair': () => { navigator.clipboard.writeText(W.pairLink()).then(() => toast('Đã chép link. Mở link này trên máy kia.'), () => toast('Trình duyệt không cho chép link.')); },
    'v-now': () => { SY.run(); W.stale(); if (route.tab === 'vocab') W.refresh(); },
    'v-unlink': () => { W.disconnect(); SY.reset(); dlg.close(); if (route.tab === 'vocab') vocab(); else if (route.tab === 'home') home(); toast('Đã ngắt kết nối trên máy này.'); },
    'v-sync': () => W.refresh(true),
    export: () => saveFile('ielts-studio-' + S.dayKey() + '.json', new Blob([S.exportData()], { type: 'application/json' }))
  };
  const OR = window.Oral({ $, $$, esc, mmss, main, toast, runAI, feedback, cutTitle, did: k => DY.did(k) });
  const DY = window.Daily({ esc, essays, sets: SETS, flat, lvl, need: NEED, dueCards, isDone, cutTitle, hash, vnum, toast, words: () => perDay() });
  const PA = window.Para({ esc, main, planTxt, toast, drawNav: () => drawNav(), redraw: () => { if (route.tab === 'vocab' && PX) vocab(); else if (route.tab === 'dash') dash(); } });
  const RD = window.Road({ esc, cue: DY.cue, warm: DY.warm, toast });
  const ER = window.Errs({ esc, main, redraw: () => { if (location.hash === '#errors') ER.view(); else if (route.tab === 'dash') { const y = scrollY; dash(); scrollTo(0, y); } else if (route.tab === 'review' && !(R && R.q.length)) review(); } });
  const synced = ch => { if (ch && route.tab === 'dash') { const y = scrollY; dash(); scrollTo(0, y); } if (route.tab !== 'home' || !$('#rmsg')) return; if (ch) { const y = scrollY; home(); scrollTo(0, y); } else $('#rmsg').innerHTML = RD.note(); drawNav(); };
  let roadT = 0; // vừa tick thì chờ một chút rồi ghi vào Sheet một lần
  const roadPush = () => { clearTimeout(roadT); roadT = setTimeout(() => { roadT = 0; RD.sync(true, synced); }, 1200); };
  const road = (b, q) => { const y = scrollY; RD.A[b.dataset.a](b); home(); drawNav(); scrollTo(0, y); const f = $(q); if (f) f.focus({ preventScroll: true }); };
  Object.assign(A, OR.A, DY.A, ER.A, PA.A, {
    'l-num': b => open('Ghi số', RD.numForm(b.dataset.v)),
    'l-tick': b => { const q = `[data-a=l-tick][data-v="${b.dataset.v}"]`; road(b, q); const x = $(q); if (x && x.getAttribute('aria-pressed') === 'true') x.classList.add('pop'); roadPush(); },
    'l-sync': () => { $('#rmsg').textContent = 'Đang khớp với Sheet…'; RD.sync(true, synced); },
    'l-ver': b => road(b, `[data-a=l-ver][data-v="${b.dataset.v}"]`),
    'l-day': b => { const c = b.classList.contains('day') ? `.day[data-v="${b.dataset.v}"]` : `[data-a=l-day][aria-label="${b.getAttribute('aria-label') || 'Ngày sau'}"]`; road(b, c); if (innerWidth < 960 && b.classList.contains('day')) $('.plan').scrollIntoView(); },
    'p-tick': b => { const v = b.dataset.v, y = scrollY; DY.A['p-tick'](b); home(); scrollTo(0, y); $(`[data-a=p-tick][data-v="${v}"]`).focus({ preventScroll: true }); },
    'p-srs': b => { DY.A['p-srs'](b); drawNav(); },
    /* Mở đúng bài và đúng bước mà kế hoạch đã chọn */
    'p-go': b => {
      const s = DY.step(b.dataset.v === 'f' ? 'f' : +b.dataset.v), k = s.k;
      if (k === 'card') { R = { q: dueCards().slice(0, DY.left(s)), n: 0, res: null, open: false }; location.hash = '#review'; }
      else if (k === 'word' || k === 'word2') { if (!(L && K && K.i < K.q.length && !K.pick) && !T) { if (W.rows.some(w => w.core && vState(w) === 'new')) learn('core', CORE); else learn('', ''); } VW.tab = 'learn'; location.hash = '#vocab'; }
      else if (k === 'drill') location.hash = '#drill-' + s.id;
      else if (k === 'rec') { S.setOpt('path', s.i > 0 ? 'help' : 'self'); location.hash = '#speaking-1-' + s.id; }
      else { const m = { outline: 'o', fill: 'b', write: '1' }[k]; S.setOpt('path', 'help'); if (m !== 'o') S.setOpt('step', m); P = {}; openEssay(essays.get(s.id)); P.mode = m; location.hash = '#essay-' + s.id; }
    }
  });
  const old = k => st.draft[k] || {};
  const take = async b => { const id = +b.closest('.take').dataset.id; return (await V.takes(b.closest('.rec').dataset.key)).find(r => r.id === id); };
  function startReview() { R = { q: dueCards().slice(0, 20), n: 0, res: null, open: false }; }

  document.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (b && !b.disabled && A[b.dataset.a]) A[b.dataset.a](b); });
  document.addEventListener('submit', e => {
    if (e.target.matches('[data-test]')) {
      e.preventDefault(); const q = T.qs[T.i], r = WD.check(q.text, q.w, q.need), say = m => { T.msg = m; $('#tmsg').textContent = m; $('#tans').focus(); };
      if (r === 'empty') say('Hãy gõ từ, hoặc bấm Không nhớ.'); else if (r === 'syn') say('Đúng nghĩa rồi, nhưng câu này cần một từ khác.'); else testGo(1);
      return;
    }
    if (e.target.matches('[data-para]')) return;
    if (e.target.matches('[data-ask]')) { e.preventDefault(); const { w, x, draw } = askNow(); if (checkAsk(askOf(w), x)) { if (x === R) R.open = true; draw(); } return; }
    e.preventDefault();
    if (e.target.id === 'linkSheet') {
      const b = $('button.main', e.target), m = $('#lmsg'); b.disabled = true; m.textContent = 'Đang kiểm tra…';
      W.connect($('#lurl').value, $('#lkey').value).then(c => {
        if (!c) { if (dlg.open) dlg.close(); if (route.tab === 'vocab') vocab(); else if (route.tab === 'home') home(); RD.sync(true, synced); toast('Đã nối. Các máy sẽ tự đồng bộ.'); SY.reset(); SY.run(); AC.saveSheet().catch(() => {}); return; }
        b.disabled = false; m.textContent = { url: 'Link chưa đúng. Link phải bắt đầu bằng https://script.google.com/macros/s/ và kết thúc bằng /exec.', denied: 'Khóa chưa đúng. Hãy chép lại khóa trong Execution log.', columns: 'Script không thấy trang Vocabulary hoặc các cột English, Tiếng Việt, Remembered?.', store: 'Trình duyệt đang chặn lưu dữ liệu.' }[c] || 'Chưa nối được. Kiểm tra mạng, và phần Who has access của script phải là Anyone.';
      });
      return;
    }
    if (e.target.id === 'numForm') { if (RD.saveNum(e.target)) { dlg.close(); toast('Đã lưu. App đang ghi vào Sheet.'); drawNav(); roadPush(); if (route.tab === 'home') home(); else if (route.tab === 'dash') dash(); } return; }
    if (e.target.id !== 'addCard') return;
    const front = $('#cf').value.trim(), back = $('#cb').value.trim(); if (!front || !back) return;
    S.enroll('X:' + hash(front + back), { c: { front, back, note: $('#cn').value.trim() } }); dlg.close(); toast('Đã lưu thẻ.'); drawNav(); if (route.tab === 'review') review();
  });
  document.addEventListener('change', e => {
    const t = e.target, k = t.dataset.opt;
    if (k) { S.setOpt(k, t.type === 'checkbox' ? t.checked : (k === 'rate' || k === 'pause' || k === 'cover' || k === 'threshold') ? +t.value : t.value); if (k === 'examDate' && route.tab === 'home') home(); if (k === 'cover') marks(); }
    if (t.id === 'p2plan') S.put('draft', t.dataset.key, Object.assign({}, st.draft[t.dataset.key], { plan: t.value }));
    if (t.dataset.chk) { const x = cur(), d = draft(x); keepDraft(x, { chk: Object.assign({}, d.chk, { [t.dataset.chk]: t.checked }) }); }
    if (t.dataset.vm) { VW[t.dataset.vm] = t.value; vSave(); $('[data-vm=dir]').closest('label').hidden = VW.mode !== 'flip'; if (K) { K.open = false; clearAsk(K); vCard(); } }
    if (t.dataset.vw) { VW[t.dataset.vw] = t.value; if (t.dataset.vw === 'topic') VW.group = ''; vSave(); const k = t.dataset.vw, y = scrollY; vocab(); scrollTo(0, y); $(`[data-vw=${k}]`).focus({ preventScroll: true }); }
    if (t.id === 'dk') { DF.k = t.value; const y = scrollY; vocab(); scrollTo(0, y); $('#dk').focus({ preventScroll: true }); }
    if (t.id === 'rk') { RF.k = t.value; drawCards(); }
    if (t.id === 'imp' && t.files[0]) t.files[0].text().then(x => {
      const r = S.importData(x).split(':'); dlg.close(); toast(r[0] === 'old' ? `Đã nhập ${r[1]} câu đã làm và ${r[2]} câu sai từ Writing Studio cũ.` : 'Đã nhập tiến độ.'); P = {}; go();
    }).catch(() => toast('File này không phải file tiến độ của web.'));
  });
  document.addEventListener('input', e => {
    const t = e.target;
    if (t.id === 'q') { F.q = t.value; $('#list').innerHTML = rows(main.dataset.kind, route.id); }
    if (t.id === 'gq') { GF.q = t.value; gList(); }
    if (t.id === 'vq') { VW.q = t.value; vList(); }
    if (t.id === 'rq') { RF.q = t.value; drawCards(); }
    if (t.id === 'answer') { P.text = t.value; remember(); }
  });
  document.addEventListener('keydown', e => {
    if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) {
      const a = { answer: 'check', retype: 'recheck', rtext: 'r-check' }[e.target.id];
      if (a) { e.preventDefault(); A[a](); }
      if (e.target.closest('.gap')) { e.preventDefault(); const all = $$('.gap input'), n = all.slice(all.indexOf(e.target) + 1).find(i => !i.value); if (n) n.focus(); else A.gcheck(); }
    }
    if (route.tab === 'vocab' && !PX && T && !T.end && !dlg.open && !e.target.closest('input') && /^[1-4]$/.test(e.key)) { const b = $$('[data-a=t-pick]')[e.key - 1]; if (b) b.click(); return; }
    if (route.tab === 'vocab' && !PX && !T && VW.tab === 'learn' && L && K && K.i < K.q.length && !dlg.open && !e.target.closest('input,select,textarea')) {
      if (K.open && /^[1-4]$/.test(e.key)) $$('[data-a=v-rate]')[e.key - 1].click();
      else if (e.key === 'ArrowRight') vMove(1); else if (e.key === 'ArrowLeft' && K.i) vMove(-1);
      else if (e.key === ' ' && !e.target.closest('button,a')) { e.preventDefault(); A['v-flip'](); }
    }
    if (route.tab === 'review' && R && R.q.length && (R.open || R.res) && /^[1-4]$/.test(e.key) && !dlg.open) { const b = $$('[data-a=r-rate]')[e.key - 1]; if (b) A['r-rate'](b); }
  });

  /* ---------- Điều hướng ---------- */
  let route = { tab: 'home', id: '' };
  function go() {
    const pair = W.pairOf(location.hash.slice(1)); if (pair) history.replaceState(null, '', '#vocab'); // bỏ khóa khỏi thanh địa chỉ
    const h = location.hash.slice(1); let m;
    if (h === 'drill') { location.replace('#drill-' + OR.rand()); return; }
    OR.abort(); if (ctl) ctl.abort();
    V.stop(); V.stopBlob(); if (V.live) V.stopRecord(); clearInterval(tm);
    if (X.run) { const e = cur(); if (e) xstop(e); }
    if (dT) { const e = cur(); if (e && $('#xtext')) keepDraft(e); }
    if (dlg.open) dlg.close(); glossOff();
    if ((m = /^speaking(?:-([123])(?:-(p[12]-(?:\d+|bonus)))?)?$/.exec(h))) { route = { tab: 'speaking', id: m[2] || '' }; if (m[2]) S.setOpt('last', h); speaking(+(m[1] || 1), m[2]); }
    else if ((m = /^essay-(.+)$/.exec(h)) && essays.has(m[1])) { const e = essays.get(m[1]); route = { tab: e.T === 'T1' ? 'task1' : 'task2', id: e.id }; S.setOpt('last', h); P.focus = false; essay(e.id); }
    else if ((m = /^exam-(.+)$/.exec(h)) && essays.has(m[1])) { const e = essays.get(m[1]); route = { tab: e.T === 'T1' ? 'task1' : 'task2', id: e.id }; S.setOpt('last', 'essay-' + e.id); S.setOpt('path', 'self'); room(e); }
    else if (h === 'task1' || h === 'task2') { route = { tab: h, id: '' }; layout(h === 'task1' ? 'T1' : 'T2', '', `<h1>Chọn một đề</h1><p class="soft">${h === 'task1' ? '83 đề biểu đồ, bảng, bản đồ và quy trình.' : `${D.task2.essays.filter(e => !e.lite).length} đề có bài mẫu và ${D.task2.essays.filter(e => e.lite).length} đề chỉ có dàn ý.`} Đọc câu tiếng Việt, viết lại bằng tiếng Anh, rồi so từng từ.</p>`); }
    else if (h === 'mock') { route = { tab: 'speaking', id: '' }; OR.home(); }
    else if ((m = /^drill-(p2-(?:\d+|bonus))$/.exec(h)) && p2.has(m[1])) { route = { tab: 'speaking', id: '' }; OR.drill(m[1]); }
    else if (h === 'vocab' || h === 'paraphrase') { PX = h === 'paraphrase'; route = { tab: 'vocab', id: '' }; vocab(); if (PX) PA.load(); else W.refresh(); }
    else if (h === 'dashboard' || h === 'progress') { route = { tab: 'dash', id: '' }; dash(); ER.load(); PA.load(); RD.sync(false, synced); }
    else if (h === 'errors') { route = { tab: 'review', id: '' }; ER.view(); ER.load(); }
    else if (h === 'review') { route = { tab: 'review', id: '' }; review(); }
    else { route = { tab: 'home', id: '' }; home(); }
    if (route.tab === 'task1' || route.tab === 'task2') { if (st.set.wt !== route.tab) S.setOpt('wt', route.tab); }
    if (['home', 'review', 'vocab', 'dash'].includes(route.tab)) delete main.dataset.kind;
    document.body.classList.toggle('inroom', !!$('.room')); drawNav();
    if (pair && W.canBridge()) A['v-link'](null, pair);
  }
  let ready = false;
  let galY = 0; // quay lại lưới Task 1 thì về đúng chỗ đang xem
  addEventListener('scroll', () => { if ($('.gal')) galY = scrollY; }, { passive: true });
  /* Chuyển trang: đi tới thì trượt từ phải, về mục đứng trước thì trượt từ trái */
  const ORDER = ['home', 'vocab', 'speaking', 'task1', 'task2', 'review', 'dash'], rank = r => ORDER.indexOf(r.tab) * 2 + (r.id ? 1 : 0);
  function slide(back) { main.classList.remove('in', 'back'); void main.offsetWidth; main.classList.add(back ? 'back' : 'in'); setTimeout(() => main.classList.remove('in', 'back'), 300); }
  addEventListener('hashchange', () => { const y = galY, was = rank(route); go(); scrollTo(0, $('.gal') ? y : 0); if (!$('.room')) slide(rank(route) < was); });
  deckAdopt(); S.seed(); drawNav(); go(); ready = true;

  AI.start(() => {});
  /* Máy khác vừa gửi tiến độ: nhận dấu tick, cài đặt và chỗ đang học. Bạn đang gõ dở hay đang mở đáp án thì không vẽ lại. */
  const typing = () => $('input:focus,textarea:focus');
  function fresh() {
    const y = scrollY, free = !dlg.open && !typing(), w = W.overlay(), busy = typing() && typing().value || K && K.open || K && K.text;
    Object.assign(VW, st.set.vw); RD.sync(false, synced);
    const dk = route.tab === 'vocab' && !PX && busy ? false : deckAdopt(), pd = route.tab === 'vocab' && PX && PA.busy ? false : PA.adopt();
    drawNav(); main.classList.add('still'); setTimeout(() => main.classList.remove('still'), 60);
    if (free && route.tab === 'home') home();
    else if (free && route.tab === 'dash') dash();
    else if (route.tab === 'vocab' && !PX && !T && dk || free && route.tab === 'vocab' && (PX ? pd || !PA.on : dk || w && !L && !T || !L && !T)) vocab();
    else if (route.tab === 'vocab') vInfo();
    else if (free && location.hash === '#errors') { if (!ER.busy) ER.view(); }
    else if (free && route.tab === 'review' && !(R && R.q.length)) review();
    else { /* bài viết đang mở ở cả hai máy: lấy bản vừa gõ ở máy kia */
      const e = route.id && essays.get(route.id), x = $('#xtext'), d = e && st.draft[dkey(e)];
      if (x && d && !X.run && !dT && document.activeElement !== x && (d.text || '') !== x.value) { x.value = d.text || ''; x.dispatchEvent(new Event('input')); clearTimeout(dT); dT = 0; }
      return;
    }
    scrollTo(0, y);
  }
  SY.onChange(fresh); AC.onChange(fresh);
  SY.run(); accDraw(); AC.start();
  S.cloud.start(() => { if (ready && !$('textarea') && !V.live && !OR.on) go(); else drawNav(); }).then(() => RD.sync(false, synced));
  // Sheet: lấy lại khi quay về trang Từ vựng, nhiều nhất 10 phút một lần
  let shownDay = S.dayKey(); // để tab mở qua đêm thì sang kế hoạch ngày mới
  const pull = () => { if (shownDay !== S.dayKey()) { shownDay = S.dayKey(); RD.reset(); if (route.tab === 'home') home(); } if (route.tab === 'vocab' && !document.hidden) W.refresh(); if (route.tab === 'home' && !document.hidden) RD.sync(false, synced); if (document.hidden && roadT) { clearTimeout(roadT); roadT = 0; RD.sync(true, synced); } };
  document.addEventListener('visibilitychange', pull);
  setInterval(() => { drawNav(); pull(); }, 60000);
  if ('serviceWorker' in navigator && self === top && /^https?:$/.test(location.protocol)) navigator.serviceWorker.register('sw.js').catch(() => {});
})();
