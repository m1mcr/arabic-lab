/* “Why?” after a wrong answer, and Check my handwriting, in a real browser. Claude's answers are made up here: what is checked is what the app
   sends, when it sends it, and what it does with the answer. */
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

const openApp = async (t, { claude = true, viewport } = {}) => {
  const context = await browser.newContext(viewport ? { viewport } : {}); t.after(() => context.close());
  const page = await context.newPage(), errors = [];
  page.on('pageerror', e => errors.push(e.message)); page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  await page.route(u => u.origin !== new URL(base).origin, r => r.fulfill({ status: 200, contentType: 'text/css', body: '' }));
  if (claude) await page.addInitScript(() => { window.asked = []; window.replies = []; window.claude = { use: async n => n !== 'sample' ? null : async (q, o = {}) => { window.asked.push({ q, images: (o.images || []).map(b => b.type) }); const r = window.replies.shift(); if (!r || r.code) throw r || new Error('nothing'); return { text: r }; } }; });
  await page.goto(base);
  await page.evaluate(() => { const { D, E } = window.AL; E.applyPlacement(D.UNITS.map(u => u.id)); E.save(); return E.initAI(); });
  return { page, errors };
};
const go = async (page, hash) => { await page.evaluate(h => { location.hash = h; }, hash); await page.waitForTimeout(80); };
const reply = (page, ...r) => page.evaluate(r => { window.replies.push(...r); }, r);
const asked = page => page.evaluate(() => window.asked);
/* One question of a kind, answered wrongly. */
const miss = async (page, type, mode = 'practice') => {
  const right = await page.evaluate(([type, mode]) => { const { E, L } = window.AL, it = Object.values(E.ITEMS).find(x => x.kind === 'word' && x.tag === 'fusha' && L.canDict(x) && L.typesFor(x, 'practice').includes(type === 'type' ? 'spell' : type)); L.start({ title: 'x' + Math.random(), mode, steps: [L.question(it, type, mode), L.question(it, 'ar-en', mode)] }); return { id: it.id, ar: it.ar, en: it.en }; }, [type, mode]);
  await page.waitForTimeout(750);
  if (type === 'type') { await page.fill('#dictin', 'ببب'); await page.click('[data-a=check]'); return Object.assign(right, { mine: 'ببب' }); }
  const at = await page.evaluate(() => { const st = window.AL.L.peek(), i = st.opts.findIndex(o => o.id !== st.it.id); return { i, mine: st.opts[i].en }; });
  await page.click(`.run .opt >> nth=${at.i}`); await page.waitForSelector('.runf.bad'); return Object.assign(right, at);
};

