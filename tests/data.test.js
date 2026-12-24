/* Checks that the course data holds together: nothing missing, nothing pointing at something that isn't there.
   It can't tell whether the Arabic itself is right: that needs the books or a native speaker. */
const test = require('node:test');
const assert = require('node:assert/strict');
const load = require('./load');

const { AL, AL_FREQ } = load('js/data.js', 'js/freq.js', 'js/engine.js');
const { D, E } = AL;
D.UNITS.forEach(u => E.buildUnit(u, {}));

const unitIds = new Set(D.UNITS.map(u => u.id));
const vocab = Object.values(D.VOCAB).flat();
const words = [...vocab, ...D.PRAYER, ...D.QWORDS, ...D.ROOTS.flatMap(r => r.words), ...D.PAIRS.flatMap(p => [p.a, p.b])];

const ARABIC = /[\u0621-\u064A\u0671]/;
const LATIN = /[A-Za-z\u00C0-\u024F\u1E00-\u1EFF]/;
const text = x => typeof x === 'string' && x.trim() !== '';
/* Collects every problem, so one run shows the whole list and not just the first. */
const none = (problems, what) => assert.deepEqual([...problems], [], what);
const repeats = list => list.filter((x, i) => list.indexOf(x) !== i);

test('every word has Arabic, a transliteration and a meaning', () => {
  assert.ok(words.length > 500, `only ${words.length} words loaded`);
  none(words.filter(x => !text(x.id) || !text(x.tr) || !text(x.en)).map(x => x.id || x.ar), 'words with an empty field');
  none(words.filter(x => !ARABIC.test(x.ar)).map(x => x.id), 'words with no Arabic');
  none(words.filter(x => LATIN.test(x.ar)).map(x => x.id), 'words with Latin letters inside the Arabic');
  none(words.filter(x => ARABIC.test(x.tr)).map(x => x.id), 'transliterations with Arabic letters in them');
  none(words.filter(x => !['fusha', 'quran', 'egy', 'lev'].includes(x.tag)).map(x => x.id), 'words with an unknown tag');
});

test('ids are unique, because saved progress points at them', () => {
  const ids = [...words, ...D.MARKS, ...D.PAIRS].map(x => x.id);
  none(repeats(ids), 'repeated item ids');
  none(repeats(D.UNITS.map(u => u.id)), 'repeated unit ids');
  none(repeats(D.STORIES.map(s => s.id)), 'repeated story ids');
  none(repeats(D.GRAMMAR.map(g => g.id)), 'repeated grammar ids');
});

test('every unit from Unit 6 on has things to say aloud', () => {
  const said = Object.entries(D.SAY).flatMap(([u, ids]) => ids.split(' ').map(id => [u, id]));
  none(said.filter(([u, id]) => !E.ITEMS[id] || E.ITEMS[id].unit !== u).map(x => x.join(' ')), 'say-it-aloud ids that are not in that unit');
  none(repeats(said.map(x => x[1])), 'say-it-aloud ids listed twice');
  const path = D.UNITS.filter(u => !u.branch), from = path.findIndex(u => u.id === 'u6');
  none(path.slice(from).filter(u => E.unitItems[u.id].filter(x => x.speak).length < 6).map(u => u.id), 'units with fewer than six things to say');
  none(Object.values(E.ITEMS).filter(x => x.speak && x.ar.includes('…')).map(x => x.id), 'unfinished phrases to say');
});

test('speech is compared fairly', () => {
  const close = (said, id) => E.similar(said, E.ITEMS[id].ar) >= 0.7;
  assert.ok(close('ثلاثة كتب', 'n-3kutub'));
  assert.ok(close('٣ كتب', 'n-3kutub') && close('3 كتب', 'n-3kutub'), 'numbers written as digits');
  assert.ok(close('الساعة ٤:٣٠', 'tm-half'), 'times written as digits');
  assert.ok(close('10', 'n10') && close('١٠٠', 'n100') && !close('٧', 'n10'));
  assert.ok(!close('شكرا', 'ps-market') && !close('', 'n1'));
});

test('suggested replies point at a real phrase', () => {
  none(vocab.filter(x => x.reply && !E.ITEMS[x.reply]).map(x => `${x.id} -> ${x.reply}`), 'replies that lead nowhere');
});

