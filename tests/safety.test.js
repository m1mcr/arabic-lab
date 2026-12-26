/* Copies of the progress, going back to one, Report a problem, What's new and Check this device, in a real browser. */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');
const { chromium } = require('playwright');
const { ROOT } = require('./load');

let server, browser, base;
test.before(async () => {
  server = http.createServer((req, res) => fs.readFile(path.join(ROOT, req.url === '/' ? 'index.html' : path.normalize(req.url)), (err, body) => {
    res.writeHead(err ? 404 : 200, { 'Content-Type': req.url.endsWith('.js') ? 'text/javascript; charset=utf-8' : 'text/html; charset=utf-8' }); res.end(err ? '' : body);
  }));
  await new Promise(done => server.listen(0, '127.0.0.1', done));
  base = `http://127.0.0.1:${server.address().port}/`;
  browser = await chromium.launch({ channel: 'chrome' }).catch(() => chromium.launch());
});
test.after(async () => { if (browser) await browser.close(); server.close(); });

const word = n => ({ lvl: n, reps: n, lapses: 0, due: '2099-01-01', last: n });
const saved = (items, earned, more = {}) => ({ app: 'arabic-lab', v: 1, t: 1, items, units: {}, days: {}, badges: {}, log: [], earned, points: earned, ...more });
const TWO = saved({ La: word(2), Lb: word(3) }, 40);

/* native: a stand-in for the Mac app, with one cloud folder and the copies as files. */
const openApp = async (t, { local, native, raw, block, hash = '#settings' } = {}) => {
  const context = await browser.newContext({ permissions: ['clipboard-read', 'clipboard-write'] }); t.after(() => context.close());
  const page = await context.newPage(), errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.route(u => u.origin !== new URL(base).origin, r => r.fulfill({ status: 200, contentType: 'text/css', body: '' }));
  if (block) await page.route('**/' + block, r => r.abort());
  await page.addInitScript(([local, native, raw]) => {
    if (!localStorage.getItem('arabic-lab-v1') && (local || raw)) localStorage.setItem('arabic-lab-v1', raw || JSON.stringify(local));
    if (!native) return;
    const fake = window.fake = { cloud: native.cloud || null, off: native.off, files: native.files || {}, broken: false };
    const caps = {
      db: { doc: () => ({ get: async () => ({ exists: !!fake.cloud, data: () => JSON.parse(JSON.stringify(fake.cloud)) }), set: async o => { fake.cloud = o; } }) }, user: { id: async () => fake.off ? '' : 'mac' },
      saving: { places: async () => ({ current: 'icloud', name: 'iCloud Drive', places: [] }), use: async () => { fake.off = false; return 'icloud'; }, choose: async () => 'x', off: async () => true },
      app: { info: async () => ({ build: 30, system: 'macOS 26.1', update: 'build 29 to 30, put in place' }) },
      backups: { list: async () => Object.keys(fake.files), read: async n => fake.files[n], write: async (n, x) => { if (fake.broken) throw new Error('write failed'); fake.files[n] = x; return true; }, remove: async n => { delete fake.files[n]; return true; } } };
    window.claude = { native: true, use: async c => caps[c] || null };
  }, [local, native, raw]);
  await page.goto(base + hash);
  return { page, errors, items: () => page.evaluate(() => Object.keys(window.AL.E.S().items).sort()), go: h => page.evaluate(h => { location.hash = h; }, h),
    copies: () => page.evaluate(async () => { const { backups } = window.AL; await backups.daily(); return backups.state.names; }) };
};
const today = page => page.evaluate(() => window.AL.E.today());

test('a copy is made once a day, and an earlier one can be brought back exactly or only for what is missing', async t => {
  const a = await openApp(t, { local: TWO });
  /* The progress was saved the old way, as one entry: it goes only once there is a copy of it. */
  await a.page.waitForFunction(() => !window.AL.E.oldEntry); const plain = async () => (await a.copies()).filter(n => !n.endsWith('update.json')); assert.equal((await a.copies()).length, 2);
  const day = await today(a.page); assert.deepEqual(await plain(), [`Arabic lab ${day}.json`]); assert.equal(await a.page.evaluate(() => localStorage.getItem('arabic-lab-v1')), null);
  await a.page.evaluate(() => { localStorage.setItem('arabic-lab-v1', 'null'); }); await a.page.reload(); assert.deepEqual(await plain(), [`Arabic lab ${day}.json`], 'one a day');
  await a.page.evaluate(() => { const { E } = window.AL; delete E.S().items.La; E.learn('Lc'); E.save(); });
  await a.go('backups'); await a.page.click('[data-bk=look]');
  assert.match(await a.page.innerText('.bkt'), /Words met\s+2\s+2/);
  await a.page.click('.sheet .btn:has-text("Add what’s missing")'); await a.page.waitForSelector('#toast:has-text("Added")');
  assert.deepEqual(await a.items(), ['La', 'Lb', 'Lc']);
  await a.page.click(`[data-bk=look][data-n="Arabic lab ${day}.json"]`); await a.page.click('.sheet .btn:has-text("Go back to it")'); await a.page.waitForSelector('#toast:has-text("as it was then")');
  assert.deepEqual(await a.items(), ['La', 'Lb']);
  /* What was there before going back is a copy too. */
  await a.page.click('[data-bk=look][data-n$="back.json"]'); await a.page.click('.sheet .btn:has-text("Go back to it")');
  await a.page.waitForFunction(() => window.AL.E.S().items.Lc); assert.deepEqual(await a.items(), ['La', 'Lb', 'Lc']);
  assert.deepEqual(a.errors, []);
});

