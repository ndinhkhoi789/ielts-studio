/* So khớp từ trong Sheet với câu tiếng Anh và với chữ người học gõ.
   Hiểu được: "A / B" là hai cách nói, (ghi chú), sb, sth, và các dạng chia (carries, gained, is). */
(function () {
  'use strict';
  const IRR = {};
  ('be am is are was were been being|have has had having|do does did done|make made|take took taken|give gave given|go went gone|get got gotten|become became|grow grew grown|rise rose risen|fall fell fallen|spend spent|lead led|keep kept|hold held|bring brought|buy bought|build built|meet met|pay paid|lose lost|find found|feel felt|think thought|teach taught|catch caught|seek sought|fight fought|draw drew drawn|drive drove driven|write wrote written|speak spoke spoken|break broke broken|choose chose chosen|wear wore worn|bear bore borne|begin began begun|run ran|come came|say said|sell sold|tell told|send sent|stand stood|understand understood|misunderstand misunderstood|win won|strike struck|stick stuck|sweep swept|shrink shrank shrunk|throw threw thrown|know knew known|see saw seen|undergo underwent undergone|undertake undertook undertaken|overcome overcame|withdraw withdrew withdrawn|arise arose arisen|lay laid|child children|person people|man men|woman women|life lives|leaf leaves|phenomenon phenomena|criterion criteria')
    .split('|').forEach(l => { const [b, ...f] = l.split(' '); f.forEach(x => { (IRR[x] = IRR[x] || []).push(b); }); });
  const KEEP = new Set('evening morning during something anything nothing everything news means series species always perhaps thing king ring spring string'.split(' '));
  const HOLE = /^(sb|sth|someone|somebody|something|A|B|X|Y|so)$/, OWN = /^(one's|your|yourself|oneself|sb's|someone's)$/i;
  const DET = new Set('a an the my your his her its our their this that these those some any more much very'.split(' '));

  /* Các dạng gốc có thể có của một chữ trong câu */
  function bases(t) {
    const o = [t], add = x => { if (x.length > 2) o.push(x); };
    if (IRR[t]) o.push(...IRR[t]);
    if (KEEP.has(t)) return o;
    const stem = s => { add(s); add(s + 'e'); if (/([^aeiouls])\1$/.test(s) || /ll$/.test(s)) add(s.slice(0, -1)); };
    if (/ies$/.test(t)) add(t.slice(0, -3) + 'y'); if (/(s|x|z|ch|sh|o)es$/.test(t)) add(t.slice(0, -2));
    if (/[^sui]s$/.test(t)) add(t.slice(0, -1));
    if (/ied$/.test(t)) add(t.slice(0, -3) + 'y'); else if (/ed$/.test(t)) stem(t.slice(0, -2));
    if (/ing$/.test(t) && t.length > 5) stem(t.slice(0, -3));
    return o;
  }
  const same = (text, want) => text === want || bases(text).includes(want) || (want.length > 4 && /[^sui]s$/.test(want) && want.slice(0, -1) === text);
  const clean = s => String(s || '').replace(/[’‘]/g, "'").replace(/[–—]/g, '-');

  /* "gain traction / gain momentum" -> [[gain, traction], [gain, momentum]]; chỗ trống là null */
  function forms(en) {
    const s = clean(en).replace(/\([^)]*\)|\[[^\]]*\]/g, ' ').replace(/\+.*$/, ' ').replace(/\.{2,}|…/g, ' ');
    return s.split(/\s*\/\s*/).map(p => {
      const t = (p.match(/[A-Za-z0-9']+/g) || []).map(x => HOLE.test(x) ? null : /^(yourself|oneself)$/i.test(x) ? 'SELF' : OWN.test(x) ? '' : x.toLowerCase());
      while (t.length && t[0] === null) t.shift(); while (t.length && t[t.length - 1] === null) t.pop();
      return t;
    }).filter(t => t.some(Boolean));
  }
  const split = text => { const o = [], r = /[A-Za-z0-9]+(?:['’][A-Za-z]+)?/g; let m; while ((m = r.exec(text))) o.push({ a: m.index, z: r.lastIndex, t: clean(m[0]).toLowerCase() }); return o; };
  /* Khớp một cách nói từ chữ thứ i; trả về số chữ đã dùng hoặc 0 */
  function at(T, i, f) {
    let k = i;
    for (let j = 0; j < f.length; j++) {
      if (f[j] === null) { // sb, sth: 1 đến 4 chữ bất kỳ
        for (let n = 1; n <= 4; n++) { const r = k + n < T.length ? at(T, k + n, f.slice(j + 1)) : 0; if (r) return k + n + r - i; }
        return 0;
      }
      if (f[j] === 'SELF') { if (k >= T.length || !/(self|selves)$/.test(T[k].t)) return 0; k++; continue; }
      if (f[j] === '') { if (k >= T.length || !/(self|selves|'s)$|^(my|your|his|her|its|our|their)$/.test(T[k].t)) return 0; k++; continue; }
      if (k < T.length && same(T[k].t, f[j])) { k++; continue; }
      if (j && k + 1 < T.length && DET.has(T[k].t) && same(T[k + 1].t, f[j])) { k += 2; continue; }
      return 0;
    }
    return k - i;
  }
  /* Chỗ của từ trong câu: { a, z } theo vị trí ký tự */
  function find(text, en) {
    const T = split(text), F = forms(en); let best = null;
    for (let i = 0; i < T.length; i++) for (const f of F) { const n = at(T, i, f); if (n && (!best || n > best.n)) best = { n, a: T[i].a, z: T[i + n - 1].z }; }
    return best;
  }

  /* Chỉ mục mọi từ trong Sheet, dựng lại khi Sheet có bản mới */
  let from = null, index = null;
  const LITTLE = new Set('a an the and or but so if of to in on at for with from by as is be am are was were it he she we they i you this that not no do have has can will more most very too also than then there here up out'.split(' '));
  function build() {
    const R = window.Vocab.rows; if (from === R) return; from = R; index = new Map();
    R.forEach(w => forms(w.en).forEach(f => {
      if (f.length === 1 && (LITTLE.has(f[0]) || f[0].length < 3)) return;
      if (!f[0]) return;
      const keys = [f[0]]; if (f[0].length > 4 && /[^sui]s$/.test(f[0])) keys.push(f[0].slice(0, -1));
      keys.forEach(k => { if (!index.has(k)) index.set(k, []); index.get(k).push([f, w]); });
    }));
  }
  /* Từ ghi (v) trong Sheet: đừng gắn nghĩa động từ cho danh từ cùng mặt chữ */
  const VERB = /\((v|verb|(làm |dùng như )?động từ)\)/i, LEAD = new Set("to can could will would should must may might i we you they he she it who which that not".split(' '));
  const asVerb = (T, i, w) => !VERB.test(w.en + ' ' + w.vi) || /(ed|ing)$/.test(T[i].t) || (i > 0 && LEAD.has(T[i - 1].t));
  /* Mọi từ của Sheet có trong câu, ưu tiên cụm dài */
  function scan(text) {
    build(); const T = split(text), out = [];
    for (let i = 0; i < T.length;) {
      let n = 0, w = null;
      new Set(bases(T[i].t)).forEach(b => (index.get(b) || []).forEach(([f, x]) => { const k = asVerb(T, i, x) ? at(T, i, f) : 0; if (k > n || (k && k === n && T[i].t === f[0] && w && !w.exact)) { n = k; w = { x, exact: T[i].t === f[0] }; } }));
      if (n) { out.push({ a: T[i].a, z: T[i + n - 1].z, w: w.x }); i += n; } else i++;
    }
    return out;
  }

  /* ---------- Chấm chữ gõ ---------- */
  const plain = s => clean(s).toLowerCase().replace(/\([^)]*\)/g, ' ').replace(/[^a-z0-9' ]+/g, ' ').replace(/\b(sb|sth|someone|somebody|something)\b/g, ' ').replace(/(is|iz)(e|es|ed|ing|ation|ations)\b/g, 'iz$2').replace(/\s+/g, ' ').trim();
  function dist(a, b) { let p = Array.from({ length: b.length + 1 }, (_, i) => i); for (let i = 1; i <= a.length; i++) { const c = [i]; for (let j = 1; j <= b.length; j++) c[j] = Math.min(p[j] + 1, c[j - 1] + 1, p[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); p = c; } return p[b.length]; }
  const answers = en => { const s = clean(en).replace(/\+.*$/, ' '); return Array.from(new Set([s, ...s.split(/\s*\/\s*/)].map(plain))).filter(Boolean); };
  /* right: đúng, form: đúng từ sai dạng, syn: từ đồng nghĩa, near: sai chính tả, no: sai */
  function check(typed, w, need) {
    const t = plain(typed), ok = need ? [plain(need)] : answers(w.en);
    if (!t) return 'empty'; if (ok.includes(t)) return 'right';
    if (need) { const T = split(t), N = split(plain(need)), F = forms(w.en); if (F.some(f => at(T, 0, f) === T.length) || (T.length === N.length && T.every((x, i) => { const b = bases(x.t); return bases(N[i].t).some(y => b.includes(y)); }))) return 'form'; }
    if (clean(w.syn).replace(/\([^)]*\)/g, '').split(/[,;/]/).map(plain).filter(Boolean).includes(t)) return 'syn';
    return ok.some(o => o.length > 3 && dist(t, o) <= Math.max(1, Math.floor(o.length / 6))) ? 'near' : 'no';
  }
  /* Câu ví dụ có chứa từ, để đục lỗ */
  function gap(w) {
    for (const [s, vi] of [[w.ex, w.exVi], [w.ex2, '']]) { const m = s && find(s, w.en); if (m) return { before: s.slice(0, m.a), word: s.slice(m.a, m.z), after: s.slice(m.z), vi }; }
    return null;
  }
  /* Đoạn chép nguyên từ đề: từ 5 chữ liền nhau trở lên, có ít nhất 2 chữ mang nghĩa.
     a, z là chỗ trong bài viết; pa, pz là chỗ trong đề */
  function copied(text, source) {
    const T = split(text), P = split(source), out = [];
    for (let i = 0; i < T.length;) {
      let n = 0, at0 = 0;
      for (let j = 0; j < P.length; j++) { let k = 0; while (i + k < T.length && j + k < P.length && T[i + k].t === P[j + k].t) k++; if (k > n) { n = k; at0 = j; } }
      if (n >= 5 && T.slice(i, i + n).filter(x => x.t.length > 3 && !LITTLE.has(x.t)).length >= 2) { out.push({ a: T[i].a, z: T[i + n - 1].z, pa: P[at0].a, pz: P[at0 + n - 1].z }); i += n; } else i++;
    }
    return out;
  }
  window.Words = { copied, scan, gap, check, find, target: en => clean(en).replace(/\([^)]*\)/g, '').replace(/\+.*$/, '').split(/\s*\/\s*/)[0].trim() };
})();
