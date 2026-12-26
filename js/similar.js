/* Arabic lab: similar verses (#similar), for telling apart verses whose wording is nearly the same.
   #similar/2 lists the sets with a verse in surah 2, #similar/2:35 those with that verse, and #similar/v1a2b3c4 shows one set.
   Which verses belong together comes from Quranpedia.net (js/quran/similar.js, made by tools/quran/similar.py). What differs, and every question, is worked
   out here from the published text itself, so nothing about the Qur'an is written by us. How each set went is `similar` in the progress. */
(function (AL) {
const E = AL.E, esc = E.esc, Q = window.AL_QURAN, X = AL.similar = {}, ROUND = 8, STEP = 12;
/* js/quran/similar.js comes in with the page (js/load.js), so nothing may ask for the sets before that, except tally. */
let made = null; const SETS = () => made = made || Q.similar.sets.map(([id, refs]) => ({ id, refs: refs.split(' '), surahs: [...new Set(refs.split(' ').map(r => +r.split(':')[0]))] })), byId = id => SETS().find(x => x.id === id);
const of = X.of = s => SETS().filter(x => x.surahs.includes(s)), withVerse = X.withVerse = (s, a) => SETS().filter(x => x.refs.includes(`${s}:${a}`));
Object.defineProperty(X, 'sets', { get: SETS });
const name = r => { const [s, a] = r.split(':'); return `${Q.surahs[s - 1].tr} ${s}:${a}`; };

/* ---------- comparing ---------- */
const LETTER = /[ء-غف-يٱ]/;
/* A word as compared: without pause signs and what only the next word changes. The same rule as plain() in tools/quran/similar.py (a check covers this). */
const plain = X.plain = w => {
  w = w.replace(/[\u0652\u0653\u0640\u06d6-\u06dc\u06de\u06df\u06e0\u06e2\u06e5\u06e6\u06e9\u06ed]/g, '').replace(/^([ء-غف-يٱ])([\u064b-\u0650]?)\u0651/, '$1$2').replace(/([هكت][\u064e-\u0650]م)[\u064f\u0650]$/, '$1');
  return { 'مِنَ': 'مِن', 'عَنِ': 'عَن' }[w] || w;
};
const words = {}, wordsOf = r => words[r] = words[r] || (([s, a]) => Q.text[s].ar[a - 1].split(' ').filter(w => LETTER.test(w)))(r.split(':'));
/* The best run of wording that two verses share: { score, from, to, pairs }, with from and to for the first verse and the second, and the places of the words they
   have in common. */
const compare = X.compare = (p, q) => {
  const x = wordsOf(p).map(plain), y = wordsOf(q).map(plain), H = [new Array(y.length + 1).fill(0)]; let best = 0, at = [0, 0];
  x.forEach((a, i) => { const row = [0]; y.forEach((b, j) => { const v = Math.max(0, H[i][j] + (a === b ? 2 : -1), H[i][j + 1] - 1, row[j] - 1); row.push(v); if (v > best) { best = v; at = [i + 1, j + 1]; } }); H.push(row); });
  let [i, j] = at; const pairs = [], end = [i, j];
  while (H[i][j] > 0) { const same = x[i - 1] === y[j - 1]; if (H[i][j] === H[i - 1][j - 1] + (same ? 2 : -1)) { i--; j--; if (same) pairs.unshift([i, j]); } else if (H[i][j] === H[i - 1][j] - 1) i--; else j--; }
  return { score: best, from: [i, j], to: end, pairs };
};
/* Where the shared run differs, between two words that both have: the words of each verse there, as [from, to]. */
const gaps = c => c.pairs.slice(1).map((p, n) => { const o = c.pairs[n]; return { a: [o[0] + 1, p[0]], b: [o[1] + 1, p[1]] }; }).filter(g => g.a[1] > g.a[0] || g.b[1] > g.b[0]);

/* ---------- loading the surahs ---------- */
const failed = new Set();
const ready = list => { const need = [...new Set(list)].filter(s => !Q.text[s] && !failed.has(s)); if (need.length) Promise.all(need.map(s => AL.quran.load(s).then(() => { if (!Q.text[s]) failed.add(s); }))).then(() => { if (/^#similar(\/|$)/.test(location.hash) && !AL.L.active()) AL.render(); }); return list.every(s => Q.text[s]); };
const wait = list => list.some(s => failed.has(s)) ? '<div class="card"><p>These verses didn’t load. Check your connection and try again.</p><button class="btn b" data-sim="retry">Try again</button></div>' : '<div class="card"><p class="mut">Opening the verses…</p></div>';

/* ---------- the list ---------- */
const did = x => (E.S().similar || {})[x.id], known = X.known = x => !!(did(x) || {}).k;
const near = () => { const last = (E.S().quran || {}).s; return last && of(last).length ? last : 2; };
let count = STEP, one = 0;
const tally = X.tally = () => Object.values(E.S().similar || {}).filter(r => r.k).length;
const row = (x, lead) => {
  /* The wording they share, from the verse this list is about. */
  const r = x.refs.find(r => r === lead || r.startsWith(lead + ':')) || x.refs[0], c = x.refs.filter(o => o !== r && Q.text[o.split(':')[0]]).map(o => compare(r, o)).sort((a, b) => b.score - a.score)[0], ws = wordsOf(r), from = c ? c.from[0] : 0, to = Math.min(c ? c.to[0] : ws.length, from + 6);
  return `<li><a class="simrow" href="#similar/${x.id}"><span><b>${x.refs.slice(0, 4).map(o => esc(name(o))).join(', ')}${x.refs.length > 4 ? ` and ${x.refs.length - 4} more` : ''}</b><small class="mut">${known(x) ? '✓ Right last time' : did(x) ? 'Worth another look' : `${x.refs.length} verses`}</small></span><span class="simsay" lang="ar" dir="rtl">${from ? '… ' : ''}${esc(ws.slice(from, to).join(' '))}${to < ws.length ? ' …' : ''}</span></a></li>`;
};
const source = () => `<details class="card fold about"><summary><b>Where these come from</b></summary><p>Which verses belong together was chosen by <a href="https://quranpedia.net/" target="_blank" rel="noopener">Quranpedia.net</a>, version ${esc(Q.similar.version)}. Some of its lists compare subjects rather than wording, so only verses that share a run of words are here. A set may miss a verse.</p>
  <p>The app compares the published verses word by word and marks what is different. It can’t say why the wording differs: read the tafsir, and recite to a teacher.</p></details>`;
const list = (sets, lead) => { const now = sets.slice(0, count), s = [...new Set(now.flatMap(x => { const r = x.refs.find(r => r === String(lead) || r.startsWith(lead + ':')) || x.refs[0]; return [+r.split(':')[0]]; }))];
  if (!ready(s)) return wait(s);
  return `<div class="card simcard"><ul class="simlist">${now.map(x => row(x, String(lead))).join('')}</ul>${sets.length > count ? `<button class="btn sm" data-sim="more">Show ${Math.min(STEP, sets.length - count)} more</button>` : ''}</div>`; };
const home = (s, a) => {
  const sets = a ? withVerse(s, a) : of(s), n = sets.filter(known).length, x = Q.surahs[s - 1];
  return `${AL.parts.libHead('similar', 'Some verses are nearly the same as another. See what changes between them, then test yourself.')}
  <div class="ctls"><label class="qwpick">Surah <select id="simpick">${Q.surahs.filter(y => of(y.id).length || y.id === s).map(y => `<option value="${y.id}"${y.id === s ? ' selected' : ''}>${y.id}. ${esc(y.tr)}</option>`).join('')}</select></label></div>
  ${sets.length ? `<div class="card peach learnbar"><div><b>${a ? `Verses like ${s}:${a}` : `Verses mixed up with ${esc(x.tr)}`}</b><span class="mut">${n} of ${sets.length} ${sets.length === 1 ? 'set' : 'sets'} right last time</span></div><button class="btn p" data-sim="start">Test yourself</button></div>${list(sets, a ? `${s}:${a}` : s)}` : `<div class="card"><p>No similar verses are listed for ${a ? `${s}:${a}` : esc(x.tr)}. Pick another surah.</p></div>`}
  ${a ? `<p><a class="btn sm" href="#similar/${s}">All of ${esc(x.tr)}</a></p>` : ''}${source()}`;
};

/* ---------- one set ---------- */
let first = null;   /* the verse the others are compared with */
/* A verse with the shared run in full ink, the rest quieter, and the words that differ marked. */
const marked = (r, seen) => {
  const [s, a] = r.split(':').map(Number), box = document.createElement('div'); box.innerHTML = AL.quran.texts(s, a); let i = 0;
  box.querySelectorAll('.ayah .w').forEach(w => { const n = w.textContent.split(' ').filter(t => LETTER.test(t)).length, all = Array.from({ length: n }, () => i++); if (!all.some(k => seen.inside.has(k))) w.classList.add('far'); else if (all.some(k => seen.other.has(k))) w.classList.add('diff'); });
  return box.innerHTML;
};
const span = ([a, b]) => Array.from({ length: b - a }, (_, i) => a + i);
const seenIn = (cs, side) => { const inside = new Set(), other = new Set(); cs.forEach(c => { const has = new Set(c.pairs.map(p => p[side])); span([c.from[side], c.to[side]]).forEach(k => { inside.add(k); if (!has.has(k)) other.add(k); }); }); return { inside, other }; };
const verses = (refs, top) => {
  const far = new Map(refs.map(r => [r, -compare(top, r).score])), rest = refs.filter(r => r !== top).sort((a, b) => far.get(a) - far.get(b)), cs = rest.map(r => compare(top, r)), bare = r => { const [s, a] = r.split(':'); return `<article class="vs" data-ref="${r}"><div class="vtop"><a class="snum" href="${AL.quran.url(s, a)}" aria-label="Open ${esc(name(r))} in its surah">${esc(name(r))}</a>`; };
  /* The words that differ from any of the others would be most of the top verse in a large set, so there it is compared with the closest one. */
  const close = cs.slice().sort((a, b) => b.score - a.score)[0];
  return `<div class="card quran tverses simset z-${AL.quran.size()} u-none">${bare(top)}</div>${marked(top, seenIn(rest.length > 3 ? [close] : cs, 0))}</article>
    ${rest.map((r, i) => `${bare(r)}${rest.length > 1 ? `<button class="btn sm" data-sim="top" data-r="${r}">Compare with this one</button>` : ''}</div>${marked(r, seenIn([cs[i]], 1))}</article>`).join('')}</div>`;
};
const crumb = x => `<a class="crumb" href="#similar/${x.refs.some(r => r.startsWith(one + ':')) ? one : x.surahs[0]}">Similar verses</a>`;
const set = x => {
  const head = `<header class="phead"><div class="ptop">${crumb(x)}</div><h1>${x.refs.length === 2 ? 'Two verses' : `${x.refs.length} verses`} side by side</h1><p class="lead">The marked words are the ones that differ. The wording they don’t share is quieter.</p></header>`;
  if (!ready(x.surahs)) return head + wait(x.surahs);
  return `${head}${verses(x.refs, x.refs.includes(first) ? first : x.refs[0])}<p class="row"><button class="btn p" data-sim="start">Test yourself on ${x.refs.length === 2 ? 'these' : 'this set'}</button></p>`;
};

/* ---------- questions ---------- */
/* One about words: a verse with a gap, and what each verse of the set has there. One about places: whose verse is this? Null if the set gives neither, as when its verses are
   the same word for word in the same surah. */
const text = (r, [a, b]) => wordsOf(r).slice(a, b).map(w => w.replace(/[\u06d6-\u06dc\u06de\u06e9]/g, '')).join(' ');
const NONE = 'Nothing: the verse goes straight on';
const asks = X.asks = x => {
  const out = [];
  for (const r of x.refs) {
    const at = {};
    for (const o of x.refs) if (o !== r) for (const g of gaps(compare(r, o))) if (g.a[1] - g.a[0] <= 4 && g.b[1] - g.b[0] <= 4) (at[g.a] = at[g.a] || { gap: g.a, opts: new Map([[text(r, g.a), r]]) }).opts.set(text(o, g.b), (at[g.a].opts.get(text(o, g.b)) || o));
    for (const q of Object.values(at)) if (new Set([...q.opts.keys()].map(t => t.split(' ').map(plain).join(' '))).size === q.opts.size && q.opts.size > 1) out.push({ kind: 'words', x, r, gap: q.gap, right: text(r, q.gap), opts: [...q.opts.keys()] });
    const same = o => wordsOf(o).map(plain).join(' ') === wordsOf(r).map(plain).join(' ');
    const others = [...new Set(x.refs.filter(o => !same(o)).map(o => +o.split(':')[0]))].filter(s => !x.refs.some(o => same(o) && +o.split(':')[0] === s)); if (others.length && !x.refs.some(o => o !== r && same(o))) out.push({ kind: 'place', x, r, right: r.split(':')[0], opts: [r.split(':')[0], ...others.map(String)] });
  }
  return out;
};
/* Up to four choices, always with the right one. */
const pick = l => { const w = l.filter(q => q.kind === 'words'), q = E.shuffle(w.length && Math.random() < .75 ? w : l)[0]; return q && Object.assign({}, q, { opts: E.shuffle([q.right, ...E.shuffle(q.opts.filter(o => o !== q.right)).slice(0, 3)]) }); };
let run = null;
const start = async sets => {
  /* Missed ones first, then new ones, then those known. */
  const stage = x => known(x) ? 2 : did(x) ? 0 : 1, todo = E.shuffle(sets).sort((a, b) => stage(a) - stage(b)).slice(0, sets.length === 1 ? 1 : ROUND + 4);
  const mine = run = { qs: null, at: 0, right: 0, again: [], pick: null, sets, from: location.hash }; AL.render();
  await Promise.all([...new Set(todo.flatMap(x => x.surahs))].map(s => AL.quran.load(s))); if (run !== mine) return;
  const ok = todo.filter(x => x.surahs.every(s => Q.text[s]));
  /* A set by itself: up to four different questions about it. */
  run.qs = sets.length === 1 ? E.shuffle(ok.flatMap(asks)).slice(0, 4).map(q => pick([q])) : ok.map(x => pick(asks(x))).filter(Boolean).slice(0, ROUND);
  run.lost = !ok.length; AL.render(); const o = document.querySelector('.opts .opt'); if (o) o.focus({ preventScroll: true });
};
const show = q => { const [s, a] = q.r.split(':').map(Number), ws = Q.text[s].ar[a - 1].split(' '); let i = -1, out = [], put = false;
  if (q.kind === 'place') return esc(ws.join(' '));
  for (const w of ws) { if (LETTER.test(w)) i++; const g = q.gap, hole = '<span class="simgap" role="img" aria-label="gap">؟</span>'; if (i >= g[0] && !put) { out.push(hole); put = true; } if (i >= g[0] && i < g[1]) continue; out.push(esc(w)); }
  return out.join(' '); };
const quiz = () => {
  const r = run, head = '<header class="phead"><div class="ptop"><button class="crumb" data-sim="stop">Similar verses</button></div><h1>Which one is it?</h1></header>';
  if (!r.qs) return `${head}<div class="card"><p class="mut">Opening the verses…</p></div>`;
  if (!r.qs.length) return `${head}<div class="card"><p>${r.lost ? 'The verses didn’t load. Check your connection and try again.' : 'These verses are the same word for word, so there is nothing to tell apart.'}</p><button class="btn b" data-sim="stop">Back</button></div>`;
  const q = r.qs[r.at];
  if (!q) return `${head}<div class="px"><div class="card pxend peach"><b class="num">${r.right} of ${r.qs.length}</b><p>right first time.</p><div class="row"><button class="btn p" data-sim="again">Go again</button><button class="btn" data-sim="stop">Back to the list</button></div></div>
    ${r.again.length ? `<div class="card simcard"><h3>Worth another look</h3><ul class="simlist">${r.again.map(x => row(x, x.refs[0])).join('')}</ul></div>` : ''}</div>`;
  const done = r.pick !== null, ok = done && q.opts[r.pick] === q.right, label = o => q.kind === 'place' ? `<b>${esc(Q.surahs[o - 1].tr)}</b>` : o ? `<span class="ar simopt" lang="ar" dir="rtl">${esc(o)}</span>` : NONE;
  const pickRef = done && !ok && (q.kind === 'place' ? q.x.refs.find(o => o.split(':')[0] === q.opts[r.pick]) : q.x.refs.find(o => o !== q.r && gaps(compare(q.r, o)).some(g => String(g.a) === String(q.gap) && text(o, g.b) === q.opts[r.pick])));
  const other = pickRef || q.x.refs.filter(o => o !== q.r).sort((a, b) => compare(q.r, b).score - compare(q.r, a).score)[0];
  return `${head}<div class="px run-off"><div class="bar pxbar" role="img" aria-label="Question ${r.at + 1} of ${r.qs.length}"><i style="width:${Math.round(100 * r.at / r.qs.length)}%"></i></div>
    <div class="card vqask"><p class="mut">${q.kind === 'place' ? 'Which surah is this verse in?' : `${esc(name(q.r))}. What belongs in the gap?`}</p><div class="ayah simq" lang="ar">${show(q)}</div></div>
    <div class="opts vqopts">${q.opts.map((o, i) => `<button class="opt pair-t${!done ? '' : o === q.right ? ' right' : i === r.pick ? ' wrong' : ''}" data-sim="pick" data-i="${i}" ${done ? 'disabled' : ''}>${label(o)}</button>`).join('')}</div>
    ${done ? `<div class="note vqwhy" role="status"><div><b>${ok ? 'Yes.' : 'Not this time.'}</b><p>Here ${esc(name(q.r))} is beside ${esc(name(other))}${ok ? '' : pickRef ? ', the one you chose' : ''}.</p></div></div>` : ''}</div>
    ${done ? `<div class="simnext">${verses([q.r, other], q.r)}</div><div class="row pxbtns"><button class="btn p" data-sim="next">${r.at + 1 < r.qs.length ? 'Next' : 'See how you did'}</button></div>` : ''}`;
};
const answer = i => {
  const q = run.qs[run.at], ok = q.opts[run.pick = i] === q.right, all = E.S().similar = E.S().similar || {}, was = all[q.x.id], t = Date.now();
  /* One miss in a round is enough to bring the set back, even if another question about it went well. */
  const missed = run.again.includes(q.x); if (ok) run.right++; else if (!missed) run.again.push(q.x);
  E.studied(); all[q.x.id] = { k: ok && !missed ? 1 : 0, t, f: was ? was.f : E.today() }; E.skill('reading', ok); E.save();
};

/* ---------- the page ---------- */
const at = () => { const k = location.hash.split('/')[1] || '', [s, a] = k.split(':').map(Number), x = byId(k); return x ? { x } : Q.surahs[s - 1] ? { s, a: a >= 1 && a <= Q.surahs[s - 1].n ? a : 0 } : { s: near(), a: 0 }; };
X.page = () => { if (run) return quiz(); const w = at(); if (w.x) return set(w.x); one = w.s; return home(w.s, w.a); };
/* In the reader, while learning by heart: a way to the verses like this one. */
X.link = (s, a) => { const l = withVerse(s, a); return l.length ? `<a class="btn sm" href="#similar/${l.length === 1 ? l[0].id : `${s}:${a}`}">Similar verses</a>` : ''; };

document.addEventListener('click', e => {
  const b = e.target.closest('[data-sim]'); if (!b || b.disabled) return; const a = b.dataset.sim, w = at();
  if (a === 'start') return start(w.x ? [w.x] : w.a ? withVerse(w.s, w.a) : of(w.s)), window.scrollTo(0, 0);
  if (a === 'again') return start(run.sets), window.scrollTo(0, 0);
  if (a === 'pick') answer(+b.dataset.i); else if (a === 'next') { run.at++; run.pick = null; } else if (a === 'stop') run = null; else if (a === 'more') count += STEP; else if (a === 'top') first = b.dataset.r; else if (a === 'retry') failed.clear();
  AL.render(); if (['next', 'stop', 'top'].includes(a)) window.scrollTo(0, 0);
  const to = document.querySelector({ next: '.opts .opt,[data-sim=again]', pick: '[data-sim=next]', stop: '[data-sim=start]', top: '.simset .snum', more: `.simlist li:nth-child(${count - STEP + 1}) a` }[a]); if (to) to.focus({ preventScroll: true });
});
document.addEventListener('change', e => { if (e.target.id === 'simpick') location.hash = `similar/${e.target.value}`; });
window.addEventListener('hashchange', () => { run = null; first = null; if (!AL.place.returning()) count = STEP; }, true);
})(window.AL = window.AL || {});
