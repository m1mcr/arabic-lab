/* Finding verses with the small lists (js/quran/find-*.js) gives what reading every surah gives, and loads far less. */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');
const { chromium } = require('playwright');
const { ROOT } = require('./load');

let server, browser, base, asked = [], broken = '';
test.before(async () => {
  server = http.createServer((q, r) => {
    const f = q.url === '/' ? 'index.html' : path.normalize(decodeURIComponent(q.url.split('?')[0])); asked.push(path.basename(f));
    if (broken && f.includes(broken)) { r.writeHead(404); return r.end(); }
    fs.readFile(path.join(ROOT, f), (err, body) => { r.writeHead(err ? 404 : 200, { 'Content-Type': `${q.url === '/' ? 'text/html' : 'text/javascript'}; charset=utf-8` }); r.end(body); });
  });
  await new Promise(done => server.listen(0, '127.0.0.1', done)); base = `http://127.0.0.1:${server.address().port}/`;
  browser = await chromium.launch({ channel: 'chrome' }).catch(() => chromium.launch());
});
test.after(async () => { if (browser) await browser.close(); server.close(); });
const openApp = async t => {
  const page = await browser.newPage(), wrong = []; t.after(() => page.close()); page.setDefaultTimeout(15000); page.on('pageerror', e => wrong.push(e.message)); t.after(() => assert.deepEqual(wrong, []));
  await page.route(u => u.origin !== new URL(base).origin, r => r.fulfill({ status: 200, contentType: 'text/css', body: '' })); await page.goto(base); return page;
};
const surahs = () => asked.filter(f => /^s\d+\.js$/.test(f)).length;

test('both ways of searching find the same verses', async t => {
  const page = await openApp(t);
  const bad = await page.evaluate(async () => {
    const X = AL.search, Q = AL_QURAN, E = AL.E, out = [], words = new Set(['كتب', 'الرحمن', 'الرحمن الرحيم', 'يا أيها الذين آمنوا', 'رب العالمين', 'من', 'صلاة', 'الصلاة', 'موسى', 'إبراهيم', 'سماء', 'قال ربك', 'زز', 'ال', 'بسم الله', 'أحد', 'ٱلْكِتَـٰبُ',
      'mercy', 'Mercy', 'the', 'god', 'Allah', 'day of judgement', 'day of', 'straight path', 'the most merciful', 'Moses', "Lord's", 'well-known', 'mercy!', 'xyzzy', 'patience', 'to give', '[the', '100', 'he said', 'O you who have believed']);
    /* The short ways first, before any other surah is loaded; then one word and one pair from every 90th verse. */
    const early = {}; for (const w of words) early[w] = await X.verses(w);
    await X.versesRead('من'); let n = 0;
    for (let s = 1; s <= 114; s++) Q.text[s].ar.forEach((ar, i) => { if (n++ % 90) return; const ws = ar.split(' ').filter(w => /[ء-يٱ]/.test(w)); words.add(ws[i % ws.length]); if (ws[1]) words.add(ws.slice(0, 2).join(' ')); const en = Q.text[s].english_saheeh[i].replace(/\[\d+\]/g, '').match(/[\p{L}'-]+/gu); words.add(en[i % en.length]); words.add(en.slice(0, 3).join(' ')); });
    for (const t of Object.keys(Q.trans)) { E.S().settings.quranTrans = t; for (const w of words) { const slow = JSON.stringify(await X.versesRead(w)); if (JSON.stringify(await X.verses(w)) !== slow || (t === Object.keys(Q.trans)[0] && early[w] && JSON.stringify(early[w]) !== slow)) out.push(`${t}: ${w}`); } }
    return { out, n: words.size, places: Object.keys(Q.text).length };
  });
  assert.deepEqual(bad.out, []); assert.ok(bad.n > 200 && bad.places === 114, JSON.stringify(bad));
});
test('a search loads only the surahs it shows', async t => {
  const page = await openApp(t); asked = []; await page.evaluate(() => { location.hash = 'search/mercy'; });
  await page.waitForSelector('.sverse .ayah'); assert.equal(await page.locator('.sverse').count(), 3); assert.ok(surahs() <= 3, `${surahs()} surahs`);
  assert.match(await page.innerText('#sverses'), /\d+ verses in translation/); assert.match(await page.innerText('.sverse mark'), /mercy/i);
  await page.click('[data-more=verses]'); await page.waitForFunction(() => document.querySelectorAll('.sverse').length === 60); assert.ok(surahs() < 40);
});
test('without its list, the search still reads every surah', async t => {
  broken = 'find-'; t.after(() => { broken = ''; }); const page = await openApp(t); asked = []; await page.evaluate(() => { location.hash = 'search/mercy'; });
  await page.waitForSelector('.sverse .ayah'); assert.equal(surahs(), 114);
});
