/* Opens the app in a real browser and visits every page, as a new learner and as one who has passed everything.
   Any script error, missing file, or "undefined" on the screen fails the check. */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');
const { chromium } = require('playwright');
const { ROOT } = require('./load');

const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8' };
let server, browser, base;

test.before(async () => {
  server = http.createServer((req, res) => {
    const file = path.join(ROOT, req.url === '/' ? 'index.html' : path.normalize(decodeURIComponent(req.url.split('?')[0])));
    fs.readFile(file, (err, body) => {
      res.writeHead(err ? 404 : 200, { 'Content-Type': TYPES[path.extname(file)] || 'application/octet-stream' });
      res.end(err ? '' : body);
    });
  });
  await new Promise(done => server.listen(0, '127.0.0.1', done));
  base = `http://127.0.0.1:${server.address().port}/`;
  /* Installed Chrome if there is one, otherwise the browser from `npx playwright install chromium`. */
  browser = await chromium.launch({ channel: 'chrome' }).catch(() => chromium.launch());
});
test.after(async () => {
  if (browser) await browser.close();
  server.close();
});

/* A fresh browser with the app open. errors() returns what has gone wrong since it was last asked. */
const openApp = async t => {
  const context = await browser.newContext();
  t.after(() => context.close());
  const page = await context.newPage();
  let found = [];
  page.on('pageerror', e => found.push(e.message));
  page.on('console', m => { if (m.type() === 'error') found.push(m.text()); });
  page.on('response', r => { if (r.status() >= 400) found.push(`${r.status()} ${r.url()}`); });
  /* The web fonts are the only outside files. Leave them out, so a slow font server can't fail a check. */
  await page.route(u => u.origin !== new URL(base).origin, r => r.fulfill({ status: 200, contentType: 'text/css', body: '' }));
  await page.goto(base);
  return { page, errors: () => { const e = found; found = []; return e; } };
};
const passEverything = page => page.evaluate(() => {
  const { D, E } = window.AL;
  E.applyPlacement(D.UNITS.map(u => u.id));
  E.award(500, 'Check');
  const month = Date.now() - 30 * 864e5;
  Object.values(E.S().units).forEach(u => { u.passed = month; });
  E.S().units.u6.refresh = Date.now();
  E.S().retention = [{ at: month, pct: 70, n: 14, flagged: ['u6'] }];
  E.save();
  window.AL.render();
});
const BROKEN = /\bundefined\b|\bNaN\b|\[object Object\]/;

const visitAll = async (page, errors) => {
  const linksIn = sel => page.$$eval(sel, as => as.map(a => a.getAttribute('href')));
  const tabs = await linksIn('#tabs a');
  await page.evaluate(() => { location.hash = 'library'; });
  await page.waitForSelector('nav.sub a');
  const pages = [...new Set([...tabs, ...await linksIn('nav.sub a')])];
  assert.ok(pages.length >= 17, `only found ${pages.length} pages: ${pages.join(' ')}`);
  const problems = [];
  for (const hash of pages) {
    const shown = await page.evaluate(h => {
      document.querySelector('#main').innerHTML = '';
      if (location.hash === h) window.AL.render();
      return new Promise(done => {
        const read = () => done({ text: document.querySelector('#main').innerText, current: document.querySelectorAll('#tabs a[aria-current]').length });
        if (location.hash === h) return read();
        window.addEventListener('hashchange', () => setTimeout(read), { once: true });
        location.hash = h;
      });
    }, hash);
    if (shown.text.trim().length < 40) problems.push(`${hash} is empty`);
    if (BROKEN.test(shown.text)) problems.push(`${hash} shows “${shown.text.match(BROKEN)[0]}”`);
    if (shown.current !== 1) problems.push(`${hash} does not highlight one tab`);
    problems.push(...errors().map(e => `${hash}: ${e}`));
  }
  assert.deepEqual(problems, []);
};

test('every page opens for a new learner', async t => {
  const { page, errors } = await openApp(t);
  await visitAll(page, errors);
});

test('every page opens for someone who has passed every unit', async t => {
  const { page, errors } = await openApp(t);
  await passEverything(page);
  await visitAll(page, errors);
});

