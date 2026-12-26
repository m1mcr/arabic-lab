/* The diary, the mistake notebook, memory hooks and word partners, in a real browser. Claude's answers are made up here. */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');
const { chromium } = require('playwright');
const load = require('./load');

const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8' };
let server, browser, base;
test.before(async () => {
  server = http.createServer((req, res) => {
    const file = path.join(load.ROOT, req.url === '/' ? 'index.html' : path.normalize(decodeURIComponent(req.url.split('?')[0])));
    fs.readFile(file, (err, body) => { res.writeHead(err ? 404 : 200, { 'Content-Type': TYPES[path.extname(file)] || 'application/octet-stream' }); res.end(err ? '' : body); });
  });
  await new Promise(done => server.listen(0, '127.0.0.1', done));
  base = `http://127.0.0.1:${server.address().port}/`;
  browser = await chromium.launch({ channel: 'chrome' }).catch(() => chromium.launch());
});
test.after(async () => { if (browser) await browser.close(); server.close(); });

const ANSWER = { sentences: [{ better: 'ذَهَبْتُ إِلَى السُّوقِ أَمْسِ.', tr: 'dhahabtu ilā s-sūqi amsi', en: 'I went to the market yesterday.' }, { better: 'اِشْتَرَيْتُ سَيَّارَةً جَدِيدَةً.', tr: 'ishtaraytu sayyāratan jadīdatan', en: 'I bought a new car.' }],
  mistakes: [{ s: 0, type: 'prep', wrong: 'في السوق', right: 'إِلَى السُّوقِ', tr: 'ilā s-sūqi', en: 'to the market', why: 'You go “to” a place with ilā.', other: 'عَلَى السُّوقِ' },
    { s: 1, type: 'gender', wrong: 'جديد', right: 'جَدِيدَةً', tr: 'jadīdatan', en: 'new', why: 'sayyāra is feminine.', other: '' },
    { s: 1, type: 'gender', wrong: 'كلمة ليست هنا', right: 'جَدِيدَةً', why: 'Never written by them.' },
    { s: 0, type: 'spelling', wrong: 'امس', right: 'أَمْسِ', why: 'Only marks and a hamza.' }, { s: 1, type: 'word', wrong: 'اشتريت', right: 'غَائِبٌ', why: 'Not in the line.' }], good: 'You put the verb first.' };
const TEXT = 'ذهبت في السوق امس. اشتريت سيارة جديد.';
const openApp = async (t, { claude = true, passed = true, viewport } = {}) => {
  const context = await browser.newContext(viewport ? { viewport } : {}); t.after(() => context.close());
  const page = await context.newPage(), errors = [];
  page.on('pageerror', e => errors.push(e.message)); page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  await page.route(u => u.origin !== new URL(base).origin, r => r.fulfill({ status: 200, contentType: 'text/css', body: '' }));
  if (claude) await page.addInitScript(a => { window.asked = []; window.claude = { use: async n => n === 'sample' ? async q => { window.asked.push(q); if (window.failing) throw { code: 'rate_limited' }; return { text: '```json\n' + a + '\n```' }; } : null }; }, JSON.stringify(ANSWER));
  await page.goto(base);
  if (passed) await page.evaluate(() => { const { D, E } = window.AL; E.applyPlacement(D.UNITS.map(u => u.id)); E.save(); });
  await page.evaluate(() => window.AL.E.initAI());
  return { page, errors };
};
const go = async (page, hash) => { await page.evaluate(h => { location.hash = h; }, hash); await page.waitForTimeout(60); };
const S = page => page.evaluate(() => JSON.parse(JSON.stringify(window.AL.E.S())));

test('a diary entry is corrected, only real mistakes are kept, and they come back in review', async t => {
  const { page, errors } = await openApp(t);
  await go(page, 'diary');
  await page.fill('#dtext', TEXT); await page.click('[data-di=done]');
  await page.waitForSelector('[data-di=open]');
  const first = await page.innerText('.dnow');
  assert.match(first, /2 things to look at/); assert.ok(!first.includes('جَدِيدَةً'), 'the answers stay hidden at first');
  assert.equal(await page.$$eval('.dnow mark', m => m.length), 2);
  assert.ok((await page.evaluate(() => window.asked[0])).includes(TEXT));
  await page.click('[data-di=open]');
  assert.match(await page.innerText('.dnow'), /I bought a new car/);
  const s = await S(page), ids = Object.keys(s.mistakes);
  assert.equal(ids.length, 2, 'one not in the text, one of marks only and one not in its line are left out');
  assert.ok(await page.evaluate(ids => ids.every(id => window.AL.E.S().items['mistake:' + id].due === window.AL.E.addDays(window.AL.E.today(), 1)), ids), 'the first review is the next day');
  /* As questions: with choices, then typed. */
  for (const [type, id] of [['ask', ids[0]], ['ask', ids[1]], ['type', ids[0]]]) {
    const r = await page.evaluate(([type, id]) => { const { E, L } = window.AL, it = E.item('mistake:' + id); L.start({ title: 'x', mode: 'practice', steps: [L.question(it, type, 'practice')] }); const run = document.querySelector('.run'), out = { text: run.innerText, opts: run.querySelectorAll('.opt').length, gap: run.querySelectorAll('.gapline').length, right: L.peek().opts ? L.peek().opts.findIndex(o => o.id === it.id) : -1, ar: it.ar }; return out; }, [type, id]);
    assert.equal(r.gap, 1); assert.doesNotMatch(r.text, /undefined|NaN/);
    if (type === 'ask') { assert.ok(r.opts >= 3); await page.waitForTimeout(750); await page.click(`.run .opt >> nth=${r.right}`); await page.waitForSelector('.runf.ok'); }
    else { await page.fill('#dictin', r.ar); await page.waitForTimeout(750); await page.click('.run [data-a=check]'); await page.waitForSelector('.runf.ok'); }
    await page.click('.run [data-a=quit]'); await page.click('.veil .btn.b');
  }
  assert.deepEqual(errors, []);
});

