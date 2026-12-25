/* Progress sync tests: two devices, each with its own copy of the engine, merging each other's progress.
   Run from the repository root with: node --test */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const MIN = 60e3, DAY = 864e5, NOW = Date.now();
const src = ['data.js', 'engine.js'].map(f => [f, fs.readFileSync(path.join(__dirname, '..', 'js', f), 'utf8')]);
const copy = x => JSON.parse(JSON.stringify(x));

/* A device that starts from the given saved progress. */
const device = (saved = {}) => {
  const store = { 'arabic-lab-v1': JSON.stringify(Object.assign({ app: 'arabic-lab', v: 1 }, saved)) };
  const win = {
    localStorage: { getItem: k => store[k] ?? null, setItem: (k, v) => { store[k] = v; } },
    document: { dispatchEvent() { } }, Event: class { }, CustomEvent: class { }, setTimeout: () => 0, clearTimeout() { }, console,
  };
  win.window = win; vm.createContext(win);
  for (const [f, code] of src) vm.runInContext(code, win, { filename: f });
  const E = win.AL.E;
  return { E, state: () => copy(E.S()), merge: o => E.merge(copy(o)) };
};
/* Merge both ways round and check that both devices end up with the same progress. */
const sync = (a, b) => {
  const A = device(a), B = device(b), a0 = A.state(), b0 = B.state();
  A.merge(b0); B.merge(a0);
  assert.deepEqual(A.state(), B.state(), 'the result depends on which device merges');
  return A;
};

/* One of everything the app saves. */
const full = () => ({
  t: NOW, points: 90, earned: 120, lost: 30, speakPasses: 3, freezes: 1, fast: 4, selfSpeak: 2, skipPlace: true,
  items: { 'La': { lvl: 2, reps: 5, lapses: 1, due: '2026-12-20', first: NOW - DAY, last: NOW - MIN, upDay: '2026-12-19' } },
  units: {
    u1: { passed: NOW - 9 * DAY, best: 90, tries: 1, refresh: NOW - DAY },
    u2: { passed: NOW - 9 * DAY, best: 80, placed: true },
    u3: { best: 50, tries: 2, failAt: NOW - MIN, practisedAt: NOW - 2 * MIN },
  },
  study: { '2026-12-20': { n: 14, r: 10, s: 130, d: 1 }, '2026-12-21': { off: 1 } }, days: { '2026-12-19': 40 }, usedFreezes: ['2026-12-18'], badges: { 'first-word': NOW - 9 * DAY },
  log: [[NOW - DAY, 10, 'Read'], [NOW - MIN, -2, 'Missed']],
  pairStats: { n: 12, ok: 9 }, skills: { vocab: { n: 5, ok: 4, h: '11101', last: NOW } }, stories: { s1: { read: 80, listen: 60 } },
  cards: { 'في': { k: 1, t: NOW, f: '2026-12-19' } }, gaps: { 'g-uni': { 1: 83, 2: 50 } }, steps: { '2026-12-19': { words: 1, read: 1 } },
  retention: [{ at: NOW - DAY, pct: 64, n: 14, flagged: ['u1'] }],
  review: { '2026-12-24': { rows: { E1: { v: 'change', n: 'x', t: NOW } }, who: { name: { v: 'A', t: NOW } } } },
  quran: { s: 2, a: 255, at: NOW - MIN }, qwords: { 'مِن': { k: 1, t: NOW, f: '2026-12-19' } }, many: { 'عَيْن:1': { k: 1, t: NOW, f: '2026-12-21' } }, endings: { 'prep:0': { k: 1, t: NOW, f: '2026-12-21' } }, conj: { 'study:past:0': { k: 0, t: NOW, f: '2026-12-20' } },
  qread: { s: { 1: '29t029t2', 112: '000029t0' }, from: 4, ends: ['2026-12-01'] }, hifz: { 112: { on: 1, t: NOW - DAY }, 114: { on: 0, t: NOW } },
  placement: { at: NOW - 9 * DAY, level: 'u2', units: ['u1', 'u2'], score: '8/10' },
  settings: { translit: 'never', voice: 'auto', rate: 0.7, goal: 90, ai: false, vowels: 'light', hoverTr: false, plan: { why: 'quran', look: '2026-12-19', min: 30, like: 'say', target: 250, by: '2027-03-24', words: 0 }, formsHide: ['look'], study: { after: 'own', own: 'After the school run', at: '09:15' }, look: { theme: 'sea', mode: 'dark', own: { sea: { accent: '#c43d62', paper: { 1: '#101010' } } }, ar: 'amiri' }, nameAr: 'سَارَة' },
});

