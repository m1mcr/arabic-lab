/* What counts as a study day, the streak with its two days off a week, and the reminders worked out from them.
   Runs the engine on a chosen date: Friday 25 December 2026, in the middle of a week that began on Monday the 21st. */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const src = ['data.js', 'engine.js', 'habit.js'].map(f => [f, fs.readFileSync(path.join(__dirname, '..', 'js', f), 'utf8')]);
const copy = x => JSON.parse(JSON.stringify(x));
const D = n => `2026-12-${String(n).padStart(2, '0')}`;

const device = (saved = {}, when = new Date(2026, 11, 25, 10)) => {
  const store = { 'arabic-lab-v1': JSON.stringify(Object.assign({ app: 'arabic-lab', v: 1 }, saved)) };
  let now = when.getTime();
  class Clock extends Date { constructor(...a) { if (a.length) super(...a); else super(now); } static now() { return now; } }
  const heard = [];
  const win = {
    localStorage: { getItem: k => store[k] ?? null, setItem: (k, v) => { store[k] = v; }, removeItem: k => { delete store[k]; } }, Date: Clock,
    document: { dispatchEvent: e => heard.push(e.type), addEventListener() { } }, Event: class { constructor(t) { this.type = t; } }, CustomEvent: class { constructor(t) { this.type = t; } }, setTimeout: () => 0, clearTimeout() { }, console,
  };
  win.window = win; vm.createContext(win); win.AL = { L: { active: () => false } };
  for (const [f, code] of src) vm.runInContext(code, win, { filename: f });
  const { E, D: data, habit } = win.AL; data.UNITS.forEach(u => E.buildUnit(u, E.S().settings));
  return { E, habit, heard, ids: Object.keys(E.ITEMS), pass: ms => { now += ms; }, clock: () => new Clock(), state: () => copy(E.S()), merge: o => E.merge(copy(o)) };
};
/* n words that were due on the given day and last seen long ago. */
const words = (n, due = D(25)) => { const ids = device().ids; return Object.fromEntries(ids.slice(0, n).map(id => [id, { lvl: 2, reps: 3, lapses: 0, due, first: 1, last: 1 }])); };
const points = (...days) => ({ days: Object.fromEntries(days.map(d => [D(d), 50])) });
const answer = (d, n, ok = true) => d.E.waiting().slice(0, n).forEach(id => { d.pass(8000); d.E.grade(id, ok); });

test('streaks from before this version are kept, and still counted by their points', () => {
  assert.equal(device(points(21, 22, 23, 24)).E.streak(), 4);
  assert.equal(device(points(21, 22, 23, 24, 25)).E.streak(), 5, 'today already counted');
  const d = device({ ...points(24, 25), items: words(20) }); answer(d, 1);
  assert.equal(d.E.streak(), 2, 'today doesn’t stop counting halfway through the day of the update');
  assert.equal(device({ ...points(14, 15, 19, 20), usedFreezes: [D(17)] }, new Date(2026, 11, 20, 9)).E.streak(), 4, 'an old rest day still covers its day');
});

test('a day counts after ten waiting reviews, not after easy points', () => {
  const d = device({ items: words(30) });
  d.E.award(50, 'Anything'); assert.equal(d.E.day().done, false); assert.equal(d.E.streak(), 0);
  d.E.stepDone('read'); assert.equal(d.E.day().done, false, 'reviews come first while some are waiting');
  answer(d, 9); assert.deepEqual([d.E.day().done, d.E.day().need], [false, 1]);
  answer(d, 1); assert.equal(d.E.day().done, true); assert.equal(d.E.streak(), 1); assert.equal(d.heard.filter(x => x === 'al-day').length, 1);
  answer(d, 5); assert.equal(d.heard.filter(x => x === 'al-day').length, 1, 'said once');
});

test('with fewer than ten waiting, clearing them is enough, and a missed word is not waiting again', () => {
  const d = device({ items: words(3) });
  answer(d, 3, false);
  assert.equal(d.E.dueItems().length, 3, 'the words are still due'); assert.equal(d.E.waiting().length, 0);
  assert.equal(d.E.day().done, true);
});

