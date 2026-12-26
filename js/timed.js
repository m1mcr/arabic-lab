/* Arabic lab: Timed rereading (#timed). Read a text against the clock, then answer five questions with the text hidden. The speed counts only
   when at least PASS answers are right. The details of a text (D.TIMED) change every time, so remembering the last reading doesn't help.
   Progress is timed[text], a list of [when, words a minute, right answers, questions, 'read' or 'skim']. */
(function (AL) {
const D = AL.D, E = AL.E, esc = E.esc, I = AL.L.I, X = AL.timed = {};
const ASK = 5, PASS = X.PASS = 4, HURRY = 0.6, BEATS = ['Read it slowly', 'Read it against the clock', 'Answer without the text'];
const text = id => D.TIMED.find(x => x.id === id), open = x => E.passed(x.req);
const log = id => (E.S().timed || {})[id] || [];
const counts = r => r[2] >= PASS;
const words = s => s.split(/\s+/).filter(w => E.norm(w)).length;
/* A text with its gaps filled: pick[gap] is which of the three choices. */
const fill = X.fill = (x, pick) => x.lines.map(l => ['ar', 'tr', 'en'].map((k, i) => l[i].replace(/\{(\w+)\}/g, (_, g) => x.gaps[g].v[pick[g]][k])));
const deal = x => Object.fromEntries(Object.keys(x.gaps).map(g => [g, Math.floor(Math.random() * 3)]));
/* Every counted speed between two times, oldest first: { id, t, wpm, right, of, mode }. For the month's recap too. */
X.counted = (from = 0, to = Infinity) => Object.keys(E.S().timed || {}).flatMap(id => log(id).filter(r => counts(r) && r[0] >= from && r[0] <= to).map(([t, wpm, right, of, mode]) => ({ id, t, wpm, right, of, mode }))).sort((a, b) => a.t - b.t);
const best = id => Math.max(0, ...log(id).filter(r => counts(r) && r[4] === 'read').map(r => r[1]));

let run = null, clock = 0;
const stop = () => { clearInterval(clock); clock = 0; };
const begin = id => { const x = text(id), pick = deal(x); run = { id, at: 'look', pick, lines: fill(x, pick), mode: 'read' }; };

/* ---------- pages ---------- */
/* A link on the Stories page, which is drawn without the texts: FIRST is the unit that opens the first of them (a check covers this). */
const FIRST = X.first = 'u8';
X.card = () => { const all = X.counted(); return E.passed(FIRST) ? `<a class="card trlink" href="#timed"><div><b>Timed rereading</b><span class="mut">${all.length ? `Last speed that counted: ${all[all.length - 1].wpm} words a minute` : 'Read against the clock, then prove you understood it'}</span></div><span class="ar" aria-hidden="true">أَسْرَع</span></a>` : ''; };
const bars = list => { const top = Math.max(...list.map(r => r.wpm)); return `<div class="trbars" role="img" aria-label="Words a minute, oldest first: ${list.map(r => r.wpm).join(', ')}">${list.map(r => `<span><b>${r.wpm}</b><i style="height:${Math.max(6, Math.round(90 * r.wpm / top))}px"${r.mode === 'skim' ? ' class="skim"' : ''}></i></span>`).join('')}</div>`; };
const home = () => {
  const list = X.counted(), ready = D.TIMED.filter(open), shut = D.TIMED.filter(x => !open(x)), reads = list.filter(r => r.mode === 'read');
  const row = x => { const b = best(x.id), n = log(x.id).length; return `<li class="wr"><div class="w-en"><b>${esc(x.t)}</b><small>${b ? `best ${b} words a minute` : n ? 'no speed has counted yet' : `about ${words(fill(x, deal(x)).map(l => l[0]).join(' '))} words`}</small></div><div class="w-ar"><span class="ar">${esc(x.ar)}</span></div><button class="btn sm${n ? '' : ' p'}" data-tm="open" data-s="${x.id}">${n ? 'Read again' : 'Start'}</button></li>`; };
  return `${AL.parts.pageHead('<a class="crumb" href="#stories">Stories</a>', null, 'timed', 'Timed rereading', 'Read the same text several times and watch your speed climb. A speed counts only if you can answer the questions afterwards.')}
  ${list.length ? `<div class="card"><h2>Your reading speed</h2><p><b class="num">${(reads.length ? reads : list).slice(-1)[0].wpm}</b> words a minute last time${reads.length > 1 ? `, and ${reads[0].wpm} the first time` : ''}.</p>${list.length > 1 ? bars(list.slice(-12)) : ''}${list.slice(-12).some(r => r.mode === 'skim') ? '<p class="mut"><i class="trkey"></i> Skimmed on purpose</p>' : ''}<p class="mut">Harder texts are slower, so compare a text with itself.</p></div>` : ''}
  ${ready.length ? `<div class="sec"><h2>Pick a text</h2><div class="card">${AL.parts.wlist(ready.map(row), 'long')}</div></div>` : `<div class="card"><h3>The first text opens after Unit ${esc(E.unit(D.TIMED[0].req).n)}</h3><p>Until then, Stories has shorter texts to read.</p><a class="btn" href="#stories">Go to Stories</a></div>`}
  ${shut.length && ready.length ? `<p class="mut">${shut.length} more ${shut.length === 1 ? 'text opens' : 'texts open'} as you pass units.</p>` : ''}
  <details class="card fold"><summary><b>How it stays honest</b></summary><p>Each text has details that change every time you open it, such as a name, a time or a colour. The five questions ask about those details, with the text hidden. So you can’t pass from memory of the last reading, and a speed with fewer than ${PASS} right answers isn’t counted.</p><p>Once a speed counts, you can also skim: the text disappears early, and the same kind of questions show how much you caught.</p><p class="mut">The Arabic has not been checked by a teacher yet.</p></details>`;
};
const head = x => `<header class="phead"><div class="ptop"><button class="crumb" data-tm="stop">Timed rereading</button></div><div class="chead"><h1>${esc(x.t)}</h1><span class="ar">${esc(x.ar)}</span></div></header>`;
const steps = n => `<ol class="rsteps">${BEATS.map((b, i) => `<li class="${i < n ? 'did' : i === n ? 'on' : ''}">${i < n ? '✓ ' : ''}${b}</li>`).join('')}</ol>`;
const show = ar => esc(E.vow(ar, { tag: 'fusha' }));
const LOOK = () => { const r = run, b = best(r.id); return `<div class="card"><h2>First, make sure you understand it</h2><p>Take your time. Point at a word for its meaning. When you start the clock, some details will change.</p>
    <div class="row pxbtns"><button class="btn p" data-tm="go">Start the clock</button>${b ? `<button class="btn" data-tm="skim">Skim it in ${Math.round(limit(r))} seconds</button>` : ''}</div></div>
  <div class="card">${AL.parts.wlist(r.lines.map(l => AL.parts.wrow({ ar: l[0], arHtml: show(l[0]), tr: l[1], en: l[2] })), 'long')}</div>`; };
/* Skimming: the time it would take at the best speed so far, cut to HURRY of that. */
const limit = r => Math.max(5, 60 * words(r.lines.map(l => l[0]).join(' ')) / best(r.id) * HURRY);
const READ = () => `<div class="card trtext run-off">${run.mode === 'skim' ? '<div class="bar trleft" aria-hidden="true"><i style="width:100%"></i></div>' : ''}<p class="ar" lang="ar">${run.lines.map(l => show(l[0])).join(' ')}</p><button class="btn p" data-tm="done">I’ve finished</button></div>`;
const QUIZ = () => { const x = text(run.id), all = run.ask.every(q => run.ans[q.g] !== undefined); return `<div class="card"><h2>What did it say this time?</h2>${run.ask.map((q, i) => `<div class="sq"><p style="margin:0 0 8px"><b>${i + 1}. ${esc(x.gaps[q.g].q)}</b></p><div class="chips">${q.o.map(o => `<button class="btn sm${run.ans[q.g] === o ? ' b' : ''}" data-tm="pick" data-g="${q.g}" data-o="${o}" aria-pressed="${run.ans[q.g] === o}">${esc(x.gaps[q.g].v[o].say)}</button>`).join('')}</div></div>`).join('')}
    <button class="btn p" data-tm="check" style="margin-top:12px"${all ? '' : ' disabled'}>Check my answers</button></div>`; };
const END = () => {
  const r = run, x = text(r.id), ok = r.right >= PASS, was = r.was, wrong = r.ask.filter(q => r.ans[q.g] !== r.pick[q.g]);
  const say = !ok ? `That was ${r.wpm} words a minute, but the speed doesn’t count with ${r.right} right. Read a little slower next time.`
    : r.mode === 'skim' ? `You skimmed at ${r.wpm} words a minute and still caught ${r.right} of ${ASK} details, so skimming worked here.`
    : was ? r.wpm > was ? `Your best on this text was ${was}. This is ${r.wpm - was} faster.` : `Your best on this text is still ${was}.` : 'This is your first speed for this text. Read it again and see how much quicker it gets.';
  return `<div class="card pxend ${ok ? 'sage' : 'peach'}">${ok ? `<b class="num">${r.wpm}</b><p>words a minute, with ${r.right} of ${ASK} right</p>` : `<b class="num">${r.right} of ${ASK}</b><p>right, and you need ${PASS}</p>`}<p>${say}</p>
    <div class="row"><button class="btn p" data-tm="go">Read it again</button>${best(r.id) ? `<button class="btn" data-tm="skim">Skim it</button>` : ''}<button class="btn" data-tm="stop">Another text</button>${AL.steps.back()}</div></div>
  ${wrong.length ? `<div class="card"><h3>What you missed</h3>${AL.parts.wlist(wrong.map(q => { const i = x.lines.findIndex(l => l[0].includes(`{${q.g}}`)), l = r.lines[i]; return AL.parts.wrow({ ar: l[0], arHtml: show(l[0]), en: x.gaps[q.g].v[r.pick[q.g]].say, note: `${esc(x.gaps[q.g].q)} You chose “${esc(x.gaps[q.g].v[r.ans[q.g]].say)}”.` }); }), 'long')}</div>` : ''}`;
};
X.page = () => {
  if (!run) return home();
  const at = run.at; return `${head(text(run.id))}<div class="px">${steps({ look: 0, read: 1, quiz: 2, end: 3 }[at])}${{ look: LOOK, read: READ, quiz: QUIZ, end: END }[at]()}</div>`;
};

/* ---------- playing ---------- */
const go = mode => {
  const x = text(run.id), secs = mode === 'skim' ? limit(run) : 0, pick = deal(x);
  Object.assign(run, { at: 'read', mode, pick, lines: fill(x, pick), ans: {}, was: best(run.id), secs });
  run.ask = E.pick(Object.keys(x.gaps), ASK).map(g => ({ g, o: E.shuffle([0, 1, 2]) })); E.quiet(); stop();
  AL.render(); window.scrollTo(0, 0); run.from = performance.now();
  if (mode === 'skim') clock = setInterval(() => { const left = 1 - (performance.now() - run.from) / 1000 / secs, b = document.querySelector('.trleft i'); if (b) b.style.width = Math.max(0, 100 * left) + '%'; if (left <= 0) { finish(); AL.render(); } }, 200);
};
const finish = () => { stop(); run.took = (performance.now() - run.from) / 1000; run.at = 'quiz'; run.wpm = Math.max(1, Math.round(60 * words(run.lines.map(l => l[0]).join(' ')) / Math.max(1, run.took))); };
const check = () => {
  const r = run; r.right = r.ask.filter(q => r.ans[q.g] === r.pick[q.g]).length; r.at = 'end';
  r.ask.forEach(q => { const ok = r.ans[q.g] === r.pick[q.g]; E.skill('reading', ok); E.studied(); });
  E.timedDone(r.id, [Date.now(), r.wpm, r.right, ASK, r.mode]);
  if (r.right >= PASS) { E.stepDone('read'); E.award(r.wpm > r.was ? 10 : 5, 'Timed reading: ' + text(r.id).t); E.checkBadges(); }
  E.save();
};
document.addEventListener('click', e => {
  const b = e.target.closest('[data-tm]'); if (!b) return; const a = b.dataset.tm;
  if (a === 'open') { begin(b.dataset.s); window.scrollTo(0, 0); }
  else if (a === 'stop') { stop(); run = null; }
  else if (a === 'go') return go('read');
  else if (a === 'skim') return go('skim');
  else if (a === 'done') { finish(); window.scrollTo(0, 0); }
  else if (a === 'pick') run.ans[b.dataset.g] = +b.dataset.o;
  else if (a === 'check') { check(); window.scrollTo(0, 0); }
  AL.render();
  const to = document.querySelector(a === 'pick' ? `[data-tm=pick][data-g="${b.dataset.g}"][data-o="${b.dataset.o}"]` : { open: '[data-tm=go]', done: '[data-tm=pick]', check: '.pxend .btn' }[a] || 'none'); if (to) to.focus({ preventScroll: true });
});
/* A reading interrupted by leaving the app says nothing about speed, so it starts again. */
document.addEventListener('visibilitychange', () => { if (document.hidden && run && run.at === 'read') { stop(); run.at = 'look'; AL.render(); AL.toast('The clock stopped because you left. Start again when you’re ready.'); } });
window.addEventListener('hashchange', () => { stop(); run = null; }, true);
})(window.AL = window.AL || {});
