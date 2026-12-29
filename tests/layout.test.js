/* The learner's own layout: blocks moved, resized, renamed, hidden and brought in, the menu, and what an update or another device does to it. */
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
    fs.readFile(file, (err, body) => { res.writeHead(err ? 404 : 200, { 'Content-Type': TYPES[path.extname(file)] || 'application/octet-stream' }); res.end(err ? '' : body); });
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

const go = async (page, hash) => { await page.evaluate(h => { location.hash = h; }, hash); await page.waitForFunction(h => location.hash === '#' + h, hash); await page.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)))); };
const edit = async page => { await page.click('.layfoot [data-layout=edit]'); await page.waitForSelector('#laybar'); };
const done = page => page.click('[data-lay=done]');
const shown = page => page.$$eval('.lay>.bk', els => els.map(x => x.dataset.bk));
const cards = (page, k) => page.$$eval(`[data-bk="${k}"] [data-bi]`, els => els.map(x => x.dataset.bi));
const saved = page => page.evaluate(() => JSON.parse(JSON.stringify(AL.E.S().layout || null)));
const tool = (page, a, k, c) => page.click(`[data-lay=${a}][data-k="${k}"]${c ? `[data-c="${c}"]` : ''}`);
/* From one place to another with the mouse, in steps, as a hand does. */
const drag = async (page, from, to, end = true) => {
  const a = await (await page.$(from)).boundingBox(), b = await (await page.$(to.sel)).boundingBox(); await page.mouse.move(a.x + a.width / 2, a.y + a.height / 2); await page.mouse.down();
  await page.mouse.move(b.x + b.width * to.x, b.y + b.height * to.y, { steps: 12 }); if (end) await page.mouse.up();
};
const wide = { viewport: { width: 1280, height: 1000 } };

