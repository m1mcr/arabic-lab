/* One Start button (js/day.js), leaving halfway and undo (js/lesson.js), focus mode and sounds (js/feel.js), used in a real browser. */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');
const { chromium } = require('playwright');
const { ROOT } = require('./load');

let server, browser, base;
test.before(async () => {
  server = http.createServer((q, r) => fs.readFile(path.join(ROOT, q.url === '/' ? 'index.html' : path.normalize(decodeURIComponent(q.url.split('?')[0]))), (err, body) => { r.writeHead(err ? 404 : 200, { 'Content-Type': q.url === '/' ? 'text/html; charset=utf-8' : 'text/javascript; charset=utf-8' }); r.end(err ? '' : body); }));
  await new Promise(done => server.listen(0, '127.0.0.1', done)); base = `http://127.0.0.1:${server.address().port}/`;
  browser = await chromium.launch({ channel: 'chrome' }).catch(() => chromium.launch());
});
test.after(async () => { if (browser) await browser.close(); server.close(); });

/* The app with a plan. passed: units passed by the level test, with due of their words waiting for review. */
const openApp = async (t, { passed = 0, due = 3, plan = {}, settings = {}, size } = {}) => {
  const context = await browser.newContext(size ? { viewport: size } : {}); t.after(() => context.close());
  const page = await context.newPage(), errors = []; page.setDefaultTimeout(6000); page.on('pageerror', e => errors.push(e.message)); page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  await page.route(u => u.origin !== new URL(base).origin, r => r.fulfill({ status: 200, contentType: 'text/css', body: '' }));
  await page.goto(base);
  await page.evaluate(({ passed, due, plan, settings }) => {
    const { E, D } = window.AL; E.S().skipPlace = true; const main = D.UNITS.filter(u => !u.branch); E.applyPlacement(main.slice(0, passed).map(u => u.id));
    const words = Object.entries(E.S().items).filter(([id]) => ['word', 'root'].includes((E.item(id) || {}).kind)); for (const [i, [, r]] of words.entries()) { r.first -= 9 * 864e5; if (i < due) r.due = E.today(); }
    Object.assign(E.S().settings, { plan: { why: 'both', min: 20, like: 'even', target: 0, by: '', words: 0, look: E.today(), ...plan }, coach: { mix: 0, why: 'both' } }, settings); E.save(); location.hash = 'path'; window.AL.render();
  }, { passed, due, plan, settings });
  await page.waitForSelector('.plancard'); return { page, errors };
};
/* Does whatever is on the screen until the lesson or review is over. */
const finishSession = async page => {
  for (let i = 0; i < 150 && await page.evaluate(() => window.AL.L.active()); i++) {
    await page.evaluate(() => {
      const st = window.AL.L.peek(), $ = s => document.querySelector('.run ' + s); if (st) st.shownAt = Math.min(st.shownAt || 0, Date.now() - 3000);
      const b = $('[data-a=next]') || $('[data-a=cardyes]') || $('[data-a=turn]') || $('[data-a=selfok]:not(:disabled)') || $('[data-a=dictskip]'); if (b) return b.click();
      const right = x => st.type === 'pair' ? x === st.target : x.id === (st.answerId || st.it.id);
      if (st.opts) return $(`.opt[data-i="${st.opts.findIndex(right)}"]`).click();
      if ($('[data-a=choices]')) return $('[data-a=choices]').click();
      if ($('[data-a=skipspeak]')) return $('[data-a=skipspeak]').click();
      st.built = [0]; document.querySelector('.run [data-a=tile]').click(); $('[data-a=check]').click();
    });
    await page.waitForTimeout(await page.$('.run .opt.right') ? 280 : 5);
  }
  await page.waitForSelector('.veil');
};
/* A question on screen that can be answered by choosing. */
const choice = page => page.evaluate(() => { const { L, E } = window.AL, its = Object.keys(E.S().items).map(E.item).filter(x => x && x.kind === 'word').slice(0, 6); L.start({ title: 'Review', mode: 'review', limit: 15, steps: its.map(it => ({ kind: 'q', it, type: 'ar-en', mode: 'review' })) }); L.peek().shownAt = Date.now() - 3000; });
const pick = async (page, ok) => { await page.evaluate(ok => { const st = window.AL.L.peek(); st.shownAt = Date.now() - 3000; document.querySelector(`.run .opt[data-i="${st.opts.findIndex(o => (o.id === st.it.id) === ok)}"]`).click(); }, ok); await page.waitForSelector('.run [data-a=next]'); };