test('a new device receives every field', () => {
  const A = device(full()), B = device();
  const missing = Object.keys(device().state()).filter(k => !(k in full()) && !['app', 'v'].includes(k));
  assert.deepEqual(missing, [], 'add new progress fields to full() above and to E.merge');
  B.merge(A.state());
  assert.deepEqual(B.state(), A.state());
});

test('merging a copy of the same progress changes nothing', () => {
  const A = device(full()), before = A.state();
  assert.equal(A.merge(before), 0);
  assert.deepEqual(A.state(), before);
});

test('copies saved before the newer fields existed merge without losing anything', () => {
  const A = device(full()), before = A.state();
  const old = { app: 'arabic-lab', v: 1, t: 1, units: { u1: { passed: NOW - 9 * DAY, best: 90, tries: 1 }, u2: { passed: NOW - 9 * DAY, best: 80, tries: 0 }, u3: { best: 50, tries: 2 } } };
  A.merge(old);
  const { u2, ...rest } = A.state().units, { u2: was, ...restBefore } = before.units;
  assert.deepEqual(rest, restBefore);
  assert.equal(u2.placed, true);
  assert.deepEqual(A.state().retention, before.retention);
  assert.deepEqual(A.state().log, before.log);
});

test('the checkpoint lock follows you, and practice or a pass on another device lifts it', () => {
  const failed = { units: { u3: { best: 50, tries: 1, failAt: NOW - 5 * MIN } } };
  assert.ok(sync(failed, {}).E.checkWait('u3') > 0);
  assert.equal(sync(failed, { units: { u3: { practisedAt: NOW - MIN } } }).E.checkWait('u3'), 0);
  const passed = sync(failed, { units: { u3: { best: 90, tries: 2, passed: NOW - MIN } } });
  assert.equal(passed.E.checkWait('u3'), 0);
  assert.equal(passed.state().units.u3.failAt, undefined);
});

test('"needs a refresh" syncs and clears only after a later pass', () => {
  const old = { passed: NOW - 9 * DAY, best: 90, tries: 1 };
  const marked = { units: { u1: { ...old, refresh: NOW - DAY } } };
  assert.equal(sync(marked, { units: { u1: old } }).state().units.u1.refresh, NOW - DAY);
  assert.equal(sync(marked, { units: { u1: { ...old, tries: 2, passed: NOW } } }).state().units.u1.refresh, undefined);
});

test('words made due by a retention check are due on the other device too', () => {
  const word = { lvl: 5, reps: 8, lapses: 0, due: '2099-01-01', last: NOW - 9 * DAY };
  const S = sync({ items: { x: { ...word, lvl: 1, due: '2026-12-20' } } }, { items: { x: word } }).state();
  assert.equal(S.items.x.lvl, 1); assert.equal(S.items.x.due, '2026-12-20');
});

test('a unit passed by its checkpoint anywhere is not counted as placed', () => {
  const S = sync({ units: { u1: { passed: NOW - DAY, best: 80, placed: true } } }, { units: { u1: { passed: NOW, best: 95, tries: 1 } } }).state();
  assert.equal(S.units.u1.placed, undefined);
});

test('points history and retention results from both devices are combined, in order, within their limits', () => {
  const entries = (from, n) => Array.from({ length: n }, (_, i) => [from + i * 2, 1, 'Read']);
  const checks = (from, n) => Array.from({ length: n }, (_, i) => ({ at: from + i * 2, pct: 90, n: 14, flagged: [] }));
  const S = sync({ log: entries(1000, 300), retention: checks(1000, 15) }, { log: entries(1001, 300), retention: checks(1001, 15) }).state();
  assert.equal(S.log.length, 400); assert.equal(S.retention.length, 20);
  assert.deepEqual(S.log.slice(-2).map(x => x[0]), [1598, 1599]);
  assert.deepEqual(S.retention.slice(-2).map(x => x.at), [1028, 1029]);
});

test('a used rest day stays used and is not handed back', () => {
  const S = sync({ freezes: 1, usedFreezes: ['2026-12-10'] }, { freezes: 2, usedFreezes: [] }).state();
  assert.equal(S.freezes, 1); assert.deepEqual(S.usedFreezes, ['2026-12-10']);
  const both = sync({ freezes: 1, usedFreezes: ['2026-12-10'] }, { freezes: 1, usedFreezes: ['2026-12-14'] }).state();
  assert.equal(both.freezes, 0); assert.deepEqual(both.usedFreezes, ['2026-12-10', '2026-12-14']);
});

