/* The learning engine (js/coach.js): what it learns from the answers, the pace it sets and the weekly check-in. No browser needed. */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { storage } = require('./load');

const DAY = 864e5;
const src = ['data.js', 'store.js', 'engine.js', 'coach.js'].map(f => new vm.Script(fs.readFileSync(path.join(__dirname, '..', 'js', f), 'utf8'), { filename: f }));
/* A learner with a plan, and a clock the test can move. */
const learner = (saved = {}, plan = { why: 'both', min: 20, like: 'even' }) => {
  const clock = { at: new Date(2026, 5, 15, 9).getTime() };
  class FakeDate extends Date { constructor(...a) { if (a.length) super(...a); else super(clock.at); } static now() { return clock.at; } }
  const store = { 'arabic-lab-v1': JSON.stringify(Object.assign({ app: 'arabic-lab', v: 1 }, saved)) };
  const win = { localStorage: storage(store), document: { dispatchEvent() { }, addEventListener() { } }, Event: class { }, CustomEvent: class { }, setTimeout: () => 0, clearTimeout() { }, console, Date: FakeDate };
  win.window = win; vm.createContext(win); src[0].runInContext(win); src[1].runInContext(win); src[2].runInContext(win);
  win.AL.steps = { plan: () => plan, split: () => [.4, .3, .3], MINUTES: [10, 15, 20, 30, 45, 60] }; src[3].runInContext(win);
  const { E, coach } = win.AL; E.source('news', { get: k => ({ kind: 'news', ar: k, en: k }) });
  return { E, coach, clock, plan, S: E.S() };
};
/* Study days ending yesterday: seconds a review and a new word took. */
const study = (E, n, { r = 20, rs = 9, w = 5, ws = 45 } = {}) => Object.fromEntries(Array.from({ length: n }, (_, i) => [E.addDays(E.today(), -1 - i), { n: r + w, r, w, rs: r * rs, ws: w * ws, s: r * rs + w * ws, d: 1 }]));
const answers = (at, n, share) => Array.from({ length: n }, (_, i) => [at - (n - i) * 3600e3, `news:${i}`, i / 7 % 1 < share ? 1 : 0, 3, 2, 'type', 0]);

test('it starts from typical values, and moves towards the learner as they answer', () => {
  const { E, coach, S } = learner(), m0 = coach.model();
  assert.equal(m0.review.value, 9); assert.equal(m0.memory.off, 0);
  S.study = study(E, 1, { rs: 18 }); const m1 = coach.model().review.value;
  S.study = study(E, 20, { rs: 18 }); const m2 = coach.model().review.value;
  assert.ok(9 < m1 && m1 < 13 && m1 < m2 && m2 > 16.5 && m2 < 18, `${m1} then ${m2}`);
});

test('memory above or below the usual is picked up, and old answers fade', () => {
  const { coach, S, clock } = learner(), at = share => { S.answers = answers(clock.at, 280, share); return coach.model().memory.off; };
  const weak = at(.6), good = at(1); assert.ok(weak < -.8 && good > .5, `${weak}, ${good}`);
  S.answers = [...answers(clock.at - 400 * 3600e3, 700, .4), ...answers(clock.at, 700, 1)]; assert.ok(coach.model().memory.off > -.2);
});

test('slower or more forgetful learners get fewer words, and more time means more words', () => {
  const now = (o, share, min = 20) => { const x = learner({}, { why: 'both', min, like: 'even' }); x.S.study = study(x.E, 15, o); x.S.answers = answers(x.clock.at, 250, share); return x.coach.now().n; };
  const usual = now({}, .9);
  assert.ok(now({ rs: 16, ws: 80 }, .9) < .75 * usual); assert.ok(now({}, .6) < usual); assert.ok(now({}, .9, 45) > 1.8 * usual);
  const x = learner(), n = x.coach.now(); assert.ok(n.low < n.n && n.n < n.high);
});

test('the schedule played forward counts every review once', () => {
  const { coach } = learner(), one = coach.ahead(0, 200, 9, [[1, 0]]);   /* never forgotten: right at every level */
  assert.deepEqual(Array.from(one.reviews).flatMap((x, d) => x > .5 ? [d] : []), [0, 3, 10, 26, 61, 151]);
  const lossy = coach.ahead(0, 200, -1, [[1, 0]]); assert.ok(lossy.reviews.reduce((a, b) => a + b) > 6); assert.ok(lossy.kept <= 1);
});

test('the pace stands still for a week, then moves part of the way, and a quiet week changes nothing', () => {
  const { E, coach, S, clock } = learner();
  coach.tick(); const start = coach.pace(), day = E.today(); assert.equal(S.checks[day].by, 'start');
  clock.at += 6 * DAY; S.study = study(E, 6, { rs: 30, ws: 150 }); coach.tick(); assert.equal(coach.pace(), start);
  clock.at += 3 * DAY; coach.tick(); const next = coach.pace(), fits = coach.now().n;
  assert.ok(next < start && next > fits, `${start}, ${next}, fits ${fits}`);
  clock.at += 30 * DAY; coach.tick(); assert.equal(coach.pace(), next, 'nothing was studied, so nothing changes');
});

test('asked to ask first, it changes nothing by itself', () => {
  const { E, coach, S, clock } = learner({ settings: { coach: { style: 'ask' } } });
  coach.tick(); const start = coach.pace(); clock.at += 8 * DAY; S.study = study(E, 7, { rs: 30, ws: 150 }); coach.tick();
  assert.equal(coach.pace(), start); assert.ok(coach.due().to < start); assert.match(coach.checkin(), /Suggested/);
  coach.set(coach.due().to); assert.ok(coach.pace() < start); assert.equal(coach.checkin(), '');
});

test('looking at the plan never makes an old copy look like the newest', () => {
  const { coach, S } = learner({ t: 5 }); coach.tick(); coach.checkin(); assert.equal(S.t, 5);
});

test('the time spent on new words and on reviews is kept apart', () => {
  const { E, S, clock } = learner(), t = E.today(), go = (id, ok) => { clock.at += 20e3; E.grade(id, ok, { how: 'card' }); };
  S.items['news:old'] = { lvl: 2, reps: 3, lapses: 0, first: clock.at - 9 * DAY, last: clock.at - 4 * DAY, due: t };
  go('news:old', false); go('news:old', true); go('news:new', false); go('news:new', true);
  const { r, rs, w, ws, n } = S.study[t]; assert.deepEqual([n, r, rs, w, ws], [4, 1, 30, 1, 40]);
});

test('everyday and Qur’anic Arabic are shared out by the learner’s choice', () => {
  const { coach, S, plan } = learner(); assert.equal(coach.mix(), 50);
  S.settings.coach = { mix: 25, why: 'both' }; assert.equal(coach.mix(), 25);
  plan.why = 'quran'; assert.equal(coach.mix(), 75, 'a new reason for learning brings its own share');
});

test('a new amount of time changes the pace at once, unless they set it themselves', () => {
  const { coach, S, plan } = learner(); coach.tick(); const n = coach.pace();
  plan.min = 45; coach.replan(); const more = coach.pace(); assert.ok(more > 1.5 * n);
  S.settings.coach = { style: 'own' }; plan.min = 10; coach.replan(); assert.equal(coach.pace(), more);
});
