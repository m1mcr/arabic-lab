/* Arabic lab: Three steps, a short daily round. Learn a few common words, meet Arabic you can mostly follow, then say it aloud.
   Each step opens something the app already has, and counts wherever it is done (E.stepDone in engine.js).
   app.js calls AL.steps.page() and lends its shared page parts as AL.parts. */
(function (AL) {
const D = AL.D, E = AL.E, L = AL.L, esc = E.esc, I = L.I;
const X = AL.steps = { on: false };

/* ---------- the plan ----------
   settings.plan is { why, min, like, target, by, words, look }: what they are learning for, minutes a day, what they like most, how many common words to know, by which
   day ('' for no deadline), and new words a day if they set it themselves (0 lets the page work it out),
   and the day of the last weekly look back. Plans made before why and look existed don't have them. */
const MINUTES = [10, 15, 20, 30, 45, 60], TARGETS = [100, 250], MONTHS = [1, 3, 6, 12], MOST = 40;
/* What they are learning for: the branches of the course that serve it. */
const WHY = { both: ['Both', 'The Qur’an and everyday conversation', 'AB'], quran: ['The Qur’an and prayer', 'Read the Qur’an with a translation in step 2', 'A'], talk: ['Talking to people', 'Everyday conversation, mostly in Egyptian', 'B'] };
const LIKES = { even: ['A bit of everything', 'Time shared across the three steps'], words: ['Learning words', 'More time on step 1'], read: ['Reading and listening', 'More time on step 2'], say: ['Speaking', 'More time on step 3'] };
const SHARE = { even: [.4, .3, .3], words: [.6, .2, .2], read: [.25, .5, .25], say: [.25, .25, .5] };
/* A phrase said aloud takes about 25 seconds. How many words fit, and so how long one takes with its reviews, comes from the learning engine (coach.js). */
const PHRASE_MIN = .4, TEXT_MIN = 5;
const EASY = { why: 'both', min: 20, like: 'even', target: 0, by: '', words: 0 };   /* target 0 is every word in the list */
/* The Qur'an round (#quransteps) is these steps built on the Qur'an. It keeps its own goal, deadline and words a day in plan.q; everything else is shared.
   X.q says which round is in use: app.js sets it from the page on show, and it stays while an activity opened from that page is open. */
X.q = false;
const saved = () => E.S().settings.plan || null, OWN = ['target', 'by', 'words'], inQ = () => X.q;
const plan = (q = inQ()) => { const p = saved(); return p && q ? Object.assign({}, p, { target: 0, by: '', words: 0 }, p.q) : p; };
const setPlan = x => {
  const p = Object.assign({}, EASY, saved());
  if (inQ()) { p.q = Object.assign({}, p.q); x = Object.assign({}, x); for (const k of OWN) if (k in x) { p.q[k] = x[k]; delete x[k]; } }
  const { min, like } = p; E.S().settings.plan = Object.assign(p, x); if (min !== p.min || like !== p.like) AL.coach.replan();
  X.check(); E.save();
};
const pool = (q = inQ()) => q ? AL.practice.commonQuran() : AL.practice.common();
const fits = (p, q = inQ()) => Math.min(MOST, AL.coach.cards(p, q));
X.plan = saved; X.setPlan = setPlan; X.MINUTES = MINUTES; X.WHY = WHY; X.LIKES = LIKES; X.split = p => SHARE[p.like] || SHARE.even;
const at = key => { const [y, m, d] = key.split('-').map(Number); return Date.UTC(y, m - 1, d); };
const daysTo = key => Math.round((at(key) - at(E.today())) / 864e5) + 1;   /* today counts */
const inMonths = n => { const d = new Date(), day = d.getDate(); d.setDate(1); d.setMonth(d.getMonth() + n); d.setDate(Math.min(day, new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate())); return E.today(d); };
const nice = key => { const [y, m, d] = key.split('-').map(Number); return new Date(y, m - 1, d).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', ...(y === new Date().getFullYear() ? {} : { year: 'numeric' }) }); };
const newToday = (q = inQ()) => Object.values((q ? E.S().qwords : E.S().cards) || {}).filter(c => c.f === E.today()).length;
/* What the plan comes to today. need: new words a day to make the deadline; fit: what the time allows; goal: today's number.
   Counted from this morning, so the numbers hold still while today's words are learnt. */
const pace = (p = plan() || EASY, q = inQ()) => {
  const { met, all } = pool(q), fresh = newToday(q), target = Math.min(p.target || all, all), left = Math.max(0, target - (met - fresh));
  const days = p.by ? daysTo(p.by) : 0, fit = fits(p, q), need = p.by && days > 0 ? Math.ceil(left / days) : 0;
  /* When reviews pile up, new words wait: each one adds more reviews later. A number the learner set themselves, or needs for a deadline, stands. */
  const heavy = !p.words && !need && AL.coach.heavy(), goal = p.words || Math.max(1, need ? Math.min(need, fit) : heavy ? Math.ceil(fit / 2) : fit);
  const [, r, s] = SHARE[p.like], word = p.min * SHARE[p.like][0] / fit, rest = Math.max(4, p.min - goal * word), read = Math.max(2, Math.round(rest * r / (r + s))), say = Math.max(2, Math.round(rest) - read);
  const ends = left ? E.addDays(E.today(), Math.ceil(left / goal) - 1) : E.today();
  return { met, all, fresh, target, left, days, heavy, fit, need, goal, ends, reached: met >= target, late: p.by && days <= 0, short: need > goal, mins: { words: Math.max(1, Math.round(goal * word)), read, say } };
};
X.pace = pace;
/* After a flashcard anywhere: enough new words of its kind for today marks step 1. */
X.check = (q = inQ()) => { if (newToday(q) >= pace(plan(q) || EASY, q).goal) E.stepDone('words', q); };
/* What was done on a day. The Qur'an round has marks of its own ('qwords' and so on), so that doing one round never shows the other as done. */
const did = day => { const s = E.stepsOn(day); return inQ() ? { words: s.qwords, read: s.qread, say: s.qsay } : s; };
const HOME = () => inQ() ? '#quransteps' : '#steps';
const NAMES = { words: 'Common words', read: 'Easy Arabic', say: 'Say it aloud' };

/* "on" is true while an activity opened from this page is showing, so that activity can lead back here. */
X.back = cls => AL.day.on() ? AL.day.back() : X.on ? `<a class="btn ${cls || ''}" href="${HOME()}">Back to your three steps</a>` : '';
X.links = r => X.on && ['practice', 'stories', 'retell', 'surah'].includes(r);

/* ---------- what each step offers today ---------- */
const story = (st, mode, again) => {
  return { t: st.t, ar: st.ar, tag: st.tag, about: `${st.lines.length} lines · you know ${AL.reads.pct(st)}% of the words`, go: `data-a="story" data-s="${st.id}" data-m="${mode}"`, l: mode === 'listen' ? 'Listen to it' : again ? 'Read it again' : 'Read it' };
};
/* The story not read yet with the most words you know (the common-word stories only in their order), then gap passages, then stories by ear, then an old story, a different one each day. */
const reading = () => {
  const s = E.S(), open = D.STORIES.filter(E.storyOpen), rec = st => (s.stories || {})[st.id] || {};
  const left = open.filter(st => !rec(st).read), unread = left.filter(st => st.set !== 'common' || st === left.find(x => x.set === st.set)).sort((a, b) => AL.reads.pct(b) - AL.reads.pct(a) || a.lines.length - b.lines.length)[0];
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

/* Reading the Qur'an as step 2: carries on from the last verse. Only the reader knows when they have finished, so they say so. */
const quran = () => {
  const at = E.S().quran || { s: 1, a: 1 }, x = window.AL_QURAN.surahs[at.s - 1];
  return { t: `${x.tr}, verse ${at.a}`, ar: x.ar, about: 'Read with the translation, and point at words for their meaning.', go: `data-a="stepquran" data-h="surah/${at.s}/${at.a}"`, l: 'Read the Qur’an' };
};
/* For the learning engine's plan of the day. */
X.text = reading; X.verse = quran;
/* Shown in the reader when it was opened from here. */
X.reading = learning => { if (!X.on || AL.day.on()) return '';   /* the day's bar says it instead */
  if (learning && inQ()) { const said = did(E.today()).say; return `<div class="note stepread"><span>${said ? '<b>Step 3 is done for today.</b> Recite as much more as you like.' : '<b>Today’s reciting: about ' + pace().mins.say + ' minutes.</b> Listen, repeat, then hide the words.'}</span><div class="row">${said ? '' : '<button class="btn p sm" data-a="steprecite">I’ve recited today</button>'}${X.back('sm')}</div></div>`; }
  const done = did(E.today()).read;
  return `<div class="note stepread"><span>${done ? '<b>Step 2 is done for today.</b> Read on as long as you like.' : `<b>Today’s reading: about ${pace().mins.read} minutes.</b> A few verses understood is better than a page rushed.`}</span><div class="row">${done ? '' : '<button class="btn p sm" data-a="stepread">I’ve done my reading</button>'}${X.back('sm')}</div></div>`; };

/* ---------- the page ---------- */
const card = (n, tint, done, next, mins, title, what, btns) => `<div class="card opt-card stepc ${tint}"><div class="stepc-top"><span class="stepc-n">${done ? I('ok') : n}</span><h2>${title}</h2></div>
  <div class="stepc-now">${what}</div><div class="row foot">${btns}</div><p class="stepc-t">${done ? 'Done today' : `${next ? 'Next · about' : 'About'} ${mins} min`}</p></div>`;
const btn = (attrs, label, main) => `<button class="btn${main ? ' p' : ''}" ${attrs} data-steps>${label}</button>`;
const count = (n, one) => `${n} ${one}${n === 1 ? '' : 's'}`;

function cards() {
  const today = did(E.today()), { goal, mins, fresh: met } = pace(), q = inQ(), cardsNow = E.cardsToday(q ? 'qwords' : 'cards').length;
  const done = { words: !!today.words, read: !!today.read, say: !!today.say };
  const next = ['words', 'read', 'say'].find(k => !done[k]);
  const left = met >= goal ? goal : goal - met;
  const words = card(1, 'peach', done.words, next === 'words', mins.words, q ? 'The Qur’an’s common words' : 'Common words',
    `<b>${Math.min(met, goal)} of ${goal} new words today</b><div class="bar" role="img" aria-label="${Math.min(met, goal)} of ${goal}"><i style="width:${Math.min(100, Math.round(100 * met / goal))}%"></i></div>`,
    btn(`data-px="stepwords" data-n="${left}"`, done.words ? `${left} more` : met ? `Next ${left}` : `Learn ${count(left, 'word')}`, next === 'words'));
  const why = q ? 'quran' : (plan() || EASY).why || 'both', own = reading() || lesson(), r = why === 'quran' ? quran() : own, other = q ? null : why === 'quran' ? own : why === 'both' ? quran() : null;
  const read = card(2, 'yel', done.read, next === 'read', mins.read, q ? 'Read the Qur’an' : 'Easy Arabic',
    r ? `${r.ar ? `<span class="ar">${esc(r.ar)}</span>` : ''}<b>${esc(r.t)}</b>${r.tag ? ` ${AL.parts.tags(r.tag)}` : ''}<small class="mut">${esc(r.about)}${r.ar && mins.read >= 2 * TEXT_MIN ? `. You have time for about ${Math.floor(mins.read / TEXT_MIN)} texts.` : ''}</small>` : '',
    `${r ? btn(r.go, r.l, next === 'read') : ''}${other ? btn(other.go, other === own ? `${other.l}: ${esc(other.t)}` : other.l) : ''}`);
  const ask = Math.max(3, Math.min(20, Math.round(mins.say / PHRASE_MIN))), phrases = L.speaking(ask).steps.length, aloud = !q && phrases >= 3;
  const say = card(3, 'sage', done.say, next === 'say', mins.say, 'Say it aloud',
    aloud ? `<b>${count(phrases, 'phrase')} you have met</b><small class="mut">The ones you find hardest come first.</small>`
      : `<b>Today’s words, from memory</b><small class="mut">See the English, say the Arabic, then turn the card to check.</small>`,
    aloud ? `${btn(`data-a="speaking" data-n="${ask}"`, 'Start speaking', next === 'say')}${E.canAI() ? '<a class="btn" href="#talk">Talk with Claude</a>' : ''}<a class="btn" href="#retell">Tell a story back</a>`
      : btn(`data-px="stepsay" data-n="${ask}" ${cardsNow ? '' : 'disabled'}`, cardsNow ? 'Say today’s words' : 'Do step 1 first', next === 'say'));
  return { html: `<div class="grid g3 stepcs" data-b="round">${words}${read}${q ? recite(done.say, next === 'say', mins.say) : say}</div>`, all: !next };
}

/* Step 3 of the Qur'an version: a short surah from memory. Only the learner knows whether they recited it, so they say so. */
const recite = (done, next, mins) => {
  const { go, old } = AL.quran.byHeart(), x = go && window.AL_QURAN.surahs[go - 1], at = go || 112, y = x || window.AL_QURAN.surahs[at - 1];
  return card(3, 'sage', done, next, mins, 'Recite a short surah',
    `<span class="ar">${esc(y.ar)}</span><b>${esc(y.tr)}</b><small class="mut">${x ? old ? 'You know this one. Go back over it so it stays with you.' : `${y.n} verses. A verse or two a day is plenty.` : 'You know all the short surahs. Keep reciting them.'}</small>`,
    `<a class="btn${next ? ' p' : ''}" href="#surah/${at}" data-hifz data-steps>${old || !x ? 'Recite it' : 'Practise it'}</a>${done ? '' : '<button class="btn" data-a="steprecite">I’ve recited today</button>'}`);
};
function week() {
  const t = E.today(), [y, m, d] = t.split('-').map(Number), back = (new Date(y, m - 1, d).getDay() + 6) % 7;
  return `<ol class="wk">${['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((l, i) => {
    const day = E.addDays(t, i - back), s = did(day), n = Object.keys(NAMES).filter(k => s[k]).length;
    return `<li class="${day === t ? 'now' : day > t ? 'later' : ''}"${day === t ? ' aria-current="date"' : ''}><span>${l}</span><span class="pips" role="img" aria-label="${n} of 3 steps">${Object.keys(NAMES).map(k => `<i class="${k}${s[k] ? ' on' : ''}"></i>`).join('')}</span></li>`; }).join('')}</ol>`;
}

/* Once a week: how it went, and whether to keep the plan, make it lighter or do more. */
function lookBack() {
  const p = plan(), t = E.today(), days = Object.keys(E.S().steps || {}).sort(), from = p.look || days[0];
  if (!from || daysTo(from) > -6) return '';   /* seven days on */
  const last = Array.from({ length: 7 }, (_, i) => E.stepsOn(E.addDays(t, -1 - i))), n = k => last.filter(s => s[k]).length, any = last.filter(s => Object.keys(s).length).length;
  const least = Object.keys(NAMES).sort((a, b) => n(a) - n(b))[0], i = MINUTES.indexOf(p.min);
  const act = (l, x, main) => `<button class="btn sm${main ? ' b' : ''}" data-a="stepplan" data-set='${JSON.stringify({ ...x, look: t })}'>${l}</button>`;
  const less = i > 0 && act(`Make it lighter: ${MINUTES[i - 1]} minutes`, { min: MINUTES[i - 1], words: 0 }, any < 4), more = i < MINUTES.length - 1 && act(`Do more: ${MINUTES[i + 1]} minutes`, { min: MINUTES[i + 1], words: 0 });
  return `<div class="card yel lookback"><h2>Look back at your week</h2>
    <p>${any ? `You practised on <b>${any} of the last 7 days</b>. ${Object.entries(NAMES).map(([k, l]) => `${l}: ${count(n(k), 'day')}`).join('. ')}.` : 'You haven’t done a step in the last 7 days. That happens. A smaller plan is easier to pick up again.'}</p>
    <p>${any > 5 && n(least) > 3 ? 'That is a steady week. Keep it, or add a little.' : any > 3 ? `What would you keep, and what would you change? “${NAMES[least]}” had the fewest days, so try doing it first.` : any ? 'A short round most days works better than a long one now and then.' : ''}</p>
    <div class="row">${act('Keep it as it is', {}, any > 3)}${less || ''}${any > 3 && more || ''}</div></div>`;
}
/* The next unit in the branch that serves what they are learning for. */
function goal() {
  const [name, , brs] = WHY[(plan() || EASY).why || 'both'];
  const next = [...brs].map(b => D.UNITS.find(u => u.branch === b && !E.passed(u.id))).filter(Boolean);
  return `<div class="card opt-card" data-b="goal"><h3>What you’re learning for</h3><p class="mut"><b>${name}.</b> ${next.length ? 'The main path comes first. These units take you to it:' : 'You have passed every unit for this.'}</p>
    ${next.map(u => `<div class="goalu"><span><b>${esc(u.title)}</b><small class="mut">${E.unlocked(u.id) ? esc(u.goal) : esc(E.heldBy(u.id)) || `Opens after “${esc(E.unit(u.req).title)}”`}</small></span><button class="btn sm" data-a="unit" data-u="${u.id}" aria-label="See ${esc(u.title)}">See it</button></div>`).join('')}<a class="btn" href="#books">Courses that go with it</a></div>`;
}

/* ---------- your pace ---------- */
function paceCard() {
  const p = plan() || EASY, x = pace(p), act = (label, set) => `<button class="btn sm" data-a="stepplan" data-set='${JSON.stringify(set)}'>${label}</button>`;
  const total = x.mins.words + x.mins.read + x.mins.say;
  let say, fix = [], warn = false;
  if (x.reached) say = `You have met ${x.target} common words. ${x.target < x.all ? 'Set a bigger goal when you are ready.' : 'That is every word in this list, so step 1 now goes back over them.'}`;
  else if (x.late) { warn = true; say = `Your deadline was ${nice(p.by)}, and you have met ${x.met} of ${x.target} words. Pick a new date to carry on.`; }
  else if (x.short) {
    warn = true;
    say = `<b>This doesn’t reach your deadline.</b> ${x.target} words by ${nice(p.by)} takes ${x.need} new words a day. ${p.words ? `You have chosen ${x.goal}` : `Your ${p.min} minutes leave room for about ${x.goal}`}, so you would finish around ${nice(x.ends)}. Any one of these fixes it:`;
    const longer = MINUTES.find(m => m > p.min && fits({ ...p, min: m }) >= x.need), fewer = Math.floor((x.met - x.fresh + x.goal * x.days) / 10) * 10;
    if (p.words && x.fit >= x.need) fix.push(act(`Learn ${x.need} a day`, { words: 0 }));
    else if (longer) fix.push(act(`Give it ${longer} minutes a day`, { min: longer, words: 0 }));
    fix.push(act(`Move the deadline to ${nice(x.ends)}`, { by: x.ends }));
    if (fewer > x.met && fewer < x.target) fix.push(act(`Aim for ${fewer} words`, { target: fewer }));
  } else say = `At ${count(x.goal, 'new word')} a day you would reach ${x.target} words around <b>${nice(x.ends)}</b>${p.by ? `, in time for ${nice(p.by)}` : ''}.${!p.words && x.need && x.fit > x.goal ? ` You have time for up to ${x.fit} a day if you want to finish sooner.` : ''}${x.heavy ? ` That is half the usual number, because ${E.dueItems().length} words are waiting in <a href="#review">Review</a>. It goes back up as you clear them.` : ''}`;
  return `<div class="${inQ() ? 'sec' : 'pacebox'}" data-b="pace">${inQ() ? '<h2>Your plan</h2>' : ''}<div class="card pace"><button class="btn sm" data-a="stepask">Change my plan</button>
    <dl class="pace-f"><div><dt>Learning for</dt><dd>${WHY[p.why || 'both'][0]}</dd></div><div><dt>Time a day</dt><dd>${p.min} minutes</dd></div><div><dt>Study time</dt><dd>${AL.habit.cue() || 'Not chosen'}<br><button class="lnk" data-habit="time">${AL.habit.cue() ? 'Change' : 'Choose'}</button></dd></div><div><dt>Most of</dt><dd>${LIKES[p.like][0]}</dd></div><div><dt>Goal</dt><dd>${x.target} words</dd></div><div><dt>Deadline</dt><dd>${p.by ? nice(p.by) : 'None'}</dd></div></dl>
    <div class="pace-w"><div><b>New words a day</b><small class="mut">${p.words ? 'Your own number' : 'Worked out from your plan'}${total > p.min ? `. Today comes to about ${total} minutes.` : ''}</small></div>
      <div class="row"><div class="stepper" role="group" aria-label="New words a day"><button data-a="stepplan" data-set='{"words":${x.goal - 1}}' aria-label="Fewer words" ${x.goal > 1 ? '' : 'disabled'}>−</button><b aria-live="polite">${x.goal}</b><button data-a="stepplan" data-set='{"words":${x.goal + 1}}' aria-label="More words" ${x.goal < MOST ? '' : 'disabled'}>+</button></div>${p.words ? act('Use the suggested pace', { words: 0 }) : ''}</div></div>
    <div class="bar" role="img" aria-label="${x.met} of ${x.target} words met"><i style="width:${Math.min(100, Math.round(100 * x.met / x.target))}%"></i></div><p class="mut pace-m">${Math.min(x.met, x.target)} of ${x.target} common words met, in lessons or here</p>
    <div class="note${warn ? ' gold' : ''}"><p>${say}</p>${fix.length ? `<div class="row">${fix.join('')}</div>` : ''}</div></div></div>`;
}

/* ---------- the questions ---------- */
let ask = null;   /* { q, a }: which question is showing, and the answers so far */
const QS = 5;
function questions() {
  const { q, a } = ask, p = Object.assign({}, EASY, plan(), a), { met, all } = pool();
  const opt = (k, v, label, note, on) => `<button class="opt askopt${on ? ' sel' : ''}" data-a="stepans" data-k="${k}" data-v="${v}" aria-pressed="${!!on}"><b>${label}</b>${note ? `<small>${note}</small>` : ''}</button>`;
  const chosen = k => plan() || k in a;
  /* What a deadline would ask for, so the cost shows before it is picked. */
  const cost = by => { const x = pace({ ...p, by, words: 0 }); return `${count(x.need || x.goal, 'new word')} a day${x.short ? ', more than your time allows' : ''}`; };
  const own = p.by && !MONTHS.some(n => inMonths(n) === p.by) ? p.by : '';
  const [title, about, body] = [
    ['What are you learning Arabic for?', 'The first units are the same for everyone. This decides what you read each day and which units it points you to.', Object.entries(WHY).map(([k, [l, n]]) => opt('why', k, l, n, chosen('why') && p.why === k)).join('')],
    ['How much time do you have on a normal day?', 'For all three steps together. A full round needs about 10 minutes.', MINUTES.map(m => opt('min', m, `${m} minutes`, '', chosen('min') && p.min === m)).join('')],
    ['What would you like to do most?', 'You still do all three steps. This one gets more of your time.', Object.entries(LIKES).map(([k, [l, n]]) => opt('like', k, l, n, chosen('like') && p.like === k)).join('')],
    ['How many common words do you want to know?', met ? `You have met ${met} of the ${all} so far.` : `The app has ${all} of the commonest words in ${inQ() ? 'the Qur’an' : 'Arabic news'}.`, [...TARGETS.filter(n => n > met), 0].map(n => opt('target', n, n ? `${n} words` : `All ${all} words`, { 100: 'A first milestone', 250: 'About half the list', 0: 'The whole list' }[n], chosen('target') && p.target === n)).join('')],
    ['When would you like to get there?', 'You can move this at any time.', `${MONTHS.map(n => opt('by', inMonths(n), n === 1 ? 'In a month' : n === 12 ? 'In a year' : `In ${n} months`, cost(inMonths(n)), chosen('by') && p.by === inMonths(n))).join('')}${opt('by', '', 'No deadline', `${count(fits(p), 'new word')} a day, to fit your time`, chosen('by') && !p.by)}
      <div class="opt askopt askdate${own ? ' sel' : ''}"><label for="stepdate"><b>Pick a date</b></label><div class="row"><input type="date" id="stepdate" min="${E.addDays(E.today(), 1)}" value="${own}"><button class="btn sm" data-a="stepdate">Use it</button></div></div>`],
  ][q];
  return `${AL.parts.pageHead('', null, 'steps', 'Three steps', plan() ? '' : 'A few common words, some Arabic you can follow, then saying it aloud, every day. Five quick questions set it to your pace.')}
  <div class="card ask"><div class="ask-top"><span class="mut">Question ${q + 1} of ${QS}</span><div class="bar" aria-hidden="true"><i style="width:${100 * (q + 1) / QS}%"></i></div></div>
    <h2 tabindex="-1">${title}</h2><p class="mut">${about}</p><div class="askopts">${body}</div>
    <div class="row askfoot">${q ? '<button class="btn" data-a="stepback">Back</button>' : ''}<button class="btn" data-a="stepskip">${plan() ? 'Cancel' : 'Skip the questions'}</button></div></div>`;
}
const answer = (k, v) => {
  ask.a[k] = v;
  if (ask.q < QS - 1) ask.q++;
  else { const a = ask.a; ask = null; setPlan({ ...a, words: 0, look: E.today() }); }
};

/* ---------- the pages ----------
   #steps is today's round, #plan the plan behind it and #alongside what goes with it. #quransteps is the Qur'an round, in the Qur'an section, with its plan underneath. */
const PAGES = [['steps', 'Today'], ['plan', 'Your plan'], ['alongside', 'Alongside']];
const head = (r, title, lead) => AL.parts.pageHead('', PAGES, r, title, lead);
/* Without a plan, or while it is being changed, the questions take the page. */
const asking = () => { X.on = false; AL.practice.leave(); if (!plan() && !ask) ask = { q: 0, a: {} }; if (!ask) AL.coach.tick(); return ask ? questions() : ''; };
const round = () => {
  const c = cards(), n = Object.keys(E.S().steps || {}).filter(d => { const s = did(d); return Object.keys(NAMES).every(k => s[k]); }).length;
  return `<section class="card weekrow" data-b="week"><h2>This week</h2>${week()}<p class="mut wkfoot">${n ? `${count(n, 'full round')} so far` : 'No full round yet'}</p></section>
  ${c.all ? '<p class="note stepall"><b>That’s today’s round finished.</b> This is a good place to stop: coming back tomorrow does more than carrying on now.</p>' : ''}
  ${inQ() ? '' : lookBack()}${c.html}`;
};
X.page = () => asking() || `${head('steps', 'Three steps', '')}${round()}
  <p class="mut stepmore">${count(pace().goal, 'new word')} a day in ${plan().min} minutes. <a href="#plan">Change your plan</a> · <a href="#quransteps">Three steps with the Qur’an</a></p>`;
X.quranPage = () => asking() || `${AL.parts.libHead('quransteps', 'Learn its common words, read a few verses, then recite a short surah.')}${round()}${paceCard()}
  <details class="card fold about stepabout" data-b="about"><summary><b>How this round works</b></summary><p>The commonest 300 words make up about half of the Qur’an’s text, so they come first, and each card shows its word in a verse. Reading a few verses with their translation lets you spot those words. For step 3, listen to a reciter, say each verse after them, then hide the words and recite from memory.</p>
    <p>The words are the 500 commonest in the Qur’an, with the Quranic Arabic Corpus’s meanings. This round has its own goal and words a day, kept apart from your everyday ones.</p></details>`;
X.planPage = () => asking() || `${head('plan', 'Your plan', 'How much to learn each day, and where it takes you.')}${paceCard()}`;
X.alongside = () => {
  const g = D.GRAMMAR.find(x => x.units.some(u => E.unit(u) && !E.passed(u))), watch = D.IMMERSE.filter(x => x.easy), canWatch = E.passed(watch[0].req);
  return `${head('alongside', 'Alongside', 'What goes well with your three steps, when you have time for more.')}
  <div class="grid g2">
    ${goal()}
    <div class="card opt-card" data-b="grammar"><h3>Just enough grammar</h3><p class="mut">${g ? `In the first weeks, learn only the basics. Your next one: <b>${esc(g.title)}</b>.` : 'You have passed the units behind every grammar point. Look one up whenever you need it.'}</p><a class="btn" href="#grammar">Open Grammar</a></div>
    <div class="card opt-card" data-b="watch"><h3>Watch or listen outside the app</h3><p class="mut">${canWatch ? 'Look for videos and podcasts made for learners, where you can follow most of what is said. If you can copy its transcript, learn its words here first.' : `Easy videos and podcasts make sense once you pass “${esc(E.unit(watch[0].req).title)}”.`}</p>${canWatch ? `<div class="row foot">${watch.map(x => `<a class="btn" href="https://www.youtube.com/results?search_query=${encodeURIComponent(x.q)}" target="_blank" rel="noopener">${esc(x.t)}</a>`).join('')}<a class="btn" href="#video">Learn from a video</a></div>` : ''}</div>
    <div class="card opt-card" data-b="teach"><h3>Teach someone else</h3><p class="mut">${E.passed('u4') ? 'Show a friend or a child a few letters, or explain one new word. If you get stuck explaining it, you have found what to go back over.' : 'Once you know the letters, show a few to a friend or a child. Explaining something is a good test of whether you know it.'}</p><a class="btn" href="#letters">Open Letters</a></div></div>
  <details class="card fold about stepabout" data-b="about"><summary><b>Why three steps, and how they fit with the course</b></summary><p>A small set of words makes up most of what you read and hear, so step 1 learns those first. Step 2 is something you can mostly follow, because you notice how the grammar works by seeing it used. Step 3 is speaking, which makes the words you know come faster. It feels clumsy at first, and that is normal.</p><p>The course on the Path teaches the letters, grammar and phrases in order. The three steps keep your vocabulary, reading and speaking moving alongside it, and anything you do elsewhere in the app counts here too.</p><p>If you can’t read Arabic yet, press play on each card and learn the words by ear. Units 1 to 5 teach you to read them.</p><p>The words come from the 500 commonest in Arabic news. Ones your lessons have taught are left out. Ones you missed, and a few you learned a week or more ago, come back each day. Their meanings are waiting for a teacher’s check.</p><p>The pace comes from the <a href="#engine">learning engine</a>, which works it out from how you have been doing. Change the number if it feels too fast or too slow. If you miss a day, the words left are shared over the days that remain.</p></details>`;
};

/* ---------- actions ---------- */
/* Before the other click handlers, so the page they draw already knows where it was opened from. */
document.addEventListener('click', e => { const b = e.target.closest('[data-steps]'); if (b && !b.disabled) X.on = true; }, true);
document.addEventListener('click', e => {
  const b = e.target.closest('[data-a^=step]'); if (!b || b.disabled) return;
  const a = b.dataset.a;
  if (a === 'stepplan') setPlan(JSON.parse(b.dataset.set));
  else if (a === 'steprecite') { E.stepDone('say', true); E.save(); }
  else if (a === 'stepask') ask = { q: 0, a: {} };
  else if (a === 'stepback') ask.q--;
  else if (a === 'stepskip') { ask = null; if (!plan()) setPlan({ look: E.today() }); }
  else if (a === 'stepans') answer(b.dataset.k, ['min', 'target'].includes(b.dataset.k) ? +b.dataset.v : b.dataset.v);
  else if (a === 'stepquran') { location.hash = b.dataset.h; return; }
  else if (a === 'stepread') { E.stepDone('read', true); E.save(); }
  else if (a === 'stepdate') {
    const v = document.querySelector('#stepdate').value;
    if (!v || daysTo(v) < 2) return AL.toast('Pick a date after today.');
    answer('by', v);
  } else return;
  AL.render();
  /* The redraw drops the button that was pressed: keep the keyboard on the stepper, or move it to the next question. */
  if (a === 'stepplan') { const l = b.getAttribute('aria-label'), to = l && document.querySelector(`#main [aria-label="${l}"]`); if (to && !to.disabled) to.focus({ preventScroll: true }); }
  else { const h = document.querySelector('.ask h2'); if (h) h.focus({ preventScroll: true }); window.scrollTo(0, 0); }
});
document.addEventListener('al-step', e => AL.toast(e.detail.all ? 'All three steps done today. +10 points.' : `Step done for today: ${NAMES[e.detail.k]}.`));
})(window.AL = window.AL || {});
