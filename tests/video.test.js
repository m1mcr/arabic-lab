/* Learn from a video, in a real browser. Claude's answers are made up here, and no video is opened. */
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

const TEXT = ['0:00', '[موسيقى]', '0:03', '3 seconds', 'ذهبت إلى المطبخ في الصباح', '0:09', 'اشتريت الخبز والجبن من السوق', '1:02', '1 minute, 2 seconds', 'ثم طبخت العشاء مع أختي', '1:10', 'كان العشاء لذيذا جدا <img src=x onerror=boom()>'].join('\n');
const ANSWER = { kind: 'fusha', about: 'Someone tells us about cooking.', words: [
  { form: 'المطبخ', ar: 'مَطْبَخ', tr: 'maṭbakh', en: 'kitchen' }, { form: 'الجبن', ar: 'جُبْن', tr: 'jubn', en: 'cheese' }, { form: 'لذيذا', ar: 'لَذِيذ', tr: 'ladhīdh', en: 'delicious' }, { form: 'والجبن', ar: 'جُبْن', tr: 'jubn', en: 'cheese' }, { form: 'طائرة', ar: 'طَائِرَة', tr: 'ṭāʾira', en: 'plane' }],
  questions: [{ q: 'Where did they go in the morning?', right: 'The kitchen', wrong: ['The school', 'The beach', 'The bank'], quote: 'إلى المطبخ في الصباح' }, { q: 'Who helped with dinner?', right: 'Their sister', wrong: ['Their father', 'A <b>friend</b>', 'Nobody'], quote: 'طبخت العشاء مع أختي' }, { q: 'Never said', right: 'a', wrong: ['b', 'c', 'd'], quote: 'سافرت بالطائرة أمس' }] };
const openApp = async (t, { claude = true, viewport } = {}) => {
  const context = await browser.newContext(viewport ? { viewport } : {}); t.after(() => context.close());
  const page = await context.newPage(), errors = [];
  page.on('pageerror', e => errors.push(e.message)); page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  await page.route(u => u.origin !== new URL(base).origin, r => r.fulfill({ status: 200, contentType: 'text/css', body: '' }));
  if (claude) await page.addInitScript(a => { window.asked = []; window.claude = { use: async n => n === 'sample' ? async q => { window.asked.push(q); if (window.failing) throw { code: 'rate_limited' }; return { text: '```json\n' + a + '\n```' }; } : null }; }, JSON.stringify(ANSWER));
  await page.goto(base); await page.evaluate(() => window.AL.E.initAI());
  await page.evaluate(() => { location.hash = 'video'; }); await page.waitForSelector('#vdx');
  return { page, errors };
};
const fill = async (page, text, url = '', title = '') => { await page.fill('#vdx', text); await page.fill('#vdu', url); await page.fill('#vdn', title); };
const tab = (page, v) => page.click(`[data-a=vdview][data-v=${v}]`);

test('transcripts are read in every form people paste them in', async t => {
  const { page } = await openApp(t), parse = s => page.evaluate(x => window.AL.video.parse(x), s);
  assert.deepEqual((await parse(TEXT)).slice(0, 3), [[3, 'ذهبت إلى المطبخ في الصباح'], [9, 'اشتريت الخبز والجبن من السوق'], [62, 'ثم طبخت العشاء مع أختي']]);
  assert.deepEqual(await parse('0:055 secondsأهلا بكم\n1:02:03 مرحبا\n٠:٠٧ شكرا'), [[5, 'أهلا بكم'], [3723, 'مرحبا'], [7, 'شكرا']]);
  assert.deepEqual(await parse('0:05\n5 ثوانٍ\nأهلا\n0:09 5 دقائق فقط'), [[5, 'أهلا'], [9, '5 دقائق فقط']], 'a number that is part of what is said stays');
  assert.deepEqual(await parse('1\n00:00:01,000 --> 00:00:04,000\nأهلا بكم\n\n2\n00:01:04,500 --> 00:01:09,000\nمن جديد'), [[1, 'أهلا بكم'], [64, 'من جديد']]);
  assert.deepEqual(await parse('WEBVTT\nKind: captions\n\n00:01.000 --> 00:02.000\nأهلا<00:00:01.500><c> بكم</c>\n\n00:02.000 --> 00:03.000\nأهلا بكم\nمن جديد'), [[1, 'أهلا بكم'], [2, 'من جديد']]);
  assert.deepEqual(await parse('يا ليل\nيا ليل'), [[null, 'يا ليل'], [null, 'يا ليل']], 'a song may repeat a line');
  const long = await parse(Array(100).fill('كلمة').join(' ')); assert.ok(long.length > 5); assert.equal(long.map(x => x[1]).join(' ').split(' ').length, 100, 'nothing is lost');
  const parts = await page.evaluate(() => { const l = Array.from({ length: 300 }, (_, i) => [i * 3, 'هذا سطر من الكلام']), p = window.AL.video.parts(l); return [p.length, p.flat().length]; });
  assert.ok(parts[0] > 1); assert.equal(parts[1], 300);
});

