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
  era: NOW - DAY, t: NOW, points: 90, earned: 120, lost: 30, speakPasses: 3, freezes: 1, fast: 4, selfSpeak: 2, skipPlace: true,
  items: { 'La': { lvl: 2, reps: 5, lapses: 1, due: '2026-12-20', first: NOW - DAY, last: NOW - MIN, upDay: '2026-12-19' } },
  units: {
    u1: { passed: NOW - 9 * DAY, best: 90, tries: 1, refresh: NOW - DAY },
    u2: { passed: NOW - 9 * DAY, best: 80, placed: true },
    u3: { best: 50, tries: 2, failAt: NOW - MIN, practisedAt: NOW - 2 * MIN },
  },
  study: { '2026-12-20': { n: 14, r: 10, s: 130, w: 4, ws: 60, rs: 70, d: 1 }, '2026-12-21': { off: 1 } }, days: { '2026-12-19': 40 }, usedFreezes: ['2026-12-18'], badges: { 'first-word': NOW - 9 * DAY },
  log: [[NOW - DAY, 10, 'Read'], [NOW - MIN, -2, 'Missed']],
  pairStats: { n: 12, ok: 9 }, skills: { vocab: { n: 5, ok: 4, h: '11101', last: NOW } }, stories: { s1: { read: 80, listen: 60 } },
  cards: { 'في': { k: 1, t: NOW, f: '2026-12-19' } }, gaps: { 'g-uni': { 1: 83, 2: 50 } }, steps: { '2026-12-19': { words: 1, read: 1 } },
  calls: [{ t: NOW - DAY, s: 'cafe', v: 'egy', secs: 140, n: 6, good: 'Clear greeting.', fixes: [{ said: 'انا يريد', ar: 'أَنَا أُرِيدُ', tr: 'anā urīdu', en: 'I want', why: 'I takes a-.' }] }], minute: { 'm-you': { n: 2, w: 14, t: NOW - DAY } }, shadow: { 's-hello': { n: 1, t: NOW - DAY } },
  ears: { h: { n: 30, ok: 21, h: '1101', ms: 90000, t: NOW } }, heard: { 'cafe-words': { n: 9, ok: 7, h: '110111011', lvl: 2, t: NOW } }, retold: { 's-hello': { n: 2, t: NOW - DAY } },
  mystery: { c: { 1: { w: ['bab', 'miftah'], s: ['0'], p: [0], z: 1, r: [0], g: 1, d: NOW - DAY }, 'bag.1': { w: ['haqiba'], s: ['0'] } }, x: { lp1: NOW - DAY }, h: { kufi: 7 }, l: { 0: 6 } },
  retention: [{ at: NOW - DAY, pct: 64, n: 14, flagged: ['u1'] }],
  timed: { 't-day': [[NOW - DAY, 48, 5, 5, 'read'], [NOW, 71, 3, 5, 'skim']] }, real: { menu: 80 }, ideas: { go: { k: 1, t: NOW, f: '2026-12-21' } }, missions: { hello: { on: 1, t: NOW - DAY, how: 'stuck' }, taxi: { on: 0, t: NOW } }, trip: { '2027-03-01:0': { on: 1, t: NOW } },
  review: { '2026-12-24': { rows: { E1: { v: 'change', n: 'x', t: NOW } }, who: { name: { v: 'A', t: NOW } } } },
  quran: { s: 2, a: 255, at: NOW - MIN }, qwords: { 'مِن': { k: 1, t: NOW, f: '2026-12-19' } }, swords: { 'fusha:قطه': { k: 1, t: NOW, f: '2026-12-21' } }, many: { 'عَيْن:1': { k: 1, t: NOW, f: '2026-12-21' } }, endings: { 'prep:0': { k: 1, t: NOW, f: '2026-12-21' } }, conj: { 'study:past:0': { k: 0, t: NOW, f: '2026-12-20' } },
  saved: { 'شوربه': { ar: 'شوربة', tr: 'shūrba', en: 'soup', t: NOW - DAY }, 'سوق': { ar: 'سوق', tr: '', en: 'market', t: NOW, off: 1 } }, scards: { 'شوربه': { k: 1, t: NOW, f: '2026-12-21' } },
  diary: { m1: { t: NOW, at: NOW - DAY, k: 'fusha', text: 'انا يذهب', s: [['أَنَا أَذْهَبُ', 'anā adhhabu', 'I go']], n: 1, good: 'x' }, m2: { t: NOW, x: 1 } },
  mistakes: { q1: { t: NOW, at: NOW - DAY, k: 'verb', w: 'يذهب', r: 'أَذْهَبُ', tr: 'adhhabu', en: 'I go', why: 'x', l: 'أَنَا أَذْهَبُ', lt: '', le: 'I go', g: 'fusha', f: 'diary', e: 'm1' }, q2: { t: NOW, x: 1 } },
  fixes: { q1: { k: 1, t: NOW, f: '2026-12-21' } }, partners: { decision: { k: 1, t: NOW, f: '2026-12-21' } }, twins: { big: { k: 0, t: NOW, f: '2026-12-21' } },
  hooks: { bab: { h: 'a baby at the door', t: NOW } }, mixups: { 'bab|bayt': { n: 2, r: 1, d: '2026-12-21', t: NOW } }, slips: { 'ه>ح': { n: 3, t: NOW } },
  similar: { v1a2b3c4: { k: 1, t: NOW, f: '2026-12-21' } }, pray: { 'a-ruku': { k: 1, t: NOW, f: '2026-12-21' }, '1:3': { k: 0, t: NOW - DAY, f: '2026-12-20' } },
  trans: { E1: { k: 1, t: NOW }, P74: { k: 0, t: NOW - DAY } },
  qread: { s: { 1: '29t029t2', 112: '000029t0' }, from: 4, ends: ['2026-12-01'] }, hifz: { 112: { on: 1, t: NOW - DAY }, 114: { on: 0, t: NOW } },
  time: { mac1: { d: { '2026-12-20': 1500 }, p: { learn: 900, quran: 600 } }, phone1: { d: { '2026-12-20': 300 }, p: { learn: 300 } } },
  checks: { '2026-12-12': { t: NOW - 9 * DAY, n: 8, by: 'start', rs: 9, fs: 45, q: .9 }, '2026-12-20': { t: NOW - DAY, n: 9, was: 8, by: 'auto', rs: 9.4, fs: 41, q: .91, seen: 1 } },
  answers: [[NOW - DAY, 'La', 1, 3, 2, 'type', 1], [NOW - MIN, 'news:في', 0, 7, 3, 'pick', 0]],
  placement: { at: NOW - 9 * DAY, level: 'u2', units: ['u1', 'u2'], score: '8/10' },
  settings: { translit: 'never', voice: 'auto', rate: 0.7, goal: 90, ai: false, vowels: 'light', hoverTr: false, plan: { why: 'quran', look: '2026-12-19', min: 30, like: 'say', target: 250, by: '2027-03-24', words: 0 }, coach: { style: 'ask', mix: 75, why: 'quran' }, formsHide: ['look'], study: { after: 'own', own: 'After the school run', at: '09:15' }, look: { theme: 'sea', mode: 'dark', own: { sea: { accent: '#c43d62', paper: { 1: '#101010' } } }, ar: 'amiri' }, nameAr: 'سَارَة' },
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

