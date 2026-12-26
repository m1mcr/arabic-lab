/* The progress on this device, saved in pieces (js/store.js): nothing may be lost when it is moved there, when saving stops halfway, or when there is no room. */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { ROOT, storage } = require('./load');
const { full, NOW, DAY } = require('./progress');

const OLD = 'arabic-lab-v1', HEAD = 'arabic-lab-v2', copy = x => JSON.parse(JSON.stringify(x));
const code = f => fs.readFileSync(path.join(ROOT, 'js', f), 'utf8');
const { mkStore } = (() => { const window = {}; vm.runInNewContext(code('store.js'), { window }); return window.AL; })();
/* The app's engine on a device that holds these entries. */
const engine = (kept, room) => {
  const win = { localStorage: storage(kept, room), document: { dispatchEvent() { } }, Event: class { }, CustomEvent: class { }, setTimeout: () => 0, clearTimeout() { }, console };
  win.window = win; vm.createContext(win); for (const f of ['data.js', 'store.js', 'engine.js']) vm.runInContext(code(f), win, { filename: f });
  return win.AL.E;
};
const many = n => ({ ...full(), items: Object.fromEntries(Array.from({ length: n }, (_, i) => [`news:w${i}`, { lvl: i % 6, reps: i, lapses: 0, due: '2026-12-20', first: NOW - DAY, last: NOW }])),
  answers: Array.from({ length: 900 }, (_, i) => [NOW - (900 - i) * 3e6, `news:w${i}`, 1, 3, 2, 'type', 0]) });

test('everything comes back as it was, in the same order, and one answer writes only a few small pieces', () => {
  const kept = {}, s = { app: 'arabic-lab', v: 1, ...many(3000), badges: {} }, a = mkStore(storage(kept)); a.save(s);
  assert.deepEqual(copy(mkStore(storage(kept)).load()), copy(s)); assert.equal(JSON.stringify(mkStore(storage(kept)).load().items), JSON.stringify(s.items)); assert.equal(JSON.stringify(mkStore(storage(kept)).load().answers), JSON.stringify(s.answers));
  const b = mkStore(storage(kept)), t = b.load(), was = { ...kept };
  t.items['news:w7'].lvl++; t.answers.push([NOW, 'news:w7', 1, 3, 2, 'type', 0]); t.answers.shift(); t.points++; b.save(t);
  const wrote = Object.keys(kept).filter(k => kept[k] !== was[k]), size = wrote.reduce((n, k) => n + kept[k].length, 0), all = Object.values(kept).join('').length;
  assert.ok(wrote.length <= 5 && size < all / 15, `${wrote.length} pieces, ${size} of ${all} characters`); assert.equal(b.save(t), 1, 'nothing changed: only the head');
  assert.deepEqual(copy(mkStore(storage(kept)).load()), copy(t));
});

test('after any run of changes, what is read back is what was saved', () => {
  let seed = 7; const rnd = n => (seed = (seed * 48271) % 2147483647) % n, kept = {}; let a = mkStore(storage(kept)), s = { app: 'arabic-lab', v: 1, items: {}, answers: [], cards: {}, settings: {} };
  for (let i = 0; i < 1500; i++) {
    const id = `w${rnd(300)}`, k = rnd(12);
    if (k < 4) s.items[id] = { lvl: rnd(5), due: 'x' }; else if (k === 4) delete s.items[id]; else if (k === 5 && s.items[id]) s.items[id].ok = !s.items[id].ok; else if (k === 6 && s.items[id]) delete s.items[id].ok;
    else if (k === 7) { s.answers.push([i * 4e6, id]); s.answers = s.answers.slice(-200); } else if (k === 8) (s.cards = s.cards || {})[id] = { k: 1, l: [rnd(3), [1]] }; else if (k === 9) s.quran = { s: rnd(9), a: 1 };
    else if (k === 10 && !rnd(20)) { delete s.cards; delete s.quran; s.answers = []; } else if (k === 11 && !rnd(20)) s.items = {};
    a.save(s); if (!rnd(9)) { a = mkStore(storage(kept)); const back = a.load(); assert.deepEqual(copy(back), copy(s), `after ${i}`); s = back; }
  }
});