test('with nothing waiting, ten answers or one step count', () => {
  const a = device(); a.ids.slice(0, 9).forEach(id => a.E.grade(id, true)); assert.equal(a.E.day().need, 1);
  a.E.cardDone('x', true); assert.equal(a.E.day().done, true);
  const b = device(); b.E.stepDone('read'); assert.equal(b.E.day().done, true);
});

test('two days a week can be missed, and a third ends the streak but never the total', () => {
  const on = (...days) => ({ study: Object.fromEntries(days.map(d => [D(d), { n: 12, r: 10, d: 1 }])) });
  const two = device(on(21, 22)); assert.equal(two.E.streak(), 2); assert.equal(two.E.skipsLeft(), 0); assert.equal(two.E.away(), 2);
  const three = device(on(18, 19, 20, 21)); assert.equal(three.E.streak(), 0); assert.equal(three.E.daysStudied(), 4); assert.equal(three.E.away(), 3);
  const over = device(on(15, 16, 17, 18, 21, 22, 23, 24)); assert.equal(over.E.streak(), 8, 'the weekend is that week’s two');
  assert.equal(over.E.skipsLeft(), 2, 'a new week starts with two again');
  assert.equal(device(on(24)).E.skipsLeft(), 2, 'days before the first one don’t use any up');
  assert.equal(device(on(23, 24)).E.away(), 0);
});

test('study days merge the same way round on every device', () => {
  const a = { ...points(20), study: { [D(24)]: { n: 4, r: 4, s: 40 }, [D(25)]: { off: 1 } } }, b = { ...points(20, 21), study: { [D(24)]: { n: 12, r: 10, s: 30, d: 1 } } };
  const A = device(a), B = device(b); const a0 = A.state(), b0 = B.state(); A.merge(b0); B.merge(a0);
  assert.deepEqual(A.state(), B.state());
  assert.deepEqual(A.state().study, { [D(24)]: { n: 12, r: 10, s: 40, d: 1 }, [D(25)]: { off: 1 } });
  assert.equal(A.merge(b0), 0, 'and a second time changes nothing');
});

test('reminders: one a day, only when the day isn’t done, true numbers, and they stop', () => {
  const study = { after: 'maghrib', own: '', at: '18:00' }, items = { ...words(12) };
  const d = device({ items, settings: { study } }); let r = copy(d.habit.reminders());
  assert.equal(r.length, 5); assert.deepEqual(r.map(x => new Date(x.at).getDate()), [25, 26, 27, 28, 29]); assert.equal(new Date(r[0].at).getHours(), 18);
  assert.match(r[0].body, /^12 reviews are ready\. 10 is enough for today\.$/); assert.equal(r[0].title, 'Time for Arabic: after Maghrib');
  assert.ok(r.slice(0, 4).every(x => !/last reminder/.test(x.body))); assert.match(r[4].body, /last reminder until you open the app/);
  answer(d, 10); r = copy(d.habit.reminders());
  assert.equal(new Date(r[0].at).getDate(), 26, 'none today once it counts'); assert.match(r[0].body, /^2 reviews and today counts\.$/);
  const off = device({ items, settings: { study } }); off.E.dayOff(); assert.equal(new Date(off.habit.reminders()[0].at).getDate(), 26);
  assert.equal(new Date(device({ settings: { study } }, new Date(2026, 11, 25, 19)).habit.reminders()[0].at).getDate(), 26, 'nor when the time has passed');
  assert.equal(device().habit.reminders().length, 0);
});

test('the calendar file is one daily entry that ends after four weeks', () => {
  const ics = device({ settings: { study: { after: 'own', own: 'After tea, then; walk', at: '07:05' } } }).habit.calendar();
  assert.match(ics, /DTSTART:20261226T070500\r\n/); assert.match(ics, /RRULE:FREQ=DAILY;COUNT=28\r\n/); assert.match(ics, /DESCRIPTION:After tea\\, then\\; walk\. /);
  assert.ok(ics.startsWith('BEGIN:VCALENDAR\r\n') && ics.endsWith('END:VCALENDAR\r\n') && ics.split('\r\n').every(l => Buffer.byteLength(l) <= 75 || l.startsWith('DESCRIPTION')));
});
