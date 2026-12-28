/* The look of 28 December 2026: the bar along the top, the Library's two views, the Qur'an as one picture, Qur'an by topic and Ink (js/front.js, js/topics.js, js/ink.js). */
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs'), http = require('node:http'), path = require('node:path');
const { chromium } = require('playwright'), ROOT = path.join(__dirname, '..');
let server, base, browser;
test.before(async () => {
  server = http.createServer((q, r) => { const u = decodeURIComponent(q.url.split('?')[0]), f = path.join(ROOT, u === '/' ? 'index.html' : u); if (!f.startsWith(ROOT + path.sep)) { r.writeHead(403); return r.end(); } fs.readFile(f, (e, b) => { r.writeHead(e ? 404 : 200, { 'Content-Type': f.endsWith('.js') ? 'text/javascript' : 'text/html; charset=utf-8' }); r.end(e ? '' : b); }); });
  await new Promise(d => server.listen(0, '127.0.0.1', d)); base = `http://127.0.0.1:${server.address().port}/`; browser = await chromium.launch({ channel: 'chrome' }).catch(() => chromium.launch());
});
test.after(async () => { if (browser) await browser.close(); server.close(); });
/* fresh: nobody has used the app yet. Otherwise half the course is known, and every third word is due. */
const openApp = async (t, options = {}, fresh = false) => {
  const c = await browser.newContext(options), page = await c.newPage(), wrong = []; page.setDefaultTimeout(8000); page.on('pageerror', e => wrong.push(e.message)); t.after(async () => { await c.close(); assert.deepEqual(wrong, []); });
  await page.route(u => u.origin !== new URL(base).origin, r => r.fulfill({ status: 200, contentType: 'text/css', body: '' })); await page.goto(base);
  if (!fresh) await page.evaluate(() => { const { D, E } = AL, day = 864e5; E.applyPlacement(D.UNITS.slice(0, 13).map(u => u.id)); Object.values(E.S().items).forEach((r, i) => { r.placed = undefined; r.lvl = 1 + i % 5; r.reps = 5; r.first = Date.now() - 40 * day; r.last = Date.now() - (i % 9) * day; r.due = E.addDays(E.today(), i % 3 ? 1 + i % 12 : 0); }); E.save(); AL.render(); });
  return page;
};
const go = async (page, h) => { await page.evaluate(x => { location.hash = x; }, h); await page.waitForFunction(x => location.hash === '#' + x, h); await page.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)))); };
/* The minutes spent are counted on every page. */
const saved = page => page.evaluate(() => JSON.stringify(Object.assign({}, AL.E.S(), { time: 0, t: 0 })));