test('if saving stops anywhere, every word is there as it was before or after', () => {
  const kept = {}, s = { app: 'arabic-lab', v: 1, ...many(400) }; mkStore(storage(kept)).save(s);
  for (let stop = 0; stop < 60; stop += 3) {
    const now = { ...kept }, box = storage(now), set = box.setItem; let n = 0; box.setItem = (k, v) => { if (n++ >= stop) throw new Error('cut off'); set(k, v); };
    const a = mkStore(box), t = a.load(); for (const r of Object.values(t.items)) r.lvl = 9; t.era = NOW; t.points = 1; assert.throws(() => a.save(t));
    const back = mkStore(storage(now)).load(); assert.deepEqual(Object.keys(back.items), Object.keys(s.items)); assert.ok(Object.entries(back.items).every(([k, r]) => r.lvl === 9 || r.lvl === s.items[k].lvl)); assert.equal(back.era, s.era, 'the new era is announced last');
    box.setItem = set; a.save(t); assert.deepEqual(copy(mkStore(storage(now)).load()), copy(t), 'the next save finishes it');
  }
});

test('progress from before moves over whole, and the old entry stays until it is let go', () => {
  const kept = { [OLD]: JSON.stringify({ app: 'arabic-lab', v: 1, ...full() }) }, alone = copy(engine({ ...kept }).S()), E = engine(kept);
  assert.equal(E.oldEntry, true); assert.ok(kept[OLD] && kept[HEAD]); assert.equal(E.S().items.La.lvl, 2);
  E.save(); E.dropOld(); assert.equal(kept[OLD], undefined); const back = copy(engine(kept).S()); assert.deepEqual({ ...back, t: 0 }, { ...alone, t: 0 });
});

test('progress made in an older version since is added, and progress from before a fresh start is not', () => {
  const kept = { [OLD]: JSON.stringify({ app: 'arabic-lab', v: 1, ...full() }) }; engine(kept).dropOld();
  kept[OLD] = JSON.stringify({ app: 'arabic-lab', v: 1, ...full(), items: { Lb: { lvl: 1, reps: 1, due: '2026-12-20', last: NOW } } }); let E = engine(kept);
  assert.ok(E.S().items.La && E.S().items.Lb); E.reset(); E = engine(kept); assert.deepEqual(Object.keys(E.S().items), []); assert.equal(E.S().earned, 0);
});

test('with no room to move, it stays in one entry and nothing is lost', () => {
  const s = JSON.stringify({ app: 'arabic-lab', v: 1, ...many(500) }), kept = { [OLD]: s }, E = engine(kept, s.length * 1.4);
  assert.deepEqual(Object.keys(kept), [OLD]); E.learn('Lb'); E.save(); assert.equal(E.trouble, ''); assert.ok(engine(kept, s.length * 1.4).S().items.Lb);
  const later = engine(kept); assert.ok(later.S().items.Lb && kept[HEAD]); assert.equal(Object.keys(later.S().items).length, Object.keys(E.S().items).length);
});

const WORDS = Array.from({ length: 80 }, (_, i) => 'w' + i);
test('a full device says so, keeps what it had, and saves again once there is room', () => {
  const kept = {}, one = engine(kept); one.learn('La'); one.save(); const size = Object.entries(kept).join('').length, E = engine(kept, size + 60);
  WORDS.forEach(E.learn); E.save(); assert.equal(E.trouble, 'full'); assert.ok(engine(kept).S().items.La);
  /* An old entry makes room by itself. */
  const crowd = { ...kept, 'arabic-lab-damaged/x': 'x'.repeat(40000) }, F = engine(crowd, size + 40500); WORDS.forEach(F.learn); F.save(); assert.equal(F.trouble, ''); assert.equal(Object.keys(engine(crowd).S().items).length, 81);
});

test('a damaged piece costs only itself, and is put aside', () => {
  const kept = {}; mkStore(storage(kept)).save({ app: 'arabic-lab', v: 1, ...many(640) }); const part = Object.keys(kept).find(k => k.startsWith(`${HEAD}/items.`)), n = JSON.parse(kept[part]).length;
  for (const broken of ['[[0,"news:w', '{"a":1}', '[null]']) {
    const now = { ...kept, [part]: broken }, E = engine(now); assert.equal(E.trouble, 'unreadable'); assert.equal(Object.keys(E.S().items).filter(k => k.startsWith('news:w')).length, 640 - n); assert.equal(E.S().points, 90);
    E.save(); assert.ok(Object.entries(now).some(([k, v]) => k.startsWith('arabic-lab-damaged/') && v === broken)); assert.equal(engine(now).trouble, '');
  }
  const head = { ...kept, [HEAD]: '{"app"' }, E = engine(head); assert.equal(E.trouble, 'unreadable'); assert.equal(Object.keys(E.S().items).filter(k => k.startsWith('news:w')).length, 640);
});
