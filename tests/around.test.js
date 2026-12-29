/* Finding your way: each page keeps its place, the Library's pinned, hidden and recent tools, and the keyboard shortcuts. */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');
const { chromium } = require('playwright');
const { ROOT } = require('./load');

const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8' };
let server, browser, base, slow = 0;
test.before(async () => {
  server = http.createServer((req, res) => {
    const file = path.join(ROOT, req.url === '/' ? 'index.html' : path.normalize(decodeURIComponent(req.url.split('?')[0])));
    fs.readFile(file, (err, body) => setTimeout(() => { res.writeHead(err ? 404 : 200, { 'Content-Type': TYPES[path.extname(file)] || 'application/octet-stream' }); res.end(err ? '' : body); }, /js\/quran\/[a-z]?\d/.test(req.url) ? slow : 0));
  });
  await new Promise(done => server.listen(0, '127.0.0.1', done));
  base = `http://127.0.0.1:${server.address().port}/`;
  browser = await chromium.launch({ channel: 'chrome' }).catch(() => chromium.launch());
});
test.after(async () => { if (browser) await browser.close(); server.close(); });

const openApp = async (t, options) => {
  const context = await browser.newContext(options); t.after(() => context.close());
  const page = await context.newPage(), wrong = []; page.setDefaultTimeout(8000); page.on('pageerror', e => wrong.push(e.message)); t.after(() => assert.deepEqual(wrong, []));
  await page.route(u => u.origin !== new URL(base).origin, r => r.fulfill({ status: 200, contentType: 'text/css', body: '' }));
  await page.goto(base);
  await page.evaluate(() => { const { D, E } = window.AL; E.applyPlacement(D.UNITS.map(u => u.id)); E.save(); AL.render(); });
  return page;
};
const y = page => page.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(() => r(Math.round(scrollY))))));
const near = async (page, want, why) => { await page.waitForFunction(w => Math.abs(scrollY - w) < 3, want, { timeout: 6000 }).catch(() => { }); const got = await y(page); assert.ok(Math.abs(got - want) < 3, `${why}: at ${got}, not ${want}`); };
const down = async (page, to) => { await page.evaluate(v => window.scrollTo(0, v), to); await near(page, to, 'scrolled'); };
/* Without the scrolling a test's own click does first. */
const press = (page, sel) => page.evaluate(s => document.querySelector(s).click(), sel);
const go = async (page, hash) => { await page.evaluate(h => { location.hash = h; }, hash); await page.waitForFunction(h => location.hash === '#' + h, hash); await y(page); };

