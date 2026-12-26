/* The monthly level check: its texts, how a level is found, when it is due, and two devices taking parts of the same check. */
const test = require('node:test');
const assert = require('node:assert/strict');
const load = require('./load');
const open = () => { const w = load('js/data.js', 'js/store.js', 'js/engine.js', 'js/level.js', 'js/level-data.js'); return w.AL; };

test('every text has five lines, each with its own gap, and three different answers to each question', () => {
  const { D } = open(), L = D.LEVEL, problems = [], units = new Set();
  assert.equal(L.LEVELS.length, 6);
  for (const x of L.TEXTS) {
    if (units.has(x.id)) problems.push(`${x.id} twice`); units.add(x.id);
    if (x.lines.length !== 5 || Object.keys(x.gaps).length !== 5) problems.push(`${x.id}: not five`);
    x.lines.forEach((l, i) => l.forEach(s => { if ((s.match(/\{\w+\}/g) || []).join() !== `{${'abcde'[i]}}`) problems.push(`${x.id} line ${i}: ${s}`); }));
    for (const [g, { q, v }] of Object.entries(x.gaps)) {
      if (!q || v.length !== 3 || new Set(v.map(o => o.say)).size !== 3 || new Set(v.map(o => o.ar)).size !== 3) problems.push(`${x.id} ${g}: choices`);
      v.forEach(o => { if (!/[ء-ي]/.test(o.ar) || /[A-Za-z]/.test(o.ar) || !o.tr || !o.en) problems.push(`${x.id} ${g}: ${o.ar}`); });
      /* من and عن take another vowel before ال. */
      v.forEach(o => { const line = x.lines['abcde'.indexOf(g)][0].replace(`{${g}}`, o.ar); if (/(مِنْ|عَنْ) ال|[لب]ِـ/.test(line)) problems.push(`${x.id} ${g}: ${line}`); });
    }
  }
  for (let n = 1; n <= 6; n++) if (L.TEXTS.filter(x => x.lvl === n).length < 6) problems.push(`level ${n} has too few texts`);
  assert.deepEqual(problems, []); assert.equal(new Set([...L.WRITE, ...L.SPEAK].map(x => x[0])).size, 24);
});

test('a check opens after Unit 8, stays open for two weeks, and comes back after four', () => {
  const { E, level } = open(), day = n => E.addDays(E.today(), n);
  assert.equal(level.due(), false); E.S().units.u8 = { passed: 1 }; assert.equal(level.due(), true);
  E.S().levels = { [day(-5)]: { r: { t: 1, l: 2, q: [] } } }; assert.equal(level.open().id, day(-5)); assert.equal(level.due(), false);
  E.S().levels = { [day(-20)]: { r: { t: 1, l: 2, q: [] } } }; assert.equal(level.open(), null); assert.equal(level.due(), false);
  E.S().levels = { [day(-28)]: { r: { t: 1, l: 2, q: [] } } }; assert.equal(level.due(), true);
  E.S().levels = { [day(-1)]: { x: ['l1-guest'] } }; assert.equal(level.due(), true, 'a part that was left isn’t a check');
});

test('parts of one check done on two devices come together, and a marked answer beats the unmarked one', () => {
  const { E } = open(); E.S().levels = { '2026-12-01': { r: { t: 5, l: 2, q: [] }, w: { t: 5, id: 'w-day', text: 'أ' }, x: ['a', 'b'] } };
  const other = JSON.parse(JSON.stringify(E.snapshot())); other.levels = { '2026-12-01': { w: { t: 6, id: 'w-day', text: 'أ', l: 1 }, l: { t: 3, l: 1, q: [] }, x: ['b', 'c'] } };
  E.merge(other); const c = JSON.parse(JSON.stringify(E.S().levels['2026-12-01']));
  assert.deepEqual([c.r.l, c.l.l, c.w.l, c.x], [2, 1, 1, ['a', 'b', 'c']]); assert.equal(E.merge(other), 0, 'nothing new the second time');
});