test('links: only web addresses, and YouTube opens at the right moment', async t => {
  const { page } = await openApp(t), link = s => page.evaluate(x => window.AL.video.link(x), s), moment = (u, s) => page.evaluate(([a, b]) => window.AL.video.moment(a, b), [u, s]);
  assert.equal(await link('javascript:alert(1)'), null); assert.equal(await link('hello'), null); assert.equal(await link(''), '');
  assert.equal(await link('youtu.be/abcdefghijk'), 'https://youtu.be/abcdefghijk');
  for (const u of ['https://youtu.be/abcdefghijk?si=1', 'https://m.youtube.com/watch?v=abcdefghijk&t=5', 'https://www.youtube.com/shorts/abcdefghijk']) assert.equal(await moment(u, 62), 'https://www.youtube.com/watch?v=abcdefghijk&t=62s');
  assert.equal(await moment('https://example.com/v', 62), 'https://example.com/v');
});

test('with Claude: words first, then the video, then questions, and only what is in the transcript', async t => {
  const { page, errors } = await openApp(t);
  await fill(page, TEXT, 'https://youtu.be/abcdefghijk', 'A <b>meal</b>'); await page.click('[data-vd=add]');
  await page.waitForSelector('[data-vd=learn]');
  assert.equal(await page.innerText('h1'), 'A <b>meal</b>'); assert.ok((await page.evaluate(() => window.asked[0])).includes('ثم طبخت العشاء'));
  assert.equal(await page.locator('#main .wlist .wr').count(), 3, 'a repeated word and one that is never said are left out');
  assert.equal(await page.getAttribute('.wlist a.vdt', 'href'), 'https://www.youtube.com/watch?v=abcdefghijk&t=3s');
  await page.click('[data-vd=skip] >> nth=2'); assert.equal(await page.locator('#main .wlist .wr').count(), 2);
  /* The words are asked, and join the reviews. */
  await page.click('[data-vd=learn]'); await page.waitForSelector('.run');
  for (let i = 0; i < 20 && await page.locator('.run').count(); i++) {
    const st = await page.evaluate(() => { const s = AL.L.peek(); s.shownAt = 1; return { kind: s.kind, i: s.opts && s.opts.findIndex(o => o.id === s.it.id) }; });
    if (st.kind === 'q') { await page.locator('.run .opt').nth(st.i).click(); await page.waitForSelector('.runf.ok'); }
    await page.click('.run [data-a=next]');
  }
  await page.click('.sheet button:has-text("Done")');
  const ids = await page.evaluate(() => Object.keys(AL.E.S().items)); assert.equal(ids.length, 2); assert.deepEqual(await page.evaluate(() => Object.values(AL.E.S().items).filter(r => !r.reps)), []);
  await page.waitForSelector('[data-vd=toask]'); assert.match(await page.getAttribute('.dnow a.btn', 'href'), /v=abcdefghijk&t=3s/);
  await page.click('[data-vd=toask]');
  assert.match(await page.innerText('.dnow'), /1 of 2/i, 'a question with a made-up quotation is dropped');
  await page.click('.opt:has-text("The kitchen")'); assert.match(await page.innerText('.dnow [role=status]'), /Right\.[^]*إلى المطبخ في الصباح/);
  await page.click('[data-vd=next]'); await page.click('.opt:has-text("friend")'); assert.match(await page.innerText('.dnow [role=status]'), /Not that one/);
  await page.click('[data-vd=next]'); assert.match(await page.innerText('.dnow'), /1 of 2 right/);
  /* The transcript, shown as text, with meanings. */
  await tab(page, 'text'); assert.equal(await page.locator('.owntext .oline').count(), 4); assert.equal(await page.locator('#main img').count(), 0);
  assert.equal(await page.getAttribute('.ow:text-is("المطبخ")', 'data-own'), 'kitchen');
  await page.locator('.ow').nth(1).hover(); await page.locator('#mean').waitFor();
  assert.ok(!(await page.evaluate(() => JSON.stringify(AL.E.snapshot()))).includes('طبخت'), 'the transcript is not in the progress');
  await page.reload(); await page.waitForSelector('h1:has-text("meal")'); assert.match(await page.innerText('.dnow'), /1 of 2 right/);
  await page.click('.crumb'); assert.match(await page.innerText('.wlist'), /Finished/);
  await page.click('[data-vd=del]'); await page.click('.sheet button:has-text("Delete")'); await page.waitForFunction(() => !document.querySelector('.wlist'));
  assert.equal(await page.evaluate(() => localStorage.getItem('arabic-lab-videos')), '[]'); assert.equal(await page.evaluate(() => Object.keys(AL.E.S().items).length), 2);
  assert.deepEqual(errors, []);
});