test('the notebook spots a kind that repeats, teaches it, and lets a wrong correction be taken out', async t => {
  const { page, errors } = await openApp(t);
  await page.evaluate(() => { const m = (wrong, right, line) => ({ type: 'gender', wrong, right, en: 'x', why: 'y', line, lineEn: 'z' }); window.AL.mistakes.add([m('جديد', 'جَدِيدَةٌ', 'سَيَّارَةٌ جَدِيدَةٌ'), m('كبير', 'كَبِيرَةٌ', 'مَدِينَةٌ كَبِيرَةٌ')], { from: 'call', kind: 'egy' }); });
  await go(page, 'mistakes');
  assert.match(await page.innerText('.mpats'), /Masculine and feminine/);
  await go(page, 'mistakes/gender'); assert.equal(await page.$$eval('.mlist .mrow', x => x.length), 2);
  await page.click('[data-mk=lesson]'); assert.ok(await page.$('.run .gapline')); await page.click('.run [data-a=quit]'); await page.click('.veil .btn.b');
  await page.click('[data-mk=drop]'); await page.click('.veil .btn.b');
  assert.equal(await page.evaluate(() => window.AL.mistakes.list().length), 1);
  assert.equal(await page.evaluate(() => window.AL.mistakes.add([{ type: 'gender', wrong: 'جديد', right: 'جَدِيدَةٌ', line: 'سَيَّارَةٌ جَدِيدَةٌ' }], { kind: 'egy' })), 1);
  assert.equal(await page.evaluate(() => window.AL.mistakes.list().length), 1, 'the same mistake again is one record');
  /* Put right on three days. */
  const fixed = await page.evaluate(() => { const M = window.AL.mistakes, id = M.list()[0].id; window.AL.E.S().items['mistake:' + id].lvl = 3; M.fixed(window.AL.E.item('mistake:' + id)); return M.fixedSince(0); });
  assert.deepEqual(fixed.map(x => x.type), ['gender']);
  /* Every lesson opens. */
  for (const k of await page.evaluate(() => window.AL.mistakes.KINDS)) { await go(page, 'mistakes/' + k); assert.doesNotMatch(await page.innerText('#main'), /undefined|NaN/); }
  assert.deepEqual(errors, []);
});

test('a word picked instead of another is practised side by side, and leaves the list after three days', async t => {
  const { page, errors } = await openApp(t);
  const pick = () => page.evaluate(() => window.AL.mistakes.missed(window.AL.E.item('bayt'), { type: 'ar-en', picked: window.AL.E.item('bint') }));
  await pick(); assert.ok(await page.evaluate(() => window.AL.mistakes.mixed().length) <= 1); await pick();
  assert.equal(await page.evaluate(() => window.AL.mistakes.rival(window.AL.E.item('bayt')).id), 'bint');
  await go(page, 'mistakes'); await page.click('.pairb');
  await page.click('[data-mk=next]');
  for (let i = 0; i < 4; i++) { const n = await page.evaluate(() => { const show = document.querySelector('.vqask').innerText, W = ['bayt', 'bint'].map(window.AL.E.item), it = W.find(w => show.includes(w.ar) || show.includes(w.en)); return [...document.querySelectorAll('.opt')].findIndex(o => o.innerText.includes(it.ar) || o.innerText.includes(it.en)); }); await page.click(`.opt >> nth=${n}`); await page.click('[data-mk=next]'); }
  assert.match(await page.innerText('.pxend'), /4 of 4/);
  assert.equal((await S(page)).mixups['bayt|bint'].r, 1);
  await page.evaluate(() => { window.AL.E.S().mixups['bayt|bint'].r = 3; }); assert.equal(await page.evaluate(() => window.AL.mistakes.mixed().length), 0);
  await page.evaluate(() => window.AL.mistakes.missed(window.AL.E.item('halib'), { type: 'type', typed: 'هليب' }));
  assert.equal((await S(page)).slips['ه>ح'].n, 1);
  assert.deepEqual(errors, []);
});

