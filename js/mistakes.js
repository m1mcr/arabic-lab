/* Arabic lab: the mistake notebook (#mistakes, a tab on Review). It gathers mistakes from the diary and from talking, spots the kinds that repeat, and has a short
   lesson for each (#mistakes/gender, texts in js/mistakes-data.js). Every mistake comes back in review as the learner's own sentence with a gap.
   It also keeps the words that get mixed up, and practises them side by side.
   In the progress: mistakes[id] = { t: changed, at: made, k: kind of mistake, w: wrong, r: right, tr, en, why, l: the whole right sentence, lt, le, o: another wrong answer,
   g: kind of Arabic, f: where it came from, e: diary entry, n: times made, z: put right }, or { t, x: 1 } once taken out.
   mixups['a|b'] = { n: times mixed up, r: days in a row told apart, d: the last of those days, t }. slips['ه>ح'] = { n, t } counts letters typed in place of others. */
(function (AL) {
const D = AL.D, E = AL.E, L = AL.L, esc = E.esc, X = AL.mistakes = {}, S = () => E.S(), T = D.MISTAKES;
const ARABIC = /[ء-ي]/, plain = s => E.bare(s).replace(/[؟،؛.!:«»"“”()]/g, '').replace(/\s+/g, ' ').trim();
/* Without hamzas too, which many Arabs leave off: that alone is no mistake. */
const bones = s => plain(s).replace(/[أإآٱ]/g, 'ا');
const count = (n, one) => `${n} ${one}${n === 1 ? '' : 's'}`;

/* ---------- keeping them ---------- */
const all = () => Object.entries(S().mistakes || {}).filter(([, m]) => !m.x).map(([id, m]) => Object.assign({ id }, m)).sort((a, b) => b.at - a.at);
const isFixed = m => E.learned('mistake:' + m.id);
X.list = all; X.KINDS = Object.keys(T);
X.ofEntry = id => all().filter(m => m.e === id).reverse();
/* Put right since a time (ms): right on three separate days. */
X.fixedSince = from => all().filter(m => m.z >= from && isFixed(m)).map(m => ({ wrong: m.w, right: m.r, en: m.en, type: m.k }));
/* Where the right words stand in the right sentence: [first, one past the last], or null. */
const place = (line, right) => { const ws = line.trim().split(/\s+/), r = plain(right).split(' '); for (let i = 0; i + r.length <= ws.length; i++) if (r.every((x, j) => plain(ws[i + j]) === x)) return [i, i + r.length]; return null; };
/* list: [{ type, wrong, right, tr, en, why, line, lineTr, lineEn, other }]. Ones that differ only in vowel marks or hamzas, or whose right words aren't in the line, are left out.
   from: diary, call, minute or talk. kind: fusha, egy or lev. Returns how many were kept. The first review is the next day. */
X.add = (list, { from = 'diary', kind = 'fusha', entry = '' } = {}) => {
  const box = S().mistakes = S().mistakes || {}, now = Date.now(), text = (s, n = 240) => String(s || '').replace(/\s+/g, ' ').trim().slice(0, n); let kept = 0;
  (Array.isArray(list) ? list : []).slice(0, 12).forEach((x, i) => {
    if (!x) return; const w = text(x.wrong, 120), r = text(x.right, 120), l = text(x.line, 400) || r;
    if (!ARABIC.test(r) || bones(w) === bones(r) || !place(l, r)) return;
    kept++;
    /* The same mistake again: one record, and it goes back to the start. */
    const again = all().find(m => plain(m.w) === plain(w) && plain(m.r) === plain(r) && m.g === kind);
    if (again) { const m = box[again.id]; m.n = (m.n || 1) + 1; m.t = now; delete m.z; if (entry) { m.e = entry; m.l = l; m.lt = text(x.lineTr, 400); m.le = text(x.lineEn, 400); } E.unfind('mistake:' + again.id); const rec = E.rec('mistake:' + again.id); if (rec) { rec.lvl = 0; rec.lapses = (rec.lapses || 0) + 1; rec.due = E.addDays(E.today(), 1); } return; }
    const id = now.toString(36) + i.toString(36);
    box[id] = JSON.parse(JSON.stringify({ t: now, at: now + i, k: T[x.type] ? x.type : 'word', w, r, tr: text(x.tr), en: text(x.en), why: text(x.why), l, lt: text(x.lineTr, 400), le: text(x.lineEn, 400), o: text(x.other, 120) || undefined, g: ['egy', 'lev'].includes(kind) ? kind : 'fusha', f: from, e: entry || undefined }));
    E.learn('mistake:' + id); S().items['mistake:' + id].due = E.addDays(E.today(), 1);
  });
  E.trim('mistakes'); if (kept) E.save(); return kept;
};
X.drop = id => { S().mistakes[id] = { t: Date.now(), x: 1 }; delete S().items['mistake:' + id]; E.unfind('mistake:' + id); };
/* Called by a lesson when a word reaches level 3. */
X.fixed = it => { const m = it.kind === 'mistake' && (S().mistakes || {})[it.id.slice(8)]; if (m && !m.x) { m.z = m.t = Date.now(); } };

/* ---------- as questions ---------- */
const gapHtml = (line, en, tag) => `<div class="qbig"><span class="ar esent gapsent" lang="ar">${line}</span><p class="mut">${esc(en)}</p>${tag && tag !== 'fusha' ? AL.parts.tags(tag) : ''}</div>`;
const GAP = '<span class="gapline" role="img" aria-label="missing word"></span>';
const asItem = (id, m) => {
  const drill = !!m.d, line = drill ? esc(m.d[1]).replace('___', GAP) : (() => { const ws = m.l.split(/\s+/), [a, b] = place(m.l, m.r), tail = (ws[b - 1].match(/[؟،؛.!]+$/) || [''])[0]; return [...ws.slice(0, a).map(esc), GAP + tail, ...ws.slice(b).map(esc)].join(' '); })();
  const html = gapHtml(line, drill ? m.d[0] : m.le || m.en, m.g), wrongs = drill ? m.d[3] : [m.w, m.o].filter(x => x && ARABIC.test(x) && !/[A-Za-z]/.test(x));
  return { id, kind: 'mistake', tag: m.g, full: true, ar: m.r, tr: m.tr, en: drill ? m.d[0] : m.en, why: m.why, typeHtml: html,
    ask: () => {
      /* What the learner wrote often has no vowel marks. Then no choice shows any, or the marks would give the answer away. */
      const as = [m.r, ...wrongs].every(x => /[\u064B-\u0652]/.test(x)) ? x => x.normalize('NFC') : plain;
      const opts = [{ id, ar: as(m.r) }], got = new Set([as(m.r)]);
      const more = E.shuffle([...all().filter(x => x.k === m.k && x.g === m.g).map(x => x.r), ...Object.values(T).flatMap(t => t.drills.map(d => d[2]))]).filter(x => x.split(' ').length === m.r.split(' ').length && plain(x) !== plain(m.r));
      for (const ar of [...wrongs, ...(drill ? [] : more)].map(as)) if (opts.length < (drill ? 4 : Math.max(3, wrongs.length + 1)) && !got.has(ar)) { got.add(ar); opts.push({ id: '', ar }); }
      return { prompt: 'Which one belongs in the gap?', html, opts: E.shuffle(opts) };
    } };
};
E.source('mistake', { get: key => {
  if (key.startsWith('d.')) { const [, k, n] = key.split('.'), d = T[k] && T[k].drills[n]; return d ? asItem('mistake:' + key, { d, r: d[2], tr: d[4], why: d[6], g: 'fusha' }) : null; }
  const m = (S().mistakes || {})[key]; return m && !m.x && place(m.l, m.r) ? asItem('mistake:' + key, m) : null;
} });
const drills = k => T[k].drills.map((_, i) => E.item(`mistake:d.${k}.${i}`));
const open = k => all().filter(m => !isFixed(m) && (!k || m.k === k));
/* The least known first. */
const start = (title, its) => L.start({ title, mode: 'practice', steps: its.filter(Boolean).map(it => ({ kind: 'q', it, type: null, mode: 'practice' })) });
const weakest = its => E.shuffle(its.filter(Boolean)).sort((a, b) => E.strength(a.id) - E.strength(b.id));

/* ---------- the kinds that repeat ----------
   From mistakes not yet put right, and from verb forms, case endings and letters missed elsewhere in the app. */
const REPEATS = 2;
const missedIn = kind => Object.keys(S().items).filter(id => E.kindOf(id) === kind && S().items[id].ok === 0).length;
const slips = () => Object.entries(S().slips || {}).map(([k, v]) => [...k.split('>'), v.n]).filter(x => x[2] >= REPEATS).sort((a, b) => b[2] - a[2]);
X.patterns = () => Object.keys(T).map(k => {
  const own = open(k), n = own.reduce((a, m) => a + (m.n || 1), 0), more = k === 'verb' ? missedIn('verb') : k === 'ending' ? missedIn('ending') : k === 'spelling' ? slips().reduce((a, x) => a + x[2], 0) : 0;
  return { k, own, n: n + more, more };
}).filter(p => p.n >= REPEATS).sort((a, b) => b.n - a.n);

/* ---------- words mixed up ---------- */
const WORDS = ['word', 'root', 'news', 'story'], both = (a, b) => a && b && a.id !== b.id && ((WORDS.includes(a.kind) && WORDS.includes(b.kind)) || (a.kind === 'letter' && b.kind === 'letter')) && E.norm(a.ar) !== E.norm(b.ar) && !E.senses(a.en).some(s => E.senses(b.en).includes(s));
const keyOf = (a, b) => [a, b].sort().join('|'), mix = () => S().mixups = S().mixups || {};
const SKEL = { 'ت': 'ب', 'ث': 'ب', 'ن': 'ب', 'ي': 'ب', 'ج': 'ح', 'خ': 'ح', 'ذ': 'د', 'ز': 'ر', 'ش': 'س', 'ض': 'ص', 'ظ': 'ط', 'غ': 'ع', 'ق': 'ف' };
const stem = it => E.norm(it.ar).replace(/^ال(?=..)/, ''), skeleton = s => [...s].map(c => SKEL[c] || c).join('');
const alike = (a, b) => { const x = stem(a), y = stem(b); return a.kind === 'letter' ? skeleton(x) === skeleton(y) : x.length >= 3 && x.length === y.length && (skeleton(x) === skeleton(y) || E.lev(x, y) === 1); };
const noteMix = (a, b) => { const all = mix(), k = keyOf(a, b), m = all[k] = Object.assign({ n: 0 }, all[k]); m.n++; m.r = 0; delete m.d; m.t = Date.now(); E.trim('mixups', 300); };
const pair = k => { const [a, b] = k.split('|').map(E.item); return both(a, b) && E.seen(a.id) && E.seen(b.id) ? { k, a, b, m: (S().mixups || {})[k] || { n: 0 } } : null; };
/* Mixed up twice, or once when they also look alike, until they have been told apart on three days. */
const APART = 3;
const mixed = () => Object.entries(S().mixups || {}).filter(([, m]) => m.n && (m.r || 0) < APART).map(([k]) => pair(k)).filter(p => p && (p.m.n > 1 || alike(p.a, p.b))).sort((x, y) => y.m.n - x.m.n || y.m.t - x.m.t);
X.mixed = mixed;
/* The other half of a mixed-up pair, so that a lesson offers it among the choices. */
X.rival = it => { if (!it || !it.id) return null; for (const [k, m] of Object.entries(S().mixups || {})) { if (!m.n || (m.r || 0) >= APART) continue; const ids = k.split('|'), i = ids.indexOf(it.id); if (i < 0) continue; const p = pair(k); if (p) return i ? p.a : p.b; } return null; };
/* Words they have met that are easy to mix up on the page, whether or not they have been. Forms of one word are left out. */
const lookalikes = max => {
  const by = new Map(), out = [], got = new Set(Object.keys(S().mixups || {}));
  const its = Object.keys(S().items).map(E.item).filter(it => it && WORDS.includes(it.kind) && it.tag === 'fusha' && !/\s/.test(it.ar.trim()) && stem(it).length >= 3);
  const near = (a, b) => (a.root && a.root === b.root) || a.en.toLowerCase().split(/[^a-z]+/).some(w => w.length > 2 && b.en.toLowerCase().split(/[^a-z]+/).includes(w));
  for (const it of its) {
    const s = stem(it), marks = [skeleton(s), ...[...s].map((_, i) => s.slice(0, i) + '*' + s.slice(i + 1))];
    for (const m of marks) { for (const o of by.get(m) || []) { const k = keyOf(it.id, o.id); if (out.length < max && !got.has(k) && both(it, o) && !near(it, o)) { got.add(k); out.push(pair(k)); } } by.set(m, (by.get(m) || []).concat(it)); }
  }
  return out;
};
/* A wrong answer in a lesson: which word was picked or typed instead, or which letter. */
const SOUNDS = 'حه حخ خه صس صث سش طت ضد ضظ قك ذز ذد ظز ظذ ثس ثت عا عء غخ غر عغ'.split(' '), close = (a, b) => SOUNDS.includes(a + b) || SOUNDS.includes(b + a);
X.missed = (it, st) => {
  if (st.picked) { const o = st.picked.id && E.item(st.picked.id); if (o && E.seen(o.id) && both(E.item(it.id), o)) noteMix(it.id, o.id); return; }
  if (!['dict', 'type'].includes(st.type) || !st.typed) return;
  const flat = s => E.norm(s).replace(/\s/g, ''), a = flat(st.typed), b = flat(it.ar), other = Object.keys(S().items).map(E.item).find(x => x && x.id !== it.id && x.ar && flat(x.ar) === a);
  if (other && both(E.item(it.id), other)) return noteMix(it.id, other.id);
  if (a.length !== b.length || E.lev(a, b) > 2) return;
  [...a].forEach((c, i) => { if (c === b[i] || !close(c, b[i])) return; const all = S().slips = S().slips || {}, k = `${c}>${b[i]}`; all[k] = { n: ((all[k] || {}).n || 0) + 1, t: Date.now() }; });
};

/* ---------- side by side ---------- */
let run = null;
const PAIRS = 4;
const begin = pairs => {
  const qs = []; const ask = (p, it, way) => ({ p, it, way, opts: E.shuffle([p.a, p.b]), pick: null });
  for (let i = 0; i < 2; i++) qs.push(...E.shuffle(pairs.flatMap(p => [ask(p, p.a, i ? 'en' : 'ar'), ask(p, p.b, i ? 'ar' : 'en')])));
  run = { steps: [...pairs.map(p => ({ p })), ...qs], at: 0, right: 0, asked: qs.length, miss: new Set(), pairs };
};
/* The letters this word doesn't share with the other one are marked. */
const marked = (it, other) => { const d = L.dictDiff(other.ar, it.ar); let k = 0; return (it.ar.match(/[ء-غف-يٱ][^ء-غف-يٱ\s]*|\s+|./g) || []).map(c => /^[ء-غف-يٱ]/.test(c) ? d.hit.has(k++) ? esc(c) : `<mark>${esc(c)}</mark>` : esc(c)).join(''); };
const sideBySide = p => `<div class="twocol">${[[p.a, p.b], [p.b, p.a]].map(([x, y]) => `<div class="card"><span class="ar" lang="ar">${marked(x, y)}</span><span class="tr">${esc(x.tr)}</span><b>${esc(x.en)}</b>${AL.parts.say(x.say || x.ar)}</div>`).join('')}</div>`;
const runPage = () => {
  const r = run, st = r.steps[r.at], head = '<header class="phead"><div class="ptop"><button class="crumb" data-mk="stop">Mistakes</button></div><h1>Side by side</h1></header>';
  if (!st) return `${head}<div class="px"><div class="card pxend peach"><b class="num">${r.right} of ${r.asked}</b><p>${r.miss.size ? 'The pairs you missed stay on your list.' : 'You told every pair apart. After three days like this, a pair leaves your list.'}</p><div class="row"><button class="btn" data-mk="again">Go again</button><button class="btn p" data-mk="stop">Done</button></div></div></div>`;
  const bar = `<div class="bar pxbar" role="img" aria-label="Step ${r.at + 1} of ${r.steps.length}"><i style="width:${Math.round(100 * r.at / r.steps.length)}%"></i></div>`;
  if (!st.it) return `${head}<div class="px run-off">${bar}<h2 class="mid">Look at what’s different</h2>${sideBySide(st.p)}<div class="row pxbtns"><button class="btn p" data-mk="next">${r.steps[r.at + 1].it ? 'Now tell them apart' : 'Next pair'}</button></div></div>`;
  const done = st.pick !== null, ok = done && st.opts[st.pick] === st.it, ar = st.way === 'en';   /* way: what is shown */
  return `${head}<div class="px run-off">${bar}<div class="card vqask"><p class="mut">${ar ? 'Which one is this?' : 'What does this mean?'}</p>${ar ? `<b class="en">${esc(st.it.en)}</b>` : `<span class="ar big">${esc(st.it.ar)}</span>`}</div>
    <div class="opts vqopts">${st.opts.map((o, i) => `<button class="opt pair-t${!done ? '' : o === st.it ? ' right' : i === st.pick ? ' wrong' : ''}" data-mk="pick" data-i="${i}" ${done ? 'disabled' : ''}>${ar ? `<span class="ar">${esc(o.ar)}</span>` : esc(o.en)}</button>`).join('')}</div>
    ${done ? `${ok ? '' : `${sideBySide(st.p)}${AL.why.box({ q: ar ? `Which is the Arabic for “${st.it.en}”?` : `What does ${st.it.ar} mean?`, right: AL.why.word(st.it), mine: AL.why.word(st.opts[st.pick]), about: 'These two are on the learner’s list of words they mix up.', tag: st.it.tag })}`}<div class="row pxbtns"><button class="btn p" data-mk="next">${r.at + 1 < r.steps.length ? ok ? 'Right. Next' : 'Next' : 'See how you did'}</button></div>` : ''}</div>`;
};
const finish = () => {
  const t = E.today(); run.pairs.forEach(p => { const m = mix()[p.k] = Object.assign({ n: 0 }, mix()[p.k]); if (!run.miss.has(p.k) && m.d !== t) { m.r = (m.r || 0) + 1; m.d = t; m.t = Date.now(); } });
  E.award(run.right || 1, 'Told words apart'); E.checkBadges(); E.save();
};

/* ---------- the page ---------- */
const FROM = { diary: 'your diary', call: 'a call', minute: 'a 60-second answer', talk: 'Talk', level: 'a level check' };
const strike = (w, r) => `<span class="fixpair"><s class="ar" lang="ar" dir="auto">${esc(w)}</s><span class="ar" lang="ar">${esc(r)}</span></span>`;
/* Asking about a mistake already kept: here and under a diary entry. */
X.ask = m => AL.why.box({ q: `They wrote or said something in their own words. The right sentence is: ${m.l} (${m.le || m.en})`, right: `${m.r}${m.en ? ` “${m.en}”` : ''}`, mine: m.w || 'They left it out.', about: m.why, tag: m.g });
const row = m => `<li class="mrow"><div><b>${esc(m.en || m.le)}</b><p class="mut">${AL.parts.mix(m.why)}</p><small class="mut">${esc(T[m.k].t)} · from ${FROM[m.f] || 'your practice'}${m.n > 1 ? ` · ${m.n} times` : ''}${isFixed(m) ? ' · put right' : ''} <button class="lnk" data-mk="drop" data-id="${m.id}">Not a mistake?</button></small>${X.ask(m)}</div>${m.w ? strike(m.w, m.r) : `<span class="ar">${esc(m.r)}</span>`}${AL.parts.say(m.r)}</li>`;
let more = false;
const home = head => {
  const list = all(), left = open(), pats = X.patterns(), mx = mixed(), looks = lookalikes(Math.max(0, 4 - mx.length)), shown = more ? list : list.slice(0, 8);
  const pairCard = p => `<li><button class="card pairb" data-mk="mix" data-k="${esc(p.k)}"><span class="ar" lang="ar">${marked(p.a, p.b)}</span><span class="ar" lang="ar">${marked(p.b, p.a)}</span><small class="mut">${esc(p.a.en)}</small><small class="mut">${esc(p.b.en)}</small></button></li>`;
  return `${head('mistakes', 'Mistakes', 'What you get wrong, sorted, so each one is worth something.')}
  <div class="card duecard${left.length ? ' peach' : ''}">${list.length ? `<div><b class="num">${left.length}</b><span>to put right</span></div>${left.length ? '<div class="row"><button class="btn p" data-mk="start">Practise them</button></div>' : ''}<p class="mut">${list.length - left.length ? `${count(list.length - left.length, 'mistake')} put right so far. ` : ''}They also come back in your reviews. One is put right when you get it right on three separate days.</p>`
    : '<div><h2>Nothing here yet</h2><p class="mut">Write a few sentences in your diary, and what you get wrong collects here and comes back in your reviews.</p></div><div class="row"><a class="btn p" href="#diary">Open my diary</a></div>'}</div>
  ${pats.length ? `<div class="sec"><h2>What keeps coming back</h2><div class="grid g3 mpats">${pats.slice(0, 6).map((p, i) => `<a class="card${i ? '' : ' yel'}" href="#mistakes/${p.k}"><b>${esc(T[p.k].t)}</b><span class="mut">${count(p.n, 'time')} · a two-minute lesson</span></a>`).join('')}</div></div>` : ''}
  ${mx.length || looks.length ? `<div class="sec"><div class="chead"><h2>${mx.length ? 'Words you mix up' : 'Words of yours that look alike'}</h2>${mx.length > 1 ? '<button class="btn sm p" data-mk="mix">Practise side by side</button>' : ''}</div><ul class="pairs">${mx.slice(0, 6).map(pairCard).join('')}${mx.length ? '' : looks.map(pairCard).join('')}</ul>${mx.length && looks.length ? `<h3 class="sub3">These look alike too</h3><ul class="pairs">${looks.map(pairCard).join('')}</ul>` : ''}</div>` : ''}
  ${list.length ? `<div class="sec"><h2>Every mistake</h2><div class="card"><ul class="mlist">${shown.map(row).join('')}</ul>${list.length > shown.length ? `<button class="btn sm" data-mk="more">Show all ${list.length}</button>` : ''}</div><p class="mut">Claude finds these, and it can be wrong. If you aren’t sure, ask your tutor.</p></div>` : ''}`;
};
const lesson = k => {
  const t = T[k], own = all().filter(m => m.k === k), sl = k === 'spelling' ? slips() : [], n = (own.length ? Math.min(5, open(k).length) : 0) + t.drills.length;
  return `<header class="phead ph"><a class="crumb" href="#mistakes">Mistakes</a><h1>${esc(t.t)}</h1></header>
  <div class="card mles"><p>${AL.parts.mix(t.rule)}</p>${t.eg ? `<div class="mrow">${`<div><b>${esc(t.eg[3])}</b><span class="tr">${esc(t.eg[2])}</span></div>`}${strike(t.eg[0], t.eg[1])}${AL.parts.say(t.eg[1])}</div>` : ''}
    <div class="row">${n ? `<button class="btn p" data-mk="lesson" data-k="${k}">Practise this</button>` : ''}<a class="btn" href="#${t.to[0]}">${esc(t.to[1])}</a></div></div>
  ${sl.length ? `<div class="sec"><h2>Letters you swap</h2><div class="card"><ul class="plain">${sl.slice(0, 5).map(([a, b, n]) => `<li>You typed <span class="ar">${a}</span> where it should be <span class="ar">${b}</span>, ${count(n, 'time')}</li>`).join('')}</ul></div></div>` : ''}
  ${own.length ? `<div class="sec"><h2>Yours</h2><div class="card"><ul class="mlist">${own.slice(0, 12).map(row).join('')}</ul></div></div>` : ''}
  <p class="note">This lesson is about Fuṣḥā. A teacher hasn’t checked its examples yet.</p>`;
};
X.page = head => { if (run) return runPage(); const k = location.hash.split('/')[1]; return T[k] ? lesson(k) : home(head); };
document.addEventListener('click', e => {
  const b = e.target.closest('[data-mk]'); if (!b || b.disabled) return; const a = b.dataset.mk; let to = '';
  if (a === 'start') return start('Your mistakes', weakest(open().map(m => E.item('mistake:' + m.id))).slice(0, 10));
  if (a === 'lesson') { const k = b.dataset.k, own = weakest(open(k).map(m => E.item('mistake:' + m.id))).slice(0, 5); return start(T[k].t, E.shuffle([...own, ...drills(k)])); }
  if (a === 'drop') return void AL.modal('Take this one out?', '<p>It leaves your notebook and your reviews. Do this if the correction was wrong.</p>', [{ l: 'Keep it' }, { l: 'Take it out', c: 'b', fn: () => { X.drop(b.dataset.id); E.save(); AL.render(); } }]);
  if (a === 'more') more = true;
  else if (a === 'mix') { const list = b.dataset.k ? [pair(b.dataset.k)] : mixed().slice(0, PAIRS); if (!list[0]) return; begin(list); to = '[data-mk=next]'; }
  else if (a === 'again') { begin(run.pairs); to = '[data-mk=next]'; }
  else if (a === 'stop') run = null;
  else if (a === 'next') { run.at++; if (run.at === run.steps.length) finish(); to = '.opts .opt,[data-mk=next],[data-mk=stop].btn'; }
  else if (a === 'pick') { const st = run.steps[run.at], ok = st.opts[st.pick = +b.dataset.i] === st.it; E.studied(st.it.id); if (ok) run.right++; else { run.miss.add(st.p.k); noteMix(st.p.a.id, st.p.b.id); } E.skill('vocab', ok); E.save(); E.say(st.it.say || st.it.ar); to = '[data-mk=next]'; }
  AL.render(); if (!['pick', 'more'].includes(a)) window.scrollTo(0, 0);
  const f = to && document.querySelector(to); if (f) f.focus({ preventScroll: true });
});
window.addEventListener('hashchange', () => { run = null; more = false; }, true);
})(window.AL = window.AL || {});