test('starting again can be undone, and progress that vanished or can’t be read is offered back', async t => {
  const a = await openApp(t, { local: TWO }); await a.copies();
  await a.page.click('[data-a=reset]'); await a.page.click('.sheet .btn:has-text("Erase my progress")'); await a.page.waitForSelector('#toast:has-text("cleared")');
  assert.deepEqual(await a.items(), []);
  await a.go('path'); await a.page.waitForTimeout(300); assert.equal(await a.page.locator('.notice h3:has-text("progress")').count(), 0, 'no nagging after starting again on purpose');
  await a.go('backups'); await a.page.click('[data-bk=look][data-n$="reset.json"]'); await a.page.click('.sheet .btn:has-text("Go back to it")'); await a.page.waitForFunction(() => window.AL.E.S().items.La);
  for (const broken of ['{"app":"arabic-lab","items":{"La', null]) {
    await a.page.evaluate(x => { for (const k of Object.keys(localStorage).filter(k => k.startsWith('arabic-lab-v2'))) { if (x) localStorage.setItem(k, x); else localStorage.removeItem(k); } localStorage.setItem('arabic-lab-v1', 'null'); }, broken);
    await a.page.goto(base + '#path'); await a.page.reload(); await a.page.waitForSelector('.notice');
    assert.match(await a.page.innerText('.notice'), broken ? /couldn’t be read/ : /missing here/);
    await a.page.click('[data-bk=newest]'); await a.page.click('.sheet .btn:has-text("Go back to it")'); await a.page.waitForFunction(() => window.AL.E.S().items.La);
    assert.equal(await a.page.locator('.notice h3:has-text("progress")').count(), 0);
  }
  assert.deepEqual(a.errors, []);
});

test('going back holds in the shared folder, and nothing is replaced if the copy before it fails', async t => {
  const now = saved({ La: word(2), Lb: word(3), Lc: word(1) }, 60), a = await openApp(t, { local: now, native: { cloud: now, files: { 'Arabic lab 2026-01-05.json': JSON.stringify(TWO), 'holiday.json': 'x' } }, hash: '#backups' });
  await a.copies(); await a.page.evaluate(() => { window.fake.broken = true; });
  const back = async () => { await a.page.click('[data-bk=look][data-n="Arabic lab 2026-01-05.json"]'); await a.page.click('.sheet .btn:has-text("Go back to it")'); };
  await back(); await a.page.waitForSelector('#toast:has-text("Nothing was changed")'); assert.deepEqual(await a.items(), ['La', 'Lb', 'Lc']);
  await a.page.evaluate(() => { window.fake.broken = false; }); await back(); await a.page.waitForSelector('#toast:has-text("as it was then")');
  await a.page.evaluate(() => window.AL.E.initSync());
  assert.deepEqual(await a.items(), ['La', 'Lb']); assert.deepEqual(await a.page.evaluate(() => Object.keys(window.fake.cloud.items).sort()), ['La', 'Lb']);
  /* A device that hasn't heard yet writes its old progress there: it doesn't come back. */
  await a.page.evaluate(async old => { window.fake.cloud = old; await window.AL.E.initSync(); }, now); assert.deepEqual(await a.items(), ['La', 'Lb']);
  assert.ok(await a.page.evaluate(() => window.fake.files['holiday.json']), 'other files are left alone');
  assert.deepEqual(a.errors, []);
});

test('choosing a place to save after starting again never wipes the progress already there', async t => {
  const a = await openApp(t, { local: saved({}, 0, { era: 5e12 }), native: { cloud: TWO, off: true } });
  await a.page.evaluate(() => window.AL.E.saveTo('icloud'));
  assert.deepEqual(await a.items(), ['La', 'Lb']); assert.deepEqual(await a.page.evaluate(() => Object.keys(window.fake.cloud.items).sort()), ['La', 'Lb']);
});