test('a memory hook is offered after a second miss, kept, and shown when asked for', async t => {
  const { page, errors } = await openApp(t);
  const ask = () => page.evaluate(() => { const { E, L } = window.AL; L.start({ title: 'x', mode: 'practice', steps: [L.question(E.item('bab'), 'ar-en', 'practice')] }); return L.peek().opts.findIndex(o => o.id !== 'bab'); });
  await page.evaluate(() => { window.AL.E.S().items.bab.lapses = 1; });
  const wrong = await ask(); await page.waitForTimeout(750); await page.click(`.run .opt >> nth=${wrong}`);
  await page.fill('form.hook input', 'A baby knocks at the <b>door'); await page.click('form.hook button'); assert.match(await page.innerText('.hook'), /knocks at the <b>door/);
  await ask(); assert.ok(!await page.$('.hook')); await page.click('[data-hk=show]'); assert.match(await page.innerText('.hook'), /knocks/);
  assert.equal(await page.evaluate(() => window.AL.L.peek().helped), true);
  assert.deepEqual(errors, []);
});

test('partners are learned five at a time, and an opposite opens only when its first word is learned', async t => {
  const { page, errors } = await openApp(t);
  await go(page, 'partners'); await page.click('[data-pt=learn]'); assert.match(await page.innerText('.run'), /New word pair/); await page.click('.run [data-a=quit]'); await page.click('.veil .btn.b');
  await go(page, 'partners/opposites'); assert.ok(!await page.$('[data-pt=learn2]'));
  await page.evaluate(() => { window.AL.E.S().items['adj-kabir'].lvl = 3; window.AL.E.S().items.dhahaba.lvl = 3; window.AL.render(); });
  assert.match(await page.innerText('.learnbar'), /3 ready/); await page.click('[data-pt=learn2]'); assert.match(await page.innerText('.run'), /ṣaghīrun/);
  /* Every pair and every drill can be asked, with one right answer. */
  const bad = await page.evaluate(() => {
    const { D, E, L } = window.AL, ids = [...D.PARTNERS.map(x => 'partner:' + x[0]), ...D.TWINS.flatMap(x => x.q ? [`twin:${x.k}.1`, `twin:${x.k}.2`] : [`twin:${x.k}`]), ...Object.entries(D.MISTAKES).flatMap(([k, m]) => m.drills.map((_, i) => `mistake:d.${k}.${i}`))], out = [];
    for (const id of ids) for (const type of ['ask', 'type']) { const it = E.item(id); if (!it) { out.push(id); continue; } L.start({ title: 'x', mode: 'practice', steps: [L.question(it, type, 'practice')] }); const run = document.querySelector('.run'), o = L.peek().opts; if (/undefined|NaN|\*|___/.test(run.innerText)) out.push(id + ' text'); if (type === 'ask' && (o.length < 2 || o.filter(x => x.id === id).length !== 1 || new Set(o.map(x => x.ar)).size !== o.length)) out.push(id + ' choices'); }
    return out;
  });
  assert.deepEqual(bad, []); assert.deepEqual(errors, []);
});

test('without Claude, or when it is busy, the entry is kept, and deleting one leaves nothing of it', async t => {
  const a = await openApp(t, { claude: false, passed: false });
  await go(a.page, 'diary'); await a.page.fill('#dtext', 'Hello <img src=x onerror=boom()> بيت'); await go(a.page, 'path'); await go(a.page, 'diary');
  assert.match(await a.page.inputValue('#dtext'), /Hello/, 'the draft is kept'); await a.page.click('[data-di=done]');
  assert.match(await a.page.innerText('.dnow'), /Saved[\s\S]*<img/); assert.deepEqual(a.errors, []);
  const { page, errors } = await openApp(t);
  await page.evaluate(() => { window.failing = true; }); await go(page, 'diary'); await page.fill('#dtext', TEXT); await page.click('[data-di=done]'); await page.waitForSelector('.dnow [role=alert]');
  await page.evaluate(() => { window.failing = false; }); await page.click('[data-di=fix]'); await page.waitForSelector('[data-di=open]'); await page.click('[data-di=open]'); await page.click('[data-di=new]');
  await page.click('.dent summary'); await page.click('.dent [data-di=del]'); await page.click('.veil .btn.b');
  assert.ok(!JSON.stringify(await S(page)).includes('السوق'), 'no part of it is left'); assert.deepEqual(errors, []);
});

test('the new pages fit a small phone', async t => {
  const { page, errors } = await openApp(t, { viewport: { width: 360, height: 740 } });
  await page.evaluate(() => { const M = window.AL.mistakes; M.add([{ type: 'gender', wrong: 'جديد', right: 'جَدِيدَةٌ', en: 'new', why: 'y', line: 'سَيَّارَةٌ جَدِيدَةٌ' }]); for (let i = 0; i < 2; i++) M.missed(window.AL.E.item('bayt'), { picked: window.AL.E.item('bint') }); });
  for (const h of ['diary', 'mistakes', 'mistakes/gender', 'partners', 'partners/opposites']) { await go(page, h); assert.ok(await page.evaluate(() => document.documentElement.scrollWidth) <= 360, h + ' is too wide'); }
  assert.deepEqual(errors, []);
});