test('going back returns to the same place, and opening a page afresh starts at the top', async t => {
  const page = await openApp(t); await go(page, 'library');
  await down(page, 500); await press(page, '.libcard[href="#top"]'); await near(page, 0, 'a page opened for the first time');
  await page.click('[data-a=topband] >> nth=-1'); await page.click('[data-a=topmore]'); await down(page, 4000);
  await press(page, '.crumb[href="#library"]'); await near(page, 500, 'Library, by its link');
  await page.goBack(); await near(page, 4000, 'Top 10,000, by Back'); await page.goBack(); await near(page, 500, 'Library, by Back'); await page.goForward(); await near(page, 4000, 'Top 10,000, by Forward');
  await press(page, '#tabs a[data-r=library]'); await near(page, 500, 'Library, by the menu'); await press(page, '.libcard[href="#top"]'); await near(page, 4000, 'a long list opened again');
  await press(page, '#tabs a[data-r=library]'); await near(page, 500, 'Library again'); await press(page, '#tabs a[data-r=library]'); await near(page, 0, 'the menu entry of the page you are on');
  /* Pages that aren't lists start at the top from the menu. */
  await go(page, 'me'); await down(page, 300); await press(page, '#tabs a[data-r=review]'); await y(page); await press(page, '#tabs a[data-r=me]'); await near(page, 0, 'Me, by the menu');
});
test('closing a story returns to its place in the list, and the story keeps its own', async t => {
  const page = await openApp(t); await go(page, 'stories'); await page.evaluate(() => document.querySelectorAll('.shelf').forEach(d => { d.open = true; })); await y(page);
  /* Pressed from inside the page: when a click has to be tried again, the test tool scrolls the list first. */
  await down(page, 1200); const card = await page.evaluateHandle(() => [...document.querySelectorAll('.story-card [data-a=story]')].find(b => b.getBoundingClientRect().top > 100)); await card.evaluate(b => b.click()); await page.waitForSelector('.sline'); await near(page, 0, 'a story');
  await down(page, 200); await page.click('.crumb[data-a=storyback]'); await near(page, 1200, 'the list of stories');
});
test('a surah that is still loading returns to the place, not to the verse in its address', async t => {
  const page = await openApp(t); await go(page, 'surah/2/20'); await page.waitForSelector('#v20'); await page.waitForTimeout(500);
  assert.ok(await y(page) > 500, 'the verse in the address is shown');
  /* Verses are measured as they come into view, which can move the page a little, so wherever it settles is the place. */
  await page.evaluate(() => window.scrollTo(0, 9000)); await page.waitForTimeout(400); const verse = () => page.evaluate(() => { const v = [...document.querySelectorAll('.vs')].find(x => x.getBoundingClientRect().bottom > 0); return v && [v.id, Math.round(v.getBoundingClientRect().top)]; });
  const same = async (want, why) => { await page.waitForFunction(id => { const v = document.getElementById(id); return v && scrollY && v.getBoundingClientRect().top <= 1; }, want[0]).catch(() => { }); await page.waitForTimeout(400); const got = await verse(); assert.ok(got[0] === want[0] && Math.abs(got[1] - want[1]) < 3, `${why}: ${got}, not ${want}`); };
  await page.waitForTimeout(300); const was = await verse(); assert.notEqual(was[0], 'v20'); await go(page, 'library');
  await page.goBack(); await same(was, 'the surah'); slow = 300; await page.reload(); await same(was, 'after reloading'); slow = 0;
});
test('after going back, scrolling is the learner’s again', async t => {
  const page = await openApp(t); await go(page, 'top'); await page.click('[data-a=topband] >> nth=-1'); await page.click('[data-a=topmore]'); await down(page, 6000); await go(page, 'library');
  await page.goBack(); await near(page, 6000, 'Top 10,000');
  await page.mouse.wheel(0, -1000); await page.waitForTimeout(500); assert.ok(Math.abs(await y(page) - 5000) < 5);
});

test('scrolling just before a surah that is slow to load breaks nothing', async t => {
  const page = await openApp(t); await go(page, 'library'); slow = 1200; t.after(() => { slow = 0; });
  await down(page, 300); await go(page, 'surah/36'); await page.waitForTimeout(800); assert.equal(await page.$('.qtop'), null, 'still loading'); await page.waitForSelector('.qtop');
});