test('the mystery keeps what was done on either device', () => {
  const at = (c, x) => ({ mystery: { c, x, h: { kufi: 5 }, l: {} } });
  const m = sync(at({ 1: { w: ['bab'], d: NOW }, 2: { w: ['qahwa'] } }, {}), at({ 1: { w: ['bab', 'miftah'], d: NOW - DAY } }, { lp1: NOW })).state().mystery;
  assert.deepEqual(m, { c: { 1: { w: ['bab', 'miftah'], d: NOW - DAY }, 2: { w: ['qahwa'] } }, x: { lp1: NOW }, h: { kufi: 5 }, l: {} });
});

test('hours from two devices add up, and are never counted twice', () => {
  const at = (id, secs) => ({ app: 'arabic-lab', time: { [id]: { d: { '2026-12-20': secs }, p: { learn: secs } } } });
  const A = sync(at('mac', 600), at('phone', 300));
  assert.deepEqual(A.state().time, { ...at('mac', 600).time, ...at('phone', 300).time });
  A.merge(at('phone', 200)); A.merge(at('phone', 420));
  assert.equal(A.state().time.phone.d['2026-12-20'], 420, 'the later count of the same device wins');
  A.E.reset(); assert.ok(A.state().time.mac, 'starting again keeps the hours');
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

/* ---------- one schedule for every kind of word ---------- */
const day = n => { const d = new Date(NOW - n * DAY); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const later = (r, today = day(0)) => Math.round((new Date(r.due) - new Date(today)) / DAY);

test('words practised before they were on the schedule get a place on it, spread out, and keep what they had', () => {
  const cards = Object.fromEntries(Array.from({ length: 50 }, (_, i) => ['w' + i, { k: i % 5 ? 1 : 0, t: NOW - (20 + i) * DAY, f: day(60) }]));
  const old = { cards, qwords: { q: { k: 1, t: NOW - DAY, f: day(1) } }, conj: { 'study:past:0': { k: 0, t: NOW - 9 * DAY, f: day(9) } }, items: { La: { lvl: 4, reps: 6, lapses: 0, due: day(-3), first: NOW - 40 * DAY, last: NOW - DAY } } };
  const A = device(old), s = A.state();
  assert.deepEqual(s.cards, cards); assert.deepEqual(s.items.La, old.items.La);
  assert.equal(Object.keys(s.items).length, 53);
  assert.equal(later(s.items['quran:q']), 2); assert.equal(s.items['quran:q'].lvl, 2); assert.equal(s.items['verb:study:past:0'].lvl, 0);
  const perDay = {}; Object.values(s.items).forEach(r => { perDay[r.due] = (perDay[r.due] || 0) + 1; });
  assert.ok(Math.max(...Object.values(perDay)) <= 13, 'they would all come at once');
  /* Opening it again, or merging with a device that did the same, changes nothing. */
  assert.deepEqual(device(s).state().items, s.items); assert.deepEqual(sync(old, old).state().items, s.items);
});

test('an answer given on a device with the older app counts on the schedule', () => {
  const A = device({ cards: { a: { k: 1, t: NOW - 5 * DAY, f: day(5) } } });
  A.merge({ app: 'arabic-lab', v: 1, t: 1, cards: { a: { k: 0, t: NOW - DAY, f: day(5) } } });
  const r = A.state().items['news:a']; assert.deepEqual([r.lvl, r.ok, r.due], [0, 0, day(1)]);
});

test('a level needs a new day and half the gap, a miss drops two, and help keeps it where it is', () => {
  const at = (lvl, last, due) => device({ items: { x: { lvl, reps: 5, lapses: 0, first: NOW - 90 * DAY, last: NOW - last * DAY, due: day(-due), upDay: day(last) } } });
  const after = (d, ...a) => { d.E.grade('x', ...a); return d.state().items.x; };
  assert.equal(after(at(3, 7, 0), true).lvl, 4);
  assert.equal(after(at(4, 2, 14), true).lvl, 4, 'practising every day is not remembering for two weeks');
  assert.equal(after(at(4, 10, 6), true).lvl, 5);
  assert.equal(after(at(3, 7, 0), true, { how: 'pick', helped: true }).lvl, 3);
  const d = at(4, 16, 0); assert.equal(after(d, false).lvl, 2); assert.equal(after(d, true).lvl, 2, 'a second try on the same day is not another day');
  assert.equal(later(d.state().items.x), 3);
  assert.deepEqual(d.state().answers.map(x => x.slice(1)), [['x', 0, 16, 4, 'pick', 0]]);
});

test('the gaps follow the learner’s own memory, only after enough answers, and within limits', () => {
  const list = (n, right, how = 'type') => Array.from({ length: n }, (_, i) => [NOW - i * MIN, 'w' + i, (i * 7919) % 100 < right ? 1 : 0, 7, 3, how, 0]);
  const gap = answers => device({ answers }).E.gap(3);
  assert.equal(gap(list(299, 50)), 7, 'too few answers to go by');
  assert.equal(gap(list(400, 90)), 7);
  assert.ok(gap(list(400, 78)) < 5); assert.ok(gap(list(400, 98)) > 9);
  assert.equal(gap(list(2000, 10)), 4); assert.equal(gap(list(2000, 100)), 14);
  assert.ok(gap(list(400, 90, 'pick')) < 7, 'some choices are right by luck');
  assert.equal(device({ answers: list(400, 98) }).E.gap(5), 35, 'long gaps wait for answers of their own');
});

test('remembered after 30 days counts words asked again a month after they were met', () => {
  const r = (first, last, ok) => ({ lvl: 3, reps: 4, lapses: 0, due: day(-3), first: NOW - first * DAY, last: NOW - last * DAY, ok });
  const A = device({ items: { 'news:a': r(40, 2, 1), 'news:b': r(40, 2, 0), 'news:c': r(40, 20, 1), 'news:d': r(3, 1, 1) } });
  A.E.source('news', { get: k => ({ kind: 'news', ar: k, en: k }) });
  const m = A.E.measures(); assert.deepEqual([m.met, m.asked, m.kept], [4, 2, 1]);
});

test('one kind of Arabic first closes the others, but never a unit already begun', () => {
  const units = Object.fromEntries(['u1', 'u2', 'u3', 'u4', 'u5', 'u6', 'b1'].map(k => [k, { passed: 1 }]));
  const open = (one, more) => { const { E } = device({ units: { ...units, ...more }, settings: { oneArabic: one } }); E.S(); return ['u7', 'b2', 'c1'].map(E.unlocked).concat(E.nextUnit().id); };
  assert.deepEqual(open(undefined), [true, true, true, 'u7']);
  assert.deepEqual(open('fusha'), [true, false, false, 'u7']);
  assert.deepEqual(open('egy'), [false, true, false, 'b2']);
  assert.deepEqual(open('egy', { b2: { passed: 1 }, b3: { passed: 1 }, b4: { passed: 1 }, b5: { passed: 1 } }), [true, true, true, 'u7']);
});

test('timed readings add up, and the last tick on a mission wins', () => {
  const a = { timed: { x: [[NOW - DAY, 40, 5, 5, 'read']] }, real: { menu: 60 }, missions: { hello: { on: 1, t: NOW - DAY, how: 'well' } } };
  const b = { timed: { x: [[NOW, 52, 4, 5, 'read']] }, real: { menu: 40 }, missions: { hello: { on: 0, t: NOW } } };
  const { E } = sync(a, b), s = copy(E.S());
  assert.deepEqual(s.timed.x.map(r => r[1]), [40, 52]); assert.equal(s.real.menu, 60); assert.equal(s.missions.hello.on, 0);
});

test('going back to an earlier copy, or starting again, reaches every device and isn’t undone by one that hasn’t heard', () => {
  const now = { t: NOW, earned: 50, points: 50, items: { La: { lvl: 2, reps: 5, last: NOW }, Lb: { lvl: 1, reps: 1, last: NOW } }, time: { a: { d: { '2026-12-20': 900 }, p: {} } }, review: { x: { rows: { E1: { v: 'correct', n: '', t: 1 } }, who: {} } } };
  const A = device(now), B = device(now);
  A.E.goBack({ app: 'arabic-lab', v: 1, t: 1, earned: 10, points: 10, items: { La: { lvl: 1, reps: 1, last: 1 } } });
  assert.deepEqual([Object.keys(A.state().items), A.state().earned], [['La'], 10]);
  assert.equal(A.state().time.a.d['2026-12-20'], 900); assert.equal(A.state().review.x.rows.E1.v, 'correct');
  assert.equal(A.merge(B.state()), 0, 'the other device’s older progress stays out');
  const kept = []; B.E.beforeReplace = (why, s) => kept.push([why, Object.keys(s.items).length]);
  assert.equal(B.merge(A.state()), 1); assert.deepEqual(B.state(), A.state()); assert.deepEqual(kept, [['sync', 2]]);
  B.E.reset(); A.merge(B.state()); assert.deepEqual(A.state().items, {});
  /* Progress someone chose to bring in counts whatever its era. */
  A.E.merge(copy({ app: 'arabic-lab', ...now }), { anyway: true }); assert.equal(Object.keys(A.state().items).length, 2);
});