test('Start runs the whole day, one task after another, to the end', async t => {
  const { page, errors } = await openApp(t, { passed: 13 }), kinds = await page.evaluate(() => window.AL.coach.today().list.filter(i => !i.extra).map(i => i.k)), done = [];
  assert.ok(kinds.length >= 4, kinds.join()); await page.click('[data-day=start]');
  for (let n = 0; n < 12; n++) {
    await page.waitForTimeout(150);
    if (await page.$('.dayend-l')) break;
    if (await page.evaluate(() => window.AL.L.active())) { assert.match(await page.innerText('.run .daytag'), /^\d of \d$/); done.push('session'); await finishSession(page); await page.click('.veil .btn.p'); continue; }
    done.push(await page.evaluate(() => location.hash)); assert.match(await page.innerText('#daybar'), /\d of \d/);
    if (await page.$('[data-px=turn]')) {
      for (let i = 0; i < 80 && await page.$('[data-px=turn]'); i++) { await page.click('[data-px=turn]'); await page.click('[data-px=yes]'); }
      await page.click('#main [data-day=next]');
    } else {   /* a story, a mystery or a passage: say it is read */
      assert.ok(await page.$('#daybar [data-day=skip]')); await page.evaluate(() => { window.AL.E.stepDone('read'); window.AL.E.save(); }); await page.click('[data-day=next]');
    }
  }
  assert.match(await page.innerText('.veil'), /your day done/); assert.equal(await page.locator('.dayend-l li.done').count(), kinds.length, done.join());
  await page.click('.veil .btn.p'); await page.waitForSelector('.plancard'); assert.ok(await page.isHidden('#daybar')); assert.deepEqual(errors, []);
});

test('a task can be skipped, the menu ends the run, and Path offers to carry on', async t => {
  const { page, errors } = await openApp(t, { passed: 13, due: 0 });
  await page.click('[data-day=start]');
  for (let i = 0; i < 4 && (await page.waitForTimeout(150), await page.evaluate(() => window.AL.L.active())); i++) { await finishSession(page); await page.click('.veil .btn:has-text("Next:")'); }
  await page.waitForSelector('#daybar [data-day=skip]'); const was = await page.innerText('#daybar b'); await page.click('#daybar [data-day=skip]');
  await page.waitForFunction(w => !document.querySelector('#daybar b') || document.querySelector('#daybar b').textContent !== w, was);
  if (await page.evaluate(() => window.AL.L.active())) await page.click('.run [data-a=quit]'); else await page.click('#tabs a[data-r=path]');
  await page.evaluate(() => { location.hash = 'path'; }); assert.equal(await page.innerText('[data-day=start]'), 'Carry on'); assert.equal(await page.evaluate(() => window.AL.day.on()), false); assert.deepEqual(errors, []);
});

test('a brand new learner can start too', async t => {
  const { page, errors } = await openApp(t); await page.click('[data-day=start]'); await page.waitForSelector('.run'); assert.match(await page.innerText('.run'), /Unit 1/); assert.deepEqual(errors, []);
});

test('a lesson left halfway goes on from the same question, even after the app was closed', async t => {
  const { page, errors } = await openApp(t); await page.click('.band [data-a=go]');
  for (let i = 0; i < 2; i++) await page.click('.run [data-a=next]');   /* the introduction and the first letter */
  await pick(page, true).catch(() => { }); const at = await page.evaluate(() => { const { L } = window.AL; return { title: L.unfinished()[0].title, left: L.unfinished()[0].left }; });
  await page.reload(); await page.waitForSelector('.leftoff'); assert.match(await page.innerText('.leftoff'), new RegExp(`${at.title}, ${at.left} question`));
  await page.click('[data-day=resume]'); assert.ok(await page.evaluate(() => window.AL.L.active())); assert.notEqual(await page.evaluate(() => document.querySelector('.runh .bar i').style.width), '0%');
  await page.click('.run [data-a=quit]'); assert.equal(await page.$('.veil'), null, 'leaving asks nothing, because nothing is lost');
  await page.click('.band [data-a=go]'); assert.match(await page.innerText('#toast'), /where you left it/); await finishSession(page); await page.click('.veil .btn.p');
  assert.deepEqual(await page.evaluate(() => window.AL.L.unfinished()), []); assert.deepEqual(errors, []);
});

test('a checkpoint is never kept halfway, and yesterday’s review is dropped', async t => {
  const { page } = await openApp(t, { passed: 6 });
  await page.evaluate(() => window.AL.L.start(window.AL.L.checkpoint('u6'))); await page.click('.run [data-a=quit]'); assert.match(await page.innerText('.veil'), /won’t count/); await page.click('.veil .btn.b');
  assert.deepEqual(await page.evaluate(() => window.AL.L.unfinished()), []);
  await choice(page); await pick(page, true); await page.click('.run [data-a=quit]'); assert.equal(await page.evaluate(() => window.AL.L.unfinished().length), 1);
  await page.evaluate(() => { const k = 'arabic-lab-left', x = JSON.parse(localStorage.getItem(k)); x[0].day = window.AL.E.addDays(window.AL.E.today(), -1); localStorage.setItem(k, JSON.stringify(x)); });
  assert.deepEqual(await page.evaluate(() => window.AL.L.unfinished()), []);
});