const names = (page, sel) => page.$$eval(sel, as => as.map(a => a.getAttribute('href').slice(1)));
test('Library tools can be pinned, hidden and put back', async t => {
  const page = await openApp(t); await go(page, 'library'); const all = await names(page, '.libcard'); assert.equal(await page.$('.lately'), null); assert.equal(await page.$('.g-pin'), null);
  await page.click('[data-tool=arrange]'); await page.click('[data-tool=pin][data-k=verbs]'); await page.click('[data-tool=pin][data-k=letters]'); await page.click('[data-tool=hide][data-k=diary]'); await page.click('[data-tool=hide][data-k=letters]');
  assert.equal(await page.getAttribute('[data-tool=pin][data-k=letters]', 'aria-pressed'), 'false', 'hiding a pinned tool takes the pin off'); await page.click('[data-tool=pin][data-k=stories]'); await page.click('[data-tool=done]');
  assert.deepEqual(await names(page, '.g-pin .libcard'), ['verbs', 'stories']); const now = await names(page, '.libcard'); assert.equal(now.length, all.length - 2); assert.equal(new Set(now).size, now.length); assert.match(await page.innerText('.hidn'), /^2 hidden tools/);
  await go(page, 'practice'); assert.ok(!(await names(page, '.nearby a')).includes('diary')); await go(page, 'diary'); assert.ok((await names(page, '.nearby a')).includes('diary'), 'a hidden page still opens');
  assert.ok(await page.evaluate(() => AL.search.find('diary').pages.some(p => p[0] === 'diary')), 'search still finds it');
  await page.reload(); await go(page, 'library'); assert.deepEqual(await names(page, '.g-pin .libcard'), ['verbs', 'stories'], 'kept');
  await page.click('.hidn [data-tool]'); await page.click('[data-tool=reset]'); await page.click('[data-tool=done]'); assert.deepEqual(await names(page, '.libcard'), all);
});
test('the tools used last are listed, newest first, without the pinned ones, and opening one saves nothing', async t => {
  const page = await openApp(t); const before = await page.evaluate(() => AL.E.S().t);
  for (const k of ['roots', 'verbs', 'top', 'books', 'talk', 'grammar', 'roots']) await go(page, k); await go(page, 'library');
  assert.deepEqual(await names(page, '.lately a'), ['roots', 'grammar', 'books', 'top']); assert.equal(await page.evaluate(() => AL.E.S().t), before);
  await page.click('[data-tool=arrange]'); await page.click('[data-tool=pin][data-k=grammar]'); await page.click('[data-tool=done]'); assert.deepEqual(await names(page, '.lately a'), ['roots', 'books', 'top', 'verbs']);
});
test('every main page opens from the keyboard, except while typing or in a lesson', async t => {
  const page = await openApp(t); const tabs = await names(page, '#tabs a'), at = () => page.evaluate(() => location.hash.slice(1)); await page.focus('body');
  for (let i = 0; i < tabs.length; i++) { await page.keyboard.press(`Alt+Digit${i + 1}`); await y(page); assert.equal(await at(), tabs[i]); }
  await page.keyboard.press('Shift+?'); assert.equal(await page.$$eval('.kbds kbd', k => k.length), 17); await page.keyboard.press('Alt+Digit1'); assert.equal(await at(), 'me', 'not behind the list'); await page.keyboard.press('Escape');
  await go(page, 'search'); await page.waitForFunction(() => document.activeElement.id === 'sq'); await page.keyboard.press('Alt+Digit1'); await page.keyboard.type('?'); assert.equal(await page.$('.veil'), null); assert.match(await at(), /^search/);
  await go(page, 'review'); await page.evaluate(() => { AL.L.start(AL.L.pairs()); document.activeElement.blur(); }); assert.ok(await page.evaluate(() => AL.L.active())); await page.keyboard.press('Alt+Digit1'); assert.equal(await at(), 'review');
});
test('in the Windows app the keys are Ctrl and a number; in the Mac app its own menu has them, in the same order', async t => {
  const page = await openApp(t); await page.evaluate(() => { AL.E.app = () => 'windows'; }); await page.keyboard.press('Control+Digit4'); await y(page); assert.equal(await page.evaluate(() => location.hash), '#library');
  await page.evaluate(() => { AL.E.app = () => 'mac'; }); await page.keyboard.press('Control+Digit1'); await y(page); assert.equal(await page.evaluate(() => location.hash), '#library');
  const menu = [...fs.readFileSync(path.join(ROOT, 'macapp/main.swift'), 'utf8').match(/let nav: .*/)[0].matchAll(/", "(\w+)", "(\d)"\)/g)].map(m => m.slice(1)); assert.deepEqual(menu, (await names(page, '#tabs a')).map((k, i) => [k, String(i + 1)]));
});
test('on a touch screen no shortcuts are shown', async t => {
  const page = await openApp(t, { hasTouch: true, isMobile: true, viewport: { width: 390, height: 800 } }); await go(page, 'settings'); assert.equal(await page.$('[data-keys]'), null);
  await go(page, 'library'); await page.click('[data-tool=arrange]'); assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
});
