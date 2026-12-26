/* The app stays quick and small: a change that makes it open, draw, save or search much slower, or load much more, fails here.
   A limit can be raised when a feature is worth it, but in the same pull request, with the reason in its description. First look at whether the new
   file can wait until its page is opened (js/load.js).
   Times are counted in "turns", the time this machine needs for a fixed piece of work done just before, so that a slow machine doesn't fail and a
   fast one doesn't hide anything. Each is the best of several tries, and the limits are two to three times what they were on 26 December 2026. */
const LIMITS = {
  openKB: [1900, 'KB read to open the app'], openFiles: [76, 'files read to open the app'],
  findKB: [460, 'KB read for the first search of the Qur’an, before the verses shown'],
  open: [14, 'turns to start the app'], pages: [4, 'turns to draw the slowest main page'], save: [0.8, 'turns to save one answer, with 3,700 words learned'], find: [1.5, 'turns to search the Qur’an'],
};
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright');
const { ROOT } = require('./load');
const size = f => fs.statSync(path.join(ROOT, f)).size / 1024;
const found = {};
test.after(() => {
  const rows = Object.entries(LIMITS).filter(([k]) => found[k] !== undefined).map(([k, [most, what]]) => `| ${what} | ${found[k].toFixed(k.endsWith('KB') || k === 'openFiles' ? 0 : 2)} | ${most} |`);
  if (process.env.GITHUB_STEP_SUMMARY) fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, `### Speed and size\n\n| | Now | Limit |\n|---|---|---|\n${rows.join('\n')}\n`); else console.log(rows.join('\n'));
});
const within = k => assert.ok(found[k] <= LIMITS[k][0], `${found[k].toFixed(2)} ${LIMITS[k][1]}; the limit is ${LIMITS[k][0]}. See the top of tests/limits.js.`);

test('opening the app and the first search read no more than their limit', () => {
  const files = [...fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8').matchAll(/<script[^>]* src="(js\/[^"?]+)/g)].map(m => m[1]);
  assert.ok(files.length > 40, 'the script lines are found'); found.openFiles = files.length; found.openKB = files.reduce((n, f) => n + size(f), size('index.html'));
  found.findKB = Math.max(...fs.readdirSync(path.join(ROOT, 'js/quran')).filter(f => f.startsWith('find-')).map(f => size(`js/quran/${f}`)));
  ['openKB', 'openFiles', 'findKB'].forEach(within);
});

test('opening, drawing, saving and searching stay within their time', async t => {
  const browser = await chromium.launch({ channel: 'chrome' }).catch(() => chromium.launch()); t.after(() => browser.close());
  const context = await browser.newContext(); await context.route(/^https?:/, r => r.fulfill({ status: 200, contentType: 'text/css', body: '' })); const page = await context.newPage(), url = 'file://' + path.join(ROOT, 'index.html');
  /* Text, lists and sorting, as the app's own work is. */
  await context.addInitScript(() => { window.turn = () => { const t = performance.now(), m = new Map(); for (let i = 0; i < 40000; i++) { const k = 'w' + (i * 7919) % 9973; m.set(k, (m.get(k) || '') + String.fromCharCode(97 + i % 26)); } [...m].sort((a, b) => a[1] < b[1] ? -1 : 1).map(x => x.join('|').replace(/[aeiou]/g, '')).join(''); return performance.now() - t; };
    window.turns = () => Math.min(...Array.from({ length: 7 }, turn)); });
  await page.goto(url);
  await page.evaluate(() => { const { E, D } = window.AL; E.applyPlacement(D.UNITS.map(u => u.id)); const made = Object.values(E.S().items)[0]; for (let i = 0; i < 2000; i++) E.S().items['news:' + i] = Object.assign({}, made); E.save(); });
  /* The work done by the processor, so that waiting for the disk doesn't count. */
  const cdp = await context.newCDPSession(page); await cdp.send('Performance.enable'); const work = async () => (await cdp.send('Performance.getMetrics')).metrics.filter(m => ['ScriptDuration', 'LayoutDuration', 'RecalcStyleDuration'].includes(m.name)).reduce((n, m) => n + m.value * 1000, 0);
  const open = []; for (let i = 0; i < 6; i++) { await page.reload(); await page.waitForSelector('#main h1'); const ms = await work(); open.push(ms / await page.evaluate(() => turns())); }
  found.open = Math.min(...open);
  Object.assign(found, await page.evaluate(async () => {
    const { E } = AL, one = turns(), best = async (n, f) => { let b = Infinity; for (let i = 0; i < n; i++) { const t = performance.now(); await f(i); b = Math.min(b, performance.now() - t); await new Promise(r => setTimeout(r, 20)); } return b / one; };
    let pages = 0, slowest = `(a turn is ${one.toFixed(1)} ms) `; for (const r of ['path', 'review', 'library', 'me', 'quranhome', 'stories', 'top', 'settings']) { location.hash = r; await new Promise(x => setTimeout(x, 300)); const b = await best(15, () => { AL.render(); document.querySelector('#main').offsetHeight; }); if (b > pages) pages = b; slowest += `${r} ${b.toFixed(2)} `; }
    const ids = Object.keys(E.S().items), save = await best(12, i => { E.S().items[ids[i * 31]].reps++; E.save(); });
    await AL.search.verses('كتب'); const find = await best(5, () => AL.search.verses('كتب'));
    return { pages, save, find, slowest };
  }));
  console.log('each page:', found.slowest, 'each opening:', open.map(x => x.toFixed(2)).join(' ')); ['open', 'pages', 'save', 'find'].forEach(within);
});