test('Why? explains the mistake that was made, and takes a follow-up', async t => {
  const { page, errors } = await openApp(t), w = await miss(page, 'ar-en');
  assert.equal((await asked(page)).length, 0, 'nothing is sent before the press');
  await reply(page, 'You chose the wrong one.\n\nThe word is **كِتَاب** (kitāb). <img src=x onerror=alert(1)>'); await page.click('.runf [data-why=ask]'); await page.waitForSelector('.whyp form');
  const [first] = await asked(page); for (const s of [w.ar, w.en, w.mine]) assert.ok(first.q.includes(s), `${s} is sent`);
  assert.equal(await page.$$eval('.whyp img', x => x.length), 0, 'the answer is text, not markup'); assert.ok(!(await page.innerText('.whyp')).includes('**'));
  assert.equal(await page.$eval('.whyp .ar', x => x.textContent), 'كِتَاب');
  /* Enter in the box asks, and doesn't go on to the next question. */
  await reply(page, 'Because of the root.'); await page.fill('.whyf input', 'Is it the same root?'); await page.press('.whyf input', 'Enter'); await page.waitForFunction(() => document.querySelector('.whyp').innerText.includes('Because of the root'));
  const second = (await asked(page))[1].q; assert.ok(second.includes('Is it the same root?') && second.includes('You chose the wrong one.')); assert.ok(await page.$('.runf.bad'), 'still on the same question');
  /* Closed and opened again: the same answer, without asking again. */
  await page.click('.runf [data-why=ask]'); assert.equal(await page.$('.whyp'), null); await page.click('.runf [data-why=ask]'); assert.ok((await page.innerText('.whyp')).includes('Because of the root')); assert.equal((await asked(page)).length, 2);
  /* Enter goes on, once the answer has been read. */
  await page.keyboard.press('Enter'); await page.waitForFunction(() => !document.querySelector('.runf.bad')); assert.equal(await page.$('.whyp'), null); assert.deepEqual(errors, []);
});
test('Why? says what was typed, offers to try again after a failure, and stays away where it doesn’t belong', async t => {
  const { page, errors } = await openApp(t); await miss(page, 'type');
  await reply(page, { code: 'rate_limited' }, 'Those letters are bāʾ.'); await page.click('.runf [data-why=ask]'); await page.waitForSelector('.whyp [role=alert]'); assert.match(await page.innerText('.whyp'), /busy/);
  await page.click('[data-why=again]'); await page.waitForSelector('.whyp form'); const all = await asked(page); assert.equal(all.length, 2); assert.ok(all[1].q.includes('Their answer: ببب')); assert.ok(!all[1].q.includes('Learner:'));
  /* A right answer has none. The level test, which doesn't show its answers, has none either. */
  await page.evaluate(() => { const { L, E } = window.AL, it = E.ITEMS[window.AL.L.peek().it.id]; L.start({ title: 'right', mode: 'practice', steps: [L.question(it, 'ar-en', 'practice')] }); });
  await page.waitForTimeout(750); await page.click(`.run .opt >> nth=${await page.evaluate(() => { const st = window.AL.L.peek(); return st.opts.findIndex(o => o.id === st.it.id); })}`); await page.waitForSelector('.runf.ok'); assert.equal(await page.$('[data-why]'), null);
  await page.evaluate(() => { const { L } = window.AL; L.start(L.placement()); }); await page.click('.run [data-a=next]'); await page.click('.run [data-a=dunno]'); await page.waitForTimeout(50); assert.equal(await page.$('[data-why]'), null); assert.deepEqual(errors, []);
});
test('every kind of question a lesson can ask can be explained', async t => {
  const { page, errors } = await openApp(t);
  const bad = await page.evaluate(() => {
    const { E, L, why } = window.AL, out = [], seen = new Set();
    const items = [...Object.values(E.ITEMS), ...['many', 'ending', 'mistake'].flatMap(k => k === 'many' ? [E.item('many:' + window.AL.D.MANY[0][0] + '.0')] : k === 'ending' ? [] : [E.item('mistake:d.gender.0')])].filter(Boolean);
    for (const it of items) for (const type of L.typesFor(it, 'practice')) {
      if (seen.has(it.kind + type)) continue; seen.add(it.kind + type); if (type === 'speak') continue;
      L.start({ title: 'x' + seen.size, mode: 'practice', steps: [L.question(it, type, 'practice')] }); const st = L.peek();
      if (st.opts) st.picked = st.opts.find(o => o.id !== (st.answerId || it.id) && o !== st.target); else if (st.tiles) st.built = [0, 1]; else st.typed = 'با';
      const a = why.lesson(st); if (!a || !a.q || !a.right || !a.mine || /undefined|null|NaN|\[object/.test(JSON.stringify(a))) out.push([it.id, st.type, a]);
      if (['qword', 'quran'].includes(it.kind) !== a.quran && it.tag !== 'quran') out.push([it.id, 'quran flag']);
    }
    return { out, n: seen.size };
  });
  assert.ok(bad.n > 20, `${bad.n} kinds were tried`); assert.deepEqual(bad.out, []); assert.deepEqual(errors, []);
});
test('without Claude there is no Why?, and handwriting says what it needs', async t => {
  const { page, errors } = await openApp(t, { claude: false }); await miss(page, 'ar-en'); assert.equal(await page.$('[data-why]'), null);
  await page.click('.run [data-a=quit]'); await go(page, 'handcheck'); await page.waitForSelector('#main a[href="#write"].btn'); assert.match(await page.innerText('#main'), /needs Claude/); assert.deepEqual(errors, []);
});
test('Why? is offered after wrong answers outside lessons', async t => {
  const { page, errors } = await openApp(t); await go(page, 'grammar');
  const wrong = await page.evaluate(() => { const b = document.querySelector('[data-a=gchk]'), c = window.AL.D.GCHECK[b.dataset.g], i = (c[2] + 1) % 3; document.querySelector(`[data-a=gchk][data-g=${b.dataset.g}][data-i="${i}"]`).click(); return { q: c[0], mine: c[1][i] }; });
  await reply(page, 'An answer.'); await page.click('.gchk [data-why=ask]'); await page.waitForSelector('.gchk .whyp form'); const { q } = (await asked(page))[0]; assert.ok(q.includes(wrong.q) && q.includes(wrong.mine));
  await go(page, 'many'); await page.click('[data-many=start]'); await page.evaluate(() => { const b = [...document.querySelectorAll('[data-many=pick]')], s = document.querySelector('.esent').textContent.replace(/\s+/g, ' ').trim(), x = window.AL.D.MANY.flatMap(m => m[2]).find(m => m[1].replace(/\*/g, '') === s); b.find(o => o.textContent.trim() !== x[0]).click(); });
  await page.waitForSelector('.whybox [data-why=ask]'); assert.deepEqual(errors, []);
});

/* ---------- handwriting ---------- */
const SIGN = path.join(__dirname, 'fixtures', 'sign.png');
const own = async (page, text) => { await go(page, 'handcheck'); await page.waitForSelector('[data-v=own]'); await page.click('[data-a=hckind][data-v=own]'); await page.fill('#hcown', text); };
test('handwriting: the photo is sent only on Check it, and faults that don’t fit the words are dropped', async t => {
  const { page, errors } = await openApp(t); await own(page, 'كتاب جديد'); await page.setInputFiles('#phfile', SIGN); await page.waitForSelector('[data-hc=check]');
  assert.equal((await asked(page)).length, 0); assert.equal(await page.$('.phline'), null, 'the photo reader leaves it alone');
  await reply(page, 'Here: ' + JSON.stringify({ clear: true, read: 'كتاب جديد', missing: [], good: 'Your kāf is clear.', faults: [
    { word: 0, letter: 'ت', nth: 1, see: 'It has one dot.', fix: 'Put two dots above.' }, { word: 0, letter: 'ت', nth: 1, see: 'Twice.', fix: '' }, { word: 1, letter: 'د', nth: 2, see: 'It sits too low.', fix: 'Keep it on the line.' },
    { word: 1, letter: 'ق', nth: 1, see: 'Not in this word.', fix: '' }, { word: 9, letter: 'ك', see: 'No such word.' }, { word: 0, letter: 'ب', see: '' }, null] })); await page.click('[data-hc=check]'); await page.waitForSelector('.hcres');
  const [a] = await asked(page); assert.deepEqual(a.images, ['image/jpeg']); assert.ok(a.q.includes('0. كتاب') && a.q.includes('1. جديد'));
  assert.deepEqual(await page.$$eval('.hcform', x => x.map(y => y.textContent)), ['ـتـ', 'ـد']); assert.match(await page.innerText('.hcres h2'), /^2 letters/);
  assert.ok(!await page.evaluate(() => JSON.stringify(localStorage).includes('image/')), 'the photo was stored');
  /* On to writing just those two, in those shapes. */
  const before = await page.evaluate(() => JSON.stringify(window.AL.E.S().items)); await page.click('[data-hc=practise]'); await page.waitForSelector('#wpad'); assert.match(await page.innerText('.wask'), /middle of a word/); assert.equal(await page.$eval('.pxbar', x => x.getAttribute('aria-label')), '1 of 2'); assert.equal(await page.evaluate(() => JSON.stringify(window.AL.E.S().items)), before, 'the check itself grades no letter');
  assert.deepEqual(errors, []);
});
test('handwriting: unclear photos, other words, failures and nothing to fix are all said plainly', async t => {
  const { page, errors } = await openApp(t); await own(page, 'باب'); const shoot = async r => { await page.setInputFiles('#phfile', SIGN); await page.waitForSelector('[data-hc=check]'); await reply(page, r); await page.click('[data-hc=check]'); };
  await shoot({ code: 'rate_limited' }); await page.waitForSelector('[role=alert]'); assert.ok(await page.$('.hcpic'), 'the photo is still there');
  await reply(page, '{"clear":false,"read":"","missing":[],"faults":[]}'); await page.click('[data-hc=check]'); await page.waitForSelector('.hcres'); assert.match(await page.innerText('.hcres h2'), /isn’t clear/); await page.click('[data-hc=again]');
  assert.equal(await page.inputValue('#hcown'), 'باب', 'the words are kept'); await shoot('{"clear":true,"read":"ممنوع","missing":[0],"faults":[{"word":0,"letter":"ب","see":"x"}]}'); await page.waitForSelector('.hcres'); assert.match(await page.innerText('.hcres'), /aren’t in the photo[\s\S]*ممنوع/); await page.click('[data-hc=again]');
  await shoot('{"clear":true,"read":"باب","missing":[],"faults":[],"good":""}'); await page.waitForSelector('.hcres'); assert.match(await page.innerText('.hcres h2'), /Nothing to put right/);
  /* Read a photo still works after it. */
  await go(page, 'photo'); await page.waitForSelector('#phdrop'); assert.deepEqual(errors, []);
});
test('handwriting: the shape to aim for follows from the letters around it', async t => {
  const { page } = await openApp(t); await go(page, 'handcheck'); await page.waitForSelector('#phbody');
  const s = await page.evaluate(() => [['كتاب', 0], ['كتاب', 1], ['كتاب', 2], ['كتاب', 3], ['ورد', 1], ['بيت', 2], ['سلام', 1], ['سلام', 2], ['ماء', 2], ['أب', 1]].map(([w, i]) => window.AL.handcheck.shape(w, i).form));
  assert.deepEqual(s, ['كـ', 'ـتـ', 'ـا', 'ب', 'ر', 'ـت', 'ـلا', 'لا', 'ء', 'ب']);
});
