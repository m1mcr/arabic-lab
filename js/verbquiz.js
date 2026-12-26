/* Arabic lab: the quiz on the Verb table page (#verbs). Ten questions made from the table (D.CONJS): pick the form for “we wrote”, or say who a form is about.
   app.js shows bar() above the table, and page() instead of it while a round is on. */
(function (AL) {
const D = AL.D, E = AL.E, esc = E.esc, I = AL.L.I, X = AL.verbq = {}, S = () => E.S();
const ROUND = 10, COL = { past: 2, now: 4, egy: 6 }, TENSE = { past: 'Past', now: 'Present', both: 'Past and present', egy: 'Egyptian present' };
let tense = 'past', only = 'first', run = null;
/* One form: which verb, which tense, which person. key is its place in the saved progress. */
const forms = () => D.CONJS.filter((c, i) => only === 'all' || (only === 'first' ? !c.more : only === String(i))).flatMap(c => (tense === 'both' ? ['past', 'now'] : [tense]).flatMap(t =>
  c.rows.map((r, i) => ({ c, t, i, r, ar: r[COL[t]], tr: r[COL[t] + 1], key: `${c.en.replace('to ', '')}:${t}:${i}` })))).filter(f => f.ar);
const seen = f => (S().conj || {})[f.key], known = f => !!(seen(f) || {}).k;
const english = f => AL.verbEn(f.r[1], f.c.en, f.t === 'past');
const same = (f, i) => ({ ...f, i, r: f.c.rows[i], ar: f.c.rows[i][COL[f.t]], tr: f.c.rows[i][COL[f.t] + 1] });
/* Four different answers. Some forms serve two people (taktubu is “you write” and “she writes”), and those never compete with each other. */
const question = (f, n) => {
  const who = n % 2 === 1, others = E.shuffle(f.c.rows.map((_, i) => same(f, i)).filter(x => x.ar !== f.ar)), opts = [f];
  if (!who && f.t !== 'egy') { const t = f.t === 'past' ? 'now' : 'past'; opts.push({ ...f, t, ar: f.r[COL[t]], tr: f.r[COL[t] + 1] }); }
  for (const x of others) if (opts.length < 4 && !opts.some(o => o.ar === x.ar)) opts.push(x);
  return { f, who, opts: E.shuffle(opts), pick: null };
};
/* A form in review. It can be typed only when no one else in its tense is spelled the same without vowels (katabta, katabti). */
E.source('verb', { get: key => {
  const [verb, t, n] = key.split(':'), c = D.CONJS.find(c => c.en === 'to ' + verb), r = c && c.rows[n]; if (!r || !r[COL[t]]) return null;
  const f = { c, t, i: +n, r, ar: r[COL[t]], tr: r[COL[t] + 1], key }, id = 'verb:' + key, bare = E.norm(f.ar);
  return { kind: 'verb', tag: t === 'egy' ? 'egy' : 'fusha', full: true, ar: f.ar, tr: f.tr, en: english(f), typed: c.rows.every((_, i) => i === f.i || E.norm(same(f, i).ar) !== bare),
    choose: who => question(f, who ? 1 : 0).opts.map(o => ({ id: o === f ? id : '', ar: o.ar, tr: o.tr, en: english(o) })) };
} });
/* Forms missed last time come first, then new ones, then the known ones that were seen longest ago. */
const start = () => {
  const stage = f => known(f) ? 2 : seen(f) ? 0 : 1, list = E.shuffle(forms()).sort((a, b) => stage(a) - stage(b) || (stage(a) !== 1 ? seen(a).t - seen(b).t : 0)).slice(0, ROUND);
  run = { qs: E.shuffle(list).map(question), at: 0, right: 0, again: new Set() };
};
X.on = () => !!run;

X.bar = () => {
  const all = forms(), n = all.filter(known).length, { seg } = AL.parts;
  return `<div class="card peach vquiz"><div class="chead"><div><h2>Quiz yourself</h2><p class="mut">Ten questions from the tables below. Forms you miss come back first next time.</p></div><button class="btn p" data-vq="start">Start the quiz</button></div>
    <div class="vqset">${seg('Tense', Object.entries(TENSE), tense, 'vqtense', 'v')}<label>Verb <select id="vqverb" aria-label="Which verb">${[['first', 'The five regular ones'], ['all', `All ${D.CONJS.length}`], ...D.CONJS.map((c, i) => [String(i), c.en])].map(([k, l]) => `<option value="${k}"${k === only ? ' selected' : ''}>${esc(l)}</option>`).join('')}</select></label><span class="mut">${n} of ${all.length} forms known</span></div></div>`;
};
const end = () => {
  const missed = [...run.again];
  return `<div class="px"><div class="card pxend peach"><b class="num">${run.right} of ${ROUND}</b><p>right first time.</p><div class="row"><button class="btn p" data-vq="start">Ten more</button><button class="btn" data-vq="stop">Back to the table</button></div></div>
    ${missed.length ? `<div class="card"><h3>Worth another look</h3>${AL.parts.wlist(missed.map(f => AL.parts.wrow({ ar: f.ar, tr: f.tr, en: english(f) })))}</div>` : ''}</div>`;
};
X.page = () => {
  const r = run, q = r.qs[r.at], head = `<header class="phead"><div class="ptop"><button class="crumb" data-vq="stop">Verb table</button></div><h1>Verb quiz</h1></header>`;
  if (!q) return head + end();
  const done = q.pick !== null, f = q.f, ok = done && q.opts[q.pick] === f, twin = f.c.rows.map((_, i) => same(f, i)).filter(x => x.ar === f.ar && x.i !== f.i)[0];
  const cls = o => !done ? '' : o === f ? ' right' : o === q.opts[q.pick] ? ' wrong' : '';
  return `${head}<div class="px run-off"><div class="bar pxbar" role="img" aria-label="Question ${r.at + 1} of ${r.qs.length}"><i style="width:${Math.round(100 * r.at / r.qs.length)}%"></i></div>
    <div class="card vqask"><p class="mut">${f.t === 'egy' ? 'Egyptian · ' : ''}${q.who ? 'What does this mean?' : 'Which one says…'}</p>${q.who ? `<span class="ar big">${esc(f.ar)}</span>` : `<b class="en">${esc(english(f))}</b>`}</div>
    <div class="opts vqopts">${q.opts.map((o, i) => `<button class="opt pair-t${cls(o)}" data-vq="pick" data-i="${i}" ${done ? 'disabled' : ''}>${q.who ? esc(english(o)) : `<span class="ar">${esc(o.ar)}</span>`}</button>`).join('')}</div>
    ${done ? `<div class="card ${ok ? 'sage' : 'yel'} vqwhy" role="status"><div><b>${ok ? 'Right.' : 'Not this time.'}</b> <span class="ar">${esc(f.ar)}</span> <span class="tr">${esc(f.tr)}</span> means “${esc(english(f))}”. ${twin ? `The same form also means “${esc(english(twin))}”.` : ''}
      ${!ok ? `<p>You picked ${q.who ? '' : `<span class="ar">${esc(q.opts[q.pick].ar)}</span>, `}“${esc(english(q.opts[q.pick]))}”.</p>` : ''}</div>${AL.parts.say(f.ar)}</div>${ok ? '' : AL.why.box({ q: q.who ? `What does ${f.ar} mean?` : `Which form of the verb says “${english(f)}”?`, right: `${f.ar} (${f.tr}) “${english(f)}”`, mine: `${q.opts[q.pick].ar} “${english(q.opts[q.pick])}”`, tag: f.t === 'egy' ? 'egy' : 'fusha' })}<div class="row pxbtns"><button class="btn p" data-vq="next">${r.at + 1 < r.qs.length ? 'Next' : 'Finish'}</button></div>` : ''}</div>`;
};
document.addEventListener('click', e => {
  const b = e.target.closest('[data-vq],[data-a=vqtense]'); if (!b || b.disabled) return; const a = b.dataset.vq;
  if (!a) tense = b.dataset.v;
  else if (a === 'start') { start(); window.scrollTo(0, 0); }
  else if (a === 'stop') run = null;
  else if (a === 'pick') {
    const q = run.qs[run.at], f = q.f, ok = q.opts[b.dataset.i] === f; q.pick = +b.dataset.i;
    if (!q.redo) { E.cardDone(f.key, ok, 'conj', 'pick'); E.skill(q.who ? 'reading' : 'writing', ok); if (ok) run.right++; }
    if (!ok) { run.again.add(f); run.qs.push({ ...question(f, run.qs.length), redo: true }); }
    E.save(); E.say(f.ar);
  } else if (a === 'next') { run.at++; window.scrollTo(0, 0); if (run.at === run.qs.length) { E.award(run.right || 1, 'Verb quiz'); E.checkBadges(); E.save(); } }
  AL.render();
  const to = document.querySelector({ start: '.opts .opt', pick: '[data-vq=next]', next: '.opts .opt,[data-vq=start]', stop: '[data-vq=start]' }[a] || `[data-a=vqtense][data-v=${tense}]`); if (to) to.focus({ preventScroll: true });
});
document.addEventListener('change', e => { if (e.target.id === 'vqverb') { only = e.target.value; AL.render(); document.querySelector('#vqverb').focus({ preventScroll: true }); } });
window.addEventListener('hashchange', () => { run = null; }, true);
})(window.AL = window.AL || {});