test('two weeks of daily copies are kept, then one a week, and three of each other kind', async t => {
  const a = await openApp(t), { kept, spare } = await a.page.evaluate(() => {
    const { E, backups } = window.AL, all = []; for (let i = 0; i < 200; i++) all.push(`Arabic lab ${E.addDays('2026-12-20', -i)}.json`);
    for (let i = 0; i < 6; i++) all.push(`Arabic lab 2026-12-1${i} at 10.00.00 back.json`, `Arabic lab 2026-12-1${i} at 10.00.00 update.json`);
    const spare = backups.spare([...all, 'other.json']); return { kept: all.filter(n => !spare.includes(n)), spare };
  });
  const daily = kept.filter(n => !n.includes(' at ')); assert.equal(daily.length, 24); assert.equal(daily[13], 'Arabic lab 2026-12-07.json');
  assert.equal(kept.filter(n => n.endsWith('back.json')).length, 3); assert.ok(kept.includes('Arabic lab 2026-12-15 at 10.00.00 update.json')); assert.ok(!spare.includes('other.json'));
});

test('the report says what went wrong and leaves out names, addresses and keys', async t => {
  const a = await openApp(t, { local: { ...TWO, settings: { nameTr: 'Zebedee', nameAr: 'زبدي' }, diary: { m1: { t: 1, text: 'secretdiary' } } }, native: { cloud: TWO }, hash: '#search/privateword' });
  await a.page.evaluate(() => { setTimeout(() => { throw new Error('Broke in /Users/zebedee/Applications/x.js for zebedee@example.com with sk-ant-abc123456789'); }); });
  await a.page.waitForSelector('.repoffer'); await a.page.click('.repoffer [data-report]');
  await a.page.fill('#repsaid', 'Play is silent'); await a.page.click('[data-rep=copy]'); await a.page.waitForSelector('[data-rep=copy]:has-text("Copied")');
  const text = await a.page.evaluate(() => navigator.clipboard.readText());
  assert.match(text, /What went wrong: Play is silent[\s\S]*Mac app, build 30, macOS 26\.1[\s\S]*#search\/…[\s\S]*cloud folder[\s\S]*Last update: build 29 to 30[\s\S]*Broke in \/Users\/…/);
  assert.doesNotMatch(text, /zebedee|زبدي|secretdiary|abc123456789|privateword|example\.com|undefined|\[object|couldn’t tell/i);
});

test('when the app can’t open, there is still a report to copy', async t => {
  const a = await openApp(t, { local: TWO, block: 'js/engine.js', hash: '#path' });
  await a.page.waitForSelector('#repcopy'); await a.page.click('#repcopy'); await a.page.waitForSelector('#repcopy:has-text("Copied")');
  assert.match(await a.page.evaluate(() => navigator.clipboard.readText()), /Couldn’t load js\/engine\.js/);
});

test('what’s new shows once after an update, never to a new learner, and every link opens its page', async t => {
  const n = await openApp(t, { hash: '#path' }); assert.equal(await n.page.locator('.notice').count(), 0);
  const a = await openApp(t, { local: TWO, hash: '#path' }); await a.page.click('.notice a[href="#new"]'); await a.page.waitForSelector('h1:has-text("What’s new")');
  assert.equal(await a.page.locator('text=on your Mac and press').count(), 0, 'Mac features only show on a Mac');
  const links = await a.page.evaluate(() => window.AL.news.LIST.flatMap(x => x.items.map(i => i.to).filter(Boolean)));
  for (const l of links.filter(x => x !== '#path')) { await a.go(l); await a.page.waitForTimeout(60); assert.notEqual(await a.page.evaluate(() => [...document.querySelectorAll('#tabs a')].findIndex(x => x.hasAttribute('aria-current'))), 0, `${l} falls back to Path`); }
  await a.go('path'); await a.page.waitForTimeout(100); assert.equal(await a.page.locator('.notice').count(), 0);
  assert.deepEqual(a.errors, []);
});

test('check this device: answers are kept on the device and go into the report', async t => {
  const a = await openApp(t, { local: TWO, native: { cloud: TWO }, hash: '#check' });
  await a.page.waitForSelector('text=Daily copies are kept'); assert.match(await a.page.innerText('#main'), /Progress can be saved on this device\s+Works/);
  await a.page.click('[data-chk=lookup][data-ok="0"]'); await a.page.click('[data-chk=voice][data-ok="1"]'); await a.page.reload(); await a.page.waitForSelector('[data-chk=lookup][data-ok="0"][aria-pressed=true]');
  assert.match(await a.page.evaluate(() => window.AL.report.text()), /Look up a word in another app: doesn’t work; Hear a word and a sentence: works/);
  assert.equal(await a.page.evaluate(() => 'check' in window.AL.E.S()), false); assert.deepEqual(a.errors, []);
});