test('when Claude fails the lesson can be made without it, and the questions have one right answer', async t => {
  const { page, errors } = await openApp(t); await page.evaluate(() => { window.failing = true; });
  await fill(page, TEXT); await page.click('[data-vd=add]'); await page.waitForSelector('#main [role=alert]'); assert.match(await page.innerText('#main [role=alert]'), /busy/);
  await page.click('[data-vd=makeown]'); await page.waitForSelector('[data-vd=towatch]');
  const p = await page.evaluate(() => JSON.parse(localStorage.getItem('arabic-lab-videos'))[0].parts[0]);
  assert.ok(p.words.length >= 4); assert.ok(p.words.every(w => w.en && !['إلى', 'في', 'من', 'مع', 'ثم'].includes(w.form)), 'no small words');
  for (const q of p.qs) { assert.equal(q.opts[q.r], q.form); assert.equal(new Set(q.opts).size, 4); assert.ok(p.lines[q.l][1].includes(q.form)); }
  await page.click('[data-vd=towatch] >> nth=0'); await page.click('[data-vd=toask]');
  assert.equal(await page.locator('.vdgap .simgap').count(), 1); assert.ok(!(await page.innerText('.vdgap')).includes(p.qs[0].form));
  await page.locator('.opt').nth(p.qs[0].r).click(); assert.match(await page.innerText('.dnow'), /Right\./);
  assert.equal((await page.evaluate(() => window.asked)).length, 1, 'Claude is only asked when the button says so'); assert.deepEqual(errors, []);
});

test('no Claude at all, a dialect, bad input, the draft, and a small phone', async t => {
  const { page, errors } = await openApp(t, { claude: false, viewport: { width: 360, height: 740 } });
  assert.equal(await page.locator('[data-vd=add]').count(), 0);
  await fill(page, 'Only English here'); await page.click('[data-vd=addown]'); assert.match(await page.innerText('body'), /There is no Arabic in that/);
  await fill(page, TEXT, 'not a link'); await page.click('[data-vd=addown]'); assert.match(await page.innerText('body'), /doesn’t look like a web address/);
  await page.reload(); await page.waitForSelector('#vdx'); assert.equal(await page.inputValue('#vdx'), TEXT, 'the draft is kept'); await page.fill('#vdu', '');
  const wide = async () => assert.ok(await page.evaluate(() => document.documentElement.scrollWidth) <= 360, 'too wide'); await wide();
  await page.click('[data-vd=addown]'); await page.waitForSelector('[data-vd=learn]'); for (const v of ['words', 'watch', 'ask', 'text']) { await tab(page, v); await wide(); }
  const r = await page.evaluate(() => { const l = [[0, 'أبغى خبز اليوم'], [1, 'وين السوق']], q = (quote) => ({ q: 'x?', right: 'a', wrong: ['b', 'c'], quote }), r = AL.video.check(JSON.stringify({ kind: 'Gulf', words: [{ form: 'أبغى', ar: 'أَبْغَى', tr: 'abghā', en: 'I want' }], questions: [q('أبغى خبز'), q('اليوم وين السوق')] }), l); const w = Object.assign({}, r.words[0], { g: r.kind }); AL.search.save(w); return [r, AL.E.item(AL.search.idOf(w))]; });
  assert.equal(r[0].kind, 'other'); assert.equal(r[0].words[0].en, 'I want (Gulf)'); assert.equal(r[1].tag, ''); assert.equal(r[0].qs[1].l, 0, 'a quotation may run over two lines');
  await assert.rejects(page.evaluate(() => { AL.video.check('Sorry, I can’t.', [[0, 'أهلا']]); }));
  assert.deepEqual(errors, []);
});
