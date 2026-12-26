/* Arabic lab: the Practice page. Flashcards (recall), matching pairs, and paragraphs with gaps at three levels.
   app.js calls AL.practice.page() and .strip(), and lends its shared page parts as AL.parts. Data: practice-data.js. */
(function (AL) {
const D = AL.D, E = AL.E, esc = E.esc, I = AL.L.I, S = () => E.S();
const X = AL.practice = {};
const ROUND = 10, PAIRS = 6;
let set = null, front = 'ar', level = '1', run = null;

/* ---------- the words ---------- */
/* Cards are { key, ar, tr, en, item? }: item is a course word, which also has a place in the review schedule. */
const TOPS = { t1: [1, 100, 'Top 100'], t2: [101, 500, '101–500'] };
const mine = () => E.knownWords().filter(x => x.ar && x.en && !x.ar.includes('…') && x.ar.trim().split(/\s+/).length <= 4)
  .map(x => ({ key: x.id, ar: x.ar, tr: x.tr, en: x.en, item: x }));
const top = ([a, b]) => Object.entries(D.TOP).filter(([r]) => r >= a && r <= b).map(([r, x]) => ({ key: window.AL_FREQ[r - 1][0], ar: x.ar, tr: '', en: x.en }));
/* Qur'an words keep the published spelling on the card. For the computer voice alone, it is turned into everyday spelling. */
const voiced = s => s.normalize('NFC').replace(/آ/g, 'ا').replace(/ـ?َٔا|ءَا/g, 'آ').replace(/ـ([ً-ِْ]?)ٔ([ً-ِْ]?)/g, 'ئ$1$2').replace(/وٰ|ـ?ٰ(?!ى)/g, (m, i, t) => t[i - 1] === 'ى' ? '' : 'ا')
  .replace(/ٱ/g, 'ا').replace(/ى(?=[َ-ْ])|(?<=ِّ?)ى/g, 'ي').replace(/[ٓۖ-ۭـ]/g, '').replace(/^(.[َ-ِ]?)ّ/, '$1');
let qur = null;
const quran = () => qur = qur || window.AL_QURAN.words.list.map(([ar, tr, en, n, ...eg]) => ({ key: ar, ar, tr, en, n, eg, say: voiced(ar), box: 'qwords' }));
/* s12 is the words of surah 12 (surah-words.js). */
const ofSurah = k => /^s\d+$/.test(k || '') && +k.slice(1);
const words = k => ofSurah(k) ? AL.surahWords.cards(ofSurah(k)) : k === 'mine' ? mine() : k === 'qur' ? quran() : top(TOPS[k]);
/* The same words in review (E.item): what a question needs, and other words to choose from, near it in the list. */
const near = (list, key, m) => { const i = list.findIndex(c => c.key === key); return list.slice(Math.max(0, i - 30), i + 31).filter(c => c.key !== key).map(c => m(c)); };
const asItem = (kind, tag, list) => c => ({ id: `${kind}:${c.key}`, kind, tag, ar: c.ar, tr: c.tr, en: c.en, say: c.say, eg: c.eg, rivals: () => near(list(), c.key, x => ({ id: `${kind}:${x.key}`, ar: x.ar, tr: x.tr, en: x.en })) });
let news = null; const allNews = () => news = news || [...words('t1'), ...words('t2')];
const find = (list, key, m) => { const c = list.find(c => c.key === key); return c ? m(c) : null; };
E.source('news', { get: key => find(allNews(), key, asItem('news', 'fusha', allNews)) });
E.source('quran', { get: key => find(quran(), key, asItem('quran', 'quran', quran)) || find(AL.surahWords ? AL.surahWords.loaded() : [], key, asItem('quran', 'quran', quran)) });
/* The place of a card in the schedule. */
const idOf = c => c.item ? c.key : `${c.box === 'qwords' ? 'quran' : 'news'}:${c.key}`;
const seenAs = c => (S()[c.box || 'cards'] || {})[c.key] || {};
const known = c => c.item ? E.strength(c.key) >= .4 : !!seenAs(c).k;
const lastSeen = c => (c.item ? (E.rec(c.key) || {}).last : seenAs(c).t) || 0;
const chosen = () => ofSurah(set) ? 'qur' : set || (mine().length >= PAIRS ? 'mine' : 't1');
/* Two cards with the same Arabic letters or an overlapping meaning would make a pair with two right answers. */
/* What to practise next: words missed last time or due for review, then new ones in order, then known ones, each longest ago first. */
const stage = c => !lastSeen(c) ? known(c) ? 2 : 1 : !known(c) || E.isDue(idOf(c)) ? 0 : 2;
const next = (k, n) => distinct(words(k).map((c, i) => [c, i]).sort(([a, i], [b, j]) => stage(a) - stage(b) || lastSeen(a) - lastSeen(b) || i - j).map(x => x[0]), n);
const distinct = (list, n) => {
  const out = [], used = new Set();
  for (const c of list) {
    const marks = [E.norm(c.ar), ...E.senses(c.en)]; if (marks.some(m => used.has(m))) continue;
    marks.forEach(m => used.add(m)); out.push(c); if (out.length === n) break;
  }
  return out;
};

/* The Three steps page: n new common words the course hasn't taught, after some to look back at: ones missed last time (up to n)
   and a few known ones that are due for review. Words already answered today are left out. */
const inQ = () => AL.steps.q, stepWords = (q = inQ()) => q ? quran() : [...words('t1'), ...words('t2')], met = (c, q = inQ()) => lastSeen(c) || !q && E.knowsNews(c.ar);
const common = (n, q = inQ()) => {
  const today = new Set(E.cardsToday(q ? 'qwords' : 'cards')), all = stepWords(q).filter(c => !today.has(c.key));
  const seen = all.filter(lastSeen).sort((a, b) => lastSeen(a) - lastSeen(b)), learnt = seen.filter(known);
  const old = learnt.filter(c => E.isDue(idOf(c))).slice(0, Math.ceil(n / 5));
  const back = [...seen.filter(c => !known(c)).slice(0, n), ...old], fresh = all.filter(c => !met(c, q));
  const list = distinct([...back, ...fresh], back.length + n);
  return list.length ? list : distinct(learnt, n);
};
/* Of the common words, how many have been met on a card or in a lesson, and how many there are. */
X.common = () => { const all = [...words('t1'), ...words('t2')]; return { met: all.filter(c => lastSeen(c) || E.knowsNews(c.ar)).length, all: all.length }; };
/* The same for the Qur'an's commonest words, for the Qur'an version of Three steps. */
X.commonQuran = () => ({ met: quran().filter(lastSeen).length, all: quran().length });
/* For the Qur'an words page. */
X.quran = quran; X.known = known; X.voiced = voiced;
const sayWords = n => { const t = new Set(E.cardsToday(inQ() ? 'qwords' : 'cards')); return E.pick(stepWords().filter(c => t.has(c.key)), n); };
const startSteps = (list, more) => { if (list.length) go(Object.assign({ kind: 'cards', set: 'steps', steps: true, all: list, left: list.slice(), first: {}, open: false }, more)); };
/* New words for the day's plan (coach.js), of either kind. */
X.learn = (q, n) => startSteps(common(n, q));
/* Are the cards on show Qur'an words? Then the page belongs to the Qur'an section. */
X.ofQuran = () => !!run && (run.set === 'qur' || !!ofSurah(run.set));
/* A round of cards that isn't finished: the day waits for it, even once the new words have all been met. */
X.busy = () => !!run && run.kind === 'cards' && run.left.length > 0 && location.hash === '#practice';
X.leave = () => { if (run && run.steps) run = null; };
const face = () => run.front || front;

const go = r => { run = r; if (location.hash !== '#practice') location.hash = 'practice'; else AL.render(); window.scrollTo(0, 0); };
const startCards = (k, list) => { const cs = E.shuffle(list || next(k, ROUND)); if (!cs.length) return; set = k; go({ kind: 'cards', set: k, all: cs, left: cs.slice(), first: {}, open: false }); };
const startMatch = (k, list) => { const cs = (list || E.pick(next(k, 24), PAIRS)).slice(0, PAIRS); if (cs.length < 2) return; set = k; go({ kind: 'match', set: k, ar: E.shuffle(cs), en: E.shuffle(cs), done: {}, missed: {}, sel: null, bad: null }); };
const passage = id => D.GAPS.find(p => p.id === id);
const isOpen = p => E.passed(p.req);
/* The choices for a gap: the right one is o: 0. */
const choices = (g, lv) => E.shuffle([lv === '2' ? g[2] : g[1], ...(lv === '2' ? g[4] : g[3]).split('|')].map((t, o) => ({ t, o })));
const startGaps = (id, lv) => { const p = passage(id); if (!p || !isOpen(p)) return; level = lv; go({ kind: 'gaps', id, lv, opts: p.gaps.map(g => choices(g, lv)), ans: {}, at: 0, done: null }); };

/* ---------- pages ---------- */
const crumb = '<button class="crumb" data-px="home">Practice</button>';
const head = (t, right, lead) => `<header class="phead"><div class="ptop">${AL.steps.on ? `<a class="crumb" href="${AL.steps.q ? '#quransteps' : '#steps'}">Three steps</a>` : run && ofSurah(run.set) ? `<a class="crumb" href="#surahwords/${ofSurah(run.set)}">Words of ${esc(window.AL_QURAN.surahs[ofSurah(run.set) - 1].tr)}</a>` : run && run.set === 'qur' ? '<a class="crumb" href="#qwords">Qur’an words</a>' : crumb}${right || ''}</div><h1>${t}</h1>${lead ? `<p class="lead">${lead}</p>` : ''}</header>`;
const seg = (label, items, cur, act) => `<div class="seg" role="group" aria-label="${label}">${items.map(([k, l]) => `<button data-px="${act}" data-v="${k}" aria-pressed="${k === cur}">${l}</button>`).join('')}</div>`;
const arab = (c, big) => `<span class="ar${big ? ' big' : ''}">${esc(c.item ? E.vow(c.ar, c.item) : c.ar)}</span>`;

X.page = () => !run ? home() : run.kind === 'cards' ? cards() : run.kind === 'match' ? match() : gaps();

const best = (id, lv) => ((S().gaps || {})[id] || {})[lv];
function home() {
  const k = chosen(), list = words(k), n = list.filter(known).length;
  const open = D.GAPS.filter(isOpen), shut = D.GAPS.filter(p => !isOpen(p)), lv = D.GAP_LEVELS.find(l => l[0] === level);
  const { libHead, tags, wlist } = AL.parts;
  return `${libHead('practice', 'Recall words from memory, match them to their meanings, and pick the right form to finish a paragraph.')}
  <div class="sec"><h2>Words</h2>
    <div class="ctl">${seg('Which words', [['mine', 'My words'], ['t1', TOPS.t1[2]], ['t2', TOPS.t2[2]], ['qur', 'Qur’an']], k, 'set')}<span class="mut hint">${list.length ? `${n} of ${list.length} known${k === 'mine' ? '' : k === 'qur' ? ' · the commonest words in the Qur’an' : ' · the commonest words in the news'}` : 'Words you meet in lessons collect here. Until then, try the Top 100.'}</span></div>
    <div class="grid g2">
      <div class="card opt-card peach"><h3>Flashcards</h3><p class="mut">Say the answer from memory, then turn the card. Ones you miss come back until you get them.</p><button class="btn p" data-px="cards" data-k="${k}" ${list.length ? '' : 'disabled'}>Start ${Math.min(ROUND, next(k, ROUND).length) || ''} cards</button></div>
      <div class="card opt-card sage"><h3>Match the pairs</h3><p class="mut">Six Arabic words and six meanings. Tap the two that belong together.</p><button class="btn p" data-px="match" data-k="${k}" ${next(k, 2).length > 1 ? '' : 'disabled'}>Start matching</button></div></div></div>
  <div class="sec"><h2>Fill the gaps</h2>
    <div class="ctl">${seg('Level', D.GAP_LEVELS.map(([l, t]) => [l, `${l} · ${t}`]), level, 'level')}</div><p class="lead">${lv[2]}</p>
    ${open.length ? `<div class="grid g2">${open.map(p => `<div class="card story-card"><div class="chead"><div>${tags(p.tag)}<h3>${esc(p.t)}</h3></div><span class="ar">${esc(p.ar)}</span></div>
      <p class="mut">${p.gaps.length} gaps${p.fresh ? ' · new text, not yet checked by a teacher' : ''}</p>
      <div class="row gapfoot"><button class="btn sm${best(p.id, level) == null ? ' p' : ''}" data-px="gaps" data-id="${p.id}" data-v="${level}">${best(p.id, level) == null ? 'Start' : 'Do it again'}</button><span class="lvls">${D.GAP_LEVELS.map(([l]) => { const b = best(p.id, l); return `<span class="lvl-n${b === 100 ? ' full' : b != null ? ' part' : ''}" title="Level ${l}: ${b == null ? 'not tried' : b + '%'}">${l}</span>`; }).join('')}</span></div></div>`).join('')}</div>` : ''}
    ${shut.length ? `<details class="card fold${open.length ? ' gapshut' : ''}"${open.length ? '' : ' open'}><summary><b>Opening later</b><span class="mut">${shut.length} more</span></summary>${wlist(shut.map(p => `<li class="wr"><div class="w-en"><b>${esc(p.t)}</b><small>After Unit ${esc(E.unit(p.req).n)}</small></div><div class="w-side">${tags(p.tag)}</div><div class="w-ar"><span class="ar">${esc(p.ar)}</span></div></li>`))}</details>` : ''}</div>`;
}

const undoRow = `<div class="row undorow"><button class="lnk" data-px="undo" title="Marked it by mistake? Take it back">Undo the last card</button></div>`;
const pager = (n, of) => `<div class="bar pxbar" role="img" aria-label="${n} of ${of}"><i style="width:${Math.round(100 * n / of)}%"></i></div>`;
function cards() {
  const r = run, ok = r.all.filter(c => r.first[c.key]).length;
  if (!r.left.length) {
    const miss = r.all.filter(c => !r.first[c.key]);
    return `${head('Round finished')}<div class="px"><div class="card pxend peach"><b class="num">${ok} of ${r.all.length}</b><p>recalled first time. They will come back in Review just before you would forget them.</p>
      <div class="row">${r.steps ? AL.steps.back('p') || '<a class="btn p" href="#path">Back to today’s plan</a>' : `<button class="btn p" data-px="cards" data-k="${r.set}">Next cards</button><button class="btn" data-px="matchthese">Match these words</button>`}</div>${r.undo ? undoRow : ''}</div>
      ${miss.length ? `<div class="card"><h3>Worth another look</h3>${AL.parts.wlist(miss.map(c => AL.parts.wrow({ ar: c.ar, tr: c.tr, en: c.en })))}</div>` : ''}</div>`;
  }
  const c = r.left[0], a = `${arab(c, true)}`, en = `<span class="en">${esc(c.en)}</span>`;
  const arFirst = face() === 'ar';
  return `${head(r.say ? 'Say it aloud' : r.steps ? 'Common words' : 'Flashcards', r.say ? '' : seg('Show first', [['ar', 'Arabic first'], ['en', 'English first']], front, 'front'))}
  <div class="px run-off">${pager(r.all.length - r.left.length, r.all.length)}
    <div class="card flash${r.open ? ' open' : ''}"><div class="fside">${arFirst ? a : en}</div>
      ${r.open ? `<div class="fside back">${arFirst ? en : a}${c.tr ? `<span class="tr">${esc(c.tr)}</span>` : ''}</div>` : `<p class="mut">${r.say ? 'Say it in Arabic, out loud. Then check.' : arFirst ? 'What does it mean?' : 'How do you say it in Arabic?'}</p>`}
      ${r.open && c.eg ? example(c) : ''}${r.open || arFirst ? AL.parts.say(c.say || c.ar) : ''}</div>
    <div class="row pxbtns">${r.open ? `<button class="btn" data-px="no">Still learning</button><button class="btn p" data-px="yes">${r.say ? 'I said it' : 'I knew it'}</button>` : '<button class="btn p" data-px="turn">Show the answer</button>'}</div>${r.undo && !r.open ? undoRow : ''}</div>`;
}

/* A verse that uses the word, from the surah's own file. */
const example = c => {
  const [s, a, i] = c.eg, Q = window.AL_QURAN;
  if (!Q.text[s]) { AL.quran.load(s).then(() => { if (Q.text[s] && run && run.open && run.left[0] === c) AL.render(); }); return '<p class="mut">In a verse…</p>'; }
  return `<div class="fverse">${AL.quran.example(s, a, i)}</div>`;
};

function match() {
  const r = run, n = Object.keys(r.done).length, of = r.ar.length, clean = r.ar.filter(c => !r.missed[c.key]).length;
  const tile = (c, side) => { const on = r.sel && r.sel[0] === side && r.sel[1] === c.key, bad = r.bad && r.bad[side] === c.key;
    return `<button class="opt pair-t${r.done[c.key] ? ' right' : bad ? ' wrong' : on ? ' sel' : ''}" data-px="tile" data-side="${side}" data-key="${esc(c.key)}" aria-pressed="${!!on}" ${r.done[c.key] ? 'disabled' : ''}>${side === 'ar' ? arab(c) : esc(c.en)}</button>`; };
  return `${head('Match the pairs')}<div class="px run-off">${pager(n, of)}
    <div class="pairs"><div>${r.en.map(c => tile(c, 'en')).join('')}</div><div>${r.ar.map(c => tile(c, 'ar')).join('')}</div></div>
    ${n === of ? `<div class="card pxend sage"><b class="num">${clean} of ${of}</b><p>matched without a miss.</p><div class="row"><button class="btn p" data-px="match" data-k="${r.set}">Six more</button><button class="btn" data-px="cardsthese">Recall these from memory</button></div></div>` : `<p class="mut pxtip" role="status">${r.bad ? 'Not a pair. Try again.' : r.sel ? 'Now tap its partner.' : 'Tap a word, then its partner.'}</p>`}</div>`;
}

/* A line with its gaps cut out: text pieces and gap numbers. */
const cut = (p, li, lang) => {
  let parts = [p.lines[li][lang]];
  p.gaps.forEach((g, gi) => { if (g[0] !== li) return;
    const re = new RegExp(`(?<![\\p{L}\\p{M}’])${g[lang]}(?![\\p{L}\\p{M}’])`, 'u');
    parts = parts.flatMap(x => { const m = typeof x === 'string' && x.match(re); return m ? [x.slice(0, m.index), gi, x.slice(m.index + m[0].length)] : [x]; }); });
  return parts;
};
X.cut = cut;
/* The line a gap is in, with the other gaps filled. */
const around = (p, gi) => { const at = p.lines.findIndex((_, li) => cut(p, li, 1).includes(gi)); return at < 0 ? '' : `${cut(p, at, 1).map(x => typeof x !== 'number' ? x : x === gi ? ' ___ ' : p.gaps[x][1]).join('')} (${p.lines[at][2]})`; };
function gaps() {
  const r = run, p = passage(r.id), lv = r.lv, inAr = lv !== '1', fillAr = lv !== '2', talk = p.lines.some(l => l[0]);
  const vow = t => p.tag === 'fusha' ? E.vow(t, { tag: 'fusha' }) : t;
  const word = (gi, o) => { const g = p.gaps[gi]; return o === 0 ? g[fillAr ? 1 : 2] : g[fillAr ? 3 : 4].split('|')[o - 1]; };
  /* Gaps are numbered as they are read, which can differ between the two languages. */
  const order = p.lines.flatMap((l, li) => cut(p, li, inAr ? 1 : 2).filter(x => typeof x === 'number'));
  const no = gi => order.indexOf(gi) + 1, full = order.every(gi => gi in r.ans);
  const slot = gi => { const has = gi in r.ans, right = r.ans[gi] === 0;
    return `<button class="gap${has ? ' has' : ''}${r.done ? right ? ' right' : ' wrong' : r.at === gi ? ' on' : ''}" data-px="gap" data-g="${gi}" aria-label="Gap ${no(gi)}${has ? ': ' + esc(word(gi, r.ans[gi])) : ''}" ${r.done ? 'disabled' : `aria-pressed="${r.at === gi}"`}>${has ? `<span class="${fillAr ? 'ar' : 'en'}" dir="${fillAr ? 'rtl' : 'ltr'}">${esc(word(gi, r.ans[gi]))}</span>` : `<small>${no(gi)}</small>`}</button>`; };
  const line = (l, li) => { const t = cut(p, li, inAr ? 1 : 2).map(x => typeof x === 'number' ? slot(x) : esc(inAr ? vow(x) : x)).join('');
    return talk ? `<p><b class="who">${esc(inAr ? l[0] : D.GAP_NAMES[l[0]] || '')}</b>${t}</p>` : t; };
  const text = `<div class="gtext${inAr ? ' ar' : ''}" ${inAr ? 'dir="rtl" lang="ar"' : ''}>${talk ? p.lines.map(line).join('') : `<p>${p.lines.map(line).join(' ')}</p>`}</div>`;
  const nextLv = D.GAP_LEVELS[+lv];
  let foot;
  if (r.done) foot = `<div class="card pxend ${r.done.c === order.length ? 'sage' : 'yel'}"><b class="num">${r.done.c} of ${order.length}</b><p>${r.done.c === order.length ? 'Every gap is right.' : 'The right answers and the reasons are below.'}${r.done.pts ? ` +${r.done.pts} points.` : ''}</p>
      <div class="row">${nextLv ? `<button class="btn p" data-px="gaps" data-id="${p.id}" data-v="${nextLv[0]}">Level ${nextLv[0]}: ${nextLv[1]}</button>` : '<button class="btn p" data-px="home">Choose another</button>'}<button class="btn" data-px="gaps" data-id="${p.id}" data-v="${lv}">Try again</button>${AL.steps.back()}</div></div>
    <div class="card"><h3>Why</h3><ol class="whys">${order.map(gi => { const g = p.gaps[gi], ok = r.ans[gi] === 0; return `<li class="${ok ? 'ok' : 'bad'}"><span class="wm">${I(ok ? 'ok' : 'x')}</span><div><span class="ar">${esc(g[1])}</span> <b>${esc(g[2])}</b><p>${AL.parts.mix(g[5])}</p>${ok ? '' : AL.why.box({ q: `Which word fits the gap? ${around(p, gi)}`, right: `${g[1]} “${g[2]}”`, mine: `${g[3].split('|')[r.ans[gi] - 1]} “${g[4].split('|')[r.ans[gi] - 1]}”`, about: g[5], tag: p.tag })}</div></li>`; }).join('')}</ol></div>
    <details class="card fold"><summary><b>Read it in ${inAr ? 'English' : 'Arabic'}</b></summary><div class="gtext other${inAr ? '' : ' ar'}" ${inAr ? '' : 'dir="rtl" lang="ar"'}>${p.lines.map(l => `<p>${esc(inAr ? l[2] : vow(l[1]))}</p>`).join('')}</div></details>`;
  else foot = `<div class="card gpick"><p class="mut">Gap ${no(r.at)} of ${order.length}</p><div class="gopts">${r.opts[r.at].map(o => `<button class="opt${r.ans[r.at] === o.o ? ' sel' : ''}" data-px="pick" data-v="${o.o}" aria-pressed="${r.ans[r.at] === o.o}">${fillAr ? `<span class="ar">${esc(o.t)}</span>` : esc(o.t)}</button>`).join('')}</div></div>
    <div class="row pxbtns"><button class="btn p" data-px="check" ${full ? '' : 'disabled'}>${full ? 'Check my answers' : `${order.filter(gi => gi in r.ans).length} of ${order.length} filled`}</button></div>`;
  return `${head(esc(p.t), seg('Level', D.GAP_LEVELS.map(([l]) => [l, `Level ${l}`]), lv, 'relevel'), D.GAP_LEVELS[+lv - 1][2])}
  <div class="px${r.done ? '' : ' run-off'}">${p.fresh ? '<p class="note">This text is new and no teacher has checked it yet.</p>' : ''}<div class="card">${text}</div>${foot}</div>`;
}
/* The gaps in reading order for the language on the page. */
const reading = r => { const p = passage(r.id); return p.lines.flatMap((l, li) => cut(p, li, r.lv === '1' ? 2 : 1).filter(x => typeof x === 'number')); };

/* On the Top 10,000 page, above the words of a band that has checked meanings. */
X.strip = band => { const k = ['t1', 't2'][band]; if (!k) return ''; const l = words(k);
  return `<div class="card learnbar peach"><div><b>Learn these words</b><span class="mut">${l.filter(known).length} of ${l.length} known from flashcards</span></div><div class="row"><button class="btn p" data-px="cards" data-k="${k}">Flashcards</button><button class="btn" data-px="match" data-k="${k}">Match the pairs</button></div></div>`; };

/* ---------- actions ---------- */
const answer = ok => {
  const r = run, was = { left: r.left.slice(), first: Object.assign({}, r.first) }, badges = Object.assign({}, S().badges), back = E.before(idOf(r.left[0])), c = r.left.shift();
  r.undo = () => { back(); S().badges = badges; Object.assign(r, was, { open: true, undo: null }); E.save(); };
  AL.feel[ok ? 'right' : 'wrong']();
  if (!(c.key in r.first)) {
    r.first[c.key] = ok;
    if (c.item) E.grade(c.key, ok, { how: r.say ? 'say' : 'card' }); else { E.cardDone(c.key, ok, c.box, r.say ? 'say' : 'card'); AL.steps.check(!!c.box); }
    E.skill('vocab', ok);
  }
  if (!ok) r.left.splice(Math.min(3, r.left.length), 0, c);
  r.open = false;
  if (!r.left.length) { if (r.steps) E.stepDone(r.say ? 'say' : 'words', r.all.every(c => c.box)); E.award(5, 'Finished a round of flashcards'); E.checkBadges(); AL.feel.done(); }
  E.save();
};
/* The last card marked by mistake: put it back, turned, to be marked again. */
X.undo = () => { if (!run || run.kind !== 'cards' || !run.undo || location.hash !== '#practice') return false; run.undo(); AL.render(); const y = document.querySelector('#main [data-px=yes]'); if (y) y.focus({ preventScroll: true }); return true; };
const tap = (side, key) => {
  const r = run; r.bad = null;
  if (!r.sel || r.sel[0] === side) { r.sel = r.sel && r.sel[1] === key ? null : [side, key]; return; }
  if (r.sel[1] === key) {
    r.done[key] = true; AL.feel.right();
    if (Object.keys(r.done).length === r.ar.length) { E.award(r.ar.filter(c => !r.missed[c.key]).length || 1, 'Matched pairs'); E.checkBadges(); E.save(); }
  } else { AL.feel.wrong(); r.bad = { [side]: key, [r.sel[0]]: r.sel[1] }; r.missed[key] = r.missed[r.sel[1]] = true; }
  r.sel = null;
};
const check = () => {
  const r = run, p = passage(r.id), n = p.gaps.length; let c = 0;
  p.gaps.forEach((g, gi) => { const ok = r.ans[gi] === 0; if (ok) c++; E.skill('reading', ok); });
  const pct = Math.round(100 * c / n), was = E.gapDone(r.id, r.lv, pct), pts = pct > was ? Math.round((pct - was) / 100 * n * 4) : 0;
  if (pts) E.award(pts, 'Filled the gaps: ' + p.t);
  E.stepDone('read');
  r.done = { c, pts }; AL.feel[c === n ? 'done' : 'right'](); E.checkBadges(); E.save();
};
document.addEventListener('click', e => {
  const b = e.target.closest('[data-px]'); if (!b) return;
  const a = b.dataset.px, v = b.dataset.v, k = b.dataset.k;
  if (a === 'home') return go(null);
  if (a === 'undo') return X.undo();
  if (a === 'stepwords') return startSteps(common(+b.dataset.n));
  if (a === 'stepsay') return startSteps(sayWords(+b.dataset.n), { say: true, front: 'en' });
  if (a === 'cards') return startCards(k);
  if (a === 'match') return startMatch(k);
  if (a === 'matchthese') return startMatch(run.set, E.shuffle(run.all));
  if (a === 'cardsthese') return startCards(run.set, run.ar);
  if (a === 'gaps') return startGaps(b.dataset.id, v);
  if (a === 'relevel') return startGaps(run.id, v);
  if (a === 'set') set = v;
  else if (a === 'level') level = v;
  else if (a === 'front') { front = v; run.open = false; }
  else if (a === 'turn') { run.open = true; if (face() === 'en') E.say(run.left[0].say || run.left[0].ar); }
  else if (a === 'yes' || a === 'no') answer(a === 'yes');
  else if (a === 'tile') { tap(b.dataset.side, b.dataset.key); if (b.dataset.side === 'ar') { const c = run.ar.find(c => c.key === b.dataset.key); E.say(c.say || c.ar); } }
  else if (a === 'gap') run.at = +b.dataset.g;
  else if (a === 'pick') { run.ans[run.at] = +v; const o = reading(run), i = o.indexOf(run.at), to = o.slice(i + 1).concat(o).find(g => !(g in run.ans)); if (to != null) run.at = to; }
  else if (a === 'check') { check(); AL.render(); return window.scrollTo(0, 0); }
  AL.render();
  /* The redraw drops the button that was pressed: put the keyboard back where it was, or on the next step. */
  const same = [...document.querySelectorAll(`#main [data-px="${a}"]`)].find(x => x.dataset.v === v && x.dataset.g === b.dataset.g && x.dataset.key === b.dataset.key && x.dataset.side === b.dataset.side);
  const f = { turn: '[data-px=yes]', yes: '[data-px=turn],[data-px=cards]', no: '[data-px=turn]' }[a], to = f ? document.querySelector('#main .px ' + f.split(',').join(',#main .px ')) : same;
  if (to && !to.disabled) to.focus({ preventScroll: true });
});
})(window.AL = window.AL || {});