test('every unit has content and can be reached', () => {
  none(D.UNITS.filter(u => !text(u.title) || !text(u.goal) || !text(u.intro) || !text(u.n)).map(u => u.id), 'units with a missing title, goal, intro or number');
  none(D.UNITS.filter(u => !(E.unitItems[u.id] || []).length).map(u => u.id), 'units with nothing to learn');
  none(D.UNITS.filter(u => u.req && !unitIds.has(u.req)).map(u => u.id), 'units that unlock after a unit that does not exist');
  none(Object.keys(D.VOCAB).filter(k => !D.UNITS.some(u => u.words === k)), 'word lists no unit teaches');

  const open = new Set();
  let grew = true;
  while (grew) {
    grew = false;
    for (const u of D.UNITS) if (!open.has(u.id) && (!u.req || open.has(u.req))) { open.add(u.id); grew = true; }
  }
  none([...unitIds].filter(id => !open.has(id)), 'units that can never be unlocked');
});

test('all 28 letters are taught, once each', () => {
  const taught = D.UNITS.flatMap(u => u.letters || []);
  assert.equal(Object.keys(D.LETTERS).length, 28);
  none(repeats(taught), 'letters taught twice');
  none(Object.keys(D.LETTERS).filter(ch => !taught.includes(ch)), 'letters no unit teaches');
  none(Object.keys(D.LETTERS).filter(ch => !D.LETTER_EX[ch]), 'letters with no example word');
});

test('the level test, grammar and links to units all use real units', () => {
  none(D.PLACEMENT.flatMap(p => p.units).filter(id => !unitIds.has(id)), 'level test units');
  none(D.PLACEMENT.filter(p => p.units.flatMap(id => E.unitItems[id] || []).length < 5).map(p => p.id), 'levels with fewer than five things to ask');
  none(D.GRAMMAR.flatMap(g => g.units).filter(id => !unitIds.has(id)), 'grammar units');
  none(D.IMMERSE.map(x => x.req).filter(id => !unitIds.has(id)), 'immersion units');
});

test('every grammar topic has a check with one valid answer', () => {
  none(D.GRAMMAR.filter(g => !D.GCHECK[g.id]).map(g => g.id), 'topics with no check');
  none(Object.keys(D.GCHECK).filter(id => !D.GRAMMAR.some(g => g.id === id)), 'checks with no topic');
  none(Object.entries(D.GCHECK).filter(([, [q, options, right, why]]) =>
    !text(q) || !text(why) || options.length < 2 || repeats(options).length || !options.every(text) || !text(options[right])).map(([id]) => id), 'broken checks');
});

test('every story is complete and every word in it can be tapped', () => {
  for (const s of D.STORIES) {
    assert.ok(unitIds.has(s.req), `${s.id} opens after a unit that does not exist: ${s.req}`);
    none(s.lines.filter(l => l.length !== 4 || !l.slice(1).every(text) || !ARABIC.test(l[1])).map(l => l[1]), `${s.id}: incomplete lines`);
    none(s.qs.filter(([q, options]) => !text(q) || options.length < 2 || !options.every(text) || repeats(options).length).map(([q]) => q), `${s.id}: broken questions`);
    none(E.pieces(s).flat().filter(p => p.src === 'none' && ARABIC.test(p.text)).map(p => p.text), `${s.id}: words with no meaning to show`);
  }
});

test('the reference tables have no gaps', () => {
  none(D.THREE.filter(r => r.length !== 7 || !r.every(text)).map(r => r[0]), 'three-way phrases');
  none(D.CONJS.filter(c => c.rows.length !== 8 || !c.rows.every(r => r.length === 8 && r.every(text))).map(c => c.en), 'verb tables');
  none(Object.entries(D.SURAS).flatMap(([k, s]) => s.ayat.flatMap((ay, i) => ay.filter(w => w.length !== 4 || !w.slice(0, 3).every(text)).map(() => `${k} ${i + 1}`))), 'words of the sūras');
  assert.equal(D.VFORMS.length, 10);
  none(D.VFORMS.filter(f => f.p.length !== 4 || f.ex.length !== 4 || !text(f.en)).map(f => f.n), 'verb forms');
});

test('the word frequency list has 10,000 different words', () => {
  assert.equal(AL_FREQ.length, 10000);
  assert.equal(new Set(AL_FREQ.map(r => r[0])).size, 10000);
  none(AL_FREQ.filter(r => r.length !== 3 || !/^[\u0600-\u06FF\s]+$/.test(r[0])).map(r => r[0]), 'broken rows');
});
