/* Trang Hôm nay: kế hoạch 15 phút, tiêu chí thấp nhất, lỗi theo nhóm.
   Mọi số lấy từ các lần AI chấm đã lưu trong st.draft; bài nào chấm lại thì chỉ tính lần mới nhất. */
(function () {
  'use strict';
  window.Daily = function ({ esc, essays, sets, flat, lvl, need, dueCards, isDone, cutTitle, hash, vnum, toast }) {
    const S = window.Store, st = S.st, SP = window.DATA.speaking, RECENT = 5;
    const CR = {
      W: ['Task Achievement / Task Response', 'Coherence and Cohesion', 'Lexical Resource', 'Grammatical Range and Accuracy'],
      S: ['Fluency & Coherence', 'Lexical Resource', 'Grammar']
    }, SKILL = { W: 'Writing', S: 'Speaking' };

    /* ---------- Kết quả chấm ---------- */
    const marked = () => Object.keys(st.draft).map(k => st.draft[k] && st.draft[k].fb).filter(f => f && Array.isArray(f.crit) && f.crit.length).sort((a, b) => b.at - a.at);
    const mean = a => a.reduce((s, x) => s + x, 0) / a.length;
    function skill(all, k) {
      const a = all.filter(f => (f.kind === 'SP') === (k === 'S') && f.crit.length === CR[k].length).slice(0, RECENT);
      if (!a.length) return null;
      const m = CR[k].map((_, i) => mean(a.map(f => f.crit[i].band))), lo = Math.min(...m);
      return { k, a, m, lo, low: m.map((x, i) => i).filter(i => m[i] === lo), flat: Math.max(...m) === lo };
    }
    /* Tiêu chí thấp nhất của cả hai kỹ năng, dùng cho phần chính của kế hoạch */
    function weakest() {
      const all = marked(), s = ['W', 'S'].map(k => skill(all, k)).filter(Boolean).sort((a, b) => a.lo - b.lo)[0];
      if (!s) return null;
      const i = s.low[0]; let T = 'T2';
      if (s.k === 'W') T = ['T1', 'T2'].map(t => [t, s.a.filter(f => f.kind === t)]).filter(x => x[1].length).map(([t, a]) => [t, mean(a.map(f => f.crit[i].band))]).sort((a, b) => a[1] - b[1])[0][0];
      return { k: s.k, i, T, tie: s.low.length > 1 };
    }

    /* ---------- Kế hoạch ----------
       Chỉ lưu khi đã làm được gì đó, để máy mới mở không ghi đè tiến độ của máy kia. */
    const dayNo = () => Math.round((S.midnight(0) + 43200000) / S.DAY);
    const choose = a => a.length ? a[dayNo() % a.length] : null;
    const LV = { b: need.b, 1: need[1] };
    const essayFor = (T, mode) => { const a = sets[T].filter(e => !e.lite), left = LV[mode] ? a.filter(e => flat(e).some(x => lvl(x.key) < LV[mode])) : a; return choose(left.length ? left : a).id; };
    const topic1 = () => { const a = SP.part1.filter(t => !isDone(t.id)); return choose(a.length ? a : SP.part1).id; };
    const cue = () => choose(SP.part23.filter(t => t.fc)).id;
    function focus() {
      const w = weakest(), why = w ? { c: CR[w.k][w.i], s: w.k, tie: w.tie } : null;
      const step = w ? (w.k === 'S' ? ['drill', 'rec', 'rec'][w.i] : ['outline', 'outline', 'fill', 'write'][w.i]) : ['drill', 'write', 'fill'][dayNo() % 3], T = w ? w.T : step === 'fill' ? 'T1' : 'T2';
      const x = { drill: () => ({ k: 'drill', need: 3, min: 9, id: cue() }), rec: () => ({ k: 'rec', need: 3, min: 8, id: topic1() }), outline: () => ({ k: 'outline', need: 1, min: 8, id: essayFor(T, 'o') }), fill: () => ({ k: 'fill', need: 6, min: 8, id: essayFor(T, 'b') }), write: () => ({ k: 'write', need: 4, min: 8, id: essayFor(T, '1') }) }[step]();
      return Object.assign(x, { n: 0, why, i: w ? w.i : -1 });
    }
    function plan() {
      const day = S.dayKey(), p = st.draft.daily;
      if (p && p.day === day) return p;
      const due = dueCards().length, f = focus(), end = 11 - f.min;
      return { day, steps: due ? [{ k: 'card', need: Math.min(12, due), min: 4, n: 0 }, f, { k: 'word', need: end > 2 ? 8 : 5, min: end, n: 0 }]
        : [{ k: 'word', need: 10, min: 4, n: 0 }, f, f.k === 'rec' ? { k: 'word2', need: 8, min: end, n: 0 } : { k: 'rec', need: 1, min: end, n: 0, id: topic1() }] };
    }
    const ok = s => s.done || s.n >= s.need;
    const save = p => S.put('draft', 'daily', { day: p.day, steps: p.steps });
    const copy = p => JSON.parse(JSON.stringify(p));
    /* Gọi trước khi thẻ được chấm, để kế hoạch được chốt theo số thẻ lúc bắt đầu */
    function did(kind) {
      const p = copy(plan()), s = p.steps.find(x => !ok(x) && x.k.replace('word2', 'word') === kind); if (!s) return;
      s.n++; save(p);
      if (ok(s)) toast(p.steps.every(ok) ? 'Bạn đã xong kế hoạch hôm nay.' : `Xong phần ${p.steps.indexOf(s) + 1} trong kế hoạch hôm nay.`);
    }
    const essayName = id => { const e = essays.get(id); return `${e.T === 'T1' ? 'Task 1' : 'Task 2'}: ${e.title}`; };
    const spName = (l, id) => cutTitle((l.find(t => t.id === id) || { title: '' }).title);
    function text(s) {
      if (s.k === 'card') return [`Ôn ${s.need} thẻ đến hạn`, (n => n > s.need && !s.n ? `Có ${n} thẻ đến hạn, hôm nay ôn trước ${s.need} thẻ chờ lâu nhất.` : 'Thẻ chờ lâu nhất ra trước.')(dueCards().length)];
      if (s.k === 'word' || s.k === 'word2') return [`Học ${s.need} từ mới`, 'Lấy từ Sheet của bạn, từ mới thêm ra trước.'];
      if (s.k === 'drill') return ['Luyện nói 4/3/2', 'Đề: ' + spName(SP.part23, s.id)];
      if (s.k === 'rec') return [s.need > 1 ? `Ghi âm ${s.need} câu Part 1` : 'Ghi âm 1 câu Part 1', `Chủ đề ${spName(SP.part1, s.id)}. ` + (s.i === 1 ? 'Mỗi câu dùng ít nhất 2 từ gạch chân trong bài mẫu.' : s.i === 2 ? 'Nghe câu mẫu, để ý thì và số nhiều, rồi nói lại.' : 'Nói bằng ý của bạn.')];
      if (s.k === 'outline') return [s.i === 1 ? 'Tập nối đoạn với một dàn ý' : 'Tập đọc đề và lập dàn ý', essayName(s.id) + '. ' + (s.i === 1 ? 'Chú ý phần “Khung câu mở đoạn”.' : 'Tự trả lời từng câu hỏi rồi mới mở đáp án.')];
      return [s.k === 'fill' ? `Điền chữ ${s.need} câu` : `Viết ${s.need} câu có gợi ý`, essayName(s.id)];
    }
    function planHtml() {
      const p = plan(), n = p.steps.filter(ok).length, next = p.steps.findIndex(s => !ok(s));
      const rows = p.steps.map((s, i) => {
        const [t, d] = text(s), y = ok(s), part = !y && s.n && s.need > 1 ? `, đã làm ${s.n}/${s.need}` : '';
        return `<li class="${y ? 'ok' : ''}"><button type="button" class="ptick" data-a="p-tick" data-v="${i}" aria-pressed="${y}" aria-label="Đánh dấu xong phần ${i + 1}: ${esc(t)}">${y ? '✓' : i + 1}</button>
          <div><b>${esc(t)}</b><p class="small soft">${esc(d)}</p>${s.why ? `<p class="small">Chọn vì ${esc(s.why.c)} đang là ${s.why.tie ? 'một trong các' : ''} tiêu chí thấp nhất của bạn, ở phần ${SKILL[s.why.s]}.</p>` : ''}</div>
          <span class="pmin">khoảng ${s.min} phút${part}</span><button type="button" class="btn ${i === next ? 'main' : 'quiet'}" data-a="p-go" data-v="${i}">${y ? 'Làm thêm' : s.n ? 'Làm tiếp' : 'Bắt đầu'}</button></li>`;
      }).join('');
      return `<section class="sheet dplan" aria-labelledby="dpT"><header><h2 id="dpT">Kế hoạch 15 phút hôm nay</h2><span class="soft small">${n === p.steps.length ? 'Đã xong cả 3 phần. Ngày mai có kế hoạch mới.' : `Xong ${n} / ${p.steps.length} phần`}</span></header><ol>${rows}</ol></section>`;
    }

    /* ---------- Tiêu chí thấp nhất ---------- */
    function weakHtml(all) {
      const one = k => {
        const s = skill(all, k); if (!s) return `<div><h3>${SKILL[k]}</h3><p class="soft">Chưa có bài nào được AI chấm.</p></div>`;
        const names = s.low.map(i => CR[k][i]);
        return `<div class="stack"><div><h3>${SKILL[k]}</h3><p>${s.flat ? 'Các tiêu chí đang bằng nhau.' : `Thấp nhất: <b>${names.map(esc).join(', ')}</b>`}</p></div>
          <div>${s.m.map((m, i) => `<div class="crit${!s.flat && s.low.includes(i) ? ' low' : ''}"><span>${esc(CR[k][i])}</span><b>${vnum(Math.round(m * 100) / 100)}</b><div class="bar"><i style="width:${m / 9 * 100}%"></i></div></div>`).join('')}</div>
          <p class="small soft">Trung bình ${s.a.length} bài chấm gần nhất.${s.a.length < 3 ? ' Còn ít bài nên kết quả chưa ổn định.' : ''}</p></div>`;
      };
      return `<section class="stack"><h2>Tiêu chí thấp nhất</h2>${all.length ? one('W') + one('S') + '<p class="small soft">Điểm do AI ước lượng, không phải điểm thi. Speaking chưa tính phát âm.</p>'
        : '<p class="soft">Chưa có bài nào được AI chấm. Khi bạn nhờ AI chấm một bài Writing hoặc Speaking, điểm từng tiêu chí sẽ hiện ở đây và kế hoạch sẽ ưu tiên tiêu chí thấp nhất.</p><div class="row"><a class="btn quiet" href="#task2">Chọn đề Writing</a><a class="btn quiet" href="#mock">Thi thử Speaking</a></div>'}</section>`;
    }

    /* ---------- Lỗi theo nhóm ---------- */
    const xid = e => 'X:' + hash(e.wrong + e.fix);
    function groups(all) {
      const by = new Map(), seen = new Set();
      all.forEach((f, src) => (f.errors || []).forEach(e => {
        const id = xid(e), g = e.type || 'Lỗi khi nói, chưa phân loại'; if (seen.has(id)) return; seen.add(id);
        if (!by.has(g)) by.set(g, { name: g, list: [], src: new Set() }); by.get(g).list.push(e); by.get(g).src.add(src);
      }));
      return Array.from(by.values()).sort((a, b) => b.list.length - a.list.length);
    }
    let G = [];
    const left = g => g.list.filter(e => !S.inSrs(xid(e)));
    const srs = (g, i) => { const n = left(g).length; return `<button class="btn quiet" type="button" data-a="p-srs" data-v="${i}"${n ? '' : ' disabled'}>${n ? `Đưa ${n} lỗi vào ôn tập` : 'Đang ôn cả nhóm này'}</button>`; };
    function groupHtml(all) {
      G = groups(all); const err = e => `<div class="err" lang="en"><p class="no">${esc(e.wrong)}</p><p class="yes">${esc(e.fix)}</p>${e.why ? `<p class="small soft" lang="vi">${esc(e.why)}</p>` : ''}</div>`;
      return `<section class="stack"><h2>Lỗi theo nhóm</h2>${G.length ? `<div>${G.map((g, i) => `<details><summary>${esc(g.name)}<span class="gcount">${g.list.length} lỗi trong ${g.src.size} bài</span></summary><div class="stack">${srs(g, i)}<div>${g.list.slice(0, 10).map(err).join('')}</div>${g.list.length > 10 ? `<p class="small soft">Đang hiện 10 lỗi mới nhất.</p>` : ''}</div></details>`).join('')}</div><p class="small soft">Lấy từ lần chấm mới nhất của mỗi bài.</p>`
        : `<p class="soft">${all.length ? 'Các bài đã chấm không có lỗi nào được ghi lại.' : 'Lỗi AI tìm thấy sẽ được gom ở đây theo loại, như ngữ pháp, từ vựng, kết hợp từ.'}</p>`}</section>`;
    }
    const lower = () => { const all = marked(); return `<div class="duo">${weakHtml(all)}${groupHtml(all)}</div>`; };
    const A = {
      'p-tick': b => { const p = copy(plan()), s = p.steps[+b.dataset.v]; if (ok(s)) { s.done = 0; if (s.n >= s.need) s.n = 0; } else s.done = 1; save(p); return true; },
      'p-srs': b => { const g = G[+b.dataset.v]; left(g).forEach(e => S.enroll(xid(e), { c: { front: 'Sửa câu này: ' + e.wrong, back: e.fix, note: e.why } })); b.outerHTML = srs(g, +b.dataset.v); toast('Đã thêm vào ôn tập.'); }
    };
    return { cue, planHtml, lower, did, A, step: i => plan().steps[i], left: s => Math.max(1, ok(s) ? s.need : s.need - s.n) };
  };
})();