test('every block that can be moved is on its page and in the list, and a page nobody has rearranged is as it was written', async t => {
  const page = await openApp(t, wide); await page.evaluate(() => { AL.E.S().settings.plan = { min: 20, why: 'both', like: 'read', target: 250, by: '', words: 0, look: AL.E.today() }; AL.E.save(); });
  const found = {}; for (const [r, [, blocks]] of Object.entries(await page.evaluate(() => AL.layout.PAGES))) {
    await go(page, r); assert.equal(await page.$('.lay'), null, r); if (r === 'talk') await page.waitForFunction(() => !document.querySelector('#tcall')); found[r] = await page.$$eval('#main [data-b]', els => els.map(x => x.dataset.b)); const all = Object.keys(blocks);
    assert.deepEqual(found[r], all.filter(k => found[r].includes(k)), `${r}: not in the order written, or a block that isn't in PAGES`); assert.ok(found[r].length > 1 || r === 'talk', r);
  }
  /* These show only sometimes. */
  const missing = Object.entries(await page.evaluate(() => AL.layout.PAGES)).flatMap(([r, [, b]]) => Object.keys(b).filter(k => !found[r].includes(k)).map(k => `${r}/${k}`));
  assert.deepEqual(missing.filter(x => !['path/check', 'path/story', 'path/word', 'review/weak', 'review/sticking', 'library/lately', 'library/pin'].includes(x)), []);
  assert.equal(await saved(page), null);
});
test('a block is dragged with the mouse, stays there after reloading, and nothing on the page can be pressed meanwhile', async t => {
  const page = await openApp(t, wide); await go(page, 'me'); await edit(page); assert.deepEqual(await shown(page), ['tiles', 'hours', 'level', 'days']);
  await page.evaluate(() => window.scrollTo(0, 100));   /* clear of the bar at the bottom */
  await drag(page, '[data-bk=level] .bk-t', { sel: '[data-bk=tiles]', x: .5, y: .1 }); assert.deepEqual(await shown(page), ['level', 'tiles', 'hours', 'days']); assert.equal(await page.$('.bk-ghost'), null);
  await drag(page, '[data-bi=units]', { sel: '[data-bi=kept]', x: .2, y: .5 }); assert.deepEqual(await cards(page, 'tiles'), ['units', 'kept', 'learned', 'streak']);
  await drag(page, '[data-bk=hours] .bk-t', { sel: '[data-bk=level]', x: .5, y: .1 }, false); await page.keyboard.press('Escape'); await page.mouse.up(); assert.deepEqual(await shown(page), ['level', 'tiles', 'hours', 'days'], 'Escape puts it back');
  await page.evaluate(() => document.querySelector('.mlink').click()); assert.equal(await page.evaluate(() => location.hash), '#me'); await done(page);
  await page.reload(); await page.waitForSelector('.lay'); assert.deepEqual(await shown(page), ['level', 'tiles', 'hours', 'days']); assert.deepEqual(await cards(page, 'tiles'), ['units', 'kept', 'learned', 'streak']); assert.equal(await page.$('.bk-t'), null);
  assert.ok(await page.$$eval('#hist > *', x => x.length) > 0); await page.click('.mlink'); assert.match(await page.evaluate(() => location.hash), /^#month/);
});
test('blocks change width, are renamed, hidden and brought back, and every step can be undone', async t => {
  const page = await openApp(t, wide); await go(page, 'me'); await edit(page); const width = k => page.$eval(`[data-bk="${k}"]`, x => x.className.match(/w(\d+)/)[1]);
  await page.selectOption('[data-lay=width][data-k=hours]', '6'); assert.equal(await width('hours'), '6');
  await page.$eval('[data-bk=level]', x => x.scrollIntoView({ block: 'center' })); const e = await (await page.$('[data-bk=level] .bk-e')).boundingBox(), lay = await (await page.$('.lay')).boundingBox();
  await page.mouse.move(e.x + 6, e.y + 5); await page.mouse.down(); await page.mouse.move(e.x - lay.width / 2, e.y + 5, { steps: 8 }); await page.mouse.up(); assert.equal(await width('level'), '6'); const [a, b] = await Promise.all(['hours', 'level'].map(async k => (await page.$(`[data-bk=${k}]`)).boundingBox())); assert.equal(Math.round(a.y), Math.round(b.y), 'side by side');
  await tool(page, 'name', 'hours'); await page.fill('#layname', 'Time <i>'); await page.keyboard.press('Enter'); assert.equal(await page.innerText('[data-bk=hours] h2'), 'Time <i>');
  await tool(page, 'hide', 'days'); await tool(page, 'chide', 'tiles', 'streak'); assert.ok(!(await shown(page)).includes('days')); assert.ok((await cards(page, 'tiles')).includes('streak'), 'shown faintly while editing');
  await done(page); assert.deepEqual(await cards(page, 'tiles'), ['kept', 'learned', 'units']); await edit(page);
  await page.click('[data-lay=add]'); await page.click('.veil [data-lay=put][data-k=days]'); assert.deepEqual(await shown(page), ['tiles', 'hours', 'level', 'days']); await page.click('.veil .btn.p');
  await page.click('[data-lay=undo]'); assert.ok(!(await shown(page)).includes('days')); await page.click('[data-lay=redo]'); assert.ok((await shown(page)).includes('days'));
  await page.click('[data-lay=reset]'); await done(page); assert.equal(await page.$('.lay'), null); assert.equal(await page.innerText('#main .sec h2'), 'Your hours');
});
test('a block from another page and a shortcut can be added to Path, and work there', async t => {
  const page = await openApp(t, wide); await edit(page); await page.click('[data-lay=add]'); await page.click('.veil [data-k="me/hours"]'); await page.click('.veil [data-k="review/practice"]'); await page.selectOption('#laygo', 'stories'); await page.click('[data-lay=go]'); await page.click('.veil .btn.p');
  assert.deepEqual((await shown(page)).slice(-3), ['me/hours', 'review/practice', 'go/stories']);
  for (let i = 0; i < 12; i++) if (await page.$('[data-lay=up][data-k="go/stories"]:focus') || !i) await tool(page, 'up', 'go/stories'); assert.equal((await shown(page))[0], 'go/stories', 'by its arrow, which keeps the keyboard');
  await done(page); assert.match(await page.innerText('[data-bk="me/hours"]'), /Your hours/); await page.click('[data-bk="go/stories"] a'); assert.equal(await page.evaluate(() => location.hash), '#stories');
  await go(page, 'path'); await page.click('[data-bk="review/practice"] [data-a=speaking]'); assert.ok(await page.evaluate(() => AL.L.active()));
});
test('a layout survives an update: a new block takes its usual place, a block that is gone is left out, and nonsense is ignored', async t => {
  const page = await openApp(t, wide); await go(page, 'me'); const set = (r, v) => page.evaluate(([k, x]) => { AL.E.S().layout = { [k]: x }; AL.render(); }, [r, v]);
  await set('me', { t: 1, o: ['days', 'gone', 'tiles', 'old/block', 'go/nowhere', 'level'], h: ['also-gone'], w: { days: 7 } }); assert.deepEqual(await shown(page), ['days', 'tiles', 'hours', 'level'], 'hours came later, and follows the tiles');
  for (const v of [null, 5, 'x', [], { t: 1, o: 'days', h: 3, w: [], n: { hours: 4 }, i: { tiles: 'a' }, x: {} }, { t: 1, o: [null, {}, 'days', 'days'] }]) { await set('me', v); assert.match(await page.innerText('#main'), /Your hours/); }
  await set('me', { t: 1, h: ['tiles', 'hours', 'level', 'days'] }); assert.match(await page.innerText('.lay'), /hidden/); await edit(page); await page.click('[data-lay=reset]'); await done(page); assert.match(await page.innerText('#main'), /Your hours/);
});
test('the layout goes with the progress to other devices, page by page, and the later change wins', async t => {
  const page = await openApp(t, wide); const r = await page.evaluate(() => {
    const { E } = AL; E.S().layout = { me: { t: 10, o: ['days'] }, path: { t: 30, h: ['word'] } }; const other = JSON.parse(JSON.stringify(E.S())); other.t = E.S().t + 1000;
    other.layout = { me: { t: 20, o: ['level'] }, path: { t: 5 }, menu: { t: 1, h: ['talk'] } }; E.merge(other); const all = JSON.parse(JSON.stringify(E.S().layout)); delete other.layout; other.t += 1000; E.merge(other); return [all, E.S().layout];
  }); const want = { me: { t: 20, o: ['level'] }, path: { t: 30, h: ['word'] }, menu: { t: 1, h: ['talk'] } }; assert.deepEqual(r, [want, want]);
});
test('the menu is put in order, and the number keys follow it, except in the Mac app', async t => {
  const page = await openApp(t, wide); await edit(page); await page.click('[data-lay=menu]'); assert.equal(await page.$('[data-lay=mhide][data-k=me]'), null);
  await tool(page, 'mhide', 'talk'); for (let i = 0; i < 3; i++) await tool(page, 'mup', 'quranhome'); await page.click('.veil .btn.p'); await done(page); await page.reload(); await page.waitForSelector('#main .band');
  assert.deepEqual(await page.$$eval('#tabs a:not([hidden])', as => as.map(a => a.dataset.r)), ['path', 'quranhome', 'steps', 'review', 'library', 'me']);
  await page.keyboard.press('Alt+Digit2'); assert.equal(await page.evaluate(() => location.hash), '#quranhome'); await go(page, 'talk'); assert.match(await page.innerText('h1'), /Talk/);
  await page.evaluate(() => { AL.E.app = () => 'mac'; AL.keys.label(); }); assert.equal(await page.getAttribute('#tabs [data-r=quranhome]', 'title'), '⌘5');
});
test('in the Library, hiding a tool here and in Arrange is the same thing', async t => {
  const page = await openApp(t, wide); await go(page, 'library'); await edit(page); await tool(page, 'chide', 'practise', 'diary'); await tool(page, 'cdown', 'practise', 'mywords'); await tool(page, 'down', 'practise'); await done(page);
  assert.deepEqual(await page.evaluate(() => AL.E.S().settings.tools.hide), ['diary']); assert.match(await page.innerText('.hidn'), /^1 hidden tool/); assert.deepEqual((await cards(page, 'practise')).slice(0, 2), ['practice', 'mywords']); assert.deepEqual((await shown(page)).slice(0, 2), ['script', 'practise']);
  await edit(page); await tool(page, 'chide', 'practise', 'diary'); await page.click('[data-lay=undo]'); await done(page); assert.deepEqual(await page.evaluate(() => AL.E.S().settings.tools.hide), ['diary'], 'undone'); await page.click('.phead [data-tool=arrange]'); assert.ok(await page.$('.toolc'));
});
test('with a finger a block moves by its dots, every page fits a phone, and leaving for another page ends or follows the editing', async t => {
  const page = await openApp(t, { hasTouch: true, isMobile: true, viewport: { width: 390, height: 844 } });
  const fits = why => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth).then(ok => assert.ok(ok, why));
  for (const r of Object.keys(await page.evaluate(() => AL.layout.PAGES))) { await go(page, r); if (!await page.$('.layfoot')) continue; await edit(page); await fits(r); await done(page); }
  await go(page, 'me'); await edit(page); const touch = (type, x, y) => page.evaluate(([k, a, b]) => { const el = window.held || document.elementFromPoint(a, b); if (k === 'pointerdown') window.held = el; el.dispatchEvent(new PointerEvent(k, { bubbles: true, cancelable: true, pointerId: 7, pointerType: 'touch', clientX: a, clientY: b })); if (k === 'pointerup') window.held = null; }, [type, x, y]);
  await page.evaluate(() => window.scrollTo(0, document.querySelector('[data-bk=hours]').getBoundingClientRect().top + scrollY - 420)); const g = await (await page.$('[data-bk=hours] .bk-g')).boundingBox(), x = g.x + 10, y = g.y + 10;
  await touch('pointerdown', x + 100, y); await touch('pointermove', x + 100, 200); await touch('pointerup', x + 100, 200); assert.equal((await shown(page))[0], 'tiles', 'not by its name');
  await touch('pointerdown', x, y); await touch('pointermove', x, y - 30); for (let at = y - 60; at > 130; at -= 40) await touch('pointermove', x, at); await page.waitForFunction(() => document.querySelector('.lay>.bk').dataset.bk === 'hours'); await touch('pointerup', x, 130); assert.equal((await saved(page)).me.o[0], 'hours');
  await page.click('#tabs [data-r=review]'); await page.waitForSelector('[data-bk=due] .bk-t'); assert.match(await page.innerText('#laybar b'), /Review/); await go(page, 'settings'); await page.waitForSelector('#laybar', { state: 'detached' }); assert.equal(await page.evaluate(() => AL.layout.on()), false);
});
