/* Choosing where progress is saved, with stand-ins for the Mac app's side and for the Claude account.
   Progress must survive every change of place, and a copy that can't be read must never be written over. */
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
const saved = (items, earned) => ({ app: 'arabic-lab', v: 1, t: 1, items, units: {}, days: {}, badges: {}, log: [], earned, points: earned });

/* kind: 'mac', 'claude' or 'browser'. cloud: what is already saved in each place. */
const openApp = async (t, kind, local, cloud = {}) => {
  const context = await browser.newContext(); t.after(() => context.close());
  const page = await context.newPage(), errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.route(u => u.origin !== new URL(base).origin, r => r.fulfill({ status: 200, contentType: 'text/css', body: '' }));
  await page.addInitScript(([kind, local, cloud]) => {
    if (local && !localStorage.getItem('arabic-lab-v1')) localStorage.setItem('arabic-lab-v1', JSON.stringify(local));
    if (kind === 'browser') return;
    const fake = window.fake = { cloud, at: kind === 'mac' ? '' : 'account', unreadable: false, pick: 'folder' };
    const names = { icloud: 'iCloud Drive', 'GoogleDrive-a@b.c': 'Google Drive', folder: 'Study' };
    const db = { doc: () => ({
      get: async () => { if (fake.unreadable) throw new Error('read failed'); const d = fake.cloud[fake.at]; return { exists: !!d, data: () => d && JSON.parse(JSON.stringify(d)) }; },
      set: async o => { fake.cloud[fake.at] = o; } }) };
    const saving = {
      places: async () => ({ current: fake.at, name: names[fake.at] || '', places: ['icloud', 'GoogleDrive-a@b.c'].map(id => ({ id, name: names[id], detail: id.split('-')[1] || '' })) }),
      use: async id => fake.at = id, choose: async () => fake.pick ? fake.at = fake.pick : null, off: async () => { fake.at = ''; return true; } };
    window.claude = { native: kind === 'mac', use: async cap => cap === 'saving' ? (kind === 'mac' ? saving : null) : !fake.at ? null : cap === 'db' ? db : cap === 'user' ? { id: async () => 'me' } : null };
  }, [kind, local, cloud]);
  await page.goto(base + '#settings');
  const choose = async id => { await page.click('.card [data-save=open]'); await page.click(`.sheet [data-save="${id}"]`); await page.waitForSelector('#toast:not([hidden])'); };
  return { page, errors, choose, items: () => page.evaluate(() => Object.keys(window.AL.E.S().items).sort()), cloud: at => page.evaluate(at => { const d = window.fake.cloud[at]; return d ? Object.keys(d.items).sort() : null; }, at) };
};

test('a guest’s progress moves into a cloud drive, combines with what is there, and stays when they go back', async t => {
  const a = await openApp(t, 'mac', saved({ La: word(2) }, 10), { icloud: saved({ Lb: word(3) }, 40) });
  assert.match(await a.page.innerText('#main'), /Saved only on this Mac\. You’re using Arabic lab as a guest/);
  await a.choose('icloud');
  assert.match(await a.page.innerText('#main'), /Saved on this Mac and in iCloud Drive/);
  assert.deepEqual(await a.items(), ['La', 'Lb']); assert.deepEqual(await a.cloud('icloud'), ['La', 'Lb']);
  await a.choose('GoogleDrive-a@b.c');
  assert.match(await a.page.innerText('#main'), /in Google Drive/);
  assert.deepEqual(await a.cloud('GoogleDrive-a@b.c'), ['La', 'Lb']); assert.deepEqual(await a.cloud('icloud'), ['La', 'Lb']);
  await a.choose('device');
  assert.match(await a.page.innerText('#main'), /Saved only on this Mac/);
  assert.deepEqual(await a.items(), ['La', 'Lb']);
  await a.page.evaluate(() => { window.AL.E.learn('Lc'); window.AL.E.save(); });
  await a.page.waitForTimeout(2800);
  assert.deepEqual(await a.cloud('GoogleDrive-a@b.c'), ['La', 'Lb'], 'still saving to the cloud after choosing this Mac only');
  assert.deepEqual(a.errors, []);
});

test('cancelling the folder picker keeps the place in use', async t => {
  const a = await openApp(t, 'mac', saved({ La: word(2) }, 10));
  await a.choose('icloud');
  assert.equal(await a.page.evaluate(async () => { window.fake.pick = null; return window.AL.E.saveTo('folder'); }), false);
  assert.equal(await a.page.evaluate(() => window.AL.E.sync.place), 'iCloud Drive');
  assert.deepEqual(a.errors, []);
});

for (const [kind, at] of [['mac', 'icloud'], ['claude', 'account']]) test(`a saved copy that can’t be read is left alone, then merged once it can (${kind})`, async t => {
  const a = await openApp(t, kind, saved({ La: word(2) }, 10), { [at]: saved({ Lb: word(3) }, 40) });
  await a.page.evaluate(async at => { window.fake.unreadable = true; window.fake.at = at; await window.AL.E.initSync(); window.fake.cloud[at] = { items: { Lb: {} } }; window.AL.E.save(); }, at);
  await a.page.waitForTimeout(2800);
  assert.deepEqual(await a.cloud(at), ['Lb']);
  assert.match(await a.page.innerText('#main'), /Couldn’t read the copy/);
  await a.page.evaluate(async ([at, copy]) => { window.fake.cloud[at] = copy; window.fake.unreadable = false; window.AL.E.save(); }, [at, saved({ Lb: word(3) }, 40)]);
  await a.page.waitForTimeout(2800);
  assert.deepEqual(await a.cloud(at), ['La', 'Lb']);
  assert.doesNotMatch(await a.page.innerText('#main'), /Couldn’t read the copy/);
});

test('on claude.ai, “only in this browser” stops saving to the account until it is chosen again', async t => {
  const a = await openApp(t, 'claude', saved({ La: word(2) }, 10));
  await a.page.waitForSelector('text=Saved to your Claude account');
  await a.choose('device');
  await a.page.evaluate(() => { window.AL.E.learn('Lb'); window.AL.E.save(); });
  await a.page.waitForTimeout(2800);
  assert.deepEqual(await a.cloud('account'), ['La']);
  await a.choose('account');
  assert.deepEqual(await a.cloud('account'), ['La', 'Lb']);
  assert.deepEqual(a.errors, []);
});

test('the welcome screen offers the choice, and a plain browser says where cloud saving is', async t => {
  const a = await openApp(t, 'browser', null);
  await a.page.evaluate(() => { location.hash = 'path'; });
  await a.page.click('.setup [data-save=open]');
  assert.match(await a.page.innerText('.sheet'), /Continue as a guest[\s\S]*use the Mac, Windows or Android app/);
  assert.deepEqual(a.errors, []);
});