test('points lost since the last sync are kept', () => {
  const S = sync({ points: 95, earned: 100, lost: 5 }, { points: 100, earned: 100, lost: 0 }).state();
  assert.deepEqual([S.points, S.lost], [95, 5]);
});

test('anything that is not Arabic lab progress is ignored', () => {
  const A = device(full()), before = A.state();
  for (const bad of [null, {}, { app: 'other', points: 9 }]) assert.equal(A.merge(bad), 0);
  assert.deepEqual(A.state(), before);
});

test('review answers from both devices are kept, and the newest wins on the same row', () => {
  const at = (v, t) => ({ v, n: '', t }), sheet = (rows, who) => ({ review: { '2026-12-24': { rows, who } } });
  const S = sync(sheet({ E1: at('correct', 5), E2: at('', 9), E3: at('unsure', 4) }, { name: { v: 'A', t: 1 } }),
    sheet({ E1: at('change', 7), E2: at('correct', 8), E4: at('correct', 2) }, { name: { v: 'B', t: 2 } })).state();
  assert.deepEqual(S.review['2026-12-24'], { rows: { E1: at('change', 7), E2: at('', 9), E3: at('unsure', 4), E4: at('correct', 2) }, who: { name: { v: 'B', t: 2 } } });
});

test('starting again keeps the review answers', () => {
  const review = { '2026-12-24': { rows: { E1: { v: 'correct', n: '', t: 1 } }, who: {} } };
  const A = device({ points: 50, review }); A.E.reset();
  assert.equal(A.state().points, 0); assert.deepEqual(A.state().review, review);
});

test('surahs known by heart: the newest tick or untick wins on every device', () => {
  const S = sync({ hifz: { 112: { on: 1, t: 5 }, 113: { on: 1, t: 9 } } }, { hifz: { 112: { on: 0, t: 7 }, 113: { on: 1, t: 2 }, 114: { on: 1, t: 1 } } }).state();
  assert.deepEqual(S.hifz, { 112: { on: 0, t: 7 }, 113: { on: 1, t: 9 }, 114: { on: 1, t: 1 } });
});

test('flashcards and gap scores from both devices are kept', () => {
  const A = sync({ cards: { a: { k: 1, t: NOW - MIN }, b: { k: 1, t: NOW } }, gaps: { g: { 1: 80, 2: 20 } } },
    { cards: { a: { k: 0, t: NOW }, c: { k: 1, t: NOW }, b: { k: 0, t: NOW } }, gaps: { g: { 1: 50, 3: 100 }, h: { 1: 40 } } });
  assert.deepEqual(A.state().cards, { a: { k: 0, t: NOW }, b: { k: 0, t: NOW }, c: { k: 1, t: NOW } });
  assert.deepEqual(A.state().gaps, { g: { 1: 80, 2: 20, 3: 100 }, h: { 1: 40 } });
});

test('verses read on either device are kept, and the newest mark wins on the same verse', () => {
  const A = device(), B = device();
  A.E.qreadSet(2, [1, 2, 3], true); B.E.qreadSet(2, [3, 5], true); B.E.qreadSet(112, [1], true);
  A.E.qreadSet(2, [3], false); A.E.qreadSet(2, [3], true); A.E.qreadSet(2, [2], false);
  const S = sync(A.state(), B.state()).E;
  assert.deepEqual([1, 2, 3, 4, 5].map(a => !!S.qread(2, a)), [true, false, true, false, true]);
  assert.deepEqual(copy(S.qreadStats().by), { 2: 3, 112: 1 });
  /* A mark taken off stays off when an older copy of this device's own progress comes back. */
  const old = A.state(); A.E.qreadSet(2, [1], false); A.merge(old); assert.equal(A.E.qread(2, 1), 0);
});

test('a new reading of the Qur’an starts from nothing on both devices, and keeps count', () => {
  const A = device(); A.E.qreadSet(1, [1, 2, 3], true); const B = device(A.state()); B.E.qreadAgain(); B.E.qreadSet(1, [2], true);
  const S = sync(A.state(), B.state()).E.qreadStats();
  assert.equal(S.n, 1); assert.equal(S.ends.length, 1);
});