test('every story opens, to read and to listen', async t => {
  const { page, errors } = await openApp(t);
  await passEverything(page);
  await page.evaluate(() => { location.hash = 'stories'; });
  await page.waitForSelector('.story-card');
  const ids = await page.evaluate(() => window.AL.D.STORIES.map(s => s.id));
  const problems = [];
  for (const id of ids) for (const mode of ['read', 'listen']) {
    await page.click(`[data-a=story][data-s="${id}"][data-m=${mode}]`);
    const text = await page.innerText('#main');
    if (!await page.$('.story .sline') || BROKEN.test(text)) problems.push(`${id} (${mode}) does not show its lines`);
    await page.click('[data-a=storyback]');
    problems.push(...errors().map(e => `${id} (${mode}): ${e}`));
  }
  assert.deepEqual(problems, []);
});

test('every kind of question can be shown for every item', async t => {
  const { page, errors } = await openApp(t);
  await passEverything(page);
  const { shown, problems } = await page.evaluate(broken => {
    const { D, E, L } = window.AL;
    const problems = [];
    let shown = 0;
    for (const u of D.UNITS) for (const it of E.unitItems[u.id]) {
      for (const type of new Set(L.typesFor(it, 'practice'))) {
        try {
          L.start({ title: 'Check', mode: 'practice', steps: [L.question(it, type, 'practice')] });
          const run = document.querySelector('.run');
          const opts = run.querySelectorAll('.opt').length;
          if (new RegExp(broken).test(run.innerText)) problems.push(`${it.id} ${type}: shows a missing value`);
          if (opts === 1) problems.push(`${it.id} ${type}: only one answer to choose from`);
          shown++;
        } catch (e) { problems.push(`${it.id} ${type}: ${e.message}`); }
      }
    }
    return { shown, problems };
  }, BROKEN.source);
  assert.deepEqual([...problems, ...errors()], []);
  assert.ok(shown > 1000, `only ${shown} questions shown`);
});

test('a new learner can finish the first lesson and keeps the progress', async t => {
  const { page, errors } = await openApp(t);
  await page.evaluate(() => { const { L } = window.AL; L.start(L.lesson('u1')); });
  for (let i = 0; i < 60 && await page.$('.run'); i++) {
    if (await page.$('.run [data-a=next]')) { await page.click('.run [data-a=next]'); continue; }
    /* Answers given in under 0.7 seconds don't count in the app, so wait like a person would. */
    await page.waitForTimeout(750);
    await page.locator('.run .opt, .run .tile:enabled, .run [data-a=check]:enabled').first().click();
    await page.waitForSelector('.run [data-a=next], .run .tile, .veil');
  }
  assert.match(await page.innerText('.veil h2'), /Session complete/);
  await page.reload();
  const saved = await page.evaluate(() => ({ items: Object.keys(window.AL.E.S().items).length, points: window.AL.E.S().earned }));
  assert.ok(saved.items >= 5, `only ${saved.items} items saved`);
  assert.ok(saved.points > 0, 'no points saved');
  assert.deepEqual(errors(), []);
});

test('the teacher review sheet shows every part and downloads as a PDF and an Excel file', async t => {
  const { page, errors } = await openApp(t);
  await page.evaluate(() => { location.hash = 'teacher'; });
  await page.waitForSelector('[data-a=revsave]');
  const parts = await page.evaluate(() => window.AL_REVIEW.tabs.map(x => [x.id, x.rows.length]));
  for (const [id, rows] of parts) {
    await page.click(`[data-a=revtab][data-t=${id}]`);
    assert.equal(await page.locator('table.rev tbody tr').count(), rows);
    assert.doesNotMatch(await page.innerText('#main'), BROKEN);
  }
  const [download] = await Promise.all([page.waitForEvent('download'), page.click('[data-a=revsave]')]);
  assert.match(download.suggestedFilename(), /\.xlsx$/);
  const file = fs.readFileSync(await download.path());
  assert.equal(file.subarray(0, 4).toString('latin1'), 'PK\x03\x04');
  const [pdf] = await Promise.all([page.waitForEvent('download'), page.click('[data-a=revpdf]')]);
  assert.match(pdf.suggestedFilename(), /\.pdf$/);
  assert.equal(fs.readFileSync(await pdf.path()).subarray(0, 5).toString('latin1'), '%PDF-');
  assert.deepEqual(errors(), []);
});