test('the Library is shelves or groups, with the same tools in both, and keeps the one chosen', async t => {
  const page = await openApp(t); await go(page, 'library'); const tools = () => page.$$eval('#main .libcard[data-bi]', a => a.map(x => x.getAttribute('href')).sort());
  const all = await tools(); assert.ok(all.length > 25); assert.equal(await page.locator('.book').count(), all.length); assert.equal(await page.locator('.carry').count(), 1);
  await page.click('[data-front=lib][data-v=groups]'); assert.equal(await page.locator('.book').count(), 0); assert.deepEqual(await tools(), all); assert.ok(await page.locator('.lead').count() >= 4);
  await go(page, 'me'); await go(page, 'library'); assert.equal(await page.locator('.book').count(), 0); await page.click('[data-front=lib][data-v=shelves]'); assert.equal(await page.locator('.book').count(), all.length);
  await page.click('.book[href="#roots"]'); await page.waitForFunction(() => location.hash === '#roots');
});
test('the Qur’an turns from surahs to verses and back, and a bar or a dot opens what it stands for', async t => {
  const page = await openApp(t); await page.evaluate(() => { AL.E.qreadSet(1, [1, 2, 3, 4, 5, 6, 7], true); AL.E.S().quran = { s: 18, a: 10, at: Date.now() }; AL.E.save(); }); await go(page, 'quranhome');
  assert.match(await page.innerText('.qmap'), /1\s+of 114 surahs read\s+7 of 6,236 verses/); assert.match(await page.innerText('.qgoalp'), /7 of 10/);
  await page.waitForSelector('.qnext .en'); const v = await page.evaluate(() => [document.querySelector('.qnext .v').textContent.replace(/ ﴿.*/, ''), AL_QURAN.text[18].ar[9]]); assert.equal(v[0], v[1]);
  await page.click('[data-front=map][data-v=verses]'); await page.click('[data-front=map][data-v=surahs]'); await page.click('[data-front=map][data-v=verses]'); assert.match(await page.innerText('.qmap'), /7\s+of 6,236 verses read\s+1 whole surah/); await page.waitForTimeout(1300);
  const box = await (await page.$('#qmap')).boundingBox(); await page.mouse.move(box.x + box.width - 3, box.y + 37); assert.match(await page.innerText('#qcap'), /^1\. Al-Faatiha, verse 1$/); await page.mouse.click(box.x + box.width - 3, box.y + 37); await page.waitForFunction(() => location.hash === '#surah/1/1');
  await go(page, 'quranhome'); await page.click('[data-front=map][data-v=surahs]'); await page.waitForTimeout(1300); const b = await (await page.$('#qmap')).boundingBox(); await page.mouse.click(b.x + 2, b.y + b.height - 3); await page.waitForFunction(() => location.hash === '#surah/114');
});
test('Qur’an by topic lights the verses of the theme or subject pointed at', async t => {
  const page = await openApp(t); await go(page, 'topics'); await page.waitForSelector('#tmap'); assert.match(await page.innerText('#ttold'), /subjects in 9 themes/);
  await page.hover('.themel a[href="#topics/prophets"]'); assert.match(await page.innerText('#ttold'), /Prophets/); await page.click('.themel a[href="#topics/prophets"]'); await page.waitForSelector('.topicl'); await page.hover('.topicl a:has-text("Adam")'); assert.match(await page.innerText('#ttold'), /Adam/);
  await page.click('.topicl a:has-text("Adam")'); await page.waitForSelector('.tpass'); await go(page, 'topics'); assert.match(await page.innerText('.tfind'), /Back to Adam/);
});
test('Ink shows the words met, leaves out the Qur’an’s, and opening it saves nothing', async t => {
  const page = await openApp(t); await page.evaluate(() => { const E = AL.E, x = E.unitItems[AL.D.UNITS.find(u => u.sura).id][0]; E.S().items[x.id] = { lvl: 2, reps: 2, first: Date.now(), last: Date.now(), due: E.today() }; E.save(); window.QW = x.id; });
  await go(page, 'review'); assert.match(await page.innerText('[data-b=ink]'), /fading/i); const was = await saved(page); await page.click('[data-b=ink] .btn'); await page.waitForSelector('.ipages'); assert.equal(await page.getAttribute('#tabs a[aria-current]', 'data-r'), 'review');
  assert.equal(await page.evaluate(() => document.querySelector(`[data-w="${CSS.escape(QW)}"]`)), null); assert.ok(await page.locator('.ipages .due').count() > 10);
  await page.click('.iunit[href="#ink/u13"]'); await page.waitForSelector('.iclose'); await page.click('.iclose .inkw >> nth=1'); assert.ok((await page.innerText('.iword')).length > 5); await page.click('[data-ink=shut]'); assert.equal(await page.locator('.iword').count(), 0); assert.equal(await saved(page), was);
});
test('words go on and off the practice line by the slider, a press and a drag, and can be practised', async t => {
  const page = await openApp(t); await go(page, 'ink/choose'); await page.waitForSelector('.iline'); const on = () => page.locator('.iline .inkw').count(), has = id => page.evaluate(x => [...document.querySelectorAll('.iline .inkw')].some(w => w.dataset.w === x), id), still = () => page.waitForFunction(() => document.getAnimations().every(a => a.playState !== 'running'));
  await page.fill('#ihow', '0'); assert.equal(await on(), 0); assert.ok(await page.isDisabled('[data-ink=go]')); await still();
  const id = await page.getAttribute('.ipool .inkw >> nth=2', 'data-w'); await page.click('.ipool .inkw >> nth=2'); assert.ok(await has(id)); await still(); await page.click('.iline .inkw'); assert.ok(!await has(id)); await still();
  const w = page.locator('.ipool .inkw').nth(1), other = await w.getAttribute('data-w'), a = await w.boundingBox(), l = await page.locator('.iline').boundingBox(); await page.mouse.move(a.x + a.width / 2, a.y + a.height / 2); await page.mouse.down(); await page.mouse.move(l.x + l.width / 2, l.y + l.height / 2, { steps: 8 }); await page.mouse.up(); assert.ok(await has(other)); assert.equal(await on(), 1);
  await page.fill('#ihow', '60'); assert.ok(await on() > 5 && await on() <= 30); await page.click('[data-ink=go]'); assert.ok(await page.evaluate(() => AL.L.active())); assert.equal(await page.evaluate(() => location.hash), '#ink');
});
test('every new page fits a narrow phone, works for someone new, and stands still when asked to', async t => {
  const phone = { viewport: { width: 320, height: 640 }, isMobile: true, hasTouch: true, reducedMotion: 'reduce' }, pages = ['path', 'review', 'library', 'quranhome', 'topics', 'topics/prophets', 'ink', 'ink/u13', 'ink/choose'];
  for (const fresh of [false, true]) { const page = await openApp(t, phone, fresh); for (const h of pages) { await go(page, h); await page.waitForFunction(() => document.querySelector('#main h1,#main h2')); assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), h); assert.equal(await page.evaluate(() => document.querySelector('.opens')), null); }
    await go(page, 'library'); await page.click('[data-front=lib][data-v=groups]'); assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'groups'); await go(page, 'quranhome'); await page.click('[data-front=map][data-v=verses]'); assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'verses'); }
});