test('undo puts everything back as it was, and the word comes up again', async t => {
  const { page, errors } = await openApp(t, { passed: 6 }); await choice(page);
  const state = () => page.evaluate(() => { const s = window.AL.E.snapshot(); delete s.t; delete s.time; return s; }), was = await state(), id = await page.evaluate(() => window.AL.L.peek().it.id);
  await pick(page, false); assert.notDeepEqual((await state()).items[id], was.items[id]); await page.click('.run [data-a=undo]');
  assert.deepEqual(await state(), was); assert.notEqual(await page.evaluate(() => window.AL.L.peek().it.id), id);
  let back = false; for (let i = 0; i < 5 && !back; i++) { await page.evaluate(() => { window.AL.L.peek().shownAt = 1; }); await page.keyboard.press('Shift'); await pick(page, true).catch(() => { }); const b = await page.$('.run [data-a=next]'); if (!b) break; await b.click(); back = await page.evaluate(id => window.AL.L.peek() && window.AL.L.peek().it.id === id, id); }
  assert.ok(back); assert.deepEqual(errors, []);
});

test('undo on a card you marked yourself lets you mark it again, in reviews and in flashcards', async t => {
  const { page, errors } = await openApp(t, { passed: 13 });
  await page.evaluate(() => { const { L, E } = window.AL, it = E.item('quran:' + window.AL.practice.quran()[0].key); E.learn(it.id); L.start({ title: 'Review', mode: 'review', steps: [{ kind: 'q', it, type: 'card', mode: 'review' }] }); });
  await page.click('[data-a=turn]'); await page.click('[data-a=cardyes]'); await page.keyboard.press('Control+z'); assert.ok(await page.$('[data-a=cardno]')); await page.click('[data-a=cardno]'); assert.match(await page.innerText('.runf'), /Not quite/);
  await page.evaluate(() => { document.querySelector('.run [data-a=quit]').click(); window.AL.practice.learn(false, 4); }); await page.waitForSelector('[data-px=turn]');
  const snap = () => page.evaluate(() => JSON.stringify([window.AL.E.S().cards, window.AL.E.S().points, window.AL.E.S().answers])), was = await snap(), word = await page.innerText('.flash .ar');
  await page.click('[data-px=turn]'); await page.click('[data-px=no]'); assert.notEqual(await snap(), was); await page.click('[data-px=undo]'); assert.equal(await snap(), was); assert.equal(await page.innerText('.flash .ar >> nth=0'), word); assert.ok(await page.$('[data-px=yes]')); assert.deepEqual(errors, []);
});

test('focus mode leaves only the question, in lessons and on pages, and is remembered', async t => {
  const { page, errors } = await openApp(t, { passed: 13 }); await choice(page); await page.keyboard.press('f');
  assert.ok(await page.isHidden('.runh .bar')); assert.ok(await page.isHidden('.runh .lift')); assert.ok(await page.isVisible('.run .opt')); assert.ok(await page.isVisible('.run [data-a=quit]'));
  await page.click('.run [data-a=quit]'); await page.reload(); await page.waitForSelector('.plancard'); assert.ok(await page.isVisible('header.top'), 'other pages keep their menu');
  await page.evaluate(() => window.AL.practice.learn(false, 4)); await page.waitForSelector('[data-px=turn]'); assert.ok(await page.isHidden('header.top')); assert.ok(await page.isHidden('#main .phead'));
  await page.click('#unfocus'); assert.ok(await page.isVisible('header.top')); assert.deepEqual(errors, []);
});

test('sounds and animations play, and each has an off switch', async t => {
  const { page, errors } = await openApp(t, { passed: 13 }); await choice(page); await pick(page, true); assert.equal(await page.evaluate(() => window.AL.feel.last), 2);
  assert.notEqual(await page.evaluate(() => getComputedStyle(document.querySelector('.runf .fb')).animationName), 'none');
  await page.click('.run [data-a=quit]'); await page.evaluate(() => { location.hash = 'settings'; }); await page.selectOption('#sounds', 'off'); await page.selectOption('#motion', 'off');
  await page.evaluate(() => { window.AL.feel.last = 0; }); await choice(page); await pick(page, false); assert.equal(await page.evaluate(() => window.AL.feel.last), 0);
  assert.equal(await page.evaluate(() => getComputedStyle(document.querySelector('.runf .fb')).animationName), 'none'); assert.deepEqual(errors, []);
});

test('the day bar, the plan and the end of the day fit a small phone', async t => {
  const { page } = await openApp(t, { passed: 13, due: 0, size: { width: 360, height: 740 } }), wide = () => page.evaluate(() => document.documentElement.scrollWidth > innerWidth); assert.equal(await wide(), false);
  await page.evaluate(() => { const { E, day } = window.AL, x = { d: E.today(), n: {}, over: { review: 1, lesson: 1, qlesson: 1 }, skip: {} }; localStorage.setItem('arabic-lab-day', JSON.stringify(x)); day.start(); });
  await page.waitForSelector('#daybar b'); assert.equal(await wide(), false);
});
