/* Arabic lab: the first questions (Path when the app is new, and #start later). Four answers make the plan the learning engine works from (coach.js), then
   the level test or the alphabet. They fill in the same settings.plan as the questions on Three steps, so nobody is asked twice.
   The pace chosen here is only where to set off: the engine's weekly check-ins move it from there. */
(function (AL) {
const D = AL.D, E = AL.E, esc = E.esc;
const X = AL.setup = {};
let ask = null, done = false;   /* { q, a }: which question is showing, and the answers so far. done: the plan was just made on #start */
/* Nothing met yet, and neither tested nor told to start from the alphabet. */
X.fresh = () => !E.met().length && !E.S().placement && !E.S().skipPlace;
const plan = () => AL.steps.plan();
const now = () => Object.assign({ why: 'both', min: 20, like: 'even' }, plan(), { start: AL.coach.start() }, ask && ask.a);
const count = (n, one) => `${n} ${one}${n === 1 ? '' : 's'}`;
const QS = [
  ['why', 'What are you learning Arabic for?', 'The first units are the same for everyone. This decides where they lead.', () => Object.entries(AL.steps.WHY).map(([k, [l, n]]) => [k, l, k === 'quran' ? 'Prayer first, then the short surahs and the commonest words' : n])],
  ['min', 'How much time do you have on a normal day?', 'Choose what you could keep up on a busy day. Your plan is built to fit inside it.', () => AL.steps.MINUTES.map(m => [m, `${m} minutes`, ''])],
  ['like', 'What would you like to do most?', 'You do a bit of everything each day. This one gets more of your time.', () => Object.entries(AL.steps.LIKES).map(([k, [l]]) => [k, l, ''])],
  ['start', 'What pace do you want to set off at?', 'This is only the start. Once a week the app looks at how it went and moves the number towards what fits you.', () => { const n = AL.coach.starts(now()); return Object.entries(AL.coach.STARTS).map(([k, [l, , about]]) => [k, `${l}: ${count(n[k], 'new word')} a day`, about]); }],
];
const question = () => {
  const { q, a } = ask, [k, title, about, opts] = QS[q], p = now(), known = plan() || k in a;
  return `<div class="card ask"><div class="ask-top"><span class="mut">Question ${q + 1} of ${QS.length}</span><div class="bar" aria-hidden="true"><i style="width:${100 * (q + 1) / QS.length}%"></i></div></div>
    <h2 tabindex="-1">${title}</h2><p class="mut">${about}</p>
    <div class="askopts">${opts().map(([v, l, n]) => { const on = !!known && p[k] === v; return `<button class="opt askopt${on ? ' sel' : ''}" data-setup="pick" data-v="${v}" aria-pressed="${on}"><b>${l}</b>${n ? `<small>${n}</small>` : ''}</button>`; }).join('')}</div>
    <div class="row askfoot">${q ? '<button class="btn" data-setup="back">Back</button>' : ''}<button class="btn" data-setup="skip">${plan() ? 'Cancel' : 'Skip, and use a 20-minute plan'}</button></div></div>`;
};
/* What the answers came to. A new learner then chooses where in the course to begin. */
const ready = () => {
  const p = now(), n = AL.coach.pace(), fresh = X.fresh(), row = (t, v) => `<div><dt>${t}</dt><dd>${v}</dd></div>`;
  return `<div class="card planready"><p class="over">Your plan</p><h1 tabindex="-1">${count(n, 'new word')} a day, in about ${p.min} minutes</h1>
    <dl class="pace-f">${row('Learning for', AL.steps.WHY[p.why || 'both'][0])}${row('Time a day', `${p.min} minutes`)}${row('Most of', AL.steps.LIKES[p.like][0])}${row('Setting off', AL.coach.STARTS[p.start][0])}</dl>
    <p>The minutes cover new words, reviews, reading and speaking. Every week the <a href="#engine">learning engine</a> compares the plan with how you got on and adjusts the pace. Missed days are never added on.</p>
    ${fresh ? `<h2>Where shall we begin?</h2><p class="mut">If you can already read some Arabic, or know the prayer, five minutes of questions will find the right unit.</p>
    <div class="row"><button class="btn p" data-a="place">Find my level (5 min)</button><button class="btn" data-a="zero">I’m new: start from zero</button></div>` : '<div class="row"><a class="btn p" href="#path">See today’s plan</a></div>'}
    <p class="setupfoot"><button class="lnk" data-setup="again">Change my answers</button> <a href="#steps">Add a word goal or a deadline</a></p></div>${AL.coach.words()}`;
};
X.page = () => {
  const fresh = X.fresh();
  if (!ask && (fresh ? plan() : done)) return `<div class="setup">${ready()}</div>`;
  if (!ask) ask = { q: 0, a: {} };
  const hello = fresh && !plan() && !ask.q;
  return `<div class="setup">${hello ? `<header class="setup-h"><div class="ar" lang="ar" dir="rtl">أَهْلًا وَسَهْلًا</div><h1>Welcome. Let’s make your plan.</h1><p class="lead">Four quick questions, then your first lesson. You can change every answer later.</p></header>` : fresh ? '' : AL.parts.pageHead('<a class="crumb" href="#engine">Learning engine</a>', null, 'start', 'Your plan and pace', '')}
    ${question()}${hello ? AL.saving.welcome() : ''}</div>`;
};
const finish = a => {
  const { start, ...p } = a, old = plan(), look = E.today();
  ask = null; done = true;
  AL.steps.setPlan({ ...p, words: 0, look, ...(old && old.q ? { q: Object.assign({}, old.q, { words: 0 }) } : {}) });
  AL.coach.setOff(start || AL.coach.start());
};
document.addEventListener('click', e => {
  const b = e.target.closest('[data-setup]'); if (!b) return; const a = b.dataset.setup;
  if (a === 'pick') { const k = QS[ask.q][0]; ask.a[k] = k === 'min' ? +b.dataset.v : b.dataset.v; if (ask.q < QS.length - 1) ask.q++; else finish(ask.a); }
  else if (a === 'back') ask.q--;
  else if (a === 'again') ask = { q: 0, a: {} };
  else if (a === 'skip') { if (!plan()) finish({}); else { ask = null; if (!X.fresh()) { location.hash = 'engine'; return; } } }
  AL.render(); window.scrollTo(0, 0);
  const to = document.querySelector('.ask h2,.planready h1'); if (to) to.focus({ preventScroll: true });
});
const leave = () => { ask = null; done = false; };
window.addEventListener('hashchange', leave);
/* Progress has arrived from another device, and its plan with it. */
document.addEventListener('al-remote', () => { if (plan()) leave(); });
})(window.AL = window.AL || {});
