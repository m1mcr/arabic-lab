/* Arabic lab: mysteries (#mystery). Stories told only through papers in Arabic: labels, letters, tickets, recordings.
   They come in six stages, three storylines to choose from in each, harder from stage to stage. A stage opens when its unit in STAGES is passed, and nothing
   else opens one: no points, no setting, no other page. The missing mapmaker is one of the first three and has twelve chapters; the others have two parts each.
   In each chapter the learner works out the new words from the papers, spots a grammar pattern in lines just read, proves what happened with a line
   from the papers, puts a puzzle together, and writes back. The words then join the ordinary reviews. Words: js/mystery-index.js; papers: js/mystery-data.js and js/cases-data.js (generated).
   Progress is S.mystery: c[chapter] = { w: words confirmed, s: patterns and drills, p: proofs, z: puzzle, r: replies, g: the guess at the end, d: when finished },
   where a chapter is 1 to 12 for the mapmaker and case.part for the rest (bag.1), x[extra paper] = when read, h = best round for each lettering style (js/hands.js),
   l = best score for each set of labels (js/labels.js). */
(function (AL) {
const D = AL.D, E = AL.E, esc = E.esc, I = AL.L.I, X = AL.mystery = {}, M = D.MYSTERY, S = () => E.S();
const KIND = { tag: 'Label', sign: 'Shop sign', sketch: 'Drawing', card: 'Card', receipt: 'Receipt', menu: 'Menu', note: 'Note', tape: 'Recording', photo: 'Photographs', form: 'Form', letter: 'Letter', ledger: 'List', plan: 'Plan', ticket: 'Ticket', timetable: 'Timetable', postcard: 'Postcard', telegram: 'Telegram', diary: 'Diary', recipe: 'Recipe', clipping: 'Newspaper', map: 'Map' };
const STEPS = ['Work out the words', 'Spot the pattern', 'Find the proof', 'Solve the puzzle', 'Write back'];
const NAME = 'The missing mapmaker', EGY = 11;
const STAGES = [
  ['u5', 'First papers', 'Labels, lists and very short sentences.'],
  ['u11', 'Look closely', 'Descriptions, positions and questions. The clues are in the details.'],
  ['u9', 'What happened?', 'The past: who went where, and whose story doesn’t fit.'],
  ['u17', 'Orders and habits', 'What people do, will do and must not do.'],
  ['u22', 'Because, if, when', 'Longer sentences, and less help with the words. The last proof can be in either part.'],
  ['u26', 'On the record', 'Newspapers, reports and officials who would rather not say who did it.']];
const CASES = [{ id: 'map', stage: 1, t: NAME, ar: 'رَسَّامُ الْخَرَائِط', i: 'map', about: 'Alexandria, 1961. The mapmaker Yusuf Haddad locks his shop and is never seen in the city again. All that is left is a box of papers.', parts: M.chapters, get extras() { return M.extras; } }, ...M.cases];
const byN = {}, story = {}; CASES.forEach(k => k.parts.forEach((c, i) => { byN[c.n] = c; story[c.n] = { k, i }; }));
const caseOf = c => story[c.n].k, pos = c => story[c.n].i, long = k => k.parts.length > 2, stageOpen = s => E.passed(STAGES[s - 1][0]), unitN = s => E.unit(STAGES[s - 1][0]).n, partOf = c => `${long(caseOf(c)) ? 'Chapter' : 'Part'} ${pos(c) + 1}`;
const chapter = n => byN[n], got = n => ((S().mystery || {}).c || {})[n] || {}, extra = id => ((S().mystery || {}).x || {})[id];
const store = () => { const m = S().mystery = S().mystery || {}; for (const k of ['c', 'x', 'h', 'l']) m[k] = m[k] || {}; return m; };
const rec = n => { const c = store().c; return c[n] = c[n] || {}; };
const mark = (n, k, v) => { const r = rec(n); r[k] = [...new Set([...(r[k] || []), v])]; };
X.store = store;
const open = n => { const { k, i } = story[n]; return stageOpen(k.stage) && (!i || !!got(k.parts[i - 1].n).d); }, solved = k => k.parts.every(c => got(c.n).d), begun = k => k.parts.some(c => got(c.n).w), current = k => k.parts.find(c => !got(c.n).d), pic = i => i ? `<svg class="ic mpic" viewBox="0 0 24 24" aria-hidden="true">${M.pics[i]}</svg>` : '';
const line = id => { const [p, n] = id.split('.'); for (const c of Object.values(byN)) { const x = c.papers.find(y => y.id === p); if (x) return x.lines[n - 1]; } return null; };
const paperOf = id => Object.values(byN).flatMap(c => c.papers).find(p => p.id === id.split('.')[0]);
/* js/mystery-index.js has every part's name, words and size (questions of each step). The papers, questions and pictures come in with the page (js/load.js):
   until then nothing may be asked of a part but its size. */
const drills = c => c.spot.flatMap((s, i) => [String(i), ...s.drills.map((_, j) => `${i}.${j}`)]);
const stepsOf = c => STEPS.map((_, i) => i).filter(i => i !== 3 || c.z);   /* some parts have no puzzle */
const stage = c => { const r = got(c.n), [w, s, p, a] = c.size; return (r.w || []).length < w ? 0 : (r.s || []).length < s ? 1 : (r.p || []).length < p ? 2 : c.z && !r.z ? 3 : (r.r || []).length < a ? 4 : 5; };

/* ---------- its words in the review schedule ----------
   A word keeps the id it has in the course if it is there, so nothing is learned twice; otherwise it is a story word (js/reads.js). */
const plain = s => s.normalize('NFC').replace(/[ـْ]/g, '').replace(/[ً-ِ]+$/, '').replace(/^ال/, '');
let ids = null, back = null;
const wordId = w => {
  if (!ids) {
    const course = {}; Object.values(E.ITEMS).forEach(x => { if (['word', 'root'].includes(x.kind) && ['fusha', 'egy'].includes(x.tag) && !/\s/.test(x.ar.trim())) { const k = x.tag + plain(x.ar); if (!course[k] || /^ال/.test(E.bare(E.ITEMS[course[k]].ar))) course[k] = x.id; } });
    ids = {}; back = {};
    Object.entries(M.words).forEach(([k, [ar, , , kind]]) => { const tag = kind === 'eg' ? 'egy' : 'fusha'; ids[k] = kind === 'name' ? null : course[tag + plain(ar)] || AL.reads.keyId(tag, ar); if (ids[k] && !back[ids[k]]) back[ids[k]] = M.words[k]; });
  }
  return ids[w] || null;
};
X.word = id => { wordId(''); return back[id]; };
X.storyWords = () => Object.values(M.words).filter(w => w[3] !== 'name').map(([ar, en, tr, kind]) => ({ ar, tr, en, tag: kind === 'eg' ? 'egy' : 'fusha' }));
const tag = c => c.n === EGY ? 'egy' : 'fusha', shown = (ar, t) => t === 'egy' ? ar : E.vow(ar, { tag: 'fusha' });

/* For js/lines.js: the papers whose words are all worked out. */
const readable = () => CASES.flatMap(k => k.parts).filter(c => stage(c) > 0);
X.readKey = () => M.whole ? readable().length + ',' + M.extras.filter(x => extra(x.id)).length : '';
X.readLines = () => !M.whole ? [] : readable().flatMap(c => c.papers.map(p => [p, tag(c)])).concat(M.extras.filter(x => extra(x.id)).map(x => [x, 'fusha'])).flatMap(([p, t]) => p.lines.filter(l => !l.ar.includes('←')).map(l => ({ title: p.t, ar: l.ar, tr: l.tr, en: l.en, tag: t, toks: l.w.map(w => [w[0], w[1] ? wordId(w[1]) : null, w[2]]) })));
X.metWords = () => { if (!M.whole) return []; const s = new Set(readable().flatMap(c => c.papers).flatMap(p => p.lines).flatMap(l => l.w.map(w => w[1]))); return [...s].filter(Boolean).map(k => M.words[k]); };

/* What to do next, for Path and Three steps: { t, about, go }, or null. A case already begun comes first, then the cases of the newest stage with one not begun. */
X.next = () => {
  const on = CASES.filter(k => stageOpen(k.stage)), last = k => Math.max(0, ...k.parts.map(c => got(c.n).d || 0)), k = on.filter(k => begun(k) && !solved(k)).sort((a, b) => last(b) - last(a))[0];
  if (k) {
    const c = current(k), r = got(c.n), st = stage(c), n = `${partOf(c)} of ${k.parts.length}`;
    return { t: `${k.t}${long(k) ? `: ${c.t}` : ''}`, about: r.w ? `${n}. Next: ${(st === 3 ? c.z : STEPS[st]).toLowerCase()}.` : `${n}. ${c.about}`, begun: true, ar: c.ar, go: `data-ms="open" data-n="${c.n}"` };
  }
  const fresh = on.filter(k => !begun(k)), s = Math.max(0, ...fresh.map(k => k.stage)), xs = fresh.filter(k => k.stage === s); if (!xs.length) return null;
  return { t: xs.length > 1 ? `${xs.length} cases to choose from` : xs[0].t, about: xs.length > 1 ? `Stage ${s}: ${xs.map(k => k.t).join(', ')}.` : xs[0].about, begun: false, ar: xs[0].ar, go: 'data-ms="cases"' };
};
/* For the month in Arabic (js/month.js): the cases solved between two times, and the chapters of a case not solved yet. */
X.solvedIn = (from, to) => CASES.flatMap(k => { const at = k.parts.map(c => got(c.n).d || 0).filter(d => d >= from && d < to); return !at.length ? [] : solved(k) && at.includes(Math.max(...k.parts.map(c => got(c.n).d))) ? [{ t: k.t, whole: true }] : [{ t: k.t, parts: at.length, of: k.parts.length }]; });
/* For the end of a checkpoint: how many cases this unit opens. */
X.opens = unit => { const s = STAGES.findIndex(x => x[0] === unit) + 1; return s ? CASES.filter(k => k.stage === s).length : 0; };

/* ---------- one chapter ---------- */
let run = null;
const start = n => { run = { n, g: {}, nudge: {}, tok: null, en: {}, tape: {}, at: {}, bad: [], said: null, order: null, sort: {}, built: [], tries: 0, proof: false, note: '' }; };
const seed = t => { let h = 2166136261; for (const c of t) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; };
const mixed = (list, salt, key = x => x) => list.slice().sort((a, b) => seed(salt + key(a)) - seed(salt + key(b)));
const gloss = k => M.words[k][1].replace(/^\((.*)\)$/, '$1'), left = c => c.find.filter(f => !(got(c.n).w || []).includes(f[0]));
const inUnsolved = (c, w) => w[1] && left(c).some(f => f[0] === w[1]);

const token = (c, l, id, i, still) => {
  const w = l.w[i], t = run.tok, on = t && t[0] === id && t[1] === i, q = c && inUnsolved(c, w), g = q && run.g[w[1]], under = AL.lines.under();
  const small = g ? `<small class="pen">${esc(g)}?</small>` : q ? (under ? '<small>?</small>' : '') : under && w[2] ? `<small>${esc(w[2])}</small>` : '';
  if (still || !w[1]) return `<span${w[2] ? ` data-en="${esc(w[2])}"` : ''}>${esc(shown(w[0], c ? tag(c) : 'fusha'))}</span>`;
  return `<span role="button" tabindex="0" class="tok${q ? ' q' : ''}${on ? ' on' : ''}" data-ms="tok" data-l="${id}" data-i="${i}">${esc(shown(w[0], c ? tag(c) : 'fusha'))}${small}</span>`;
};
const row = (c, p, i) => {
  const l = p.lines[i], id = `${p.id}.${i + 1}`, unsolved = c && l.w.some(w => inUnsolved(c, w)), pick = run.proof, lead = [l.s && `<b>${esc(l.s)}</b>`, l.n && `<span class="ar mnum">${esc(l.n)}</span>`, pic(l.i)].filter(Boolean).join('');
  const text = `<div class="stext ar${l.h ? ' mhead' : ''}" lang="ar">${l.w.map((_, k) => token(c, l, id, k, pick)).join(' ')}</div>`;
  if (pick) return `<button class="sline mline prove" data-ms="line" data-l="${id}"><span class="spk">${lead}</span>${text}</button>`;
  return `<div class="sline mline${run.at[p.id] === i ? ' here' : ''}"><div class="spk">${lead}</div>${text}<div class="sctl"><button class="play sm" data-a="say" data-t="${esc(l.ar.replace('←', '،'))}" aria-label="Play line ${i + 1}">${I('play')}</button>${unsolved ? '' : `<button class="btn sm${run.en[id] ? ' b' : ''}" data-ms="en" data-l="${id}" aria-pressed="${!!run.en[id]}">English</button>${l.ar.includes('←') ? '' : AL.lines.aloud(l.ar)}`}</div>${run.en[id] && !unsolved ? `<div class="sen">${esc(l.en)}<div class="tr">${esc(l.tr)}</div></div>` : ''}</div>`;
};
const paper = (c, p) => {
  const tape = p.kind === 'tape' && c && !got(c.n).d && !run.tape[p.id], unsolved = c && p.lines.some(l => l.w.some(w => inUnsolved(c, w))), at = run.at[p.id];
  return `<article class="card mpaper k-${p.kind}${unsolved ? ' run-off' : ''}"><div class="mtop"><span class="tag">${KIND[p.kind]}</span>${c ? `<h3>${esc(p.t)}</h3>` : ''}${p.about ? `<p class="mut">${esc(p.about)}</p>` : ''}</div>
    ${tape ? `<div class="mtape"><p>Listen before you read. How much can you catch?</p><div class="row"><button class="btn p" data-ms="play" data-p="${p.id}">${I('play')} ${at === undefined ? 'Play the first line' : at + 1 < p.lines.length ? `Next line (${at + 2} of ${p.lines.length})` : 'From the start'}</button><button class="btn" data-ms="tape" data-p="${p.id}">Show the words</button></div></div>` : p.lines.map((_, i) => row(c, p, i)).join('')}</article>`;
};

/* ---------- the panel for a word ---------- */
const lineAt = id => line(id) || M.extras.flatMap(x => x.lines.map((l, i) => [`${x.id}.${i + 1}`, l])).find(([k]) => k === id)[1];
const panel = c => {
  if (!run.tok) return ''; const l = lineAt(run.tok[0]), w = l.w[run.tok[1]], e = M.words[w[1]], word = w[0].replace(/[؟،.!:]/g, '');
  const head = `<div class="row mword"><span class="ar">${esc(word)}</span><span class="tr">${esc(w[3])}</span><button class="play sm" data-a="say" data-t="${esc(word)}" aria-label="Play">${I('play')}</button><button class="btn sm mx" data-ms="close" aria-label="Close">${I('x')}</button></div>`;
  if (c && inUnsolved(c, w)) {
    const f = c.find.find(x => x[0] === w[1]), help = run.nudge[w[1]] || 0, right = gloss(w[1]), all = left(c).map(x => gloss(x[0])).concat(c.decoys);
    const opts = help > 1 ? [right, mixed(all.filter(x => x !== right), w[1])[0]] : all;
    return `<div class="glossbar card mpanel run-off" role="region" aria-label="What does it mean?">${head}<p class="mask">What could it mean here?</p><div class="chips">${mixed(opts, c.t).map(g => `<button class="btn sm${run.g[w[1]] === g ? ' b' : ''}" data-ms="guess" data-w="${w[1]}" data-g="${esc(g)}" aria-pressed="${run.g[w[1]] === g}">${esc(g)}</button>`).join('')}</div>
      ${help ? `<p class="note">${esc(f[1])}</p>` : ''}<div class="row">${help < (caseOf(c).stage > 4 ? 1 : 2) ? `<button class="btn sm" data-ms="nudge" data-w="${w[1]}">${help ? 'Narrow it to two' : 'Where should I look?'}</button>` : ''}${run.g[w[1]] ? `<button class="btn sm" data-ms="unguess" data-w="${w[1]}">Rub it out</button>` : ''}</div></div>`;
  }
  const parts = w[4] ? [...w[4][0], [null], ...w[4][1]].map(p => p[0] ? `<li><span class="ar">${esc(p[0])}</span> ${esc(p[1])}</li>` : `<li><span class="ar">${esc(e[0])}</span> ${esc(e[1])}</li>`).join('') : '';
  const kinds = { v: 'verb', vp: 'verb', n: 'noun', adj: 'adjective', prep: 'preposition', pron: 'pronoun', q: 'question word', name: 'name', num: 'number', eg: 'Egyptian' };
  return `<div class="glossbar card mpanel" role="status">${head}<p class="mmean"><b>${esc(w[2])}</b> <span class="mut">${[kinds[e[3]] || 'small word', w[5] && w[5].replace(' · ', ', ')].filter(Boolean).join(' · ')}</span></p>
    ${parts ? `<ul class="mparts">${parts}</ul>` : E.norm(e[0]) !== E.norm(word) ? `<p>From <span class="ar">${esc(e[0])}</span>, ${esc(e[1])}</p>` : ''}${e[6] ? `<p class="mut">${esc(e[6])}</p>` : ''}${AL.lines.about(wordId(w[1]), l.ar)}</div>`;
};

/* ---------- the task of each step ---------- */
const mix = t => AL.parts.mix(t);
const quiz = (q, salt, after) => `<p class="mq"><b>${mix(q[0])}</b></p><div class="opts">${mixed(q.slice(1), salt + q[0]).map(o => `<button class="opt${run.said && o === q[1] ? ' right' : run.bad.includes(o) ? ' wrong' : ''}" data-ms="ans" data-o="${esc(o)}" ${run.said || run.bad.includes(o) ? 'disabled' : ''}>${mix(o)}</button>`).join('')}</div>${run.said ? after : run.bad.length ? '<p class="note" role="status">Not that one. Look at the lines again.</p>' : ''}`;
const go = (l = 'Next') => `<div class="row mgo"><button class="btn p" data-ms="next">${l}</button></div>`;
const short = id => { const l = line(id); return `<li><span class="ar" lang="ar">${esc(l.ar)}</span><span class="mut">${esc(l.en)}</span></li>`; };
const strips = c => { const z = c.puzzle, all = z.order ? z.order.map(x => [x]) : z.sort.flatMap(([, xs], g) => xs.map(x => [x, g])); return all.map(([x, g], i) => { const l = typeof x === 'string' ? line(x) : x; return { i, g, ar: l.ar, en: l.en }; }); };
const now = c => { const r = got(c.n), k = stage(c); return k === 1 ? drills(c).find(x => !(r.s || []).includes(x)) : k === 2 ? c.prove.findIndex((_, i) => !(r.p || []).includes(i)) : k === 4 ? c.reply.findIndex((_, i) => !(r.r || []).includes(i)) : null; };
const task = c => {
  const k = run.k, r = got(c.n);
  if (k === 0) {
    const n = c.find.length - left(c).length, need = Math.min(3, left(c).length), beats = c.beats.slice(0, Math.floor(n / 3));
    return `<h2>${STEPS[0]}</h2><p>${n ? '' : 'No dictionary this time. '}Tap an <span class="tok q">underlined word</span> and choose what it could mean. The pictures and the other papers help. Your guesses are confirmed ${need === 3 ? 'three at a time, once three of them are right' : need === 1 ? 'when the last one is right' : 'when the last two are right'}.</p>
      <div class="bar" role="img" aria-label="${n} of ${c.find.length} words worked out"><i style="width:${Math.round(100 * n / c.find.length)}%"></i></div><p class="mut mcount">${n} of ${c.find.length} words worked out${Object.keys(run.g).length ? `, ${Object.keys(run.g).length} ${Object.keys(run.g).length === 1 ? 'guess' : 'guesses'} waiting` : ''}</p>
      ${run.note ? `<p class="note gold" role="status">${esc(run.note)}</p>` : ''}${beats.length ? `<ul class="mbeats">${beats.map(b => `<li>${esc(b)}</li>`).join('')}</ul>` : ''}`;
  }
  if (k === 1) {
    const [i, j] = run.at1.split('.').map(Number), s = c.spot[i], main = j === undefined || Number.isNaN(j);
    return main ? `<h2>${esc(s.t)}</h2><p class="mut">${i ? 'You have just read these lines.' : `Every word worked out. Now look at how these lines are built.`}</p><ul class="mex">${s.ex.map(short).join('')}</ul>${quiz(s.q, c.n + 's' + i, `<p class="note gold" role="status">${mix(s.rule)}</p>${go('Try it')}`)}`
      : `<h2>${esc(s.t)}</h2><p class="mut">Try it: ${j + 1} of ${s.drills.length}</p>${quiz(s.drills[j], c.n + 'd' + i + j, go())}<details class="mrule"><summary>The rule again</summary><p>${mix(s.rule)}</p></details>`;
  }
  if (k === 2) {
    const q = c.prove[run.at1];
    if (run.proof) return `<h2>${esc(q[0])}</h2><p><b>${esc(q[1])}.</b> Now tap the line below that proves it.</p>${run.bad.length ? `<p class="note" role="status">That line doesn’t show it.${run.bad.length > 1 ? ` Try “${esc(paperOf(q[4]).t)}”.` : ''}</p>` : ''}`;
    return `<h2>${STEPS[2]}</h2><p class="mut">Question ${run.at1 + 1} of ${c.prove.length}</p>${run.said ? `<p class="mq"><b>${esc(q[0])}</b> ${esc(q[1])}.</p><ul class="mex">${short(q[4])}</ul>${go()}` : quiz(q.slice(0, 4), c.n + 'p', '')}`;
  }
  if (k === 3) {
    const z = c.puzzle, all = strips(c), hide = x => `<button class="btn sm${run.en['z' + x.i] ? ' b' : ''}" data-ms="en" data-l="z${x.i}" aria-pressed="${!!run.en['z' + x.i]}">English</button>`, en = x => run.en['z' + x.i] || run.said ? `<span class="mut">${esc(x.en)}</span>` : '';
    if (run.said) return `<h2>${esc(z.t)}</h2><p class="note gold" role="status">${esc(z.then)}</p>${z.order ? `<ol class="mex">${all.map(x => `<li><span class="ar" lang="ar">${esc(x.ar)}</span>${en(x)}</li>`).join('')}</ol>` : `<div class="grid g2">${z.sort.map(([g], n) => `<div class="msort"><h3>${esc(g)}</h3><ul class="mex">${all.filter(x => x.g === n).map(x => `<li><span class="ar" lang="ar">${esc(x.ar)}</span>${en(x)}</li>`).join('')}</ul></div>`).join('')}</div>`}${go()}`;
    const list = mixed(all, c.t, x => x.ar);
    if (z.order) return `<h2>${esc(z.t)}</h2><p>${esc(z.q)} Tap the lines in order.</p><ol class="mstrips">${list.map(x => { const at = run.built.indexOf(x.i); return `<li class="${at < 0 ? '' : 'in'}"><button class="mstrip" data-ms="put" data-i="${x.i}" aria-pressed="${at >= 0}"><b>${at < 0 ? '' : at + 1}</b><span class="ar" lang="ar">${esc(x.ar)}</span></button>${hide(x)}${en(x)}</li>`; }).join('')}</ol>${run.note ? `<p class="note" role="status">${esc(run.note)}</p>` : ''}<div class="row mgo"><button class="btn p" data-ms="check" ${run.built.length === all.length ? '' : 'disabled'}>Check the order</button></div>`;
    return `<h2>${esc(z.t)}</h2><p>${esc(z.q)}</p><ul class="mstrips">${list.map(x => `<li class="${run.sort[x.i] === undefined ? '' : 'in'}"><span class="ar" lang="ar">${esc(x.ar)}</span>${en(x)}<div class="row">${z.sort.map(([g], n) => `<button class="btn sm${run.sort[x.i] === n ? ' b' : ''}" data-ms="sort" data-i="${x.i}" data-g="${n}" aria-pressed="${run.sort[x.i] === n}">${esc(g)}</button>`).join('')}${hide(x)}</div></li>`).join('')}</ul>${run.note ? `<p class="note" role="status">${esc(run.note)}</p>` : ''}<div class="row mgo"><button class="btn p" data-ms="check" ${Object.keys(run.sort).length === all.length ? '' : 'disabled'}>Check</button></div>`;
  }
  const q = c.reply[run.at1], tiles = mixed(q.ar.split(' ').concat(q.extra).map((t, i) => ({ t, i })), c.t + run.at1, x => x.t + x.i);
  if (run.said) return `<h2>${STEPS[4]}</h2><p>${esc(q.q)}</p><div class="slot ar mslot">${esc(q.ar)}</div><p class="tr mcount">${esc(q.tr)}</p><div class="row mgo"><button class="play sm" data-a="say" data-t="${esc(q.ar)}" aria-label="Play">${I('play')}</button>${AL.lines.aloud(q.ar)}</div><p class="note gold" role="status">${esc(q.then)}</p>${go(run.at1 + 1 < c.reply.length ? 'Next' : long(caseOf(c)) ? 'Close the chapter' : pos(c) ? 'Close the case' : 'Close the file')}`;
  return `<h2>${STEPS[4]}</h2><p>${esc(q.q)}</p><div class="slot ar mslot">${esc(run.built.map(i => tiles.find(x => x.i === i).t).join(' '))}</div><div class="tiles">${tiles.map(x => `<button class="tile wtile" data-ms="tile" data-i="${x.i}" ${run.built.includes(x.i) ? 'disabled' : ''}>${esc(shown(x.t, tag(c)))}</button>`).join('')}</div>
    ${run.note ? `<p class="note" role="status">${esc(run.note)}</p>` : ''}<div class="row mgo"><button class="btn" data-ms="untile" ${run.built.length ? '' : 'disabled'}>${I('back')} Undo</button>${run.tries > 1 ? '<button class="btn" data-ms="first">Place the first word</button>' : ''}<button class="btn p" data-ms="check" ${run.built.length ? '' : 'disabled'}>Check</button></div>`;
};
const guessed = c => c.hunch && c.hunch.q[got(c.n).g + 1];
/* The end of a chapter: what is known now, what earlier questions came to, and the one it leaves open. */
const ending = c => {
  const k = caseOf(c), settled = k.parts.filter(x => x.hunch && x.hunch.by === c.n && pos(x) < pos(c)), h = c.hunch, g = got(c.n).g, next = k.parts[pos(c) + 1], others = next ? [] : CASES.filter(x => stageOpen(x.stage) && !solved(x));
  return `<div class="card peach"><p class="over">${!next ? 'Case solved' : run.fresh ? `${long(k) ? 'Chapter' : 'File'} closed` : 'What you know so far'}</p><p class="mlog">${esc(c.log)}</p></div>
    ${settled.length ? `<div class="card"><h2>${settled.length === 1 ? 'A question settled' : 'Questions settled'}</h2><ul class="mset">${settled.map(x => `<li><b>${esc(x.hunch.q[0])}</b> ${guessed(x) ? `<span class="mut">${got(x.n).g === 0 ? 'You guessed it' : 'You guessed'}: ${esc(guessed(x))}.</span> ` : ''}${esc(x.hunch.truth)}</li>`).join('')}</ul></div>` : ''}
    ${h ? `<div class="card yel"><h2>${esc(h.q[0])}</h2><p>${g === undefined ? 'Nobody knows yet, so there is no wrong answer. What do you think?' : `You think: <b>${esc(guessed(c))}</b>. ${got(h.by).d ? esc(h.truth) : long(k) ? 'A later chapter will tell.' : 'Part 2 will tell.'}`}</p>${g === undefined ? `<div class="chips">${mixed([0, 1, 2], c.t).map(i => `<button class="btn" data-ms="hunch" data-i="${i}">${esc(h.q[i + 1])}</button>`).join('')}</div>` : ''}</div>` : ''}
    <div class="card learnbar"><div>${next ? `<b>Next: ${esc(next.t)}</b><span class="mut">${esc(c.next)}</span>` : `<b>That was the last paper.</b><span class="mut">Its words keep coming back in your reviews.${others.length ? ` ${others.length} more ${others.length === 1 ? 'case is' : 'cases are'} open.` : ''}</span>`}</div><div class="row">${next ? `<button class="btn p" data-ms="open" data-n="${next.n}">${long(k) ? 'Next chapter' : 'Part 2'}</button>` : `<button class="btn p" data-ms="home">${others.length ? 'Choose another case' : 'All cases'}</button>`}${AL.steps.back()}</div></div>`;
};
const chapterPage = () => {
  const c = chapter(run.n), kase = caseOf(c), k = run.k = run.said ? run.k : stage(c), done = k === 5, steps = stepsOf(c), step = steps.indexOf(k); if (!run.said) run.at1 = now(c);
  /* From stage 5 the proof can be in the first part too, so its papers are there to search. */
  const papers = run.proof && kase.stage > 4 ? kase.parts.slice(0, pos(c) + 1).flatMap(x => x.papers) : c.papers;
  return `<header class="phead"><div class="ptop"><button class="crumb" data-ms="${long(kase) ? 'case' : 'home'}" data-c="${kase.id}">${long(kase) ? NAME : 'Mysteries'}</button></div><div class="chead"><div><p class="over">${long(kase) ? '' : `${esc(kase.t)} · `}${partOf(c)} of ${kase.parts.length}${c.n === EGY ? ' <span class="tag-egy">Egyptian</span>' : ''}</p><h1>${esc(c.t)}</h1></div><span class="ar">${esc(c.ar)}</span></div><p class="lead">${esc(c.about)}</p></header>
  ${done ? `<div class="mend">${ending(c)}</div>` : `<div class="msteps" style="grid-template-columns:repeat(${steps.length},1fr)" role="img" aria-label="Step ${step + 1} of ${steps.length}: ${STEPS[k]}">${steps.map((_, i) => `<i class="${i < step ? 'did' : i === step ? 'on' : ''}"></i>`).join('')}</div><section class="card mtask${run.proof ? ' stick' : ''} run-off">${task(c)}</section>`}
  <div class="sec"><div class="chead"><h2>The papers</h2>${run.proof ? '' : `<div class="row">${AL.lines.underBtn()}</div>`}</div>${run.proof || c.n === EGY ? '' : `<div class="ctls">${AL.parts.vowBar()}</div>`}<div class="mpapers">${papers.map(p => paper(c, p)).join('')}</div></div>${run.proof ? '' : panel(c)}`;
};
const extraPage = () => {
  const x = M.extras.find(y => y.id === run.x), q = x.q;
  return `<header class="phead"><div class="ptop"><button class="crumb" data-ms="case" data-c="map">${NAME}</button></div><h1>${esc(x.t)}</h1><p class="lead">An extra paper, using words you have already worked out.</p></header>
  <div class="ctls">${AL.lines.underBtn()}</div><div class="mpapers one">${paper(null, x)}</div>
  <section class="card mtask run-off">${quiz(q, x.id, `<p class="note gold" role="status">${mix(q[1])}. That’s the one.</p><div class="row mgo"><button class="btn p" data-ms="case" data-c="map">Back to the mystery</button>${AL.steps.back()}</div>`)}</section>${panel(null)}`;
};

/* ---------- one case ---------- */
const casePage = () => {
  const k = CASES.find(x => x.id === run.c), done = k.parts.filter(c => got(c.n).d), cur = current(k), papers = k.parts.reduce((n, c) => n + c.papers.length, 0), more = (k.extras || []).filter(x => got(x.after).d);
  const chap = c => { const r = got(c.n), can = open(c.n), s = stepsOf(c); return `<li><button class="card mchap${r.d ? ' did' : can ? ' cur' : ''}" data-ms="open" data-n="${c.n}" ${can ? '' : 'disabled'}>${pic(c.i)}<span><small>${partOf(c)}${c.n === EGY ? ' · Egyptian' : ''}</small><b>${can ? esc(c.t) : 'Not found yet'}</b><small class="mut">${r.d ? 'Closed. Read it again' : !can ? '' : r.w ? `Step ${s.indexOf(stage(c)) + 1} of ${s.length}` : `${c.find.length} words to work out`}</small></span>${can ? `<span class="ar">${esc(c.ar)}</span>` : ''}</button></li>`; };
  return `<header class="phead"><div class="ptop"><button class="crumb" data-ms="home">Mysteries</button></div><div class="chead"><div><p class="over">Stage ${k.stage}</p><h1>${esc(k.t)}</h1></div><span class="ar">${esc(k.ar)}</span></div><p class="lead">${esc(k.about)}</p></header>
  ${cur ? `<div class="card peach learnbar"><div><b>${esc(cur.t)}</b><span class="mut">${esc(cur.about)}</span></div><button class="btn p" data-ms="open" data-n="${cur.n}">${begun(k) ? 'Carry on' : 'Open the box'}</button></div>` : `<div class="card sage"><h3>Case solved</h3><p>Every paper is still here to read again, and its words keep coming back in your reviews.</p></div>`}
  ${done.length ? `<div class="sec"><h2>The story so far</h2><div class="card"><ol class="mstory">${done.map(c => `<li>${esc(c.log)}${guessed(c) && !got(c.hunch.by).d ? `<small class="mut">Still open: ${esc(c.hunch.q[0])} You think: ${esc(guessed(c).toLowerCase())}.</small>` : ''}</li>`).join('')}</ol></div></div>` : ''}
  <div class="sec"><h2>${long(k) ? 'Chapters' : 'Parts'}</h2><ol class="mchaps">${k.parts.map(chap).join('')}</ol></div>
  ${more.length ? `<div class="sec"><h2>Extra papers</h2><p class="lead">Short ones that turned up along the way. No new words to work out.</p><div class="card">${AL.parts.wlist(more.map(x => `<li class="wr"><div class="w-en"><b>${esc(x.t)}</b><small>${KIND[x.kind]}, ${x.lines.length} lines${extra(x.id) ? ' · read' : ''}</small></div><button class="btn sm${extra(x.id) ? '' : ' p'}" data-ms="extra" data-x="${x.id}">${extra(x.id) ? 'Read again' : 'Read'}</button></li>`))}</div></div>` : ''}
  <p class="mut">${papers} papers, ${k.parts.reduce((n, c) => n + c.find.length, 0)} words to work out.${long(k) ? ' Chapter 11 is in Egyptian; the rest is Standard Arabic.' : ''}</p>`;
};

/* ---------- the front page: every stage, the newest open one first ---------- */
const caseCard = k => {
  const c = current(k), on = begun(k);
  return `<li><button class="card mcase${!c ? ' did' : on ? ' cur' : ''}" data-ms="${!c || long(k) ? 'case' : 'open'}" data-c="${k.id}"${c ? ` data-n="${c.n}"` : ''}><span class="mcasetop">${pic(k.i)}<span class="ar">${esc(k.ar)}</span></span><b>${esc(k.t)}</b><span class="mut">${esc(k.about)}</span><small>${!c ? '✓ Solved. Read it again' : on ? `Carry on: ${partOf(c).toLowerCase()} of ${k.parts.length}` : long(k) ? `${k.parts.length} chapters, the long one` : `${k.parts.length} parts`}</small></button></li>`;
};
const home = () => {
  const all = STAGES.map((_, i) => i + 1), on = all.filter(stageOpen), shut = all.filter(s => !stageOpen(s)), of = s => CASES.filter(k => k.stage === s), newest = Math.max(0, ...on);
  const block = s => {
    const xs = of(s), left = xs.filter(k => !solved(k)).length, [, t, about] = STAGES[s - 1], body = `<ol class="mcases">${xs.map(caseCard).join('')}</ol>`;
    return s === newest || xs.some(k => begun(k) && !solved(k)) ? `<section class="sec mstage"><p class="over">Stage ${s}</p><h2>${esc(t)}</h2><p class="lead">${esc(about)}</p>${body}</section>`
      : `<details class="card fold mstage"><summary><b>Stage ${s}: ${esc(t)}</b><span class="mut">${left ? `${left} of ${xs.length} to solve` : 'All solved'}</span></summary>${body}</details>`;
  };
  return `${AL.parts.libHead('mystery', 'Every case is a bundle of papers in Arabic. Work out what they say, then prove what happened. Each stage has three, and you can take them in any order.')}
  ${on.length ? `<p class="mut">${CASES.filter(solved).length} of ${CASES.length} cases solved</p>${on.slice().reverse().map(block).join('')}` : `<div class="card yel"><h3>The first three open after Unit 5</h3><p>By then you can read every letter and vowel mark, which is all they need. Until then, warm up on words you already know.</p><a class="btn p" href="#labels">Words you already know</a></div>`}
  ${shut.length ? `<div class="sec"><h2>Sealed for now</h2><p class="lead">Each stage is harder than the last. Only passing its unit opens it.</p><div class="card"><ul class="wlist sided">${shut.map(s => `<li class="wr"><div class="w-en"><b>Stage ${s}: ${esc(STAGES[s - 1][1])}</b><small>${of(s).length} cases</small></div><span class="tag-unit">Unit ${esc(unitN(s))}</span></li>`).join('')}</ul></div></div>` : ''}
  <details class="card fold about"><summary><b>About these stories</b></summary><p>Everyone and everything in them is made up. The words you work out come back in your ordinary reviews.</p><p><b>The Arabic has not been checked by a teacher yet.</b></p><p class="mut">The missing mapmaker comes from Athar, Mohid’s own app. The others were written for Arabic lab. Pictures: Lucide (ISC licence).</p></details>`;
};
X.page = () => !run ? home() : run.x ? extraPage() : run.c ? casePage() : chapterPage();

/* ---------- what happens on a tap ---------- */
const confirm = c => {
  const need = Math.min(3, left(c).length), right = left(c).map(f => f[0]).filter(k => run.g[k] === gloss(k)), made = Object.keys(run.g).length;
  if (right.length < need) { run.note = made >= need ? 'Not all of your guesses fit yet. Check them against the papers and change the one you trust least.' : ''; return; }
  right.forEach(k => {
    const id = wordId(k), lvl = (E.rec(id) || {}).lvl || 0; mark(c.n, 'w', k); delete run.g[k];
    if (id && E.item(id)) E.grade(id, true, { how: 'pick', helped: (run.nudge[k] || 0) > 1 || lvl >= 2 }); E.skill('vocab', true);
  });
  run.tok = null; E.award(3 * right.length, `${caseOf(c).t}: ${right.length} words worked out`);
  run.note = left(c).length ? `${right.length === 3 ? 'Those three fit' : 'Those fit'}: ${right.map(k => `${M.words[k][0]} ${gloss(k)}`).join(', ')}.` : '';
  if (!left(c).length) { E.stepDone('read'); window.scrollTo(0, 0); }
};
const right = c => {   /* a question of this step answered: record it and wait for Next */
  const k = run.k; run.said = true; run.note = '';
  if (k === 1) mark(c.n, 's', run.at1); else if (k === 2) mark(c.n, 'p', run.at1); else if (k === 3) { rec(c.n).z = 1; E.award(10, `${caseOf(c).t}: ${c.puzzle.t}`); } else if (k === 4) mark(c.n, 'r', run.at1);
  if (stage(c) === 5 && !got(c.n).d) { rec(c.n).d = Date.now(); run.fresh = true; E.stepDone('read'); E.award(20, `${caseOf(c).t}: ${partOf(c).toLowerCase()}`); E.checkBadges(); }
};
document.addEventListener('click', async e => {
  const b = e.target.closest('[data-ms]'); if (!b || b.disabled) return; const a = b.dataset.ms, c = run && run.n && chapter(run.n); let to = null;
  if (a === 'open' || a === 'extra') {
    if (a === 'open') { if (!chapter(b.dataset.n) || !open(b.dataset.n)) return; start(b.dataset.n); } else { start(0); run.x = b.dataset.x; }
    window.scrollTo(0, 0); if (location.hash !== '#mystery') { X.coming = true; location.hash = 'mystery'; return; } to = 'h1';
  }
  else if (a === 'case') { start(0); run.c = b.dataset.c; window.scrollTo(0, 0); to = 'h1'; }
  else if (a === 'home' || a === 'cases') { run = null; window.scrollTo(0, 0); if (location.hash !== '#mystery') { location.hash = 'mystery'; return; } to = 'h1'; }
  else if (a === 'tok') { run.tok = [b.dataset.l, +b.dataset.i]; to = `[data-ms=tok][data-l="${b.dataset.l}"][data-i="${b.dataset.i}"]`; E.say(lineAt(run.tok[0]).w[run.tok[1]][0].replace(/[؟،.!:]/g, '')); }
  else if (a === 'close') { to = run.tok && `[data-ms=tok][data-l="${run.tok[0]}"][data-i="${run.tok[1]}"]`; run.tok = null; }
  else if (a === 'guess') {
    const { w, g } = b.dataset; for (const k in run.g) if (run.g[k] === g) delete run.g[k];
    run.g[w] = g; to = `[data-ms=guess][data-g="${g}"]`; confirm(c);
  }
  else if (a === 'unguess') { delete run.g[b.dataset.w]; run.note = ''; to = '.mpanel .chips .btn'; }
  else if (a === 'nudge') { run.nudge[b.dataset.w] = (run.nudge[b.dataset.w] || 0) + 1; to = '[data-ms=nudge],.mpanel .chips .btn'; }
  else if (a === 'en') { run.en[b.dataset.l] = !run.en[b.dataset.l]; to = `[data-ms=en][data-l="${b.dataset.l}"]`; }
  else if (a === 'tape') { run.tape[b.dataset.p] = true; delete run.at[b.dataset.p]; }
  else if (a === 'play') { const p = c.papers.find(x => x.id === b.dataset.p), at = run.at[p.id]; run.at[p.id] = at === undefined || at + 1 >= p.lines.length ? 0 : at + 1; to = `[data-ms=play][data-p="${p.id}"]`; E.initTTS(); E.say(p.lines[run.at[p.id]].ar).then(ok => { if (!ok) AL.toast(AL.noVoice()); }); }
  else if (a === 'ans') {
    const q = run.x ? M.extras.find(x => x.id === run.x).q : run.k === 1 ? (([i, j]) => j === undefined ? c.spot[i].q : c.spot[i].drills[j])(run.at1.split('.')) : c.prove[run.at1], ok = b.dataset.o === q[1];
    if (!run.bad.length || !ok) E.skill('reading', ok && !run.bad.length);
    if (!ok) run.bad.push(b.dataset.o);
    else if (run.x) { run.said = true; if (!extra(run.x)) { store().x[run.x] = Date.now(); E.award(10, `${NAME}: extra paper`); } E.stepDone('read'); }
    else if (run.k === 2) { run.proof = true; run.bad = []; run.tok = null; run.tape = Object.fromEntries(caseOf(c).parts.flatMap(x => x.papers).map(p => [p.id, true])); }
    else right(c);
    to = ok ? '[data-ms=next],.mtask [data-ms=home],[data-ms=line]' : '.opt:not(:disabled)';
  }
  else if (a === 'line') { if (b.dataset.l === c.prove[run.at1][4]) { run.proof = false; run.bad = []; right(c); window.scrollTo(0, 0); to = '[data-ms=next]'; } else run.bad.push(b.dataset.l); }
  else if (a === 'next') { Object.assign(run, { said: null, bad: [], built: [], sort: {}, note: '', tries: 0, tok: null }); for (const k in run.en) if (k[0] === 'z') delete run.en[k]; window.scrollTo(0, 0); to = '.mtask button:not(:disabled),.mend button'; }
  else if (a === 'put') { const i = +b.dataset.i; run.note = ''; if (run.built.includes(i)) run.built = run.built.slice(0, run.built.indexOf(i)); else run.built.push(i); to = `[data-ms=put][data-i="${i}"]`; }
  else if (a === 'sort') { run.note = ''; run.sort[b.dataset.i] = +b.dataset.g; to = `[data-ms=sort][data-i="${b.dataset.i}"][data-g="${b.dataset.g}"]`; }
  else if (a === 'tile') { run.note = ''; run.built.push(+b.dataset.i); to = '.tile:not(:disabled)'; }
  else if (a === 'untile') { run.built.pop(); to = '[data-ms=untile]:not(:disabled),.tile'; }
  else if (a === 'first') { run.built = [0]; run.note = ''; to = '.tile:not(:disabled)'; }
  else if (a === 'hunch') { if (got(c.n).g === undefined) rec(c.n).g = +b.dataset.i; to = '.mend [data-ms=open]'; }
  else if (a === 'check') {
    if (run.k === 3 && c.puzzle.order) { let n = 0; while (n < run.built.length && run.built[n] === n) n++; if (n === run.built.length) right(c); else { run.built = run.built.slice(0, n); run.note = n ? `The first ${n === 1 ? 'line is' : n + ' lines are'} right. What comes after ${n === 1 ? 'it' : 'them'}?` : 'The first line isn’t right yet. Where does it all begin?'; } }
    else if (run.k === 3) { const off = strips(c).filter(x => run.sort[x.i] !== x.g); if (!off.length) right(c); else { off.forEach(x => delete run.sort[x.i]); run.note = `${off.length} ${off.length === 1 ? 'was' : 'were'} in the wrong place. Look at ${off.length === 1 ? 'it' : 'them'} again.`; } }
    else { const q = c.reply[run.at1], n = q.ar.split(' '), all = n.concat(q.extra), ok = run.built.map(i => all[i]).join(' ') === q.ar; if (!run.tries) E.skill('writing', ok); if (ok) { right(c); E.say(q.ar); } else { run.tries++; let k = 0; while (all[run.built[k]] === n[k] && k < n.length) k++; run.note = k ? `Right as far as ${n.slice(0, k).join(' ')}.` : 'It starts with a different word.'; } }
    to = '[data-ms=next],[data-ms=first],[data-ms=check]:not(:disabled)';
  }
  E.save(); AL.render();
  const el = to && document.querySelector(to); if (el) { if (to === 'h1') el.tabIndex = -1; el.focus({ preventScroll: true }); }
});
document.addEventListener('keydown', e => { const b = (e.key === 'Enter' || e.key === ' ') && e.target.closest && e.target.closest('span[data-ms=tok]'); if (b) { e.preventDefault(); b.click(); } else if (e.key === 'Escape' && run && run.tok && location.hash === '#mystery') { run.tok = null; AL.render(); } });
window.addEventListener('hashchange', () => { if (X.coming) { X.coming = false; return; } run = null; }, true);
})(window.AL = window.AL || {});
