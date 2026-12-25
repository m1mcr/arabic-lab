/* Themes, your own colours and fonts (js/look.js): every combination can be read, and odd saved values can't break the page. */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const load = require('./load');

const { look: K } = load('js/look.js').AL;
const HEX = /^#[0-9a-f]{6}$/;
/* Text, what it is written on, and the least contrast. */
const PAIRS = [['ink', 'bg', 4.5], ['ink', 'card', 4.5], ['ink', 'pan2', 4.5], ['mut', 'bg', 4.4], ['mut', 'card', 4.4], ['mut', 'pan', 4.4], ['lapis2', 'card', 4.5], ['on-2', 'lapis2', 4.5], ['#ffffff', 'lapis', 4.5], ['#ffffff', 'band', 4.5], ['band-t', 'band', 4.5],
  ['on-p', 'orange', 3], ['orange', 'card', 3], ['#1d1503', 'gold', 4.5], ['gold-t', 'yel', 4.5], ['ok', 'sage', 4.5], ['bad', 'bad-s', 4.5], ['ink', 'peach', 4], ['ink', 'yel', 4], ['ink', 'sage', 4], ['ink', 'sky', 4], ['ink', 'hon', 4]];
const unread = (s, d, fixed) => { const p = K.palette(s, d, fixed), at = n => n[0] === '#' ? n : p[n]; return PAIRS.filter(([a, b, least]) => K.contrast(at(a), at(b)) < least).map(([a, b]) => `${a} on ${b}: ${K.contrast(at(a), at(b)).toFixed(2)}`); };

test('every theme can be read, light and dark', () => {
  const problems = [];
  for (const [k, t] of Object.entries(K.THEMES)) for (const d of [0, 1]) problems.push(...unread(K.seeds(k, {}, d), d, t.fixed).map(x => `${k} ${d ? 'dark' : 'light'}: ${x}`));
  assert.deepEqual(problems, []);
});

test('any colours someone picks can still be read', () => {
  const some = ['#000000', '#ffffff', '#ffff00', '#0000ff', '#ff0000', '#00ff00', '#808080', '#ffe0f0', '#201040'], problems = [];
  for (const accent of some) for (const second of some) for (const gold of some) for (const ink of some) for (const [d, papers] of [[0, ['#ffffff', '#ffd0d0', '#a0a0a0', '#ffff00']], [1, ['#000000', '#402040', '#003366']]])
    for (const paper of papers) problems.push(...unread({ accent, second, gold, ink, paper }, d).map(x => `${[accent, second, gold, ink, paper]}: ${x}`));
  assert.deepEqual(problems.slice(0, 10), []);
});

test('the original look changes nothing, and your changes to it touch only what they should', () => {
  assert.equal(Object.keys(K.colours('cream', {})).length, 0);
  assert.deepEqual(Object.keys(K.colours('cream', { accent: '#2563c9' })).sort(), ['orange', 'orange-d', 'peach']);
});

test('only real colours are used from saved progress', () => {
  assert.equal(K.hex(' E76642 '), '#e76642'); assert.equal(K.hex('#abc'), '#aabbcc');
  for (const bad of ['red', '#12345', 'url(x)', '#zzzzzz', null, undefined, {}]) assert.equal(K.hex(bad), null);
  for (const own of [{ accent: 'x', paper: 'y', ink: { 0: 5 } }, { paper: null }]) for (const v of Object.values(K.seeds('sea', own, 0))) assert.match(v, HEX);
});

test('every font to choose has its file, with its licence', () => {
  for (const id of Object.keys(K.FILES)) {
    const src = fs.readFileSync(path.join(load.ROOT, 'js', `font-${id}.js`), 'utf8');
    assert.match(src, /SIL OPEN FONT LICENSE Version 1\.1/i);
    for (const [weight, range, data] of load(`js/font-${id}.js`).AL_FONTS[id]) { assert.match(weight, /^\d+( \d+)?$/); assert.match(range, /^U\+/); assert.equal(Buffer.from(data, 'base64').subarray(0, 4).toString(), 'wOF2'); }
  }
  const hands = fs.readFileSync(path.join(load.ROOT, 'js', 'hands.js'), 'utf8'), used = Object.values(K.FONTS).flatMap(Object.keys).concat(Object.keys(K.FILES).filter(id => hands.includes(`'${id}'`)));   /* some are only for the lettering page */
  assert.deepEqual(Object.keys(K.FILES).filter(id => !used.includes(id)), []);
});
