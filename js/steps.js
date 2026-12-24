/* Arabic lab: Three steps, a short daily round. Learn a few common words, meet Arabic you can mostly follow, then say it aloud.
   Each step opens something the app already has, and counts wherever it is done (E.stepDone in engine.js).
   app.js calls AL.steps.page() and lends its shared page parts as AL.parts. */
(function (AL) {
const D = AL.D, E = AL.E, L = AL.L, esc = E.esc, I = L.I;
const X = AL.steps = { on: false };
const GOALS = [10, 15, 20];
const NAMES = { words: 'Common words', read: 'Easy Arabic', say: 'Say it aloud' };

/* "on" is true while an activity opened from this page is showing, so that activity can lead back here. */
X.back = cls => X.on ? `<a class="btn ${cls || ''}" href="#steps">Back to your three steps</a>` : '';
X.links = r => X.on && ['practice', 'stories'].includes(r);

/* ---------- what each step offers today ---------- */
const story = (st, mode, again) => {
  const n = AL.parts.newWords(st);
  return { t: st.t, ar: st.ar, tag: st.tag, about: `${st.lines.length} lines · ${n} new word${n === 1 ? '' : 's'}`, go: `data-a="story" data-s="${st.id}" data-m="${mode}"`, l: mode === 'listen' ? 'Listen to it' : again ? 'Read it again' : 'Read it' };
};
/* The easiest story not read yet, then gap passages, then stories by ear, then an old story, a different one each day. */
const reading = () => {
  const s = E.S(), open = D.STORIES.filter(E.storyOpen), rec = st => (s.stories || {})[st.id] || {};
  const unread = open.filter(st => !rec(st).read).sort((a, b) => AL.parts.newWords(a) - AL.parts.newWords(b))[0];
  if (unread) return story(unread, 'read');
  const p = D.GAPS.find(x => E.passed(x.req) && ((s.gaps || {})[x.id] || {})[2] == null);
  if (p) return { t: p.t, ar: p.ar, tag: p.tag, about: `Read the Arabic and fill ${p.gaps.length} gaps in English`, go: `data-px="gaps" data-id="${p.id}" data-v="2"`, l: 'Read it' };
  const unheard = open.find(st => !rec(st).listen);
  if (unheard) return story(unheard, 'listen');
  return open.length ? story(open[Math.floor(Date.now() / 864e5) % open.length], 'read', true) : null;
};
const lesson = () => {
  const u = E.nextUnit(); if (!u) return null;
  const check = E.allLearned(u.id);
  return { t: `Unit ${u.n}: ${u.title}`, about: 'Stories open after Unit 6. Until then, your next lesson is the easy Arabic.', go: `data-a="go" data-k="${check ? 'check' : 'lesson'}" data-u="${u.id}"`, l: check ? 'Take the checkpoint' : 'Start the lesson' };
};

/* ---------- the page ---------- */
const card = (n, tint, done, next, title, why, what, btns) => `<div class="card opt-card stepc ${tint}"><div class="stepc-top"><span class="stepc-n">${done ? I('ok') : n}</span>${done ? '<b>Done today</b>' : next ? '<b>Next</b>' : ''}</div>
  <h2>${title}</h2><p>${why}</p><div class="stepc-now">${what}</div><div class="row foot">${btns}</div></div>`;
const btn = (attrs, label, main) => `<button class="btn${main ? ' p' : ''}" ${attrs} data-steps>${label}</button>`;
const count = (n, one) => `${n} ${one}${n === 1 ? '' : 's'}`;

function cards() {
  const today = E.stepsOn(E.today()), P = AL.practice, goal = E.wordGoal(), met = E.cardsToday().length;
  const done = { words: met >= goal, read: !!today.read, say: !!today.say };
  const next = ['words', 'read', 'say'].find(k => !done[k]);
  const left = done.words ? goal : goal - met;
  const words = card(1, 'peach', done.words, next === 'words', 'Learn common words', 'A small set of words makes up most of what you read and hear, so learn those first.',
    `<b>${Math.min(met, goal)} of ${goal} words today</b><div class="bar" role="img" aria-label="${Math.min(met, goal)} of ${goal}"><i style="width:${Math.min(100, Math.round(100 * met / goal))}%"></i></div>`,
    btn(`data-px="stepwords" data-n="${left}"`, done.words ? `${left} more` : met ? `Next ${left}` : `Learn ${left} words`, next === 'words'));
  const r = reading() || lesson();
  const read = card(2, 'yel', done.read, next === 'read', 'Meet easy Arabic', 'Read or listen to something you can mostly follow. You start to notice how the grammar works by seeing it used.',
    r ? `${r.ar ? `<span class="ar">${esc(r.ar)}</span>` : ''}<b>${esc(r.t)}</b>${r.tag ? ` ${AL.parts.tags(r.tag)}` : ''}<small class="mut">${esc(r.about)}</small>` : '',
    r ? btn(r.go, r.l, next === 'read') : '');
  const phrases = L.speaking().steps.length, aloud = phrases >= 3;
  const say = card(3, 'sage', done.say, next === 'say', 'Say it aloud', 'Speaking makes the words you know come faster. It feels clumsy at first, and that is normal.',
    aloud ? `<b>${count(phrases, 'phrase')} you have met</b><small class="mut">The ones you find hardest come first.</small>`
      : `<b>Today’s words, from memory</b><small class="mut">See the English, say the Arabic, then turn the card to check.</small>`,
    aloud ? `${btn('data-a="speaking"', 'Start speaking', next === 'say')}${E.canAI() ? '<a class="btn" href="#talk">Talk with Claude</a>' : ''}`
      : btn(`data-px="stepsay" ${met ? '' : 'disabled'}`, met ? 'Say today’s words' : 'Do step 1 first', next === 'say'));
  return { html: `<div class="grid g3 stepcs">${words}${read}${say}</div>`, all: !next };
}

function week() {
  const t = E.today(), [y, m, d] = t.split('-').map(Number), back = (new Date(y, m - 1, d).getDay() + 6) % 7;
  return `<ol class="wk">${['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((l, i) => {
    const day = E.addDays(t, i - back), s = E.stepsOn(day), n = Object.keys(NAMES).filter(k => s[k]).length;
    return `<li class="${day === t ? 'now' : day > t ? 'later' : ''}"${day === t ? ' aria-current="date"' : ''}><span>${l}</span><span class="pips" role="img" aria-label="${n} of 3 steps">${Object.keys(NAMES).map(k => `<i class="${k}${s[k] ? ' on' : ''}"></i>`).join('')}</span></li>`; }).join('')}</ol>`;
}

X.page = () => {
  X.on = false; AL.practice.leave();
  const c = cards(), rounds = Object.values(E.S().steps || {}).filter(s => Object.keys(NAMES).every(k => s[k])).length;
  const g = D.GRAMMAR.find(x => x.units.some(u => E.unit(u) && !E.passed(u)));
  const watch = D.IMMERSE.filter(x => x.easy), canWatch = E.passed(watch[0].req);
  return `${AL.parts.pageHead('', null, 'steps', 'Three steps', 'A short round to repeat every day: learn a few common words, meet Arabic you can follow, then say it aloud.')}
  ${c.all ? '<p class="note stepall"><b>That’s today’s round finished.</b> Come back tomorrow and do it again. Repeating it is what makes it work.</p>' : ''}
  ${c.html}
  <div class="sec"><h2>This week</h2><div class="card">${week()}<div class="wkfoot"><span class="mut">${rounds ? `${count(rounds, 'full round')} so far` : 'Finish all three steps in a day for your first full round.'}</span><div class="ctl"><span class="mut">Words a day</span>${AL.parts.seg('Words a day', GOALS.map(n => [String(n), n]), String(E.wordGoal()), 'stepgoal', 'n')}</div></div></div></div>
  <div class="sec"><h2>Alongside</h2><div class="grid g2">
    <div class="card opt-card"><h3>Just enough grammar</h3><p class="mut">${g ? `In the first weeks, learn only the basics. Your next one: <b>${esc(g.title)}</b>.` : 'You have passed the units behind every grammar point. Look one up whenever you need it.'}</p><a class="btn" href="#grammar">Open Grammar</a></div>
    <div class="card opt-card"><h3>Watch or listen outside the app</h3><p class="mut">${canWatch ? 'Look for videos and podcasts made for learners, where you can follow most of what is said.' : `Easy videos and podcasts make sense once you pass “${esc(E.unit(watch[0].req).title)}”.`}</p>${canWatch ? `<div class="row foot">${watch.map(x => `<a class="btn" href="https://www.youtube.com/results?search_query=${encodeURIComponent(x.q)}" target="_blank" rel="noopener">${esc(x.t)}</a>`).join('')}</div>` : ''}</div></div></div>
  <details class="card fold about stepabout"><summary><b>How this fits with the course</b></summary><p>The course on the Path teaches the letters, grammar and phrases in order. This round keeps your vocabulary, reading and speaking moving alongside it, and anything you do elsewhere in the app counts here too.</p><p>If you can’t read Arabic yet, press play on each card and learn the words by ear. Units 1 to 5 teach you to read them.</p><p>The words are the 500 commonest in Arabic news, leaving out ones your lessons have taught. A few you learned a week or more ago come back each day. Their meanings are waiting for a teacher’s check.</p></details>`;
};

/* ---------- actions ---------- */
/* Before the other click handlers, so the page they draw already knows where it was opened from. */
document.addEventListener('click', e => { const b = e.target.closest('[data-steps]'); if (b && !b.disabled) X.on = true; }, true);
document.addEventListener('click', e => {
  const b = e.target.closest('[data-a=stepgoal]'); if (!b) return;
  E.S().settings.stepWords = +b.dataset.n; E.checkWords(); E.save(); AL.render();
});
document.addEventListener('al-step', e => AL.toast(e.detail.all ? 'All three steps done today. +10 points.' : `Step done for today: ${NAMES[e.detail.k]}.`));
})(window.AL = window.AL || {});
