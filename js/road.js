/* Lộ trình tới ngày thi, nối hai chiều với tab "Lộ trình 20-02" của Google Sheet.
   DAYS là bản kèm theo để app chạy khi chưa có mạng; đọc được Sheet thì việc chính, bản và bổ trợ lấy theo Sheet.
   Mỗi dấu tick là một bản ghi st.draft['rt:<ngày>:<khối>'] = { on, b }: on là dấu trong app, b là dấu trong Sheet ở lần đọc gần nhất.
   Khác nhau nghĩa là chưa ghi sang Sheet. Tách từng dấu để hai máy tick hai việc cùng lúc thì không mất dấu nào. */
(function () {
  'use strict';
  const SH = window.Sheet, SHEET = SH.url(3001), LIVE = 'ielts_road_live', NUMS = 'ielts_road_nums', START = '2026-12-30', EXAM = '2027-02-20';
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

  window.Road = function ({ esc, cue, warm, toast }) {
    const S = window.Store, W = window.Vocab, st = S.st, noon = k => new Date(k + 'T12:00');
    const gap = (a, b) => Math.round((noon(b) - noon(a)) / S.DAY), add = (k, n) => S.dayKey(new Date(+noon(k) + n * S.DAY));
    const dm = k => k.slice(8) + '/' + k.slice(5, 7), WD = ['Chủ nhật', 'Thứ hai', 'Thứ ba', 'Thứ tư', 'Thứ năm', 'Thứ sáu', 'Thứ bảy'];
    const low = t => t.charAt(0).toLowerCase() + t.slice(1);
    let view = null; // null: hôm nay
    let live = {}; try { live = JSON.parse(localStorage.getItem(LIVE) || '{}') || {}; } catch (e) { /* dùng bản kèm theo */ }
    const at = k => { const d = DAYS[gap(START, k)]; return d ? live[k] && d[1] !== 'Thi' && live[k][0] ? live[k] : d : null; };
    const KS = ['A', 'B', 'C', 'D', 'E', 'F'];
    const old = k => st.draft['road:' + k] || {}; // bản cũ gộp cả ngày; giờ chỉ còn giữ v (thời lượng đã chọn)
    const one = (k, id) => { const r = st.draft[`rt:${k}:${id}`]; if (r) return r; const o = old(k); return { on: o.a && o.a[id] ? 1 : 0, b: o.b && o.b[id] ? 1 : 0 }; };
    const setOne = (k, id, on, b) => { const r = one(k, id); if (!!r.on === !!on && !!r.b === !!b && st.draft[`rt:${k}:${id}`]) return; S.put('draft', `rt:${k}:${id}`, { on: on ? 1 : 0, b: b ? 1 : 0 }); };
    const rec = k => { const a = {}, b = {}; KS.forEach(id => { const r = one(k, id); a[id] = r.on; b[id] = r.b; }); return { v: old(k).v, a, b }; };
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
    /* Việc của một khối: [tên, việc cần làm, xong khi, phút, [link, chữ trên nút]] */
    function job(k, x, id) {
      const b = BL[id], w = WEEKS[week(k)], short = x.v === '30 phút';
      let t = b[0], what = short && TIRED[id] || b[3], done = short ? '' : b[4], min = x.v === '3 giờ' ? b[1] : x.v === '90 phút' ? b[2] : 0, go = null;
      if (id === 'D') { what = x.d[0]; if (x.v === 'Mock') done = 'Làm đủ phần, ghi lại điểm và lỗi.'; if (x.v === '60 phút') done = ''; go = /MOCK/i.test(what) ? ['#mock', 'Thi thử Speaking'] : /Speaking 2 đề|đề Part 2/.test(what) ? ['#speaking-2', 'Mở Part 2'] : /Task 2/.test(what) ? ['#task2', 'Mở Task 2'] : /Task 1/.test(what) ? ['#task1', 'Mở Task 1'] : null; }
      if (id === 'A') { if (!short) what += ` Lỗi đích: ${low(w[1])}.`; go = ['#errors', 'Mở sổ lỗi']; }
      if (id === 'C') { go = ['#speaking-2-' + cue(), 'Mở đề Part 2']; if (x.v !== '3 giờ' && !short) what = what.replace(/\d+ phút (?=Part)/g, ''); }
      if (id === 'F') { const f = EXTRA[x.d[2]] || [x.d[2], '']; t += ': ' + f[0]; what = f[1] + (w[3][x.d[2]] ? ' Tuần này: ' + w[3][x.d[2]] : ''); }
      if (id === 'E') { what = 'Điền số của hôm nay, viết việc đầu tiên của ngày mai.'; done = ''; }
      return { t, what, done, min, go };
    }
    const li = (on, tick, label, title, what, done, min, act) => `<li class="${on ? 'ok' : ''}"><button type="button" class="ptick" ${tick} aria-pressed="${on}" aria-label="Đánh dấu xong: ${esc(label)}">${on ? '✓' : ''}</button>
      <div><div class="jt"><b>${esc(title)}</b>${min ? `<span class="pmin">${min} phút</span>` : ''}</div><p>${esc(what)}</p>${done && !on ? `<p class="small soft">Xong khi: ${esc(low(done))}</p>` : ''}</div>${act || ''}</li>`;
    function row(k, x, id, first) {
      const j = job(k, x, id), on = !!x.a[id], cls = first ? 'main' : 'quiet';
      const act = id === 'E' ? `<button type="button" class="btn ${cls}" data-a="l-num" data-v="${k}">Ghi số</button>` : j.go ? `<a class="btn ${cls}" href="${j.go[0]}">${j.go[1]}</a>` : '';
      return li(on, `data-a="l-tick" data-v="${id}"`, j.t, j.t, j.what, j.done, j.min, act);
    }
    /* Một danh sách duy nhất cho hôm nay: khởi động trong app (thẻ đến hạn, từ cốt lõi), rồi các khối của lộ trình */
    function html() {
      const now = S.dayKey(), k = view || now, d = at(k), today = k === now;
      const wu = today ? warm() : [], W1 = wu.map(s => [s.ok, () => li(s.ok, `data-a="p-tick" data-v="${s.i}"`, s.t, s.t, s.d, '', s.min, `<button type="button" class="btn ${s.first ? 'main' : 'quiet'}" data-a="p-go" data-v="${s.i}">${s.ok ? 'Làm thêm' : s.n ? 'Làm tiếp' : 'Bắt đầu'}</button>`)]);
      const nextW = wu.findIndex(s => !s.ok); if (nextW >= 0) wu[nextW].first = true;
      if (!d) return `<section class="plan"><header><h1>Hôm nay</h1></header><ol>${W1.map(x => x[1]()).join('')}</ol></section>`;
      const x = info(k), nx = at(add(k, 1)), y = add(now, -1), yx = info(y);
      const nav = (to, t, l) => `<button type="button" class="btn quiet sq" data-a="l-day" data-v="${to}"${at(to) ? '' : ' disabled'} aria-label="${l}">${t}</button>`;
      const pick = x && ['3 giờ', '90 phút'].includes(x.d[1]) ? `<div class="seg ver" role="group" aria-label="Thời gian học">${(x.d[1] === '3 giờ' ? ['3 giờ', '90 phút', '30 phút'] : ['90 phút', '30 phút']).map(v => `<button type="button" data-a="l-ver" data-v="${v}" aria-pressed="${x.v === v}">${v}</button>`).join('')}</div>` : x ? `<span class="soft">Bản ${esc(x.v)}</span>` : '';
      const first = x && nextW < 0 ? x.ids.find(i => !x.a[i]) : '', all = (x ? x.ids.length : 0) + wu.length, did = (x ? x.n : 0) + wu.filter(s => s.ok).length;
      return `<section class="plan" aria-labelledby="rdT"><header><div><p class="soft">${WD[noon(k).getDay()]}, ${dm(k)}${today ? '' : ' (đang xem ngày khác)'}</p><h1 id="rdT">${esc(d[0])}</h1></div>
        <div class="row">${pick}<span class="row nw">${nav(add(k, -1), '‹', 'Ngày trước')}${today ? '' : nav(now, 'Hôm nay', 'Về hôm nay')}${nav(add(k, 1), '›', 'Ngày sau')}</span></div>
        ${x ? `<div class="pg"><div class="bar"><i style="width:${Math.round(did / all * 100)}%"></i></div><span>Xong ${did} / ${all} việc</span></div>` : ''}${x && x.cut && x.v === '90 phút' ? '<p class="small">Bản 90 phút dời việc chính sang cuối tuần.</p>' : ''}</header>
        ${x ? `<ol>${W1.map(f => f[1]()).join('')}${x.ids.map(id => row(k, x, id, id === first)).join('')}</ol>` : '<p class="pad1">Chúc bạn làm bài bình tĩnh.</p>'}
        ${today && yx && yx.left ? `<p class="rnote">Hôm qua còn ${yx.left} khối chưa đánh dấu. <button type="button" class="btn quiet" data-a="l-day" data-v="${y}">Xem hôm qua</button></p>` : ''}
        ${nx ? `<p class="rnote soft">${today ? 'Ngày mai' : dm(add(k, 1))}: ${esc(nx[0])}</p>` : ''}</section>`;
    }

    /* ---------- Đường tới ngày thi: mỗi ô một ngày ---------- */
    let msg = '';
    const all = DAYS.map((_, i) => add(START, i));
    const canF = k => !!at(k)[2]; // ngày không có bổ trợ thì Sheet không có ô F
    const waiting = () => all.flatMap(k => { const r = rec(k); return KS.filter(id => !!r.a[id] !== !!r.b[id] && (id !== 'F' || canF(k))).map(id => ({ d: k, c: id, v: !!r.a[id] })); });
    const note = () => { if (!W.planOn) return 'Chưa nối Sheet. Đăng nhập đúng tài khoản thì app tự nối.'; const n = waiting().length; return esc(msg || 'Đang đọc Sheet.') + (n ? ` Còn ${n} dấu chưa ghi vào Sheet.` : ''); };
    const pc = x => Math.min(1, x.n / x.need);
    function path() {
      const now = S.dayKey(), days = Math.max(0, gap(now, EXAM)), cur = view || now; if (!at(now)) return '';
      const past = all.filter(k => k <= now).map(info).filter(Boolean), lead = (noon(START).getDay() + 6) % 7, w = WEEKS[week(now)];
      const cells = all.map(k => { const x = info(k), p = x ? pc(x) : 0, mock = x && x.v === 'Mock';
        return `<button type="button" class="day${k < now ? ' past' : ''}${k === now ? ' now' : ''}${k === cur ? ' cur' : ''}${!x ? ' exam' : ''}${p >= 1 ? ' full' : ''}" style="--p:${Math.round(p * 100)}%" data-a="l-day" data-v="${k}" title="${dm(k)}: ${esc(at(k)[0])}" aria-label="${dm(k)}, ${x ? `xong ${Math.round(p * 100)}%` : 'ngày thi'}${mock ? ', thi thử' : ''}"${k === cur ? ' aria-current="date"' : ''}>${!x ? 'Thi' : mock ? 'M' : +k.slice(8)}</button>`; }).join('');
      return `<section class="path" aria-labelledby="ptT"><div class="left"><b>${days}</b><h2 id="ptT">ngày tới ngày thi 20/02</h2></div>
        <div class="cal" role="group" aria-label="Các ngày trong lộ trình">${['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'].map(t => `<span>${t}</span>`).join('')}${'<i></i>'.repeat(lead)}${cells}</div>
        <p class="small soft">Ô đậm dần theo phần đã làm. M là ngày thi thử.</p>
        <p>Đã xong đủ <b>${past.filter(x => !x.left).length} / ${past.length}</b> ngày, trung bình ${past.length ? Math.round(past.reduce((s, x) => s + pc(x), 0) / past.length * 100) : 0}%.</p>
        <p class="small"><b>Lỗi đích tuần này.</b> Listening và Reading: ${esc(low(w[1]))}. Writing: ${esc(low(w[2]))}.</p>
        <p class="small soft" id="rmsg" role="status">${note()}</p><div class="row"><button type="button" class="btn quiet" data-a="l-sync">Đồng bộ</button><a class="btn quiet" href="${SHEET}" target="_blank" rel="noopener">Mở Sheet</a></div></section>`;
    }

    /* ---------- Khớp với Sheet ---------- */
    let busy = false, again = false, last = 0, read = 0, nums = {}, numAt = 0;
    /* Khối nào app chưa đổi từ lần đọc trước thì theo Sheet; khối app đã đổi thì giữ dấu của app */
    function merge(rows, viaLink) {
      let ch = 0;
      rows.forEach(r => { const k = r[0]; if (DAYS[gap(START, k)]) KS.forEach((id, i) => {
        if (r[i + 1] === null) return; const s = r[i + 1] ? 1 : 0, o = one(k, id); if (viaLink && Date.now() - (o.t || 0) < 120000) return; // vừa đổi: bản đọc bằng link có thể còn cũ
        const on = !!o.on === !!o.b ? s : o.on;
        if (!!on !== !!o.on) ch++; if (!!on !== !!o.on || s !== (o.b ? 1 : 0)) setOne(k, id, on, s);
      }); });
      return ch;
    }
    async function pull() { // việc chính, bản, bổ trợ và các số: đọc bằng link, không cần nối script
      const p = await W.planRead(); nums = p.nums; numAt = read = Date.now(); let ch = merge(p.rows, true);
      const lv = {}; Object.keys(p.days).forEach(k => { if (DAYS[gap(START, k)]) lv[k] = p.days[k]; });
      if (JSON.stringify(lv) !== JSON.stringify(live)) { live = lv; ch++; }
      try { localStorage.setItem(LIVE, JSON.stringify(lv)); localStorage.setItem(NUMS, JSON.stringify({ at: numAt, nums })); } catch (e) { /* hết chỗ lưu */ }
      return ch;
    }
    async function sync(force, done) {
      if (busy) { if (force) again = true; return; }
      const list = W.planOn ? waiting() : [];
      if (!force && Date.now() - last < (list.length ? 60000 : 300000)) return;
      busy = true; last = Date.now(); let ch = 0;
      try {
        if (W.planOn && list.length) ch += merge((await W.plan(list)).rows);
        if (!list.length || Date.now() - read > 300000) ch += await pull();
        const t = new Date(); msg = `Khớp với Sheet lúc ${t.getHours()}:${String(t.getMinutes()).padStart(2, '0')}.`;
      } catch (e) {
        const c = String((e && e.code) || '');
        msg = c === 'denied' ? 'Khóa không còn đúng. Hãy nối lại Sheet.' : c === 'columns' ? 'Tab Lộ trình 20-02 đã đổi cấu trúc nên chưa khớp được.' : c === 'request' ? 'Script trong Sheet là bản cũ nên chưa ghi được dấu.' : 'Chưa kết nối được với Sheet. App sẽ tự thử lại.';
      } finally { busy = false; done(ch); if (again) { again = false; sync(true, done); } }
    }

    /* ---------- Ghi số ---------- */
    const NUM = [['err', 'Số lỗi đã đóng', 99], ['l', 'Listening đề mới, trên 40', 40], ['r', 'Reading đề mới, trên 40', 40], ['p2', 'Nói Part 2 được bao nhiêu giây', 600], ['p3', 'Hiểu mấy câu Part 3, trên 5', 5], ['note', 'Việc đầu tiên của ngày mai, ghi chú', 0]];
    try { const c = JSON.parse(localStorage.getItem(NUMS) || 'null'); if (c) { nums = c.nums; numAt = c.at; } } catch (e) { /* đọc lại từ Sheet */ }
    const num = (k, f) => { const v = SH.val('num', k + '-' + f, numAt); return v === undefined ? (nums[k] && nums[k][f]) || '' : String(v); };
    const scores = f => all.map(k => [k, num(k, f)]).filter(x => x[1] !== '' && !isNaN(+x[1])).map(([k, v]) => ({ k, d: dm(k), v: +v }));
    const numForm = k => `<form id="numForm" data-k="${k}" class="stack"><p class="soft">Số được lưu ngay, rồi app ghi vào dòng ${dm(k)} của tab Lộ trình 20-02. Ô nào không có thì để trống.</p><div class="exam" style="gap:14px">${NUM.slice(0, 5).map(([f, t, max]) => `<label class="f">${t}<input type="text" inputmode="decimal" name="${f}" data-max="${max}" value="${esc(num(k, f))}"></label>`).join('')}</div>
      <label class="f">${NUM[5][1]}<input type="text" name="note" maxlength="300" value="${esc(num(k, 'note'))}"></label><p class="small verdict" id="numMsg" role="status"></p><button class="btn main">Lưu</button></form>`;
    function saveNum(f) {
      const k = f.dataset.k, out = [];
      for (const [id, t, max] of NUM) { const s = f.elements[id].value.trim().replace(',', id === 'note' ? ',' : '.'); if (max && s && (!/^\d+(\.\d+)?$/.test(s) || +s > max)) { f.querySelector('#numMsg').textContent = `“${t}” cần là số từ 0 đến ${max}.`; f.elements[id].focus(); return false; } out.push([id, max && s ? +s : s]); }
      out.forEach(([id, v]) => { if (String(v) !== num(k, id)) SH.put('num', k + '-' + id, v, { d: k, f: id }); });
      const o = one(k, 'E'); setOne(k, 'E', 1, o.b); return true;
    }
    /* Ô một ngày và số ngày, cho trang Dashboard */
    const stats = () => { const now = S.dayKey(), past = all.filter(k => k <= now).map(info).filter(Boolean); return { days: Math.max(0, gap(now, EXAM)), full: past.filter(x => !x.left).length, past: past.length, left: left() }; };
    const A = {
      'l-tick': b => { const k = view || S.dayKey(), o = one(k, b.dataset.v); setOne(k, b.dataset.v, !o.on, o.b); },
      'l-ver': b => { const k = view || S.dayKey(); S.put('draft', 'road:' + k, Object.assign({}, old(k), { v: b.dataset.v })); },
      'l-day': b => { view = b.dataset.v === S.dayKey() ? null : b.dataset.v; }
    };
    return { html, path, note, sync, left, A, numForm, saveNum, scores, stats, week: () => WEEKS[week(S.dayKey())], get waiting() { return W.planOn ? waiting().length : 0; }, days: () => Math.max(1, gap(S.dayKey(), EXAM)), reset: () => { view = null; } };
  };
})();
