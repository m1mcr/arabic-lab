/* Arabic lab: the learning engine (#engine). It works out how many new words a day fit the learner's time and memory, splits them between everyday
   and Qur'anic Arabic, lays out today's plan, and checks its own guesses once a week.
   It is statistics, not a neural network. A few numbers about the learner (seconds a word takes, how often words come back right) start from
   typical values and move towards what their answers show. The review schedule is then played forward to see what a pace would cost.
   Tried on 6,230 real language learners, a small neural network predicted no better than this once it knew the person: see HANDOFF.md.
   The way it adapts was inspired by what MacroFactor's makers have published: judge by what happened and not by what was planned, never punish a missed day,
   move part of the way each week, and show the working. None of their code or text is used. */
(function (AL) {
const D = AL.D, E = AL.E, esc = E.esc;
const X = AL.coach = {};
const S = () => E.S(), clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const count = (n, one) => `${n} ${one}${n === 1 ? '' : 's'}`;
const days = {}, dayNo = key => { if (days[key] === undefined) { const [y, m, d] = key.split('-').map(Number); days[key] = Math.round(Date.UTC(y, m - 1, d) / 864e5); } return days[key]; };
const EASY = { why: 'both', min: 20, like: 'even' };
const plan = () => AL.steps && AL.steps.plan() || null;

/* ---------- what it knows about the learner ----------
   Starting values, and how much evidence each is worth. Only the memory part was tuned on real learners; the seconds are a guess until there are answers. */
const START = { review: [9, 40], fresh: [45, 8], days: [6 / 7, 7] };   /* [value, worth this many answers, words or days] */
const MEM = { spread: .15, half: 300 };   /* how far people differ, and after how many answers an old one counts half */
const FADE = .5 ** (1 / 14), LOOK = 28, TOP = E.STEPS.length - 1, MOST = 40;
const logit = p => Math.log(p / (1 - p)), logistic = z => 1 / (1 + Math.exp(-z));
/* The chance a typical learner is right: what the schedule expects after that many days, less for a word often missed. */
const usual = (lvl, days, lapses) => clamp(lvl < 1 ? .7 : E.chance(days, E.STEPS[lvl]), .3, .98), base = (lvl, days, lapses) => logit(usual(lvl, days)) - (lapses >= 2 ? .5 : 0);
/* How much better or worse this learner remembers than that, in log-odds. Newton's method on the answers, newest counting most. */
const memory = answers => {
  const list = answers.map(([, , ok, days, lvl, , lapses], i) => [base(lvl, days, lapses), ok, .5 ** ((answers.length - 1 - i) / MEM.half)]);
  let off = 0, sure = 1 / MEM.spread;
  for (let k = 0; k < 8; k++) { let g = -off / MEM.spread; sure = 1 / MEM.spread; for (const [z, ok, w] of list) { const p = logistic(z + off); g += w * (ok - p); sure += w * p * (1 - p); } off = clamp(off + g / sure, -2.5, 2.5); }
  return { off, sd: 1 / Math.sqrt(sure), n: list.length };
};
/* A running average that starts from a typical value: [total, amount] for each study day, oldest first. */
const settle = ([value, worth], days) => {
  let sum = value * worth, n = worth, seen = 0;
  days.forEach(([total, amount], i) => { const w = FADE ** (days.length - 1 - i); sum += w * total; n += w * amount; seen += amount; });
  return { value: sum / n, sd: .8 * (sum / n) / Math.sqrt(n), n: seen };
};
X.model = () => {
  const t = E.today(), study = Object.entries(S().study || {}).filter(([d]) => d <= t).sort(([a], [b]) => a < b ? -1 : 1).map(x => x[1]);
  const review = settle(START.review, study.filter(c => c.r && c.rs).map(c => [c.rs, c.r])), fresh = settle(START.fresh, study.filter(c => c.w && c.ws).map(c => [c.ws, c.w]));
  /* Study days in the last four weeks, not counting today or days before the first one. */
  const met = Object.values(S().items).map(r => r.first).filter(Boolean), from = met.length ? E.today(new Date(Math.min(...met))) : t;
  let on = 0, all = 0; for (let i = 1; i <= LOOK; i++) { const d = E.addDays(t, -i); if (d < from) break; all++; const c = (S().study || {})[d]; if (c ? c.d : (S().days || {})[d] > 0) on++; }
  return { review, fresh, memory: memory((S().answers || []).filter(x => x[3] >= 1)), days: (START.days[0] * START.days[1] + on) / (START.days[1] + all), daysSeen: all, daysOn: on };
};

/* ---------- playing the schedule forward ----------
   Words are counted, not followed one by one: how many are due on each day at each level. A right answer moves its share up, a miss moves the rest down two. */
const NOT_WORDS = ['letter', 'mark', 'pair', 'mistake', 'twin'];
const waiting = words => E.once('waiting' + !!words, () => {
  const t = dayNo(E.today()), out = [];
  for (const [id, r] of Object.entries(S().items)) { const it = E.item(id); if (it && !(words && NOT_WORDS.includes(it.kind))) out.push([clamp(r.lvl || 0, 0, TOP), Math.max(0, dayNo(r.due) - t)]); }
  return out;
});
/* reviews[d] is how many reviews day d brings; kept is how many of the words would be remembered at the end. n new words are met every day. */
X.ahead = (n, days, off = 0, words = waiting()) => {
  const due = Array.from({ length: TOP + 1 }, () => new Float64Array(days + 1)), reviews = [], gap = [], right = []; let later = 0;
  for (let l = 0; l <= TOP; l++) { gap[l] = Math.max(1, E.gap(l)); right[l] = logistic(logit(usual(l, gap[l])) + off); }
  for (const [l, d] of words) if (d < days) due[l][d]++; else later += right[l];
  const put = (l, d, x) => { if (d < days) due[l][d] += x; else later += x * (1 + right[l]) / 2; };
  for (let d = 0; d < days; d++) {
    let all = 0;
    for (let l = 0; l <= TOP; l++) { const x = due[l][d]; if (!x) continue; all += x; put(Math.min(TOP, l + 1), d + gap[Math.min(TOP, l + 1)], x * right[l]); put(Math.max(0, l - 2), d + 1, x * (1 - right[l])); }
    if (n) put(1, d + 1, n);
    reviews.push(all);
  }
  return { reviews, kept: later };
};
/* New words a day that fill the given seconds in weeks five to eight, when the reviews they bring have caught up. The cost grows in step with the number, so two runs are enough. */
const SPAN = 56, mean = a => a.reduce((x, y) => x + y, 0) / a.length, load = r => mean(r.slice(SPAN / 2));
const fits = (secs, m, words) => {
  const at = (rev, fr, off) => { const none = load(X.ahead(0, SPAN, off, words).reviews) * rev, one = load(X.ahead(1, SPAN, off, words).reviews) * rev - none + fr; return (secs - none) / one; };
  const r = m.review.value, f = m.fresh.value, o = m.memory.off, mid = at(r, f, o);
  /* How far each doubt alone would move it, joined up: eight times in ten the answer should lie inside. */
  const off = Math.hypot(at(r * Math.exp(m.review.sd / r), f, o) - mid, at(r, f * Math.exp(m.fresh.sd / f), o) - mid, at(r, f, o - m.memory.sd) - mid) * 1.28;
  return { n: mid, low: mid - off, high: mid + off };
};
/* The seconds a day that go on words. When reviews keep piling up, the time really spent on them says more than the plan does. */
const planned = p => p.min * 60 * AL.steps.split(p)[0];
const budget = (p, m) => {
  const secs = planned(p), t = E.today(), spent = [];
  for (let i = 1; i <= 14; i++) { const c = (S().study || {})[E.addDays(t, -i)]; if (c && c.d && c.r) spent.push((c.ws || 0) + (c.rs || 0)); }
  const real = spent.length >= 3 ? mean(spent) : secs;
  return X.heavy(m, secs) && real < secs ? (secs + real) / 2 : secs;
};
X.heavy = (m = X.model(), secs = planned(plan() || EASY)) => E.waiting().length * m.review.value > 1.5 * secs;
let kept = null, keptAt = '';
/* What fits now, worked out from the answers alone. Kept until something changes. */
X.now = () => {
  const p = plan() || EASY, c = (S().study || {})[E.today()] || {}, key = [E.today(), p.min, p.like, c.n, (S().answers || []).length, Object.keys(S().items).length].join();
  if (keptAt === key) return kept;
  const m = X.model(), secs = budget(p, m), f = fits(secs, m); keptAt = key;
  return kept = { model: m, secs, n: clamp(f.n, 1, MOST), low: clamp(f.low, 1, MOST), high: clamp(f.high, 1, MOST) };
};

/* ---------- the pace and the weekly check-in ----------
   checks[day] is { t, n: new words a day from then, was, by: auto, ask, me or start, rs and fs: seconds a review and a new word were thought to take, q: share expected
   right, seen: 1 once the note about it was closed }. settings.coach is { style, mix, why, start }. Between check-ins the pace stands still. */
const STYLES = { auto: ['Set it for me', 'Your pace changes by itself once a week.'], ask: ['Ask me first', 'It suggests a change once a week, and you decide.'], own: ['I’ll set it myself', 'It never changes your number. It still shows what fits.'] };
X.style = () => { const s = (S().settings.coach || {}).style; return STYLES[s] ? s : 'auto'; };
const last = () => { const all = S().checks || {}, d = Object.keys(all).sort().pop(); return d ? Object.assign({ day: d }, all[d]) : null; };
const expect = m => logistic(logit(.9) + m.memory.off);
const note = (n, by, was) => { const m = X.now().model; (S().checks = S().checks || {})[E.today()] = { t: Date.now(), n, by, ...(was ? { was } : {}), rs: +m.review.value.toFixed(2), fs: +m.fresh.value.toFixed(2), q: +expect(m).toFixed(3) }; const days = Object.keys(S().checks).sort(); days.slice(0, -60).forEach(d => delete S().checks[d]); };
/* Where to set off, as a share of what fits. A quick start has room at first, while few words are coming back for review; the check-ins ease it down as they do. */
const STARTS = X.STARTS = { easy: ['Gently', .6, 'Room to find your feet. It builds up as you settle in.'], steady: ['Steadily', 1, 'What fits your time, going by typical learners.'], quick: ['Quickly', 1.4, 'More while there is little to review. Expect it to ease off after a few weeks.'] };
X.start = () => { const s = (S().settings.coach || {}).start; return STARTS[s] ? s : 'steady'; };
const setsOff = (n, k = X.start()) => clamp(Math.round(n * STARTS[k][1]), 1, MOST);
/* The new words a day each start would mean for these minutes and likes. */
X.starts = p => { const { n } = fits(planned(p), X.model()), at = clamp(n, 1, MOST); return Object.fromEntries(Object.keys(STARTS).map(k => [k, setsOff(at, k)])); };
X.setOff = k => { S().settings.coach = Object.assign({}, S().settings.coach, { start: k }); note(setsOff(X.now().n), 'start'); E.save(); };
X.pace = () => { const c = last(); return c ? c.n : setsOff(X.now().n); };
/* Part of the way towards what fits: a passing change moves it a little, a lasting one all the way over a few weeks. */
const towards = n => { const to = X.now().n, d = to - n, most = Math.max(2, .3 * n), step = clamp(.6 * d, -most, most); return Math.abs(d) < 1 ? n : clamp(Math.round(n + (Math.abs(step) < 1 ? Math.sign(d) : step)), 1, MOST); };
/* What was done since a check-in, and how close its guesses were. The time is compared for the answers really given, so doing more or less than planned isn't an error. */
const since = (c, until = E.today()) => {
  const r = { days: 0, w: 0, r: 0, secs: 0, all: 0 };
  for (const [d, x] of Object.entries(S().study || {})) if (d >= c.day && d < until && x.d) { r.days++; r.w += x.w || 0; r.r += x.r || 0; r.secs += (x.ws || 0) + (x.rs || 0); r.all += x.s || 0; }
  const asked = (S().answers || []).filter(x => { const d = E.today(new Date(x[0])); return x[4] >= 1 && d >= c.day && d < until; });
  return Object.assign(r, { asked: asked.length, right: asked.length ? asked.filter(x => x[2]).length / asked.length : null, guess: r.w * c.fs + r.r * c.rs });
};
/* A week on, with enough to go by. A quiet week changes nothing. */
const ENOUGH = { days: 3, answers: 30 };
X.due = () => { const c = last(); if (!c || dayNo(E.today()) - dayNo(c.day) < 7) return null; const s = since(c); return s.days >= ENOUGH.days && s.w + s.r >= ENOUGH.answers ? Object.assign(s, { from: c, to: towards(c.n) }) : null; };
/* Runs when a page with the plan opens. It changes the progress without saving it, so that a copy left open can't pass for the newest; the next answer saves it. */
X.tick = () => {
  if (!plan()) return;
  if (!last()) note(setsOff(X.now().n), 'start');
  else if (X.style() === 'auto') { const d = X.due(); if (d) note(d.to, 'auto', d.from.n); }
};
/* A new amount of time is a new plan, so it doesn't wait for the next check-in. A number they set themselves stays. */
X.replan = () => { const c = last(); if (c && X.style() !== 'own') note(setsOff(X.now().n, c.by === 'start' ? X.start() : 'steady'), 'start'); };
X.set = (n, by = 'me') => { const c = last(); note(clamp(n, 1, MOST), by, c && c.day === E.today() ? c.was : c && c.n); S().checks[E.today()].seen = 1; E.save(); };

/* ---------- everyday and Qur'anic Arabic together ----------
   mix is the share of the Qur'an, 0 to 100. It counts only while it belongs to the reason for learning it was chosen with. */
const MIX = [[0, 'Everyday only'], [25, 'Mostly everyday'], [50, 'Half and half'], [75, 'Mostly Qur’an'], [100, 'Qur’an only']], FROM_WHY = { talk: 0, both: 50, quran: 75 };
X.mix = () => { const c = S().settings.coach || {}, why = (plan() || EASY).why || 'both'; return c.why === why && c.mix >= 0 ? c.mix : FROM_WHY[why]; };
const letters = () => !E.passed('u5');   /* both kinds need the letters first, so until then every new word comes from the course */
/* New flashcards a day for one kind, leaving room for the words lessons bring. */
const LESSON = 5;
const shares = n => { const q = X.mix() / 100, open = b => D.UNITS.some(u => (u.branch || '') === b && E.unlocked(u.id) && !E.passed(u.id)), part = (x, on) => on ? .6 * x : 0;
  const every = n * (1 - q), qur = n * q; if (letters()) return { lesson: n, qlesson: 0, cards: 0, qcards: 0 };
  const lesson = part(every, !!nextUnit(false)), qlesson = part(qur, open('A')); return { lesson, qlesson, cards: every - lesson, qcards: qur - qlesson }; };
const nextUnit = quran => quran ? D.UNITS.find(u => u.branch === 'A' && E.unlocked(u.id) && !E.passed(u.id)) : (u => u && u.branch !== 'A' ? u : D.UNITS.find(x => x.branch !== 'A' && E.unlocked(x.id) && !E.passed(x.id)))(E.nextUnit());
/* For Three steps: new flashcards a day in its everyday or Qur'an version, with these minutes and likes. */
X.cards = (p, quran) => {
  const mine = plan(), same = mine && mine.min === p.min && mine.like === p.like, n = same ? X.pace() : (() => { const m = X.model(); return clamp(fits(planned(p), m).n, 1, MOST); })();
  const s = shares(n), k = quran ? s.qcards : s.cards;
  return Math.max(1, Math.round(k || n));   /* before the letters are known, or for a kind they didn't choose but opened anyway, the whole number */
};
/* Shares a small daily number over days: 2.5 a day is 2 one day and 3 the next, the same all day long. */
const today = x => { const k = dayNo(E.today()); return Math.floor((k + 1) * x + 1e-9) - Math.floor(k * x + 1e-9); };

/* ---------- today's plan ----------
   A list of { k, t, about, mins, done, go }: go is the button's attributes. */
const SKILL = { listening: ['Tell sounds apart by ear', 'data-h="ears"'], writing: ['Write words from memory', 'data-h="write"'], speaking: ['Say phrases aloud', 'data-a="speaking" data-n="10"'] };
const weakest = () => Object.keys(SKILL).map(k => { const s = (S().skills || {})[k], h = s ? s.h : ''; return { k, n: h.length, pct: ([...h].filter(c => c === '1').length + 8) / (h.length + 10) }; }).filter(x => x.n >= 10).sort((a, b) => a.pct - b.pct)[0];
X.today = () => {
  const p = plan() || EASY, { model: m } = X.now(), c = (S().study || {})[E.today()] || {}, wait = E.waiting().length, steps = E.stepsOn(E.today()), q = X.mix(), mins = s => Math.max(1, Math.round(s / 60));
  const [ws, rd, sy] = AL.steps.split(p).map(x => x * p.min), heavy = !letters() && X.heavy(m), s = shares(heavy ? Math.max(1, X.pace() / 2) : X.pace()), out = [];
  /* Reviews first, as many as the time for words allows. The rest keep. */
  const room = Math.max(E.ROUND, Math.floor(ws * 60 / m.review.value)), n = Math.min(wait, Math.max(c.r >= room ? 0 : E.ROUND, room - (c.r || 0)));
  if (n || c.r) out.push({ k: 'review', t: 'Review', about: n ? `${count(n, 'word')} before ${n === 1 ? 'it fades' : 'they fade'}${wait > n ? `. ${wait - n} more can wait` : ''}` : `${count(c.r, 'review')} done`, mins: n ? mins(n * m.review.value) : 0, done: !n || c.r >= room, go: `data-coach="review" data-n="${n}"`, l: 'Review' });
  const metOn = ids => ids.filter(id => { const r = S().items[id]; return r && r.first && !r.placed && E.today(new Date(r.first)) === E.today(); }).length;
  const lesson = (share, quran) => {
    const u = nextUnit(quran); if (!u) return; const got = metOn((E.unitItems[u.id] || []).map(x => x.id)), check = E.allLearned(u.id), want = check ? 1 : Math.max(letters() ? 1 : 0, Math.min(3, today(share / LESSON))); if (!want && !got) return;
    out.push({ k: quran ? 'qlesson' : 'lesson', u: u.id, check, n: want, t: `Unit ${u.n}: ${u.title}`, about: check ? 'You have met everything in it, so take the checkpoint' : want > 1 ? `${want} short lessons, about ${LESSON * want} new items` : `One lesson, about ${LESSON} new items`, mins: check ? 4 : mins(LESSON * Math.max(1, want) * m.fresh.value), done: !check && got >= Math.min(LESSON * Math.max(1, want), 15) - 1, go: `data-a="go" data-k="${check ? 'check' : 'lesson'}" data-u="${u.id}"`, l: check ? 'Checkpoint' : 'Start' });
  };
  lesson(s.lesson, false); lesson(s.qlesson, true);
  const cards = (k, box, t, quran) => { const got = Object.values(S()[box] || {}).filter(x => x.f === E.today()).length, want = today(k), own = quran ? 'Qur’an' : 'everyday'; if (!want && !got) return;
    out.push({ k: quran ? 'qwords' : 'words', t, about: got >= want ? `${count(got, 'new word')} met today` : `${got ? `${want - got} more` : want} ${own} word${want - got === 1 ? '' : 's'}, the commonest first`, mins: mins(Math.max(0, want - got) * m.fresh.value), done: got >= want, go: `data-coach="words" data-q="${quran ? 1 : ''}" data-n="${Math.max(1, want - got)}"`, l: 'Learn' }); };
  cards(s.cards, 'cards', 'New everyday words', false); cards(s.qcards, 'qwords', 'New Qur’an words', true);
  /* Reading and speaking take turns between the two kinds, as often as each kind's share. */
  const quranDay = !letters() && today(q / 100) === 1, story = letters() ? null : AL.steps.text(), read = quranDay || (!story && q && !letters()) ? AL.steps.verse() : story;
  const tale = !quranDay && !letters() && AL.mystery ? AL.mystery.next() : null, r = tale && dayNo(E.today()) % 2 ? tale : read;
  if (r) out.push({ k: 'read', t: r.t, about: `${r.about}${r !== tale && !quranDay && Math.round(rd / 5) > 1 ? `. Time for about ${Math.round(rd / 5)} texts` : ''}`, mins: Math.max(2, Math.round(rd)), done: !!steps.read, go: `${r.go} data-steps`, l: r === tale ? r.begun ? 'Carry on' : 'Choose' : r.l && r.l.length < 12 ? r.l : 'Read' });
  const weak = weakest(), phrases = Object.values(E.ITEMS).filter(x => x.speak && E.seen(x.id)).length;
  const heart = quranDay && AL.quran && AL.quran.byHeart().go;
  if (heart) { const x = window.AL_QURAN.surahs[heart - 1]; out.push({ k: 'say', t: `Recite ${x.tr}`, about: 'Listen, repeat, then say it from memory', mins: Math.max(2, Math.round(sy)), done: !!steps.say, go: `data-coach="go" data-h="surah/${heart}"`, l: 'Recite' }); }
  else if (phrases >= 3) out.push({ k: 'say', t: 'Say it aloud', about: 'Phrases you have met, hardest first', mins: Math.max(2, Math.round(sy)), done: !!steps.say, go: `data-a="speaking" data-n="${clamp(Math.round(sy / .4), 3, 20)}"`, l: 'Speak' });
  if (weak && weak.k !== 'speaking' && p.min >= 30 && !letters()) out.push({ k: 'extra', t: SKILL[weak.k][0], about: `If you have time: ${weak.k} is your weakest skill lately`, mins: 5, extra: true, go: `data-coach="go" ${SKILL[weak.k][1]}`, l: 'Practise' });
  return { list: out, heavy, mins: out.filter(x => !x.done && !x.extra).reduce((a, x) => a + x.mins, 0), next: out.find(x => !x.done && !x.extra) };
};

/* Is something with this attribute in today's plan already? Then Path needn't offer it twice. */
X.offers = attr => !!plan() && X.today().list.some(i => i.go.includes(attr));

/* ---------- pieces of the page ---------- */
const I = n => AL.L.I(n), pct = x => `${Math.round(100 * x)}%`, btn = (act, l, cls = '') => `<button class="btn ${cls}" ${act}>${l}</button>`;
const nice = key => { const [y, m, d] = key.split('-').map(Number); return new Date(y, m - 1, d).toLocaleDateString('en-GB', { day: 'numeric', month: 'long' }); };
const planCard = full => {
  const x = X.today(), n = x.list.filter(i => !i.done && !i.extra).length;
  return `<section class="card plancard"><div class="chead"><h2>Today’s plan</h2><span class="mut">${n ? `About ${x.mins} minutes` : 'All done'}</span></div>
    ${x.heavy ? `<p class="mut">${count(E.waiting().length, 'word')} are waiting, so there are fewer new ones for now.</p>` : ''}
    ${AL.day.button()}
    <ol class="planl">${x.list.map(i => `<li class="${i.done ? 'done' : i === x.next ? 'next' : ''}"><span class="pn" aria-hidden="true">${i.done ? I('ok') : ''}</span><span class="pt"><b>${esc(i.t)}</b>${i.done ? '' : `<small>${esc(i.about)}</small>`}</span><span class="pm">${i.done ? 'Done' : `${i.mins} min`}</span>${btn(i.go, i.done ? 'More' : esc(i.l), 'sm').replace('<button', `<button aria-label="${esc(i.done ? 'More' : i.l)}: ${esc(i.t)}"`)}</li>`).join('')}</ol>
    ${AL.day.left()}${full ? '' : AL.habit.line()}</section>`;
};
/* The check-in: what happened, what changes and why. After an automatic change it stays for a few days, until it is closed. */
const why = (a, b, s) => {
  const m = X.now().model, slow = m.review.value > 1.15 * s.from.rs || m.fresh.value > 1.15 * s.from.fs, quick = m.review.value < s.from.rs / 1.15 || m.fresh.value < s.from.fs / 1.15, out = [];
  if (b === a) return 'Your pace still fits, so it stays the same.';
  if (b < a) { if (X.heavy(m)) out.push('reviews are piling up'); if (s.right !== null && s.right < s.from.q - .04) out.push('fewer words came back right than expected'); if (slow) out.push('words are taking you a little longer'); }
  else { if (s.right !== null && s.right > s.from.q + .02) out.push('more words came back right than expected'); if (quick) out.push('you are getting through words faster'); }
  return out.length ? `Because ${out.join(' and ')}.` : b < a ? 'The words you have already met will need more of your time in the coming weeks.' : 'You have room for more in the time you chose.';
};
X.checkin = () => {
  if (!plan()) return '';
  const c = last(), t = E.today(); let s = null, a, b, asking = false;
  if (X.style() !== 'own') {
    if (X.style() === 'ask' && (s = X.due())) { a = s.from.n; b = s.to; asking = true; }
    else if (c && c.by === 'auto' && !c.seen && dayNo(t) - dayNo(c.day) < 3) { const days = Object.keys(S().checks).sort(), from = days[days.indexOf(c.day) - 1]; if (from) { s = since(Object.assign({ day: from }, S().checks[from]), c.day); s.from = S().checks[from]; a = c.was; b = c.n; } }
  }
  if (!s) return '';
  const p = plan(), all = Math.round(s.all / 60 / Math.max(1, s.days)), M = AL.steps.MINUTES, up = M.find(x => x > p.min), more = all > 1.25 * p.min && up;
  return `<section class="card yel checkin"><p class="over">Weekly check-in</p><h2>${b === a ? `Staying at ${count(a, 'new word')} a day` : asking ? `Suggested: ${b} new words a day, from ${a}` : `Now ${count(b, 'new word')} a day, from ${a}`}</h2>
    <p>${why(a, b, s)}</p><p class="mut">Since the last one: ${count(s.days, 'study day')}, ${count(s.w, 'new word')} and ${count(s.r, 'review')}${s.right !== null ? `, with ${pct(s.right)} of words remembered` : ''}.</p>
    <div class="row">${asking ? `${btn(`data-coach="pace" data-n="${b}"`, b === a ? 'Carry on' : `Change to ${b}`, 'p')}${b === a ? '' : btn(`data-coach="pace" data-n="${a}"`, `Keep ${a}`)}` : `${btn('data-coach="seen"', 'OK', 'p')}${b === a ? '' : btn(`data-coach="pace" data-n="${a}"`, `Go back to ${a}`)}`}${more ? btn(`data-a="stepplan" data-set='${JSON.stringify({ min: up })}'`, `You study about ${all} minutes: plan for ${up}`) : ''}</div></section>`;
};
/* For Path: the weekly check-in, if there is one, and today's plan, or a way to make one. */
X.news = () => { if (!plan()) return ''; X.tick(); return X.checkin(); };
X.card = () => plan() ? planCard() : `<section class="card nudge plancard"><div><h2>Get a plan for each day</h2><p class="mut">Four quick questions about your goals, your time and the pace you want. The app then works out how much to learn each day.</p></div><a class="btn p" href="#start">Make my plan</a></section>${AL.day.left()}`;

const seg = (label, items, cur, act) => `<div class="seg" role="group" aria-label="${label}">${items.map(([k, l]) => `<button data-coach="${act}" data-v="${k}" aria-pressed="${k === cur}">${l}</button>`).join('')}</div>`;
function knows(m) {
  const tile = (t, v, from) => `<div class="card"><div class="mut">${t}</div><b class="num">${v}</b><div class="mut">${from}</div></div>`, seen = (n, one, need) => n >= need ? `From ${count(n, one).replace(/\B(?=(\d{3})+(?!\d))/g, ',')}` : n ? `Mostly a starting guess: ${count(n, one)} so far` : 'A starting guess for now';
  return `<div class="grid g4 ctiles">${tile('A review takes', `${Math.round(m.review.value)} seconds`, seen(m.review.n, 'review', 40))}${tile('A new word takes', `${Math.round(m.fresh.value)} seconds`, seen(m.fresh.n, 'new word', 10) + ', on its first day')}
    ${tile('Words come back right', pct(expect(m)), seen(m.memory.n, 'answer', 60))}${tile('You study', `${(7 * m.days).toFixed(1).replace('.0', '')} days a week`, m.daysSeen >= 7 ? `From the last ${count(m.daysSeen, 'day')}` : 'Mostly a starting guess')}</div>`;
}
function future(x) {
  const n = X.pace(), quran = AL.practice.commonQuran(), every = AL.practice.common(), left = every.all - every.met + quran.all - quran.met + D.UNITS.filter(u => !E.passed(u.id)).reduce((a, u) => a + (E.unitItems[u.id] || []).filter(i => !E.seen(i.id)).length, 0);
  /* New words are met on study days only. The spread is the doubt about memory and about how often they study. */
  const now = waiting(true), row = (l, days) => { const at = (k, off) => { const met = Math.min(left, n * k * days); return Math.min(now.length + met, X.ahead(met / days, days, off, now).kept); }, d = x.model.days, o = x.model.memory, spread = 1.28 * Math.sqrt(d * (1 - d) / (START.days[1] + x.model.daysSeen));
    const met = k => (now.length + Math.round(Math.min(left, n * k * days))).toLocaleString(), low = clamp(d - spread, .1, 1), high = clamp(d + spread, .1, 1), to = (a, b) => a === b ? a : `${a} to ${b}`, words = x => Math.round(x).toLocaleString();
    /* Widened until it held eight times in ten for made-up learners whose memory, speed and habits differ. */
    const a = at(low, o.off - 1.28 * o.sd), b = at(high, o.off + 1.28 * o.sd), mid = (a + b) / 2, half = 1.5 * (b - a) / 2 + .05 * mid;
    return `<tr><th scope="row">${l}</th><td>${to(met(low), met(high))}</td><td>${to(words(Math.max(0, mid - half)), words(Math.min(mid + half, .97 * (now.length + Math.min(left, n * high * days)))))}</td></tr>`; };
  return `<table class="future"><thead><tr><th scope="col">In</th><th scope="col">Words met</th><th scope="col">Words you’d still remember</th></tr></thead><tbody>${row('1 month', 30)}${row('3 months', 91)}${row('6 months', 182)}</tbody></table>`;
}
function record() {
  const days = Object.keys(S().checks || {}).sort(), rows = days.map((d, i) => { const c = S().checks[d], end = days[i + 1] || E.today(), s = since(Object.assign({ day: d }, c), end); return s.days && s.w + s.r >= ENOUGH.answers ? { d, c, s } : null; }).filter(Boolean).slice(-8).reverse();
  if (!rows.length) return '<p class="mut">After your first full week, this shows what it expected and what happened, so you can see how far to trust it.</p>';
  return `<div class="scroll"><table class="future"><thead><tr><th scope="col">From</th><th scope="col">Pace</th><th scope="col">Time on words</th><th scope="col">Remembered</th></tr></thead><tbody>${rows.map(({ d, c, s }) => `<tr><th scope="row">${nice(d)}</th><td>${c.n} a day</td><td>Expected ${Math.round(s.guess / 60)} min, took ${Math.round(s.secs / 60)}</td><td>${s.right === null ? '–' : `Expected ${pct(c.q)}, got ${pct(s.right)}`}</td></tr>`).join('')}</tbody></table></div><p class="mut">The time is what it expected for the answers you gave, whether that was more or less than planned.</p>`;
}

/* ---------- a plan in the learner's own words, with Claude ----------
   Only when Claude is available and switched on. It sends the text typed and the plan's numbers, and can only suggest settings that the buttons offer too. */
let talk = { text: '', busy: false, err: '', got: null };
const LIKE = { even: 'a bit of everything', words: 'more words', read: 'more reading and listening', say: 'more speaking' };
const askClaude = async () => {
  const p = plan() || EASY, x = X.now(); talk.busy = true; talk.err = ''; talk.got = null; AL.render();
  try {
    const r = await E.ask(`You help an English speaker plan their Arabic study in an app. Today is ${E.today()}. Their plan now: ${p.min} minutes a day, ${X.mix()}% Qur'anic Arabic and the rest everyday Arabic, preference "${p.like}", deadline ${p.by || 'none'}. At their speed about ${Math.round(x.n)} new words a day fit in that time.
They wrote: """${talk.text.slice(0, 600)}"""
Reply with JSON only: {"min": one of ${AL.steps.MINUTES.join(', ')}, "mix": one of 0, 25, 50, 75, 100 (share of Qur'anic Arabic), "like": one of "even", "words", "read", "say", "by": "YYYY-MM-DD" or "", "say": "two short, plain sentences to them on why this suits what they wrote, with no promises about fluency"}. Keep any value they gave no reason to change.`);
    const j = JSON.parse(String(r.text || '').match(/\{[\s\S]*\}/)[0]);
    const ok = AL.steps.MINUTES.includes(j.min) && MIX.some(m => m[0] === j.mix) && LIKE[j.like] && (!j.by || (/^\d{4}-\d\d-\d\d$/.test(j.by) && j.by > E.today()));
    if (!ok) throw 0;
    talk.got = { min: j.min, mix: j.mix, like: j.like, by: j.by || '', say: String(j.say || '').slice(0, 400) };
  } catch (e) { talk.err = 'Claude couldn’t turn that into a plan. Try saying it another way, or use the buttons above.'; }
  talk.busy = false; AL.render();
};
const claude = () => !E.canAI() ? '' : `<div class="sec"><h2>Say it in your own words</h2><div class="card"><label for="coachtext">What do you want from the next few months?</label><textarea id="coachtext" maxlength="600" rows="3" placeholder="I’d like to follow the Friday khutbah and chat to my in-laws, but I only have 15 minutes on weekdays.">${esc(talk.text)}</textarea>
  <div class="row">${btn(`data-coach="ask"${talk.busy ? ' disabled' : ''}`, talk.busy ? 'Thinking…' : 'Suggest a plan', 'p')}<span class="mut hint">Sends what you type and your plan’s numbers to Claude.</span></div>${talk.err ? `<p class="note" role="status">${talk.err}</p>` : ''}
  ${talk.got ? `<div class="note gold" role="status"><p>${esc(talk.got.say)}</p><p><b>${talk.got.min} minutes a day · ${MIX.find(m => m[0] === talk.got.mix)[1]} · ${LIKE[talk.got.like]} · ${talk.got.by ? `by ${nice(talk.got.by)}` : 'no deadline'}</b></p><div class="row">${btn('data-coach="take"', 'Use this plan', 'p')}${btn('data-coach="drop"', 'No, thanks')}</div></div>` : ''}</div></div>`;

X.words = claude;
const WHY_FOR = q => q === 0 ? 'talk' : q === 100 ? 'quran' : 'both';
const setMix = v => { const why = WHY_FOR(v); AL.steps.setPlan({ why }); S().settings.coach = Object.assign({}, S().settings.coach, { mix: v, why }); };
X.page = () => {
  const head = AL.parts.meHead('engine', 'Learning engine', 'It works out how much to learn each day from your own answers, and checks itself once a week.');
  if (!plan()) return head + X.card();
  X.tick();
  const x = X.now(), p = plan(), n = X.pace(), lo = Math.round(x.low), hi = Math.round(x.high), wide = lo === hi ? count(lo, 'new word') : `${lo} to ${hi} new words`, own = p.words || (p.q || {}).words;
  return `${head}${X.checkin()}${planCard(true)}
  <div class="sec"><h2>What you’re learning</h2><div class="card">${seg('What you’re learning', MIX, X.mix(), 'mix')}<p class="mut segnote">${letters() ? 'Both kinds start with the letters, so for now every new item comes from the course. Your choice takes over after Unit 5.' : X.mix() % 100 ? 'New words, reading and speaking are shared out in this proportion. Both kinds use one review schedule, so doing both doesn’t double your reviews.' : 'You can change this at any time. Words you have learned of the other kind still come back in review.'}</p></div></div>
  <div class="sec"><h2>Your pace</h2><div class="card pace"><div class="pace-w"><div><b>New words a day</b><small class="mut">In ${p.min} minutes a day, ${wide} fit. <a href="#start">Change my plan and pace</a></small></div>
    <div class="stepper" role="group" aria-label="New words a day"><button data-coach="pace" data-n="${n - 1}" aria-label="Fewer words" ${n > 1 ? '' : 'disabled'}>−</button><b aria-live="polite">${n}</b><button data-coach="pace" data-n="${n + 1}" aria-label="More words" ${n < MOST ? '' : 'disabled'}>+</button></div></div>
    ${n > hi + 1 ? `<div class="note gold"><p>${last().by === 'start' ? 'You chose a quick start, so this is more than fits in the long run.' : 'More than fits.'} Expect about ${Math.round((load(X.ahead(n, SPAN, x.model.memory.off).reviews) * x.model.review.value + n * x.model.fresh.value) / 60)} minutes a day on words alone in the coming weeks, where your plan leaves ${Math.round(planned(p) / 60)}.</p><div class="row">${btn(`data-coach="pace" data-n="${Math.max(1, Math.round(x.n))}"`, `Use ${Math.max(1, Math.round(x.n))}`, 'sm')}</div></div>` : ''}
    ${own ? `<div class="note"><p>You set your own number of flashcards on Your plan, under Three steps, and that stands there.</p><div class="row">${btn('data-coach="follow"', 'Use this pace there too', 'sm')}</div></div>` : ''}
    <div class="styles">${seg('Who sets the pace', Object.entries(STYLES).map(([k, [l]]) => [k, l]), X.style(), 'style')}<p class="mut segnote">${STYLES[X.style()][1]}${X.style() === 'own' ? '' : ' A quiet week changes nothing, and missed days are never added on.'}</p></div></div></div>
  <div class="sec shelves"><details class="card fold shelf" open><summary><b>Where this pace leads</b></summary><div class="shelf-in">${future(x)}<p class="mut">If you carry on as you are. With made-up learners, the three-month range held about eight times in ten. Real life is less tidy, so take it as a rough guide.</p></div></details>
  <details class="card fold shelf"><summary><b>What it has learned about you</b></summary><div class="shelf-in">${knows(x.model)}</div></details>
  <details class="card fold shelf"><summary><b>How good are its guesses?</b></summary><div class="shelf-in">${record()}</div></details></div>
  ${claude()}
  <details class="card fold about"><summary><b>How it works, and how far to trust it</b></summary>
    <p>It keeps a few numbers about you: how long a review and a new word take, how often words come back right, and how many days a week you study. Each starts from a typical value and moves towards your own as you answer. It then plays your review schedule forward eight weeks and finds the number of new words that fills your time without running over.</p>
    <p>Once a week it moves part of the way towards what now fits. One bad week changes little; a lasting change gets through in a few weeks. It goes by what you did, never by whether you kept to the plan.</p>
    <p>It isn’t a neural network or a chatbot. We tried a small neural network against a simple formula on past answers from 6,230 real language learners. Once either one had adjusted to the person, they predicted equally well, and the simple one can show its working. It runs on this device and sends nothing anywhere.</p>
    <p><b>Not yet known:</b> the pace itself has only been tried on made-up learners. Their time on words came out within a fifth of the plan for about 8 in 10, against 1 or 2 in 10 with the app’s old rule of a minute a word. No study has shown that a plan like this makes people learn more. The table above shows how close it gets for you.</p></details>`;
};

document.addEventListener('click', e => {
  const b = e.target.closest('[data-coach]'); if (!b || b.disabled) return; const a = b.dataset.coach, v = b.dataset.v;
  if (a === 'review') return AL.L.start(AL.L.review(+b.dataset.n));
  if (a === 'words') return AL.practice.learn(!!b.dataset.q, +b.dataset.n);
  if (a === 'go') { location.hash = b.dataset.h; return; }
  if (a === 'ask') { talk.text = document.querySelector('#coachtext').value.trim(); if (talk.text) askClaude(); return; }
  if (a === 'pace') X.set(+b.dataset.n);
  else if (a === 'seen') last() && (S().checks[last().day].seen = 1, S().checks[last().day].t = Date.now());
  else if (a === 'mix') setMix(+v);
  else if (a === 'style') S().settings.coach = Object.assign({}, S().settings.coach, { style: v });
  else if (a === 'follow') { const p = S().settings.plan; p.words = 0; if (p.q) p.q.words = 0; }
  else if (a === 'take') { const g = talk.got; AL.steps.setPlan({ min: g.min, like: g.like, by: g.by }); setMix(g.mix); talk = { text: '', busy: false, err: '', got: null }; AL.toast('Plan changed.'); }
  else if (a === 'drop') talk.got = null;
  E.save(); AL.render();
  const to = [...document.querySelectorAll(`#main [data-coach="${a}"]`)].find(x => x.dataset.v === v && x.getAttribute('aria-label') === b.getAttribute('aria-label')); if (to && !to.disabled) to.focus({ preventScroll: true });
});
})(window.AL = window.AL || {});
