/* Lộ trình tới ngày thi 20/02/2027, chép từ Sheet "IELTS 40-Day Plan", các tab Lộ trình 20-02, Bổ trợ và Luật 20-02 (bản ngày 31/12/2026).
   Sheet đổi thì sửa DAYS ở đây. Dấu đã làm lưu trong st.draft['road:<ngày>'].a; .b là dấu trong Sheet ở lần đọc gần nhất.
   claude.ai chỉ cho trang ĐỌC Sheet này, nên dấu ở Sheet tự sang app, dấu ở app không tự sang Sheet. */
(function () {
  'use strict';
  const SHEET = 'https://claude.ai/artifact/2G9w3kBSF22ZH1gPCHFMdP', START = '2026-12-30', EXAM = '2027-02-20';
  /* Mỗi ngày: việc chính | bản | bổ trợ */
  const DAYS = `Kiểm tra đăng ký thi 20/02. Chẩn đoán: ghi âm 1 Part 2 và 5 câu Part 3, viết 1 Task 2 trong 40 phút|3 giờ|
Reading Passage 3. Đóng 10 lỗi ghi sai ô|3 giờ|Chính tả
Viết lại bài Task 2 ngày 30/12, gạch động từ chính từng câu|90 phút|
Đề Listening mới #1, sửa hết trong ngày|3 giờ|Câu hỏi Part 3
Đề Reading mới #1, sửa hết. Tìm và đặt 1 buổi nói với người thật|3 giờ|Paraphrase
Viết Task 2 (40 phút, trên máy)|3 giờ|Ngữ pháp
Reading Passage 3|3 giờ|Paraphrase
Viết Task 1 (20 phút), tự sửa|3 giờ|Phát âm
Viết lại bài Task 2 ngày 04/01|3 giờ|Chính tả
Reading 2 passage có bấm giờ|3 giờ|Cụm từ
Đề Listening mới #2 và đề Reading mới #2|3 giờ|Câu hỏi Part 3
Kiểm tra điều kiện qua giai đoạn 1. Nghỉ nửa ngày|90 phút|
Viết Task 2|3 giờ|Ngữ pháp
Reading Passage 3|3 giờ|Paraphrase
Viết Task 1, tự sửa|3 giờ|Phát âm
Viết lại bài Task 2 ngày 11/01|3 giờ|Chính tả
Reading 2 passage có bấm giờ|3 giờ|Cụm từ
MOCK 1: đủ 4 kỹ năng, làm trên máy|Mock|
Phân tích Mock 1. Đặt buổi chấm Speaking với người thật cho tuần sau|90 phút|
Viết Task 2|3 giờ|Ngữ pháp
Reading Passage 3|3 giờ|Paraphrase
Buổi Speaking với người thật, có chấm điểm. Viết Task 1 nếu còn giờ|3 giờ|Phát âm
Viết lại bài Task 2 ngày 18/01|3 giờ|Chính tả
Reading 2 passage có bấm giờ|3 giờ|Cụm từ
Đề Listening mới và đề Reading mới|3 giờ|Câu hỏi Part 3
Tổng kết tuần. Nghỉ nửa ngày|90 phút|
Viết Task 2: mỗi đoạn một ý và một ví dụ|3 giờ|Ngữ pháp
Reading Passage 3|3 giờ|Paraphrase
Viết Task 1, tự sửa|3 giờ|Phát âm
Viết lại bài Task 2 ngày 25/01|3 giờ|Chính tả
Reading 2 passage có bấm giờ|3 giờ|Cụm từ
MOCK 2, mock quyết định: đủ 4 kỹ năng, Speaking với người thật nếu được|Mock|
Tính chỉ số giữ hay dời lịch thi (tab Luật 20-02)|90 phút|
Viết Task 2. Buổi Speaking người thật thứ 2 nếu chưa có|3 giờ|Ngữ pháp
Reading Passage 3|3 giờ|Paraphrase
HẠN CHÓT: quyết định giữ hay dời ngày thi, gửi yêu cầu trong hôm nay|3 giờ|Phát âm
28 Tết: đóng 3 lỗi, nói 1 đề Part 2 hai lần|30 phút|
29 Tết: đóng 3 lỗi, nói 1 đề Part 2 hai lần|30 phút|
Mùng 1: chỉ nói 1 đề Part 2 về Tết|30 phút|
Mùng 2: đóng 3 lỗi, nói 1 đề Part 2 hai lần|30 phút|
Mùng 3: bản 30 phút, khỏe thì thêm 1 Section 3|30 phút|
Mùng 4: bản 30 phút, khỏe thì thêm 1 Passage 3|30 phút|
Mùng 5: bản 30 phút, khỏe thì thêm 1 Task 1|30 phút|
Viết Task 2. Trở lại nhịp 3 giờ|3 giờ|Chính tả
Reading 2 passage có bấm giờ|3 giờ|Cụm từ
MOCK 3, tổng duyệt: bắt đầu đúng giờ thi thật|Mock|
Phân tích Mock 3. Chọn 20 lỗi mất điểm nhiều nhất|90 phút|
Ôn 20 lỗi. 1 Section 4 cũ. Không làm đề mới nữa|2 giờ|Ngữ pháp
Ôn 20 lỗi. Speaking 2 đề|2 giờ|Paraphrase
Ôn 20 lỗi. Viết 1 Task 1|2 giờ|Phát âm
Bài Task 2 cuối cùng, viết trên máy|2 giờ|Chính tả
Nói 2 đề Part 2, đọc checklist, soạn giấy tờ, ngủ sớm|60 phút|
NGÀY THI|Thi|`.split('\n').map(x => x.split('|'));
  /* Tuần: ngày cuối, lỗi đích Listening và Reading, lỗi đích Writing, nội dung bổ trợ */
  const WEEKS = [
    ['2027-01-03', 'Ghi sai ô, bỏ trống', 'Câu thiếu động từ chính', { 'Chính tả': 'Thứ, tháng: Wednesday, February, August', 'Câu hỏi Part 3': 'What are the advantages of...? (Lợi ích của ... là gì?)' }],
    ['2027-01-10', 'Chính tả, dạng từ', 'Câu thiếu động từ chính', { 'Ngữ pháp': 'Câu nào cũng có động từ chính. The price is very high. (Giá rất cao.)', 'Phát âm': 'Âm cuối -s: ponds, farms, costs, shrimps', 'Chính tả': 'Số nhiều và chữ đôi: swimming, beginning, writers', 'Cụm từ': 'work: gain experience (có kinh nghiệm), solve a problem (giải quyết vấn đề), work in a team (làm việc nhóm)', 'Câu hỏi Part 3': 'Why do some people...? (Tại sao một số người ...?)' }],
    ['2027-01-17', 'Lấy từ bên cạnh đáp án', 'Hòa hợp chủ ngữ và động từ', { 'Ngữ pháp': 'Chủ ngữ và động từ. The number of farms is increasing. (Số trại nuôi đang tăng.)', 'Phát âm': 'Âm cuối -t, -d: art, part, food, need', 'Chính tả': 'Đánh vần tên riêng, phân biệt G và J, A và E và I', 'Cụm từ': 'environment: water quality (chất lượng nước), reduce waste (giảm rác), protect wildlife (bảo vệ động vật hoang dã)' }],
    ['2027-01-24', 'Hiểu sai nghĩa, dính bẫy', 'Giới từ với động từ thay đổi', { 'Ngữ pháp': 'Giới từ. It fell by 10%. (Nó giảm 10%.) It rose to 5 million. (Nó tăng lên 5 triệu.)', 'Phát âm': 'Đuôi -ed: worked, learned, wanted, visited', 'Chính tả': 'Số dễ nhầm: 13 và 30, 15 và 50, 104 và 140', 'Cụm từ': 'technology: save time (tiết kiệm thời gian), keep in touch (giữ liên lạc), rely on (phụ thuộc vào)', 'Câu hỏi Part 3': 'How has ... changed? (... đã thay đổi thế nào?) Should the government...? (Chính phủ có nên ...?)' }],
    ['2027-01-31', 'Nối sai người, sai đoạn', 'Một ý một đoạn, có ví dụ', { 'Ngữ pháp': 'Nối ý: because, so, although. Although it is cheap, few people use it. (Dù rẻ, ít người dùng.)', 'Phát âm': 'Âm cuối -k, -p, -th: think, work, help, health', 'Chính tả': 'Từ bạn từng sai: length, environment, opportunity, ocean', 'Cụm từ': 'health: stay healthy (giữ sức khỏe), a balanced diet (chế độ ăn cân bằng), reduce stress (giảm căng thẳng)' }],
    ['2027-02-07', 'Nhóm lỗi nhiều nhất của Mock 2', 'Lỗi nhiều nhất của Mock 2', { 'Ngữ pháp': 'Lỗi nhiều nhất trong Mock 2', 'Phát âm': 'Âm máy ghi sai nhiều nhất tới giờ' }],
    ['2027-02-14', 'Nhóm lỗi nhiều nhất của Mock 2', 'Lỗi nhiều nhất của Mock 2', { 'Chính tả': '10 từ sai nhiều nhất tới giờ', 'Cụm từ': 'Ôn lại 12 cụm của tuần 2–5' }],
    ['2027-02-20', 'Ôn 20 lỗi đã chọn', 'Ôn 20 lỗi đã chọn', { 'Ngữ pháp': 'Ôn 5 câu sai cũ', 'Phát âm': 'Đọc lại 10 từ khó nhất', 'Chính tả': '10 từ sai nhiều nhất' }]
  ];
  const EXTRA = {
    'Ngữ pháp': ['Ngữ pháp', 'Lấy 5 câu sai cũ của mình, viết lại cho đúng, rồi đặt 3 câu mới cùng mẫu.'],
    'Paraphrase': ['Paraphrase', 'Lấy 5 cặp từ Error Log: che từ trong bài, nhìn từ trong đề, nói ra từ bị che.'],
    'Phát âm': ['Phát âm', 'Đọc 10 từ và 5 câu với chế độ gõ bằng giọng nói, đọc lại từ nào máy ghi sai.'],
    'Chính tả': ['Chính tả và số', 'Nghe rồi chép 10 từ, chấm, chép lại từ sai 3 lần.'],
    'Cụm từ': ['Cụm từ', 'Chọn 3 cụm của tuần, nói mỗi cụm trong 2 câu về chuyện thật của mình.'],
    'Câu hỏi Part 3': ['Câu hỏi Part 3', 'Nghe 5 câu không nhìn chữ, nói mỗi câu đang hỏi gì bằng tiếng Việt, rồi nói lại bằng tiếng Anh.']
  };
  /* Khối: tên, phút ở bản 3 giờ, phút ở bản 90 phút, việc, xong khi */
  const BL = {
    D: ['Việc chính', 50, 0, '', 'Làm xong và tự sửa trước khi hỏi AI.'],
    A: ['Đóng lỗi', 25, 20, 'Che đáp án, làm lại 7–10 dòng Error Log của lỗi đích tuần này.', 'Mỗi dòng có câu: lần sau thấy ___ thì tôi làm ___.'],
    B: ['Listening', 45, 30, '1 Section 3 hoặc 4, chấm, chép chính tả 3–5 câu chứa đáp án, shadow đúng các câu đó.', 'Chép đúng câu chứa đáp án của mọi câu sai.'],
    C: ['Speaking', 45, 25, '20 phút Part 3: nghe câu hỏi, nói lại câu hỏi, trả lời. 25 phút Part 2: một đề nói 3 lần, mỗi lần 2 phút.', 'Có file ghi âm lần 1 và lần 3.'],
    F: ['Bổ trợ', 10, 0, '', 'Hết 10 phút thì dừng.'],
    E: ['Ghi số', 10, 5, 'Điền số vào tab Lộ trình, viết việc đầu tiên của ngày mai.', 'Đã điền số trong Sheet.']
  };
  const TIRED = { A: 'Đóng 3 lỗi.', C: 'Nói 1 đề Part 2 hai lần, có ghi âm.' };

  window.Road = function ({ esc, cue }) {
    const S = window.Store, st = S.st, noon = k => new Date(k + 'T12:00');
    const gap = (a, b) => Math.round((noon(b) - noon(a)) / S.DAY), add = (k, n) => S.dayKey(new Date(+noon(k) + n * S.DAY));
    const dm = k => k.slice(8) + '/' + k.slice(5, 7), WD = ['Chủ nhật', 'Thứ hai', 'Thứ ba', 'Thứ tư', 'Thứ năm', 'Thứ sáu', 'Thứ bảy'];
    const low = t => t.charAt(0).toLowerCase() + t.slice(1);
    let view = null; // null: hôm nay
    const at = k => DAYS[gap(START, k)] || null;
    const rec = k => st.draft['road:' + k] || {};
    const week = k => WEEKS.findIndex(w => k <= w[0]);
    /* Bản đang dùng và các khối cần làm; số khối tối thiểu theo đúng cách tính % của Sheet */
    function info(k) {
      const d = at(k); if (!d || d[1] === 'Thi') return null;
      const r = rec(k), v = r.v || d[1], cut = !!r.v && r.v !== d[1];
      const ids = v === 'Mock' ? 'DE' : v === '30 phút' ? (/^Mùng 1/.test(d[0]) ? 'CE' : 'ACE') : v === '60 phút' ? 'DE' : v === '90 phút' ? (cut ? 'ABCE' : 'DABCE') : d[2] ? 'DABCFE' : 'DABCE';
      const a = r.a || {}, n = ids.split('').filter(x => a[x]).length, need = Math.min(v === '90 phút' ? 4 : 9, ids.length);
      return { d, v, cut, ids: ids.split(''), a, n, need, left: Math.max(0, need - n) };
    }
    const left = () => { const x = info(S.dayKey()); return x ? x.left : 0; };
    function row(k, x, id) {
      const b = BL[id], w = WEEKS[week(k)], on = !!x.a[id], short = x.v === '30 phút';
      let t = b[0], what = short && TIRED[id] || b[3], done = short ? '' : b[4], min = x.v === '3 giờ' ? b[1] : x.v === '90 phút' ? b[2] : 0, go = '';
      if (id === 'D') { what = x.d[0]; if (x.v === 'Mock') done = 'Làm đủ phần, ghi lại điểm và lỗi.'; if (x.v === '60 phút') done = ''; go = /MOCK/.test(what) ? ['#mock', 'Thi thử Speaking'] : /Speaking 2 đề|đề Part 2/.test(what) ? ['#speaking-2', 'Mở Part 2'] : /Task 2/.test(what) ? ['#task2', 'Mở Task 2'] : /Task 1/.test(what) ? ['#task1', 'Mở Task 1'] : ''; }
      if (id === 'A' && !short) what += ` Lỗi đích: ${w[1].charAt(0).toLowerCase() + w[1].slice(1)}.`;
      if (id === 'C') go = ['#speaking-2-' + cue(), 'Mở đề Part 2'];
      if (id === 'C' && x.v !== '3 giờ' && !short) what = what.replace(/\d+ phút (?=Part)/g, '');
      if (id === 'E') go = [SHEET, 'Mở Sheet'];
      if (id === 'F') { const f = EXTRA[x.d[2]]; t += ': ' + f[0]; what = f[1] + (w[3][x.d[2]] ? ' Tuần này: ' + w[3][x.d[2]] : ''); }
      return `<li class="${on ? 'ok' : ''}"><button type="button" class="ptick" data-a="l-tick" data-v="${id}" aria-pressed="${on}" aria-label="Đánh dấu xong: ${esc(t)}">${on ? '✓' : ''}</button>
        <div><b>${esc(t)}</b><p>${esc(what)}</p>${done ? `<p class="small soft">Xong khi: ${esc(done.charAt(0).toLowerCase() + done.slice(1))}</p>` : ''}</div>
        <span class="pmin">${min ? min + ' phút' : ''}</span>${go ? `<a class="btn quiet" href="${go[0]}"${id === 'E' ? ' target="_blank" rel="noopener"' : ''}>${go[1]}</a>` : '<span></span>'}</li>`;
    }
    function html() {
      const now = S.dayKey(), k = view || now, d = at(k); if (!at(now) || !d) return '';
      const x = info(k), today = k === now, days = gap(now, EXAM), y = add(now, -1), yx = info(y), nx = at(add(k, 1)), w = WEEKS[week(k)];
      const nav = (to, t, l) => `<button type="button" class="btn quiet" data-a="l-day" data-v="${to}"${at(to) ? '' : ' disabled'} aria-label="${l}">${t}</button>`;
      const miss = today && yx && yx.left ? `<p class="rnote">Hôm qua (${dm(y)}) còn ${yx.left} khối chưa đánh dấu. <button type="button" class="btn quiet" data-a="l-day" data-v="${y}">Xem hôm qua</button></p>` : '';
      const vers = x && ['3 giờ', '90 phút'].includes(x.d[1]) ? `<div class="row"><span class="small">Hôm đó học bản nào?</span><div class="seg">${(x.d[1] === '3 giờ' ? ['3 giờ', '90 phút', '30 phút'] : ['90 phút', '30 phút']).map(v => `<button type="button" data-a="l-ver" data-v="${v}" aria-pressed="${x.v === v}">${v}</button>`).join('')}</div></div>`.replace('Hôm đó', today ? 'Hôm nay' : 'Ngày này') : '';
      return `<section class="sheet dplan road" aria-labelledby="rdT"><header><h2 id="rdT">${today ? 'Lộ trình hôm nay' : 'Lộ trình ngày ' + dm(k)}</h2><span class="soft small">${days ? `Còn ${days} ngày đến ngày thi 20/02/2027` : 'Hôm nay là ngày thi'}</span></header>
        <div class="rhead"><div class="row end"><p><b>${WD[noon(k).getDay()]}, ${dm(k)}</b>, tuần ${week(k) + 1}</p><div class="row">${nav(add(k, -1), '←', 'Ngày trước')}${today ? '' : nav(now, 'Hôm nay', 'Về hôm nay')}${nav(add(k, 1), '→', 'Ngày sau')}</div></div>
          <p class="rmain">${esc(d[0])}</p>
          ${x ? `<p>${x.left ? `Đã xong ${x.n} khối, còn ${x.left} khối.` : 'Đã xong lộ trình ngày này.'}</p><p class="small soft">Lỗi đích tuần này. Listening và Reading: ${esc(low(w[1]))}. Writing: ${esc(low(w[2]))}.</p>${vers}${x.cut && x.v === '90 phút' ? '<p class="small">Bản 90 phút dời việc chính sang cuối tuần.</p>' : ''}` : '<p>Chúc bạn làm bài bình tĩnh.</p>'}${miss}</div>
        ${x ? `<ol>${x.ids.map(id => row(k, x, id)).join('')}</ol>` : ''}
        ${nx ? `<p class="rnext"><b>${today ? 'Ngày mai' : dm(add(k, 1))}:</b> ${esc(nx[0])} <span class="soft">(${esc(nx[1])})</span></p>` : ''}</section>`;
    }
    /* ---------- Bảng tiến độ cả lộ trình ---------- */
    const KS = ['A', 'B', 'C', 'D', 'E', 'F'], open = {};
    let msg = '';
    const all = DAYS.map((_, i) => add(START, i));
    const extra = () => all.reduce((n, k) => { const r = rec(k), a = r.a || {}, b = r.b || {}; return n + KS.filter(x => a[x] && !b[x]).length; }, 0);
    const note = () => { const n = extra(); return esc(msg || (window.claude ? 'Chưa đọc dấu tick từ Sheet.' : 'Mở web trên claude.ai để lấy dấu tick từ Sheet.')) + (n ? ` Có ${n} dấu mới chỉ nằm trong app.` : ''); };
    function table() {
      const now = S.dayKey(); if (!at(now)) return '';
      const past = all.filter(k => k <= now).map(info).filter(Boolean), full = past.filter(x => !x.left).length;
      const pc = l => l.length ? Math.round(l.reduce((s, x) => s + Math.min(1, x.n / x.need), 0) / l.length * 100) : 0;
      const line = k => {
        const x = info(k), d = at(k), fut = k > now; if (!x) return `<tr><th scope="row"><span>${WD[noon(k).getDay()]}</span> ${dm(k)}</th><td colspan="7"><b>Ngày thi</b></td></tr>`;
        return `<tr class="${k === now ? 'now' : ''}${fut ? ' fut' : ''}"><th scope="row"><span>${WD[noon(k).getDay()]}</span> ${dm(k)}</th>${KS.map(id => x.ids.includes(id) || x.a[id] ? `<td><button type="button" class="ptick" data-a="l-cell" data-k="${k}" data-v="${id}" aria-pressed="${!!x.a[id]}"${fut ? ' disabled' : ''} aria-label="${BL[id][0]}, ngày ${dm(k)}">${x.a[id] ? '✓' : ''}</button></td>` : '<td class="soft">–</td>').join('')}<td class="pc">${fut ? '' : Math.round(Math.min(1, x.n / x.need) * 100) + '%'}</td><td class="job soft small">${esc(d[0])}</td></tr>`;
      };
      const weeks = WEEKS.map((w, i) => {
        const ks = all.filter(k => week(k) === i), p = ks.filter(k => k <= now).map(info).filter(Boolean), on = open[i] === undefined ? i === week(now) : open[i];
        return `<div class="rwk"><button type="button" class="rwb" data-a="l-week" data-v="${i}" aria-expanded="${on}"><b>Tuần ${i + 1}</b><span class="soft small">${dm(ks[0])} – ${dm(ks[ks.length - 1])}</span><span class="rpc">${p.length ? pc(p) + '%' : 'Chưa tới'}</span></button>${on ? `<table><thead><tr><th scope="col">Ngày</th>${KS.map(id => `<th scope="col"><abbr title="${BL[id][0]}">${id}</abbr><span>${BL[id][0]}</span></th>`).join('')}<th scope="col">Xong</th><th scope="col" class="job">Việc chính</th></tr></thead><tbody>${ks.map(line).join('')}</tbody></table>` : ''}</div>`;
      }).join('');
      return `<section class="sheet dplan road rtab" aria-labelledby="rtT"><header><h2 id="rtT">Bảng tiến độ</h2><span class="soft small">Đã xong ${full} / ${past.length} ngày tới hôm nay, trung bình ${pc(past)}%</span></header>
        <div class="rhead"><div class="bar"><i style="width:${pc(past)}%"></i></div><p class="small rkey">${KS.map(id => `<b>${id}</b> ${BL[id][0]}`).join(' · ')}</p>
        <div class="row end"><p class="small soft" id="rmsg">${note()}</p><div class="row"><button type="button" class="btn quiet" data-a="l-sync">Lấy từ Sheet</button><a class="btn quiet" href="${SHEET}" target="_blank" rel="noopener">Mở Sheet</a></div></div></div>${weeks}</section>`;
    }

    /* ---------- Đọc dấu tick từ Sheet ---------- */
    const NODE = { ref: { object: 'node', id: 'b88f37ee-4a77' }, container: { kind: 'project', id: '0a36ccb6-686c-4fa7-a5b1-47ad770b771e' }, engine: 'workbook' };
    let busy = false, last = 0;
    /* Khối nào app chưa đổi từ lần đọc trước thì theo Sheet; khối app đã đổi thì giữ dấu của app */
    function merge(rows) {
      const nums = Object.keys(rows).map(Number).sort((a, b) => a - b), h = nums.find(n => rows[n] && /^Ngày$/.test(rows[n][0]));
      if (h === undefined) throw new Error('columns');
      const col = {}; KS.forEach(id => { col[id] = rows[h].findIndex(t => typeof t === 'string' && t.startsWith(id + '. ')); if (col[id] < 0) throw new Error('columns'); });
      let ch = 0, seen = 0;
      nums.filter(n => n > h).forEach(n => {
        const r = rows[n], k = r[0] && r[0].date; if (!at(k)) return; seen++;
        const o = rec(k), a = Object.assign({}, o.a), b = Object.assign({}, o.b);
        KS.forEach(id => { const s = r[col[id]] === true ? 1 : 0; if (!!a[id] === !!b[id]) a[id] = s; b[id] = s; });
        if (KS.some(id => !!a[id] !== !!(o.a || {})[id] || !!b[id] !== !!(o.b || {})[id])) { ch++; S.put('draft', 'road:' + k, Object.assign({}, o, { a, b })); }
      });
      if (!seen) throw new Error('empty');
      return ch;
    }
    async function sync(force, done) {
      if (busy || (!force && Date.now() - last < 300000) || !at(S.dayKey())) return;
      busy = true; last = Date.now(); let ch = 0;
      try {
        const mcp = window.claude && window.claude.use && await window.claude.use('mcp');
        if (!mcp) { if (force) msg = 'Chỉ lấy được từ Sheet khi mở web trên claude.ai.'; return; }
        const r = await mcp.callTool('Claude Docs', 'read', Object.assign({ payload: { kind: 'readCells', sheet: 'Lộ trình 20-02', range: 'A1:Q80' } }, NODE));
        const parts = [r.payload].concat((r.content || []).map(c => { try { return JSON.parse(c.text); } catch (e) { return null; } }));
        const v = parts.map(p => p && (p.value || p)).find(p => p && p.rows);
        if (!v) throw new Error('shape');
        ch = merge(v.rows); const t = new Date(); msg = `Đã lấy từ Sheet lúc ${t.getHours()}:${String(t.getMinutes()).padStart(2, '0')}.`;
      } catch (e) {
        const c = String((e && e.code) || '');
        msg = /not_connected|not_found|reauth|selection/.test(c) ? 'Chưa kết nối Claude Docs. Mở Cài đặt của claude.ai, phần Connectors.' : /approval|consent|manifest|policy|granted|disabled|self_only/.test(c) ? 'Trang chưa được phép đọc Sheet. Bấm “Lấy từ Sheet” để thử lại.' : /^(columns|empty)$/.test(e && e.message) ? 'Tab Lộ trình 20-02 đã đổi cấu trúc nên chưa đọc được.' : 'Chưa đọc được Sheet. Bạn thử lại sau.';
      } finally { busy = false; done(ch); }
    }
    const put = (r) => { const k = view || S.dayKey(); S.put('draft', 'road:' + k, Object.assign({}, rec(k), r)); };
    const A = {
      'l-tick': b => { const k = view || S.dayKey(), a = Object.assign({}, rec(k).a); a[b.dataset.v] = a[b.dataset.v] ? 0 : 1; put({ a }); },
      'l-cell': b => { const k = b.dataset.k, a = Object.assign({}, rec(k).a); a[b.dataset.v] = a[b.dataset.v] ? 0 : 1; S.put('draft', 'road:' + k, Object.assign({}, rec(k), { a })); },
      'l-week': b => { open[b.dataset.v] = b.getAttribute('aria-expanded') !== 'true'; },
      'l-ver': b => put({ v: b.dataset.v }),
      'l-day': b => { view = b.dataset.v === S.dayKey() ? null : b.dataset.v; }
    };
    return { html, table, note, sync, left, A, reset: () => { view = null; } };
  };
})();
