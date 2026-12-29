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
  await page.route('https://raw.githubusercontent.com/**', r => r.fulfill({ json: { ok: {} }, headers: { 'access-control-allow-origin': '*' } }));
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
  await page.waitForSelector('.libcard'); const inLibrary = await linksIn('.libcard');
  await page.evaluate(() => { location.hash = 'quranhome'; }); await page.waitForSelector('.qnow');
  const pages = [...new Set([...tabs, ...inLibrary, ...await linksIn('.libcard'), '#teacher', '#teacher/translate', '#course', '#skills', '#badges', '#appearance', '#settings', '#plan', '#alongside', '#topics/prophets', '#search', '#search/book', '#photo', '#backups', '#check', '#new', '#month', '#level', '#timed', '#missions', '#missions/trip'])];
  assert.ok(pages.length >= 32, `only found ${pages.length} pages: ${pages.join(' ')}`);
  const problems = [];
  for (const hash of pages) {
    const shown = await page.evaluate(h => {
      document.querySelector('#main').innerHTML = '';
      if (location.hash === h) window.AL.render();
      return new Promise(done => {
        const read = () => done({ text: document.querySelector('#main').innerText, current: document.querySelectorAll('#tabs a[aria-current]').length });
        if (location.hash === h) return read();
        /* Teacher review waits for its file; the page before it, emptied above, stays until then. */
        const drawn = (left = 200) => document.querySelector('#main').firstElementChild || !left ? read() : setTimeout(drawn, 25, left - 1);
        window.addEventListener('hashchange', () => setTimeout(drawn), { once: true });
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
  await page.waitForSelector('.shelf');
  const openAll = () => page.evaluate(() => document.querySelectorAll('.shelf').forEach(d => { d.open = true; })); await openAll();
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

test('the teacher review sheet shows every part', async t => {
  const { page, errors } = await openApp(t);
  await page.evaluate(() => { location.hash = 'teacher'; });
  await page.waitForSelector('[data-a=revsave]');
  const parts = await page.evaluate(() => window.AL.teacher.spaces().map(s => [s.id, s.stages.map(x => x.sets.map(y => y.rows.length))]));
  for (const [id, stages] of parts) {
    await page.click(`[data-a=revtab][data-t=${id}]`);
    for (const [i, sets] of stages.entries()) {
      const card = page.locator(`[data-rv=stage][data-i="${i}"]`);
      if (!sets.length) { assert.ok(await card.isDisabled()); continue; }
      await card.click(); assert.equal(await page.locator('.tset').count(), sets.length);
      assert.equal(await page.locator('table.rev tbody tr').count(), sets[0], 'the first set is open');
      if (sets.length > 1) { await page.click('.tset[data-set="1"] summary'); assert.equal(await page.locator('table.rev tbody tr').count(), sets[1]); }
      assert.doesNotMatch(await page.innerText('#main'), BROKEN);
    }
  }
  assert.deepEqual(errors(), []);
});

test('one stage as a PDF and one kind of Arabic as Excel hold the answers so far, and load back', async t => {
  const { page, errors } = await openApp(t);
  await page.evaluate(async () => { await window.AL.load.file('review'); window.AL.E.reviewSet('L1', { v: 'change', n: 'أهلين <b>' }); window.AL.E.reviewSet('E1', { v: 'correct' }); window.AL.E.reviewWho('name', 'منى'); location.hash = 'teacher'; });
  await page.click('[data-a=revtab][data-t=lev]');
  for (const [button, name] of [['pdf', 'Arabic Lab, Levantine, stage 1.pdf'], ['xlsx', 'Arabic Lab, Levantine.xlsx']]) {
    const [d] = await Promise.all([page.waitForEvent('download'), page.click(`[data-rv=${button}]`)]);
    assert.equal(d.suggestedFilename(), name);
    const data = [...fs.readFileSync(await d.path())];
    const got = await page.evaluate(async data => {
      const F = window.AL.reviewFiles, file = new Uint8Array(data), f = await F.read(new Blob([file]));
      /* Writing back keeps to the rows the file has, and says how many answers it has no place for. */
      const u = await F.update(file, { rows: { L1: { v: 'correct' }, L2: { v: 'unsure' }, E1: { v: 'correct' } }, who: { name: 'B' } }), g = await F.read(new Blob([u.out]));
      return { rows: f.rows, who: f.who, left: u.left, after: g.rows, name: g.who.name };
    }, data);
    assert.deepEqual(got, { rows: { L1: { v: 'change', n: 'أهلين <b>' } }, who: { name: 'منى' }, left: 1, after: { L1: { v: 'correct' }, L2: { v: 'unsure' } }, name: 'B' });
  }
  await page.click('[data-a=trmode][data-m=translate]');
  const [sheet] = await Promise.all([page.waitForEvent('download'), page.click('[data-rv=sheet]')]);
  assert.match(sheet.suggestedFilename(), /worksheet\.pdf$/);
  assert.deepEqual(errors(), []);
});

test('translating into English: a match is right, another wording is for the learner to judge, and misses come first next time', async t => {
  const { page, errors } = await openApp(t);
  await page.evaluate(async () => { await window.AL.load.file('review'); window.AL.E.reviewSet('L1', { v: 'change', n: 'Say marḥaba' }); location.hash = 'teacher/translate'; });
  await page.click('[data-a=revtab][data-t=lev]'); await page.click('[data-rv=start]');
  const qs = await page.evaluate(() => window.AL.teacher.tasks(window.AL.teacher.spaces().find(s => s.id === 'lev'), 0).slice(0, 10));
  assert.equal(qs[0].ref, 'L1');
  assert.ok(!(await page.innerText('#main')).includes(qs[0].en + '\n'), 'the English is hidden until asked for');
  await page.fill('#trin', 'something else'); await page.press('#trin', 'Enter');
  assert.match(await page.innerText('.tans'), /Compare the two[\s\S]*something else[\s\S]*Say marḥaba/);
  await page.click('[data-rv=next][data-ok="0"]');
  for (const [i, q] of qs.slice(1).entries()) {
    if (i === 0) { await page.click('[data-rv=show]'); await page.click('[data-rv=next]'); continue; }
    await page.fill('#trin', q.en.toUpperCase()); await page.click('#trform .btn.p');
    assert.match(await page.innerText('.tans'), /^Right\./); await page.click('[data-rv=next]');
  }
  /* The two missed ones are asked again before the round ends. */
  for (let i = 0; i < 2; i++) { await page.fill('#trin', qs[i].en); await page.press('#trin', 'Enter'); await page.click('[data-rv=next]'); }
  assert.match(await page.innerText('.pxend'), /8 of 10/);
  const { trans, study } = await page.evaluate(() => ({ trans: window.AL.E.S().trans, study: window.AL.E.S().study[window.AL.E.today()] }));
  assert.equal(Object.values(trans).filter(x => x.k).length, 8); assert.equal(study.n, 10); assert.equal(study.d, 1);
  await page.click('.pxend [data-rv=start]');
  assert.ok([qs[0].ar, qs[1].ar].includes(await page.innerText('.tq .big')));
  assert.deepEqual(errors(), []);
});

test('before a tutor call, rows from the teacher review can be checked, whatever has been learned', async t => {
  const { page, errors } = await openApp(t);
  await page.evaluate(() => { location.hash = 'talk'; }); await page.waitForSelector('.tcall .card');
  assert.match(await page.innerText('.tcall'), /appear here by themselves/);
  assert.equal(await page.locator('.tasks>li').count(), 5);
  await page.click('[data-a=trtutor][data-v=lev]');
  const ref = await page.getAttribute('.tasks [data-ref]', 'data-ref'); assert.match(ref, /^L/);
  await page.click(`.tasks [data-ref=${ref}][data-v=correct]`);
  assert.equal(await page.locator(`.tasks [data-ref=${ref}]`).count(), 3, 'an answered row stays until the next ones are asked for');
  await page.click('[data-rv=more]'); assert.equal(await page.locator(`.tasks [data-ref=${ref}]`).count(), 0);
  await page.click('.tcall a[href="#teacher"]'); await page.waitForSelector('.tstages');
  assert.match(await page.innerText('[data-a=revtab][data-t=lev]'), /1 of 134/);
  /* A learned word is first on the list, and shows what the teacher said about it. */
  await page.evaluate(() => { const { E } = window.AL; E.applyPlacement(['c1']); E.save(); location.hash = 'talk'; }); await page.waitForSelector('.tcall .card');
  await page.click('[data-a=trtutor][data-v=lev]');
  assert.ok(await page.locator('.tcall .wlist .wr').count() > 5);
  assert.deepEqual(errors(), []);
});

const egyptian = async page => { await page.click('[data-a=revtab][data-t=egy]'); await page.waitForSelector('[data-ref=E1]'); };
test('review answers are saved in the app, go into both downloads, and load back from them', async t => {
  const open = async () => {
    const o = await openApp(t);
    await o.page.evaluate(() => { location.hash = 'teacher'; }); await egyptian(o.page);
    return o;
  };
  const answers = page => page.evaluate(() => { const A = window.AL.E.review(); return { rows: Object.fromEntries(Object.entries(A.rows).filter(([, x]) => x.v || x.n).map(([k, x]) => [k, [x.v, x.n]])), who: Object.fromEntries(Object.entries(A.who).map(([k, x]) => [k, x.v])) }; });
  const download = async (page, button) => { const [d] = await Promise.all([page.waitForEvent('download'), page.click(`[data-a=${button}]`)]); return { name: d.suggestedFilename(), path: await d.path() }; };
  const load = (page, file) => page.setInputFiles('#revfile', { name: file.name, mimeType: '', buffer: fs.readFileSync(file.path) });
  const { page, errors } = await open();
  const pick = (p, ref, v) => p.click(`[data-ref=${ref}][data-v=${v}]`);

  await pick(page, 'E1', 'correct'); await pick(page, 'E2', 'unsure'); await pick(page, 'E2', 'change');
  await pick(page, 'E3', 'correct'); await pick(page, 'E3', 'correct');
  await page.fill('[data-rev=E2]', 'كُوَيِّس\nkwayyis <b> & "ok"');
  await page.fill('[data-revwho=name]', 'منى');
  assert.match(await page.innerText('[data-revn=egy]'), /^2 of /);
  await page.reload(); await egyptian(page);
  const want = { rows: { E1: ['correct', ''], E2: ['change', 'كُوَيِّس\nkwayyis <b> & "ok"'] }, who: { name: 'منى' } };
  assert.deepEqual(await answers(page), want);

  for (const [button, type, start] of [['revpdf', /\.pdf$/, '%PDF-'], ['revsave', /\.xlsx$/, 'PK\x03\x04']]) {
    const file = await download(page, button);
    assert.match(file.name, type);
    assert.equal(fs.readFileSync(file.path).subarray(0, start.length).toString('latin1'), start);
    /* Another copy of the app, with one answer of its own and one that disagrees. */
    const other = await open();
    await pick(other.page, 'E1', 'unsure'); await pick(other.page, 'E4', 'correct');
    await load(other.page, file);
    assert.match(await other.page.innerText('.sheet tbody'), /E1\s+Not sure\s+Correct/);
    await other.page.click('.sheet .btn:has-text("Keep the app")');
    assert.deepEqual((await answers(other.page)).rows, { E1: ['unsure', ''], E2: want.rows.E2, E4: ['correct', ''] });
    await load(other.page, file);
    await other.page.click('.sheet .btn:has-text("Use the file")');
    assert.deepEqual(await answers(other.page), { rows: { ...want.rows, E4: ['correct', ''] }, who: want.who });
    assert.deepEqual(other.errors(), []);
  }
  await load(page, { name: 'x.pdf', path: path.join(ROOT, 'README.md') });
  await page.waitForSelector('#toast:has-text("PDF or an Excel")');
  assert.deepEqual(await answers(page), want);
  assert.deepEqual(errors(), []);
});

test('ticks saved by Preview on the Mac are read from the PDF', async t => {
  const { page, errors } = await openApp(t);
  /* Preview writes the value as text, and leaves AS showing the box as it was before. */
  const rows = await page.evaluate(async () => {
    await window.AL.load.file('review');
    const F = window.AL.reviewFiles, f = await F.pdf({ rows: { E1: { v: 'correct' }, E3: { v: 'change' } }, who: {} });
    const { PDFDocument, PDFName, PDFString } = window.PDFLib, doc = await PDFDocument.load(f.data);
    const set = { E1_correct: 'Off', E2_unsure: 'Yes' };
    for (const p of doc.getPages()) {
      const all = p.node.Annots(); if (!all) continue;
      for (let i = 0; i < all.size(); i++) { const w = all.lookup(i), n = w.lookup(PDFName.of('T')); const v = n && set[n.decodeText()]; if (v) w.set(PDFName.of('V'), PDFString.of(v)); }
    }
    return (await F.read(new Blob([await doc.save({ updateFieldAppearances: false })]))).rows;
  });
  assert.deepEqual(rows, { E2: { v: 'unsure' }, E3: { v: 'change' } });
  assert.deepEqual(errors(), []);
});

test('the Mac app writes its answers back into the loaded file, and asks if the file changed since', async t => {
  const { page, errors } = await openApp(t);
  /* A stand-in for the Mac app's side: one file on disk. */
  await page.addInitScript(() => {
    const files = { open: async () => ({ name: 'sheet', data: window.disk }), link: async () => true, name: async () => null, read: async () => window.disk, write: async d => { window.disk = d; return true; } };
    window.claude = { native: true, use: async cap => cap === 'files' ? files : null };
  });
  for (const kind of ['pdf', 'xlsx']) {
    await page.evaluate(() => { localStorage.clear(); location.hash = 'teacher'; }); await page.reload(); await egyptian(page);
    const onDisk = () => page.evaluate(async () => { const f = await window.AL.reviewFiles.read(new Blob([window.disk])); return { rows: f.rows, who: f.who }; });
    const put = a => page.evaluate(async ([kind, a]) => { window.disk = (await window.AL.reviewFiles[kind](a)).data; }, [kind, a]);
    const update = async () => { await page.click('[data-a=revupdate]'); };
    const saved = () => page.waitForSelector('#toast:has-text("Updated sheet")');
    assert.equal(await page.locator('[data-a=revupdate]').count(), 0);
    await put({ rows: { E1: { v: 'correct' }, E2: { v: 'change', n: 'كويس' }, E3: { n: 'old' } }, who: { name: 'A' } });
    await page.click('[data-a=revload]'); await page.waitForSelector('[data-a=revupdate]');
    /* Change one, clear one, add one. */
    await page.click('[data-ref=E1][data-v=unsure]'); await page.fill('[data-rev=E3]', ''); await page.click('[data-ref=E4][data-v=correct]');
    await update(); await saved();
    assert.deepEqual(await onDisk(), { rows: { E1: { v: 'unsure' }, E2: { v: 'change', n: 'كويس' }, E4: { v: 'correct' } }, who: { name: 'A' } });
    /* The teacher adds to the file and disagrees on a row before the next update. */
    await put({ rows: { E1: { v: 'correct' }, E2: { v: 'change', n: 'كويس' }, E4: { v: 'correct' }, E5: { v: 'change' } }, who: { name: 'A' } });
    await update(); await page.click('.sheet .btn:has-text("Keep the app")'); await saved();
    assert.deepEqual((await onDisk()).rows, { E1: { v: 'unsure' }, E2: { v: 'change', n: 'كويس' }, E4: { v: 'correct' }, E5: { v: 'change' } });
  }
  assert.deepEqual(errors(), []);
});

test('say it aloud: the app marks the attempt, and plays it back where the Mac app kept it', async t => {
  const { page, errors } = await openApp(t);
  /* A stand-in for the Mac app: it "hears" whatever window.hears says. */
  await page.addInitScript(() => {
    const on = {}; window.replays = 0;
    const dictation = { start: async () => { setTimeout(() => { on.final({ text: window.hears }); on.state({ state: 'idle' }); }, 50); }, stop: async () => { },
      replay: async () => { window.replays++; return true; }, onPartial: () => { }, onFinal: f => { on.final = f; }, onState: f => { on.state = f; } };
    window.claude = { native: true, use: async cap => cap === 'dictation' ? dictation : null };
  });
  await page.reload();
  await passEverything(page);
  await page.waitForFunction(() => window.AL.E.canDictate());
  await page.evaluate(() => { location.hash = 'review'; });
  await page.click('[data-a=speaking]');
  assert.equal(await page.evaluate(() => window.AL.L.peek().type), 'speak');
  assert.equal(await page.locator('[data-a=replay]').count(), 0);
  await page.evaluate(() => { window.hears = 'شيء آخر تماما'; });
  await page.click('#mic');
  await page.click('[data-a=replay]');
  assert.equal(await page.evaluate(() => window.replays), 1);
  await page.evaluate(() => { window.hears = window.AL.L.peek().it.ar; });
  await page.click('#mic');
  await page.waitForSelector('.runf.ok [data-a=next]');
  await page.click('[data-a=replay]');
  assert.equal(await page.evaluate(() => window.replays), 2);
  await page.click('[data-a=next]');
  assert.equal(await page.locator('[data-a=replay]').count(), 0, 'the last recording is offered for a new phrase');
  assert.deepEqual(errors(), []);
});

test('say it aloud: with nothing to listen, you can record yourself, and checkpoints leave speaking out', async t => {
  const { page, errors } = await openApp(t);
  await passEverything(page);
  const start = () => page.evaluate(() => { const { E, L } = window.AL; L.start({ title: 'Check', mode: 'practice', steps: [L.question(E.ITEMS['ps-market'], 'speak', 'practice')] }); });
  assert.deepEqual(await page.evaluate(() => { const { E, L } = window.AL, it = E.ITEMS['ps-market']; return ['lesson', 'check'].map(m => L.typesFor(it, m).includes('speak')); }), [true, false]);
  /* A tone in place of a microphone. */
  await page.evaluate(() => {
    window.tracks = [];
    navigator.mediaDevices.getUserMedia = async () => { const c = new AudioContext(), o = c.createOscillator(), d = c.createMediaStreamDestination(); o.connect(d); o.start(); window.tracks.push(...d.stream.getTracks()); return d.stream; };
  });
  const live = () => page.evaluate(() => window.tracks.filter(x => x.readyState === 'live').length);
  await start();
  await page.click('#mic'); await page.waitForTimeout(400);
  assert.equal(await live(), 1);
  await page.click('#mic'); await page.waitForSelector('[data-a=replay]');
  assert.equal(await live(), 0, 'the microphone is still on after recording');
  assert.equal(await page.evaluate(() => window.AL.E.replay()), true);
  /* Leaving the question part-way turns the microphone off too. */
  await start();
  await page.click('#mic'); await page.waitForTimeout(200);
  await page.click('[data-a=selfok]'); await page.waitForTimeout(200);
  assert.equal(await live(), 0, 'the microphone is still on after moving on');
  /* No microphone allowed: say so, and carry on. */
  await page.evaluate(() => { navigator.mediaDevices.getUserMedia = async () => { throw new DOMException('no', 'NotAllowedError'); }; });
  await start();
  await page.click('#mic');
  await page.waitForSelector('#speak-tip:has-text("isn’t available here")');
  assert.equal(await page.locator('#mic').isVisible(), false);
  await page.click('[data-a=selfok]');
  assert.deepEqual(errors(), []);
});

test('Path shows the current stage only, and the whole course has its own page', async t => {
  const { page, errors } = await openApp(t);
  await page.evaluate(() => { const { D, E } = window.AL; E.applyPlacement(D.UNITS.slice(0, 6).map(u => u.id)); E.save(); window.AL.render(); });
  assert.equal(await page.locator('.track').count(), 1);
  assert.equal(await page.locator('.track .node.cur').count(), 1, 'the next unit is in the stage shown');
  await page.click('a[href="#course"]');
  await page.waitForSelector('.crumb[href="#path"]');
  assert.deepEqual(await page.evaluate(() => [document.querySelectorAll('.track .node').length, document.querySelector('#tabs a[aria-current]').dataset.r]), [await page.evaluate(() => window.AL.D.UNITS.length), 'path']);
  await page.click('.track .node.done');
  await page.waitForSelector('.modal, [role=dialog]');
  assert.deepEqual(errors(), []);
});

test('pointing at a word shows its meaning, and selecting verses shows their English', async t => {
  const { page, errors } = await openApp(t);
  await passEverything(page);
  await page.evaluate(() => { location.hash = 'quran'; });
  const word = page.locator('.ayah .w'), tip = page.locator('#mean'), card = page.locator('#means');
  await word.nth(4).hover();
  await tip.waitFor();
  assert.match(await tip.innerText(), /all praise\s+al-ḥamdu/);
  const a = await word.nth(0).boundingBox(), z = await word.nth(7).boundingBox();
  const select = async () => { await page.mouse.move(a.x + a.width - 3, a.y + a.height / 2); await page.mouse.down(); await page.mouse.move(z.x + 3, z.y + z.height / 2, { steps: 10 }); await page.mouse.up(); await card.waitFor(); };
  await select();
  assert.equal(await tip.isVisible(), false);
  assert.match(await card.innerText(), /In the name of Allāh[^]*bismi[^]*praise is \[due\] to Allāh[^]*Saheeh International/);
  await page.click('[data-mean=tr]');
  assert.doesNotMatch(await card.innerText(), /bismi/);
  await page.keyboard.press('Escape');
  assert.equal(await card.isVisible(), false);
  await page.click('.phead h1');
  /* The choice is kept, and is the same for a single word. */
  await word.nth(4).hover();
  await tip.waitFor();
  assert.doesNotMatch(await tip.innerText(), /ḥamdu/);
  /* A page's own meanings win, and a whole line shows its own English and where it is from. */
  await page.evaluate(() => { document.querySelector('#main').innerHTML = '<p class="ar" id="own" data-line-en="My line" data-source="My source"><span data-en="first">كِتَاب</span> <span data-en="second">بَاب</span></p>'; const r = document.createRange(); r.selectNodeContents(document.querySelector('#own')); getSelection().removeAllRanges(); getSelection().addRange(r); document.dispatchEvent(new KeyboardEvent('keyup', { key: 'Shift' })); });
  await card.waitFor();
  assert.match(await card.innerText(), /My line[^]*My source/);
  /* A lesson gives nothing away. */
  await page.evaluate(() => { const { D, E, L } = window.AL; getSelection().removeAllRanges(); const it = E.unitItems.u6[0]; L.start({ title: 'Check', mode: 'practice', steps: [L.question(it, L.typesFor(it, 'practice')[0], 'practice')] }); });
  for (const el of await page.locator('.run .ar:visible').all()) { await el.hover(); await page.waitForTimeout(200); assert.equal(await tip.isVisible(), false); }
  assert.deepEqual(errors(), []);
});

test('Roots builds a word and shows a family, and Verb forms remembers which sections are off', async t => {
  const { page, errors } = await openApp(t);
  await page.evaluate(() => { location.hash = 'roots'; });
  await page.click('[data-a=broot][data-r=drs]');
  await page.click('[data-a=bpat][data-p=mafal]');
  assert.match(await page.innerText('.builder .says'), /school/);
  await page.click('[data-a=fam][data-r=r-slm]');
  assert.match(await page.innerText('#main'), /peace[^]*safety/);
  await page.evaluate(() => { location.hash = 'forms'; });
  const off = k => page.click(`[data-a=vsec][data-k="${k}"]`);
  await page.waitForSelector('.vforms');
  await off('forms'); await off('weak-Hollow verbs');
  await page.reload();
  await page.waitForSelector('.onoff');
  assert.equal(await page.locator('.vforms').count(), 0);
  assert.equal(await page.locator('h3:text-is("Hollow verbs")').count(), 0);
  assert.equal(await page.locator('h3:text-is("Doubled verbs")').count(), 1);
  await off('forms');
  await page.waitForSelector('.vforms');
  assert.deepEqual(errors(), []);
});

test('every root family can be learnt and practised, alone and mixed', async t => {
  const { page, errors } = await openApp(t);
  const go = h => page.evaluate(x => { location.hash = x; window.AL.render(); }, h);
  await go('roots');
  assert.equal(await page.locator('[data-a=family]').isDisabled(), true, 'waits for Unit 7 to open');
  await page.evaluate(() => { const { D, E } = window.AL; E.applyPlacement(D.UNITS.slice(0, D.UNITS.findIndex(u => u.id === 'u7')).map(u => u.id)); E.save(); window.AL.render(); });
  const unit = () => page.evaluate(() => window.AL.E.unitProgress('u7').total), before = await unit();
  /* Every question a family can ask has one right answer among at least three. */
  const thin = await page.evaluate(() => {
    const { D, E, L } = window.AL, bad = [];
    for (const r of D.ROOTS) { L.start(L.family(r.id)); L.peek(); for (const w of r.words) for (const type of ['in-family', 'root-of', 'ar-en', 'hear', 'pattern']) {
      const st = L.question(E.ITEMS[w.id], type, 'practice'); L.start({ title: 'Check', mode: 'practice', steps: [st] });
      const right = st.opts.filter(o => o.id === (st.answerId || w.id)).length, same = st.opts.filter(o => o.en && E.senses(o.en).some(x => E.senses(w.en).includes(x))).length;
      if (st.opts.length < 3 || right !== 1 || same > 1) bad.push(`${w.id} ${type}: ${st.opts.map(o => o.ar)}`);
    } }
    return bad;
  });
  assert.deepEqual(thin, []);
  await page.reload();
  const play = async () => {
    const asked = [];
    for (let i = 0; i < 60 && await page.locator('.run').count(); i++) {
      const st = await page.evaluate(() => { const s = window.AL.L.peek(); s.shownAt = 1; return { kind: s.kind, type: s.type, i: s.opts && s.opts.findIndex(o => o.id === (s.answerId || s.it.id)) }; });
      if (st.kind === 'q') { asked.push(st.type); assert.doesNotMatch(await page.innerText('.run'), BROKEN); await page.click(`.run .opt >> nth=${st.i}`); await page.waitForSelector('.runf.ok'); }
      await page.click('.run [data-a=next]');
    }
    await page.click('.veil .btn.p');
    return asked;
  };
  const day = await page.evaluate(() => window.AL.E.today());   /* the sessions may run past midnight */
  await go('roots');
  assert.equal(await page.locator('[data-a=families]').isDisabled(), true, 'mixing needs two families');
  for (const id of ['r-jls', 'r-aml']) {
    await page.click(`[data-a=fam][data-r=${id}]`);
    await page.click('[data-a=family]');
    assert.equal((await play()).filter(x => x === 'in-family').length, 5);
    assert.match(await page.innerText('.famgo'), /Practise this family[^]*5 of 5/);
  }
  await page.click('[data-a=families]');
  await page.click('.run [data-a=quit]');
  assert.equal(await page.locator('.run').count(), 0, 'a session can be left');
  await page.click('[data-a=families]');
  assert.equal((await play()).filter(x => x === 'root-of').length, 5);
  assert.equal(await unit(), before, 'Unit 7 is no longer than it was');
  assert.ok(await page.evaluate(d => { const r = window.AL.E.S().items['r-jls-4']; return r.lvl === 1 && r.due > d; }, day), 'the words come back in review');
  assert.deepEqual(errors(), []);
});

test('the Qur’an reader opens a surah, shows word meanings and tafsir, and remembers your place and settings', async t => {
  const { page, errors } = await openApp(t);
  await page.evaluate(() => { location.hash = 'surah'; });
  await page.waitForSelector('.surahs');
  assert.equal(await page.locator('.surahs .surah').count(), 114);
  await page.fill('#qfind', 'baqara');
  assert.deepEqual(await page.locator('.surahs b').allInnerTexts(), ['Al-Baqara']);
  await page.fill('#qfind', '2:255');
  await page.click('.surahs .surah');
  await page.waitForSelector('#v286');
  await page.waitForTimeout(300);
  const verse = page.locator('#v255'), tip = page.locator('#mean'), card = page.locator('#means'), top = async () => (await verse.boundingBox()).y;
  const bar = async () => { const b = await page.locator('.qtop').boundingBox(); return b.y + b.height; };
  assert.ok(Math.abs(await top() - await bar()) < 12, 'the verse asked for is at the top');
  await verse.locator('.w').nth(5).hover();
  await tip.waitFor();
  assert.match(await tip.innerText(), /Ever-Living,\s+l-ḥayu/);
  await verse.locator('[data-a=qtaf]').click();
  assert.match(await verse.innerText(), /deserves to be worshipped[^]*Tafsir Center for Quranic Studies/);
  /* A whole verse shows the published translation and where it is from. */
  await page.evaluate(() => { const r = document.createRange(); r.selectNodeContents(document.querySelector('#v255 .ayah')); getSelection().removeAllRanges(); getSelection().addRange(r); document.dispatchEvent(new KeyboardEvent('keyup', { key: 'Shift' })); });
  await card.waitFor();
  assert.match(await card.innerText(), /there is no deity except Him[^]*Saheeh International, version [\d.]+, QuranEnc\.com/);
  await page.keyboard.press('Escape');
  await page.evaluate(() => getSelection().removeAllRanges());
  /* Changing a setting keeps the same verse in view. */
  const before = await top();
  await page.evaluate(() => document.querySelector('[data-a=qpanel]').click());
  await page.waitForTimeout(200);
  await page.evaluate(() => document.querySelector('[data-a=qtrans][data-v=english_rwwad]').click());
  await page.waitForTimeout(200);
  assert.ok(Math.abs(await top() - before) < 40, 'the page stays at the same verse');
  await page.waitForTimeout(800);
  await page.reload();
  await page.waitForSelector('#v255');
  /* Verses are only drawn once they are in view, a moment after the page moves to one. */
  await page.waitForFunction(() => /none has the right to be worshiped/.test(document.querySelector('#v255').innerText), null, { timeout: 5000 });
  await page.evaluate(() => { location.hash = 'surah'; });
  assert.match(await page.innerText('.goon'), /Al-Baqara, verse 25\d/);
  /* A surah that can't be loaded says so, and can be tried again. */
  await page.route('**/s112.js', r => r.abort());
  await page.evaluate(() => { location.hash = 'surah/112'; });
  await page.waitForSelector('[data-a=qretry]');
  await page.unroute('**/s112.js');
  await page.click('[data-a=qretry]');
  await page.waitForSelector('#v4');
  assert.deepEqual(errors().filter(e => !/ERR_FAILED/.test(e)), []);
});

test('flashcards: a missed card comes back, and the round is remembered', async t => {
  const { page, errors } = await openApp(t);
  await page.evaluate(() => { location.hash = 'top'; });
  await page.click('.learnbar [data-px=cards]');
  for (let i = 0; i < 11; i++) {
    await page.click('[data-px=turn]');
    assert.doesNotMatch(await page.innerText('#main'), BROKEN);
    await page.click(i ? '[data-px=yes]' : '[data-px=no]');
  }
  assert.match(await page.innerText('.pxend'), /9 of 10/);
  assert.deepEqual(await page.evaluate(() => { const c = Object.values(window.AL.mkStore(localStorage).load().cards); return [c.length, c.filter(x => x.k).length]; }), [10, 9]);
  await page.click('[data-px=matchthese]');
  assert.equal(await page.locator('.pair-t').count(), 12);
  assert.deepEqual(errors(), []);
});

test('flashcards of your own words move their review dates', async t => {
  const { page, errors } = await openApp(t);
  await passEverything(page);
  await page.evaluate(() => { location.hash = 'practice'; });
  await page.click('[data-px=cards]'); await page.click('[data-px=turn]'); await page.click('[data-px=yes]');
  assert.equal(await page.evaluate(() => Object.values(window.AL.E.S().items).filter(x => x.reps === 2).length), 1);
  assert.deepEqual(errors(), []);
});

test('matching: a wrong pair is refused and the right ones finish the board', async t => {
  const { page, errors } = await openApp(t);
  await page.evaluate(() => { location.hash = 'practice'; });
  await page.click('[data-px=match]');
  const keys = await page.$$eval('[data-side=ar]', bs => bs.map(b => b.dataset.key));
  const tap = (side, k) => page.click(`[data-side=${side}][data-key="${k}"]`);
  await tap('ar', keys[0]); await tap('en', keys[1]);
  assert.equal(await page.locator('.pair-t.wrong').count(), 2);
  for (const k of keys) { await tap('en', k); await tap('ar', k); }
  assert.match(await page.innerText('.pxend'), /4 of 6/);
  assert.deepEqual(errors(), []);
});

test('every passage can be filled at all three levels, and wrong answers are explained', async t => {
  const { page, errors } = await openApp(t);
  await passEverything(page);
  await page.evaluate(() => { location.hash = 'practice'; });
  const all = await page.evaluate(() => window.AL.D.GAPS.map(p => [p.id, p.gaps.length]));
  for (const [id, n] of all) for (const lv of ['1', '2', '3']) {
    await page.click(`[data-px=level][data-v="${lv}"]`);
    await page.click(`[data-px=gaps][data-id=${id}]`);
    assert.equal(await page.locator('.gap').count(), n, `${id} level ${lv}`);
    /* Every gap right at level 1; the first one wrong at the others. */
    for (let i = 0; i < n; i++) await page.click(`[data-px=pick][data-v="${lv !== '1' && !i ? 1 : 0}"]`);
    await page.click('[data-px=check]');
    assert.match(await page.innerText('.pxend'), new RegExp(`^${lv === '1' ? n : n - 1} of ${n}`));
    assert.equal(await page.locator('.gap.wrong').count(), lv === '1' ? 0 : 1);
    assert.doesNotMatch(await page.innerText('#main'), BROKEN);
    await page.click('.crumb');
  }
  assert.deepEqual(errors(), []);
});

test('the three steps lead a new learner through a full day', async t => {
  const { page, errors } = await openApp(t);
  const main = () => page.innerText('#main');
  const toSteps = async () => { await page.evaluate(() => { location.hash = 'steps'; }); await page.waitForSelector('.stepc'); };
  await page.evaluate(() => { window.AL.E.S().skipPlace = true; });
  await page.click('#tabs a[data-r=steps]');
  for (const pick of ['both', '10', 'even', '0', '']) await page.click(`[data-a=stepans][data-v="${pick}"]`);
  await page.waitForSelector('.stepc'); const n = await page.evaluate(() => window.AL.steps.pace().goal); assert.ok(n >= 2 && n <= 4, `${n} words fit in ten minutes`);
  assert.ok(await page.isDisabled('[data-px=stepsay]'), 'there is nothing to say before step 1');

  await page.click('[data-px=stepwords]');
  assert.equal(await page.getAttribute('#tabs a[aria-current]', 'data-r'), 'steps');
  /* Miss the first card: it comes back, and is still counted once. */
  await page.click('[data-px=turn]'); await page.click('[data-px=no]');
  for (let i = 0; i < n; i++) { await page.click('[data-px=turn]'); await page.click('[data-px=yes]'); }
  await page.click('#main .pxend a[href="#steps"]'); await page.waitForSelector('.stepc');
  assert.match(await main(), new RegExp(`${n} of ${n} new words today`));

  await page.evaluate(() => { const { L } = window.AL; const s = L.lesson('u1'); L.start({ ...s, steps: s.steps.slice(0, 1) }); });
  await page.click('.run [data-a=next]'); await page.click('.veil .btn.p');
  await page.click('[data-px=stepsay]');
  for (let i = 0; i < n; i++) { await page.click('[data-px=turn]'); await page.click('[data-px=yes]'); }
  await toSteps();
  assert.match(await main(), /today’s round finished/);
  assert.match(await main(), /1 full round so far/);
  await page.reload(); await page.waitForSelector('.stepc');
  assert.equal(await page.locator('.wk .now .on').count(), 3);
  /* More words the same day are new ones. */
  const before = await page.evaluate(() => window.AL.E.cardsToday());
  await page.click('[data-px=stepwords]');
  const first = await page.innerText('.flash .ar.big');
  assert.ok(!before.some(w => w === first.replace(/[\u064B-\u0652]/g, '')), `${first} was already met today`);
  assert.deepEqual(errors(), []);
});

test('the common-word stories stand together, lead to the next one, and show their words with examples', async t => {
  const { page, errors } = await openApp(t);
  await passEverything(page);
  await page.evaluate(() => { location.hash = 'stories'; }); await page.waitForSelector('.shelf'); await page.click('[data-shelf=common] summary');
  assert.match(await page.innerText('[data-shelf=common]'), /Common words, story by story/i);
  assert.equal(await page.locator('[data-shelf=common] .story-card').count(), 10);
  await page.click('[data-a=story][data-s=s-shade][data-m=listen]'); await page.waitForSelector('.story');
  assert.equal(await page.locator('.cw').count(), 0, 'the words would give the answers away before listening');
  await page.click('[data-a=smode][data-m=read]');
  assert.equal(await page.locator('.cw .wr').count(), 10);
  assert.match(await page.innerText('.phead'), /Not yet checked by a teacher/);
  for (const q of [0, 1, 2, 3]) await page.click(`[data-a=sq][data-q="${q}"][data-o="0"]`);
  await page.click('[data-a=ssubmit]');
  assert.equal(await page.getAttribute('.note.gold ~ .row [data-a=story]', 'data-s'), 's-brothers');
  assert.deepEqual(errors(), []);
});

test('the three steps offer stories and speaking once they are open', async t => {
  const { page, errors } = await openApp(t);
  await passEverything(page);
  await page.evaluate(() => { location.hash = 'steps'; }); await page.click('[data-a=stepskip]'); await page.waitForSelector('.stepc');
  assert.equal(await page.locator('.stepc [data-a=speaking]').count(), 1);
  await page.click('.stepc [data-a=story]'); await page.waitForSelector('.story');
  assert.equal(await page.getAttribute('#tabs a[aria-current]', 'data-r'), 'steps');
  for (const q of await page.$$eval('.sq', qs => qs.map((_, i) => i))) await page.locator(`[data-a=sq][data-q="${q}"]`).first().click();
  await page.click('[data-a=ssubmit]');
  await page.click('#main .btn[href="#steps"]'); await page.waitForSelector('.stepc');
  assert.equal(await page.locator('.wk .now .read.on').count(), 1);
  /* From the Library the same story belongs to the Library again. */
  await page.click('#tabs a[data-r=library]'); await page.click('.libcard[href="#stories"]'); await page.waitForSelector('#main .phead');
  assert.equal(await page.getAttribute('#tabs a[aria-current]', 'data-r'), 'library');
  assert.deepEqual(errors(), []);
});

test('the plan works out the words a day, says when the deadline is out of reach, and offers ways to fix it', async t => {
  const { page, errors } = await openApp(t);
  const plan = () => page.evaluate(() => window.AL.E.S().settings.plan), pace = () => page.evaluate(() => window.AL.steps.pace());
  const note = () => page.innerText('.pace .note'), day = n => page.evaluate(n => window.AL.E.addDays(window.AL.E.today(), n), n);
  await page.evaluate(() => { location.hash = 'plan'; });
  await page.click('[data-a=stepans][data-v=quran]');
  await page.click('[data-a=stepans][data-v="20"]'); await page.click('[data-a=stepback]'); await page.click('[data-a=stepans][data-v="15"]');
  await page.click('[data-v=words]'); await page.click('[data-v="250"]');
  /* 250 words in 25 days is 10 a day, which is more than a beginner has room for in 15 minutes. */
  await page.click('[data-a=stepdate]'); assert.equal(await page.locator('.ask').count(), 1, 'a date is needed');
  await page.fill('#stepdate', await day(24)); await page.click('[data-a=stepdate]');
  assert.deepEqual(await plan(), { why: 'quran', min: 15, like: 'words', target: 250, by: await day(24), words: 0, look: await day(0) });
  let x = await pace(); assert.ok(x.fit >= 1 && x.fit < 10, `${x.fit} fit`); assert.deepEqual([x.need, x.goal, x.short], [10, x.fit, true]);
  assert.match(await note(), /doesn’t reach your deadline/);

  await page.click('.pace .note button:has-text("minutes a day")'); assert.ok((await plan()).min > 15);
  x = await pace(); assert.deepEqual([x.need, x.goal, x.short], [10, 10, false]);
  await page.click('[aria-label="Fewer words"]'); assert.equal((await plan()).words, 9);
  assert.match(await note(), /You have chosen 9/);
  await page.click('.pace .note button:has-text("Move the deadline")');
  assert.equal((await plan()).by, await day(27)); assert.equal((await pace()).short, false);
  await page.click('[aria-label="More words"]'); assert.equal((await pace()).goal, 10);
  await page.click('.pace button:has-text("suggested")'); assert.equal((await plan()).words, 0);

  /* Learning today's words doesn't change today's number. */
  const goal = (await pace()).goal;
  await page.evaluate(() => { window.AL_FREQ.slice(0, 5).forEach(r => window.AL.E.cardDone(r[0], false)); });
  x = await pace(); assert.deepEqual([x.goal, x.fresh, x.met], [goal, 5, 5]);
  await page.evaluate(() => { const { E } = window.AL; E.S().settings.plan.by = E.addDays(E.today(), -1); E.save(); window.AL.render(); });
  assert.match(await note(), /Your deadline was/);
  /* Changing the plan can be called off. */
  const was = await plan(); await page.click('[data-a=stepask]'); await page.click('[data-a=stepans][data-v=talk]'); await page.click('[data-a=stepskip]');
  assert.deepEqual(await plan(), was);
  assert.deepEqual(errors(), []);
});

test('learning for the Qur’an makes it step 2, and reading it counts for the day', async t => {
  const { page, errors } = await openApp(t);
  await page.evaluate(() => { const { E } = window.AL; E.S().skipPlace = true; E.S().quran = { s: 112, a: 2, at: 1 }; location.hash = 'steps'; });
  await page.click('[data-a=stepans][data-v=quran]'); await page.click('[data-a=stepback]'); await page.click('[data-a=stepans][data-v=quran]');
  for (const pick of ['10', 'even', '0', '']) await page.click(`[data-a=stepans][data-v="${pick}"]`);
  await page.waitForSelector('.stepc');
  assert.match(await page.locator('.stepc').nth(1).innerText(), /Al-Ikhlaas, verse 2/);
  await page.locator('.stepc').nth(1).locator('[data-a=stepquran]').click();
  await page.waitForSelector('#v4');
  assert.equal(await page.getAttribute('#tabs a[aria-current]', 'data-r'), 'steps');
  await page.click('[data-a=stepread]');
  assert.match(await page.innerText('.stepread'), /done for today/);
  await page.click('.stepread a[href="#steps"]'); await page.waitForSelector('.stepc');
  assert.equal(await page.locator('.wk .now .read.on').count(), 1);
  /* Opened from the Library, the reader has no daily reading bar. */
  await page.evaluate(() => { location.hash = 'library'; }); await page.waitForSelector('.libcard');
  await page.evaluate(() => { location.hash = 'surah/112'; }); await page.waitForSelector('#v4');
  assert.equal(await page.locator('.stepread').count(), 0);
  assert.deepEqual(errors(), []);
});

test('a surah’s introduction opens before it is begun, leads to its passages and stays as it was left', async t => {
  const { page, errors } = await openApp(t), intro = page.locator('#qintro'), open = () => intro.evaluate(x => x.open);
  await page.evaluate(() => { location.hash = 'surah/93'; }); await page.waitForSelector('#v11');
  assert.equal(await open(), true);
  assert.match(await intro.innerText(), /Not checked yet[^]*Revealed in the Mecca years[^]*11th of 114[^]*main idea[^]*Tafsir Center[^]*Qur’an Project’s introduction[^]*Locked for now/);
  await intro.locator('[data-v=sections]').click(); assert.match(await intro.innerText(), /Period of revelation[^]*Subjects[^]*1–5[^]*6–8[^]*9–11[^]*As you read/);
  await intro.locator('.qparts a').nth(1).click(); await page.waitForFunction(() => location.hash === '#surah/93/6'); await page.waitForSelector('#v11');
  assert.equal(await open(), true); await intro.locator('summary').click();
  await page.click('#v6 .qr'); await page.evaluate(() => window.AL.render()); assert.equal(await open(), false);
  /* The same passages are headings between the verses, which can be switched off and never show while learning by heart. */
  const heads = page.locator('.quran .qpart'); assert.deepEqual(await heads.allInnerTexts(), ['Comfort for the Prophet', 'Allah’s care for him in the past', 'Caring for others in turn']);
  await page.click('[data-a=qlearn]'); assert.equal(await heads.count(), 0); await page.click('[data-a=qlearn]'); assert.equal(await heads.count(), 3);
  await page.click('[data-a=qpanel]'); await page.click('[data-a=qheads][data-v=none]'); assert.equal(await heads.count(), 0); await page.click('[data-a=qheads][data-v=show]'); assert.equal(await heads.count(), 3);
  /* Someone who came for one verse finds it closed. */
  await page.evaluate(() => { location.hash = 'surah/2/255'; }); await page.waitForSelector('#v286'); assert.equal(await open(), false);
  /* The Context button shows it there without losing the verse, and a passage in it leads to that verse. */
  /* A plain mouse click: page.click would scroll the pinned bar into view first. */
  const press = async () => { const q = await page.locator('[data-a=qcontext]').boundingBox(); await page.mouse.click(q.x + 9, q.y + 9); await page.waitForTimeout(400); };
  await page.waitForTimeout(600); const y = async () => (await page.locator('#v255').boundingBox()).y, was = await y();
  await press(); assert.match(await page.innerText('.qtop #qintro'), /Al-Baqara means the cow/); assert.equal(await page.locator('#qintro').count(), 1);
  await press(); assert.ok(Math.abs(await y() - was) < 4, 'the page stays at the same verse');
  await press(); await page.click('.qparts a[href="#surah/2/142"]'); await page.waitForFunction(() => location.hash === '#surah/2/142'); await page.waitForTimeout(500);
  assert.equal(await page.locator('.qtop #qintro').count(), 0); const [v142, bar] = [await page.locator('#v142').boundingBox(), await page.locator('.qtop').boundingBox()]; assert.ok(Math.abs(v142.y - bar.y - bar.height) < 40, 'the passage is at the top');
  /* Where scholars differ from the place in the list, it says so. */
  await page.evaluate(() => { location.hash = 'surah/55'; }); await page.waitForSelector('#v78');
  assert.match(await intro.innerText(), /Most scholars say it was revealed in the Mecca years[^]*another view, that it was in the Medina years/);
  assert.deepEqual(errors(), []);
});

test('a Qur’an topic shows its verses with the ones around them, opens them in the surah and leads back', async t => {
  const { page, errors } = await openApp(t); const go = h => page.evaluate(x => { location.hash = x; }, h);
  await go('surah'); await page.click('a.teaser[href="#topics"]'); await page.waitForSelector('.themel');
  /* Themes first; a theme opens its own list, and every topic is in exactly one of them. */
  const groups = await page.$$eval('.themel a', as => as.map(a => a.getAttribute('href'))), seen = []; assert.equal(groups.length, 9); assert.ok(await page.evaluate(() => [...document.querySelectorAll('.themel .ar')].every(x => x.textContent)));
  for (const g of groups) { await go(g.slice(1)); await page.waitForFunction(() => document.querySelector('.crumb[href="#topics"]') && document.querySelector('.topicl')); await page.waitForTimeout(20); seen.push(...await page.$$eval('.topicl a', as => as.map(a => a.getAttribute('href')))); }
  assert.deepEqual([...seen].sort(), await page.evaluate(() => window.AL_QURAN.topics.list.map(x => `#topics/${x.id}`).sort()));
  await go('topics/prophets'); assert.match(await page.innerText('.topicl'), /Adam[^]*Muhammad/); await page.click('.crumb[href="#topics"]'); await page.waitForSelector('.themel');
  await page.fill('#tfind', 'talaq'); assert.deepEqual(await page.locator('.topicl b').allInnerTexts(), ['Divorce']);
  await page.fill('#tfind', 'zzz'); assert.match(await page.innerText('#tlist'), /No topic matches/);
  await page.fill('#tfind', 'divorce'); await page.click('.topicl a'); await page.waitForSelector('.tpass .vs');
  assert.match(await page.innerText('#main'), /ask a scholar[^]*Al-Baqara, verses/);
  const n = await page.locator('.tpass').count(); if (await page.locator('[data-topic-a=more]').count()) { await page.click('[data-topic-a=more]'); assert.ok(await page.locator('.tpass').count() > n); }
  await page.waitForFunction(() => !/Opening the verses/.test(document.querySelector('#main').innerText));
  /* The text is the reader's own, word for word. */
  assert.ok(await page.evaluate(() => { const v = [...document.querySelectorAll('.tpass .vs')].find(x => x.querySelector('.snum').textContent === '2:229'); return v.classList.contains('on') && v.querySelector('.ven').textContent.replace(/\d/g, '') === window.AL_QURAN.text[2].english_saheeh[228].replace(/\[?\d+\]?/g, ''); }));
  const whole = page.locator('[data-topic-a=whole]').first(), box = page.locator('.tpass').filter({ has: whole }).first(), id = await box.getAttribute('id'), before = await box.locator('.vs').count();
  await whole.click(); assert.ok(await page.locator(`[id="${id}"] .vs`).count() > before);
  await page.click('.tpass .snum:text-is("2:229")'); await page.waitForSelector('#v229');
  await page.click('.qback a:has-text("Back to Divorce")'); await page.waitForSelector('.tpass');
  await go('surah'); await page.waitForSelector('.surahs'); await go('surah/112'); await page.waitForSelector('#v4'); assert.equal(await page.locator('.qback a').count(), 1);
  /* No verse stands alone: 107:4 always comes with 107:5, for every topic. */
  const cut = await page.evaluate(() => window.AL_QURAN.topics.list.flatMap(x => window.AL.topics.passages(x).flatMap(p => { const a = window.AL.topics.around(p); return p.has.filter(v => !a.includes(v) || (v < p.to && !a.includes(v + 1))).map(v => `${x.en} ${p.s}:${v}`); })));
  assert.deepEqual(cut, []); assert.deepEqual(errors(), []);
});

test('the Qur’an has its own section: a tab, a page of its own, and every Qur’an page inside it and not in the Library', async t => {
  const { page, errors } = await openApp(t), tab = () => page.getAttribute('#tabs a[aria-current]', 'data-r'), go = h => page.evaluate(x => { location.hash = x; }, h);
  const cards = () => page.$$eval('.libcard', as => as.map(a => a.getAttribute('href')));
  await page.click('#tabs a[data-r=quranhome]'); await page.waitForSelector('.qnow');
  assert.match(await page.innerText('.qnow'), /Start reading[^]*Al-Faatiha/); assert.match(await page.innerText('.qgoalp'), /0 of 10/);
  const inside = await cards(); assert.deepEqual(inside, ['#surah', '#topics', '#quran', '#quransteps', '#qwords', '#surahwords', '#byheart', '#similar']);
  /* Every one of them, a surah, a topic and the Qur'an flashcards keep the Qur'an tab lit, and lead back. */
  await go('quransteps'); await page.click('[data-a=stepskip]'); await page.waitForSelector('.stepc');
  for (const h of [...inside.map(x => x.slice(1)), 'surah/112', 'topics/12', 'surahwords/12']) { await go(h); await page.waitForTimeout(30); assert.equal(await tab(), 'quranhome', h); }
  for (const h of inside) { await go(h.slice(1)); await page.click('#main .crumb[href="#quranhome"]'); await page.waitForSelector('.qnow'); }
  await go('qwords'); await page.click('[data-px=cards]'); await page.waitForSelector('.flash'); assert.equal(await tab(), 'quranhome');
  await page.click('.crumb[href="#qwords"]'); await page.waitForSelector('#qshare');
  await go('surah/2/255'); await page.waitForFunction(() => { const q = window.AL.E.S().quran; return q && q.s === 2 && q.a === 255; }); await go('quranhome'); await page.waitForSelector('.qnow'); assert.match(await page.innerText('.qnow'), /Carry on reading[^]*Al-Baqara, verse 255/);
  await go('library'); await page.waitForFunction(() => document.querySelector('.libcard[href="#stories"]')); assert.deepEqual((await cards()).filter(x => inside.includes(x)), []);
  /* The menu fits on every width, with nothing cut off or on top of its neighbour, even in a wide font and with a long streak and many points. */
  await page.evaluate(() => { document.documentElement.style.setProperty('--uif', "'DejaVu Sans',Verdana,sans-serif"); document.querySelector('#h-streak').textContent = '365'; document.querySelector('#h-pts').textContent = '98,765'; });
  for (const width of [320, 360, 390, 768, 861, 960, 1099, 1100, 1440]) {
    await page.setViewportSize({ width, height: 800 });
    const bad = await page.evaluate(() => { const as = [...document.querySelectorAll('#tabs a, .hud')].filter(x => x.offsetWidth).map(x => [x.textContent.trim().slice(0, 12), x.getBoundingClientRect(), x.scrollWidth - x.clientWidth]); return [document.documentElement.scrollWidth > innerWidth && 'page too wide', ...as.map(([n, b, over], i) => (b.left < 0 || b.right > innerWidth + .5 || over > 1 || as.slice(0, i).some(([, c]) => b.left < c.right - .5 && c.left < b.right - .5 && b.top < c.bottom - .5 && c.top < b.bottom - .5)) && n)].filter(Boolean); });
    assert.deepEqual(bad, [], `at ${width}px`);
  }
  assert.deepEqual(errors(), []);
});

test('the words of a surah: opened from the reader, learnt with cards, and counted with the other Qur’an words', async t => {
  const { page, errors } = await openApp(t);
  await page.evaluate(() => { location.hash = 'surah/12'; }); await page.waitForSelector('#v111');
  await page.click('.qbar a[href="#surahwords/12"]'); await page.waitForSelector('.swfigs');
  assert.match(await page.innerText('#main'), /Words of Yusuf[^]*111\s*verses[^]*1,777\s*words[^]*his shirt[^]*6 times, only here[^]*the prison[^]*9 times here, 12 in the Qur’an[^]*Found only in this surah[^]*the well[^]*Yūsuf \(Joseph\) · 25 times/);
  const rows = page.locator('[data-sw=know]'), first = await rows.count(); await page.click('[data-sw=all]'); assert.ok(await rows.count() > first);
  await rows.first().click(); assert.match(await page.innerText('.learnbar'), /^Learn these words\s*1 of/);
  assert.equal(await page.evaluate(() => Object.values(window.AL.E.S().qwords).filter(x => x.k).length), 1);
  await page.click('.learnbar [data-px=cards]'); await page.waitForSelector('.flash'); assert.match(await page.innerText('.crumb'), /Words of Yusuf/);
  await page.click('[data-px=turn]'); await page.waitForSelector('.fverse .hit'); assert.match(await page.innerText('.fverse small'), /Yusuf 12:\d+/); await page.click('[data-px=yes]');
  await page.evaluate(() => window.AL.practice.leave()); await page.click('.crumb'); await page.waitForSelector('.swfigs');
  /* Every surah opens, and the Practice page still offers its own sets afterwards. */
  const bad = await page.evaluate(async () => { const out = []; for (let s = 1; s <= 114; s++) { location.hash = `surahwords/${s}`; await new Promise(r => setTimeout(r)); const t = document.querySelector('#main').innerText; if (!document.querySelector('.wr') || /undefined|NaN/.test(t)) out.push(s); } return out; });
  assert.deepEqual(bad, []);
  await page.selectOption('#swpick', '112'); await page.waitForFunction(() => location.hash === '#surahwords/112'); assert.match(await page.innerText('h1'), /Words of Al-Ikhlaas/);
  assert.deepEqual(errors(), []);
});

test('learning a surah by heart: words hide and show, the text is unchanged, and it comes back after a week', async t => {
  const { page, errors } = await openApp(t);
  await page.evaluate(() => { location.hash = 'byheart'; });
  await page.click('.hifz a.pill[href="#surah/112"]');
  await page.waitForSelector('#v4');
  const text = () => page.locator('.quran .ayah').allTextContents(), was = await text();
  const color = n => page.locator('#v1 .w').nth(n).evaluate(x => getComputedStyle(x).color), clear = 'rgba(0, 0, 0, 0)';
  await page.click('[data-a=qhide][data-v=rest]'); await page.mouse.move(0, 0);
  assert.notEqual(await color(0), clear); assert.equal(await color(1), clear);
  await page.click('[data-a=qhide][data-v=all]'); await page.mouse.move(0, 0);
  assert.equal(await color(0), clear);
  await page.locator('#v1 .w').nth(1).click(); await page.mouse.move(0, 0);
  assert.notEqual(await color(1), clear);
  assert.deepEqual(await text(), was);
  await page.click('[data-a=qheart][data-v="1"]');
  await page.evaluate(() => { location.hash = 'byheart'; }); await page.waitForSelector('.hifz');
  assert.match(await page.innerText('.hifz .chead'), /1 of 17/);
  await page.evaluate(() => { window.AL.E.S().hifz[112].t -= 8 * 864e5; window.AL.render(); });
  assert.match(await page.innerText('.hifz'), /Go back over Al-Ikhlaas\s+Last recited 8 days ago/);
  assert.deepEqual(errors(), []);
});

test('a weekly look back appears after seven days, and its answer changes the plan', async t => {
  const { page, errors } = await openApp(t);
  /* A plan from before the look back and the first question existed. */
  const set = n => page.evaluate(n => { const { E } = window.AL, ago = i => E.addDays(E.today(), -i), S = E.S(); S.skipPlace = true; S.settings.plan = { min: 20, like: 'even', target: 0, by: '', words: 0 };
    S.steps = {}; for (let i = 1; i <= n; i++) S.steps[ago(i)] = { words: 1 }; location.hash = 'steps'; window.AL.render(); }, n);
  await set(6); await page.waitForSelector('.stepc');
  assert.equal(await page.locator('.lookback').count(), 0);
  await set(7);
  assert.match(await page.innerText('.lookback'), /7 of the last 7 days[^]*Say it aloud: 0 days/);
  await page.click('.lookback button:has-text("lighter")');
  assert.equal(await page.locator('.lookback').count(), 0);
  assert.deepEqual(await page.evaluate(() => { const { E } = window.AL, p = E.S().settings.plan; return [p.min, p.look === E.today()]; }), [15, true]);
  assert.deepEqual(errors(), []);
});

/* What was played: the length of each recording, in seconds, and what the computer voice was asked to say. */
const watchSound = page => page.addInitScript(() => {
  window.heard = []; const play = HTMLMediaElement.prototype.play;
  HTMLMediaElement.prototype.play = async function () { await play.call(this); window.heard.push(this.duration); this.playbackRate = 16; };
});

test('a word with a real recording plays it, and any other word uses the computer voice', async t => {
  const { page, errors } = await openApp(t);
  await watchSound(page); await page.reload();
  const heard = () => page.evaluate(() => window.heard.length);
  assert.equal(await page.evaluate(() => window.AL.E.say(' كَبِيرٌ؟')), true);
  assert.equal(await heard(), 1);
  assert.equal(await page.evaluate(() => { const { E } = window.AL; return E.recording('لَا تَسْجِيل'); }), null);
  await page.evaluate(() => { window.AL.E.S().settings.voice = 'device'; return window.AL.E.say('كَبِيرٌ'); });
  assert.equal(await heard(), 1, 'the device voice was chosen, but the recording played');
  assert.deepEqual(errors(), []);
});

test('a recited surah plays to its end, verse by verse, and can be stopped', async t => {
  const { page, errors } = await openApp(t);
  await watchSound(page); await page.reload();
  await page.evaluate(() => { window.AL.E.S().skipPlace = true; location.hash = 'surah/112'; });
  await page.click('[data-a=qlisten]');
  await page.waitForSelector('.vs.playing');
  await page.waitForFunction(() => window.heard.length === 5 && !document.querySelector('.vs.playing'));   /* the opening line and 4 verses */
  await page.click('[data-a=qplay][data-v=verse]'); await page.click('[data-a=qlearn]'); await page.click('[data-a=qtimes][data-v="3"]');
  await page.click('[data-a=qsay][data-v="2"]');
  await page.waitForFunction(() => window.heard.length === 8 && !document.querySelector('.vs.playing'));
  assert.match(await page.innerText('#qplayer'), /Verse 2 of 4 · finished/); await page.click('[data-a=qplay][data-v=surah]');
  await page.click('[data-a=qlisten]'); await page.waitForSelector('[data-a=qlisten][aria-pressed=true]');
  await page.click('[data-a=qlisten]'); await page.waitForSelector('[data-a=qlisten][aria-pressed=false]');
  /* A long surah has no recitation here, and links to one instead. */
  await page.evaluate(() => { location.hash = 'surah/2'; }); await page.waitForSelector('#v1');
  assert.equal(await page.locator('[data-a=qlisten],[data-a=qsay]').count(), 0);
  assert.deepEqual(errors(), []);
});

test('the Mac’s Arabic voices can be chosen in Settings, and the choice is used', async t => {
  const { page, errors } = await openApp(t);
  await page.addInitScript(() => { window.asked = []; window.claude = { native: true, use: async c => c === 'tts' ? { speak: async (text, o) => { window.asked.push([text, o.voice]); }, voices: async () => [{ id: 'a.majed', name: 'Majed', lang: 'ar-SA', better: false }, { id: 'b.fasih', name: 'Fasih', lang: 'ar-SA', better: true }] } : null }; });
  await page.reload(); await page.evaluate(() => { location.hash = 'settings'; });
  await page.selectOption('#pcvoice', 'b.fasih'); await page.click('[data-a=tryvoice]');
  await page.waitForFunction(() => window.asked.length === 1);
  assert.equal((await page.evaluate(() => window.asked))[0][1], 'b.fasih');
  await page.reload(); await page.waitForSelector('#pcvoice'); assert.equal(await page.inputValue('#pcvoice'), 'b.fasih');
  assert.deepEqual(errors(), []);
});

/* A reciter whose recordings are answered here: a tone, with the times of the real one for surah 112. */
const withReciters = async (page, ok) => {
  const secs = 14, rate = 8000, n = secs * rate, wav = Buffer.alloc(44 + n * 2); wav.write('RIFF', 0); wav.writeUInt32LE(36 + n * 2, 4); wav.write('WAVEfmt ', 8); wav.writeUInt32LE(16, 16); wav.writeUInt16LE(1, 20); wav.writeUInt16LE(1, 22); wav.writeUInt32LE(rate, 24); wav.writeUInt32LE(rate * 2, 28); wav.writeUInt16LE(2, 32); wav.writeUInt16LE(16, 34); wav.write('data', 36); wav.writeUInt32LE(n * 2, 40);
  const asked = [], head = { 'access-control-allow-origin': '*', 'accept-ranges': 'bytes' };
  await page.route('https://raw.githubusercontent.com/**', r => r.fulfill({ json: { checked: '2026-12-25', ok }, headers: head }));
  await page.route('https://download.quranicaudio.com/**', r => {
    asked.push(r.request().url()); const range = /bytes=(\d+)-(\d*)/.exec(r.request().headers().range || ''), from = range ? +range[1] : 0, to = range && range[2] ? +range[2] : wav.length - 1;
    return r.fulfill({ status: range ? 206 : 200, body: wav.subarray(from, to + 1), headers: { ...head, 'content-type': 'audio/wav', ...(range ? { 'content-range': `bytes ${from}-${to}/${wav.length}` } : {}) } });
  });
  /* The file's size is part of the check, so ours has to be the one expected. */
  await page.route('**/js/quran/reciters.js', async r => { const b = await (await r.fetch()).text(); return r.fulfill({ contentType: 'text/javascript', body: `${b}\nwindow.AL_QURAN.reciters.forEach(r => { r.bytes[111] = ${wav.length}; });` }); });
  return asked;
};

test('a famous reciter: each word lights up in turn, one verse can repeat, and the choice is kept', async t => {
  const { page, errors } = await openApp(t);
  await withReciters(page, { alafasy: '1'.repeat(114), husary: '1'.repeat(114) });
  await page.evaluate(() => { window.AL.E.S().skipPlace = true; location.hash = 'surah/112'; });
  await page.click('[data-a=qvoice]'); await page.selectOption('#qwho', 'alafasy');
  assert.match(await page.innerText('#qvoice'), /Mishary Alafasy[^]*Quran Foundation/);
  await page.evaluate(() => { window.lit = []; new MutationObserver(l => l.forEach(m => { const x = m.target; if (x.classList && x.classList.contains('now')) { const k = `${x.closest('.vs').id}/${[...x.parentNode.querySelectorAll('.w')].indexOf(x)}`; if (window.lit.at(-1) !== k) window.lit.push(k); } })).observe(document.body, { subtree: true, attributes: true, attributeFilter: ['class'] }); });
  await page.click('[data-a=qlisten]');
  await page.waitForSelector('#v2.playing'); await page.waitForFunction(() => !document.querySelector('.vs.playing'), null, { timeout: 25000 });
  assert.deepEqual(await page.evaluate(() => window.lit), [[1, 4], [2, 2], [3, 4], [4, 5]].flatMap(([v, n]) => Array.from({ length: n }, (_, i) => `v${v}/${i}`)));
  assert.equal(await page.locator('.w.now').count(), 0);
  await page.click('[data-a=qplay][data-v=verse]'); await page.click('[data-a=qlearn]'); await page.click('[data-a=qtimes][data-v="3"]');
  await page.evaluate(() => { window.lit = []; }); await page.click('[data-a=qsay][data-v="2"]');
  await page.waitForSelector('#v2.playing'); await page.waitForFunction(() => !document.querySelector('.vs.playing'), null, { timeout: 25000 });
  assert.deepEqual(await page.evaluate(() => window.lit), ['v2/0', 'v2/1', 'v2/0', 'v2/1', 'v2/0', 'v2/1']);
  assert.equal(await page.evaluate(() => window.AL.E.S().settings.reciter), 'alafasy');
  assert.deepEqual(errors(), []);
});

test('a downloaded surah plays with no connection, and goes when its recording is withdrawn', async t => {
  const { page, errors } = await openApp(t), ok = { husary: '1'.repeat(114) }, asked = await withReciters(page, ok);
  await page.evaluate(() => { window.AL.E.S().skipPlace = true; location.hash = 'surah/112'; });
  await page.click('[data-a=qvoice]'); await page.click('[data-a=qkeep]');
  await page.waitForSelector('#qvoice :text("On this device")');
  asked.length = 0; await page.click('[data-a=qsay][data-v="1"]'); await page.waitForSelector('#v1 .w.now');
  assert.deepEqual(asked, [], 'it was streamed again');
  await page.reload(); await page.waitForSelector('#v4'); await page.evaluate(() => { location.hash = 'surah'; }); await page.click('#qshelf summary');
  assert.match(await page.innerText('#qshelf'), /1 on this device[^]*Mahmoud Khalil al-Husary · 1 surah/);
  /* The next check says no. */
  ok.husary = '0'.repeat(114); await page.evaluate(() => { const k = 'arabic-lab-reciters', x = JSON.parse(localStorage.getItem(k)); x.at = 0; localStorage.setItem(k, JSON.stringify(x)); });
  await page.reload(); await page.waitForFunction(() => window.AL && window.AL.recite && window.AL.recite.people().length === 0 && window.AL.recite.all().length === 0);
  assert.equal(await page.locator('#qshelf').count(), 0);
  assert.deepEqual(errors(), []);
});

test('Qur’an words: cards show the word in a verse, and the share of the Qur’an goes up', async t => {
  const { page, errors } = await openApp(t);
  await page.evaluate(() => { location.hash = 'qwords'; });
  await page.waitForSelector('#qshare');
  assert.equal(await page.innerText('#qshare'), '0%');
  await page.click('[data-qw=know][data-i="0"]');
  assert.equal(await page.innerText('#qshare'), '3%');
  await page.click('.opt-card [data-px=cards]');
  for (let i = 0; i < 10; i++) {
    await page.click('[data-px=turn]');
    await page.waitForSelector('.fverse .hit');
    assert.equal(await page.evaluate(() => { const bare = s => s.replace(/[ۖ-ۜ]+$/, ''); return bare(document.querySelector('.fverse .hit').textContent) === document.querySelector('.flash .ar.big').textContent; }), true);
    await page.click('[data-px=yes]');
  }
  await page.click('.crumb');
  await page.waitForSelector('#qshare');
  assert.match(await page.innerText('.qshare'), /11 of 500 words known/);
  assert.equal(await page.evaluate(() => window.AL.E.cardsToday().length), 0, 'they don’t count as common news words');
  assert.deepEqual(errors(), []);
});

test('verses marked as read add up, and the daily goal moves the finish date', async t => {
  const { page, errors } = await openApp(t);
  await page.evaluate(() => { location.hash = 'surah/2/5'; });
  await page.click('#v5 .qr');
  await page.click('#v5 [data-a=qabove]');
  assert.equal(await page.innerText('#v1 .qr'), '✓ Read');
  await page.click('#v3 .qr');
  assert.match(await page.innerText('#qend'), /4 of 286 verses read/);
  await page.evaluate(() => { location.hash = 'surah/112'; });
  await page.click('[data-a=qall]');
  assert.match(await page.innerText('#qend'), /All 4 verses read/);
  await page.click('#qend a');
  await page.waitForSelector('#qprog');
  assert.match(await page.innerText('#qprog'), /8 of 6,236 verses, 1 surah finished[^]*Today: 8 of 10/);
  const before = await page.innerText('#qprog b >> nth=-1');
  await page.click('[aria-label="More verses"]');
  assert.match(await page.innerText('#qprog'), /Today: 8 of 15[^]*At 15 verses a day/);
  assert.ok(before);
  assert.match(await page.innerText('.surahs [href="#surah/2"]'), /4 of 286 verses read/);
  /* Once everything is read, a new reading starts from nothing. */
  await page.evaluate(() => { window.AL_QURAN.surahs.forEach(x => window.AL.E.qreadSet(x.id, Array.from({ length: x.n }, (_, i) => i + 1), true)); window.AL.render(); });
  await page.click('[data-a=qagain]');
  assert.match(await page.innerText('#qprog'), /Read through once already[^]*0 of 6,236/);
  assert.deepEqual(errors(), []);
});

test('Read your own: pasted text gets meanings, unknown words stay blank, and it is kept on this device only', async t => {
  const { page, errors } = await openApp(t);
  await page.evaluate(() => { location.hash = 'own'; });
  await page.fill('#owntext', 'ذهب الولد إلى المدرسة\nHello <b>x</b> زقفطك');
  await page.click('[data-own-a=read]');
  assert.match(await page.innerText('.ownbar'), /Meanings for 4 of 5 words/);
  assert.equal(await page.innerText('.ow.no'), 'زقفطك');
  assert.equal(await page.locator('.owntext b').count(), 0, 'pasted markup is shown as text');
  await page.locator('.ow').nth(3).hover();
  await page.locator('#mean').waitFor();
  assert.match(await page.innerText('#mean'), /school/);
  await page.click('[data-own-a=under]');
  assert.equal(await page.locator('.owntext.under').count(), 1);
  assert.equal(await page.evaluate(() => JSON.stringify(window.AL.E.snapshot()).includes('زقفطك')), false);
  await page.reload();
  await page.waitForSelector('.owntext .ow');
  assert.deepEqual(errors(), []);
});

test('the verb quiz has one right answer for each question, and brings back the ones missed', async t => {
  const { page, errors } = await openApp(t);
  await page.evaluate(() => { location.hash = 'verbs'; });
  for (const tense of ['past', 'both', 'egy']) {
    await page.click(`[data-a=vqtense][data-v=${tense}]`);
    await page.click('[data-vq=start]');
    for (let i = 0; i < 11; i++) {
      await page.waitForSelector('.opts .opt');
      const texts = await page.locator('.opts .opt').allInnerTexts();
      assert.equal(texts.length, 4); assert.equal(new Set(texts).size, 4, texts.join(' | '));
      /* Miss the first one, then read the right answer from the table to get the rest right. */
      const right = await page.evaluate(() => {
        const { D, verbEn } = window.AL, opts = [...document.querySelectorAll('.opts .opt')], ask = document.querySelector('.vqask b'), ar = document.querySelector('.vqask .big');
        const all = D.CONJS.flatMap(c => c.rows.flatMap(r => [[2, true], [4, false], [6, false]].map(([k, past]) => ({ ar: r[k], en: verbEn(r[1], c.en, past), egy: k === 6 })))).filter(f => f.egy === /Egyptian/.test(document.querySelector('.vqask').innerText));
        const fits = opts.map((o, i) => [o.innerText.trim(), i]).filter(([x]) => all.some(f => ask ? f.en === ask.innerText && f.ar === x : f.ar === ar.innerText && f.en === x));
        return fits.map(f => f[1]);
      });
      assert.equal(right.length, 1, `${right.length} right answers`);
      await page.locator('.opts .opt').nth(i ? right[0] : (right[0] + 1) % 4).click();
      assert.match(await page.innerText('.vqwhy'), i ? /^Right/ : /^Not this time/);
      await page.click('[data-vq=next]');
    }
    assert.match(await page.innerText('.pxend'), /9 of 10/);
    await page.click('[data-vq=stop] >> nth=-1');
  }
  assert.deepEqual(errors(), []);
});

test('case endings: the ending is hidden until it is chosen, and a sentence missed comes back', async t => {
  const { page, errors } = await openApp(t);
  await page.evaluate(() => { location.hash = 'endings'; });
  await page.click('[data-ce=start][data-g=mood]');
  for (let i = 0; i < 7; i++) {
    const q = await page.evaluate(() => { const en = [...document.querySelectorAll('.vqask p')].pop().innerText, q = window.AL.endings.all.find(x => x.en === en); return { ...q, shown: document.querySelector('.esent .ask').innerText }; });
    assert.notEqual(q.shown, q.form);
    await page.click(`[data-ce=pick][data-i="${q.forms.indexOf(q.form)}"]`);
    /* The first time, tap a word that isn't the cause. */
    await page.click(`[data-ce=tap][data-i="${i ? q.by : [...q.ws.keys()].find(k => k !== q.by && k !== q.at)}"]`);
    assert.match(await page.innerText('.vqwhy'), i ? /^Right/ : /^The ending is right, but not the cause/);
    await page.click('[data-ce=next]');
  }
  assert.match(await page.innerText('.pxend'), /5 of 6/);
  assert.deepEqual(errors(), []);
});

test('a theme, light or dark, a colour and fonts can be chosen, are kept, and can be put back', async t => {
  const { page, errors } = await openApp(t);
  const css = (sel, p) => page.evaluate(([s, p]) => getComputedStyle(document.querySelector(s))[p], [sel, p]);
  const style = () => page.evaluate(() => document.documentElement.getAttribute('style') || '');
  const open = async () => { await page.evaluate(() => { location.hash = 'appearance'; }); await page.waitForSelector('.looks'); };
  await page.emulateMedia({ reducedMotion: 'reduce' }); await open();   /* no fading, so each colour can be read at once */
  assert.equal(await style(), '', 'the original look sets nothing');
  await page.click('[data-look=theme][data-v=sea]');
  assert.equal(await css('body', 'backgroundColor'), 'rgb(240, 247, 249)');
  await page.click('[data-look=mode][data-v=dark]');
  assert.equal(await css('body', 'backgroundColor'), 'rgb(13, 23, 28)');

  await page.click('[data-look=back]'); assert.equal(await css('body', 'backgroundColor'), 'rgb(240, 247, 249)'); await page.click('[data-look=fwd]'); assert.equal(await css('body', 'backgroundColor'), 'rgb(13, 23, 28)');
  await page.click('[data-look=tab][data-v=colours]');
  /* A colour typed as a code, and one from the chooser, with the box left in place. */
  await page.fill('input[type=text][data-col=accent]', '#ff8800'); await page.press('input[type=text][data-col=accent]', 'Enter');
  assert.equal(await css('.glide', 'backgroundColor'), 'rgb(255, 136, 0)');
  await page.locator('input[type=color][data-col=second]').evaluate(x => { x.id = 'same'; x.focus(); x.value = '#74324f'; x.dispatchEvent(new Event('input', { bubbles: true })); });
  assert.equal(await page.locator('#same').count(), 1, 'the chooser was drawn again while in use');
  assert.equal(await page.inputValue('input[type=text][data-col=second]'), '#74324f');
  await page.locator('#same').evaluate(x => x.dispatchEvent(new Event('change', { bubbles: true })));
  await page.fill('input[type=text][data-col=gold]', 'pink'); await page.press('input[type=text][data-col=gold]', 'Tab');
  assert.equal(await page.inputValue('input[type=text][data-col=gold]'), '#f0b03f');

  /* A pale background belongs to the light look. Passing over it on the way to another colour leaves nothing behind. */
  const drag = (...vs) => page.locator('input[type=color][data-col=paper]').evaluate((x, vs) => { for (const v of vs) { x.value = v; x.dispatchEvent(new Event('input', { bubbles: true })); } x.dispatchEvent(new Event('change', { bubbles: true })); }, vs);
  const saved = () => page.evaluate(() => window.AL.E.S().settings.look);
  await drag('#ffeedd', '#101030');
  assert.deepEqual([(await saved()).mode, (await saved()).own.sea.paper], ['dark', { 1: '#101030' }]);
  await drag('#ffeedd');
  assert.deepEqual([(await saved()).mode, (await saved()).own.sea.paper], ['light', { 0: '#ffeedd', 1: '#101030' }]);

  await page.click('[data-look=back]'); assert.deepEqual([(await saved()).mode, (await saved()).own.sea.paper], ['dark', { 1: '#101030' }], 'a whole drag is one step back'); await page.click('[data-look=fwd]');
  await page.click('[data-look=tab][data-v=theme]'); assert.match(await page.innerText('[data-look=theme][data-v=sea]'), /Changed by you/); await page.click('[data-look=tab][data-v=fonts]');
  await page.click('[data-look=font][data-k=ar][data-v=amiri]'); await page.click('[data-look=font][data-k=ui][data-v=andika]');
  await page.reload();
  assert.equal(await css('body', 'backgroundColor'), 'rgb(255, 238, 221)');
  assert.match(await css('body', 'fontFamily'), /^Andika/);
  await page.waitForFunction(() => [...document.fonts].filter(f => ['Amiri', 'Andika'].includes(f.family)).some(f => f.status === 'loaded'));

  await open();
  await page.click('[data-look=reset]'); await page.click('.sheet .btn.p');
  assert.equal(await style(), ''); assert.equal(await page.getAttribute('html', 'data-mode'), null);
  assert.deepEqual(errors(), []);
});

test('a saved look with nonsense in it falls back to the original', async t => {
  const { page, errors } = await openApp(t);
  await page.evaluate(() => { const { E } = window.AL; E.S().settings.look = { theme: 'constructor', mode: 7, own: { cream: { accent: 'red;}', paper: 3 } }, ui: 'toString', ar: 'none' }; E.save(); });
  await page.reload(); await page.evaluate(() => { location.hash = 'appearance'; }); await page.waitForSelector('.theme[aria-pressed=true]');
  assert.equal(await page.evaluate(() => document.documentElement.getAttribute('style') || ''), '');
  assert.deepEqual(errors(), []);
});

/* The translator without its 50 MB of models: the engine really starts, and a stand-in does the translating. */
test('Translate: the engine starts, the models are asked for first, and a file that isn’t right is refused', async t => {
  const { page, errors } = await openApp(t);
  await page.evaluate(() => { location.hash = 'translate'; });
  await page.fill('#trin', 'Good morning');
  assert.equal(await page.evaluate(async () => { const e = window.AL.translate.engine; await e.start(); const on = !!e.worker; e.stop(); return on; }), true);
  assert.match(await page.innerText('#trout'), /translator from Firefox, a free 50 MB download/);
  await page.click('[data-tl=get]');   /* openApp answers every outside address with an empty file */
  await page.waitForSelector('#trout [role=alert]');
  assert.match(await page.innerText('#trout [role=alert]'), /download stopped/);
  assert.equal(await page.locator('.trtext').count(), 0);
  assert.deepEqual(errors(), []);
});

test('Translate: the direction follows the text, an old answer never replaces a new one, and the text stays out of the progress', async t => {
  const { page, errors } = await openApp(t);
  await page.evaluate(async () => {
    await window.AL.load.file('translate'); const A = window.AL.translate; window.asked = [];
    A.engine.translate = async (text, pair) => { window.asked.push([text, pair]); await new Promise(r => setTimeout(r, text === 'slow' ? 700 : 10)); return pair === 'en-ar' ? `كتاب ${text}` : `<b>English</b> of ${text}`; };
    A.ready(true); location.hash = 'translate';
  });
  await page.fill('#trin', 'slow'); await page.waitForFunction(() => window.asked.length === 1);
  await page.fill('#trin', 'book');
  await page.waitForFunction(() => /كتاب book/.test(document.querySelector('#trout').innerText)); await page.waitForTimeout(700);
  assert.match(await page.innerText('#trout'), /كتاب book[^]*In your course[^]*kitāb/);
  assert.equal(await page.locator('#trout .trold').count(), 0);
  await page.click('[data-tl=swap]');
  await page.waitForFunction(() => /English/.test((document.querySelector('.trtext') || {}).innerText || ''));
  assert.equal(await page.innerText('#trfrom'), 'Arabic');
  assert.equal(await page.locator('.trtext b').count(), 0, 'markup in a translation is shown as text');
  await page.fill('#trin', 'كِتَابٌ جَدِيدٌ');
  await page.waitForFunction(() => window.asked.length === 4);
  assert.deepEqual(await page.evaluate(() => window.asked.at(-1)), ['كتاب جديد', 'ar-en'], 'vowel marks are left out for the models');
  await page.waitForSelector('[data-tl=words]'); await page.click('[data-tl=words]');
  await page.waitForSelector('.owntext .ow');
  await page.click('[data-own-a=translate]'); await page.waitForSelector('#trin');
  assert.equal(await page.inputValue('#trin'), 'كِتَابٌ جَدِيدٌ');
  assert.equal(await page.evaluate(() => JSON.stringify(window.AL.E.snapshot()).includes('جَدِيدٌ')), false);
  await page.click('[data-tl=clear]');
  assert.equal(await page.inputValue('#trin'), '');
  assert.deepEqual(errors(), []);
});

test('Translate with Claude: only when asked, with the kind of Arabic chosen, and other ways to say it', async t => {
  const { page, errors } = await openApp(t);
  /* A stand-in for claude.ai, where a page can fetch nothing from other sites. */
  await page.addInitScript(() => {
    window.asked = [];
    const sample = async p => { window.asked.push(p); if (window.fails) throw { code: window.fails }; return { text: 'Here: ' + JSON.stringify({ text: 'عَايِز قَهْوَة', tr: 'ʿāyiz ʾahwa', more: [{ text: 'مُمْكِن قَهْوَة؟', why: 'more <i>polite</i>' }], note: 'A woman says عَايْزَة.' }) }; };
    window.claude = { use: async cap => cap === 'sample' ? sample : null };
  });
  await page.evaluate(() => { location.hash = 'translate'; }); await page.reload();
  await page.waitForSelector('[data-a=trkind]');
  assert.equal(await page.locator('[data-a=trhow],[data-tl=get]').count(), 0, 'nothing to download on claude.ai');
  await page.click('[data-a=trkind][data-v=egy]'); await page.click('[data-a=trtone][data-v=friendly]');
  await page.fill('#trin', 'I want a coffee'); await page.waitForTimeout(600);
  assert.equal(await page.evaluate(() => window.asked.length), 0, 'typing alone sends nothing');
  await page.click('[data-tl=go]'); await page.waitForSelector('.trmore');
  assert.match(await page.evaluate(() => window.asked[0]), /Cairo[^]*informal[^]*I want a coffee/);
  assert.match(await page.innerText('#trout'), /عَايِز قَهْوَة[^]*ʿāyiz[^]*A woman says[^]*مُمْكِن قَهْوَة؟[^]*more <i>polite<\/i>/);
  await page.evaluate(() => { window.fails = 'rate_limited'; });
  await page.fill('#trin', 'Tea'); await page.click('#trunder [data-tl=go]');
  await page.waitForSelector('#trout [role=alert]:has-text("Claude is busy")');
  assert.deepEqual(errors(), []);
});

test('listening: the word and its English light up, and the player pauses, moves and plays one verse or the whole surah', async t => {
  const { page, errors } = await openApp(t);
  await withReciters(page, { husary: '1'.repeat(114) });
  await page.evaluate(() => { window.AL.E.S().skipPlace = true; location.hash = 'surah/112'; });
  await page.waitForSelector('[data-a=qvoice]'); assert.equal(await page.isVisible('#qplayer'), false);
  /* Whole surah: from a chosen verse onwards. */
  await page.click('[data-a=qsay][data-v="2"]'); await page.waitForSelector('#v2 .w.now');
  const under = () => page.locator('.w.now').evaluate(x => getComputedStyle(x, ':after').content), now = await page.locator('.w.now').getAttribute('data-en');
  assert.equal(await under(), JSON.stringify(now)); assert.match(await page.innerText('.qp-word'), new RegExp(now.replace(/\W+/g, '\\W+')));
  await page.click('[data-qp=hold]'); await page.waitForSelector('#qplayer :text("paused")');
  const at = await page.evaluate(() => window.AL.E.clock()); await page.waitForTimeout(400); assert.equal(await page.evaluate(() => window.AL.E.clock()), at);
  await page.click('[data-qp=hold]'); await page.waitForSelector('#v3.playing', { timeout: 15000 });
  await page.click('[data-qp=stop]'); assert.equal(await page.isVisible('#qplayer'), false);
  assert.equal(await page.locator('.quran.saying').count(), 0, 'the meanings go when it stops');
  /* One verse: it waits, and the learner picks the next. */
  await page.click('[data-a=qplay][data-v=verse]'); await page.click('[data-a=qsay][data-v="2"]');
  await page.waitForSelector('#qplayer :text("finished")', { timeout: 15000 }); await page.waitForTimeout(500); assert.equal(await page.locator('.vs.playing').count(), 0);
  await page.click('[data-qp=next]'); await page.waitForSelector('#v3.playing'); await page.waitForSelector('#qplayer :text("Verse 3 of 4 · finished")', { timeout: 15000 });
  assert.equal(await page.evaluate(() => window.AL.E.S().settings.quranPlay), 'verse');
  /* Leaving the page puts the player away. */
  await page.evaluate(() => { location.hash = 'library'; }); await page.waitForSelector('.libcard'); assert.equal(await page.isVisible('#qplayer'), false);
  assert.deepEqual(errors(), []);
});

test('a word in the reader shows its other meanings, and everyday words are quizzed by sentence', async t => {
  const { page, errors } = await openApp(t);
  await page.evaluate(() => { window.AL.E.S().skipPlace = true; location.hash = 'surah/2/106'; }); await page.waitForSelector('#v106');
  await page.locator('#v106 .w').nth(3).click(); await page.waitForSelector('#means .senses');
  assert.match(await page.innerText('#means'), /In this verse[^]*times in the Qur’an[^]*see \d+:\d+/);
  await page.click('#means .senses a'); await page.waitForFunction(() => location.hash !== '#surah/2/106' && document.querySelector('#means').hidden);
  await page.evaluate(() => { location.hash = 'many'; }); await page.click('[data-many=start]');
  for (let i = 0; i < 10; i++) {
    const n = await page.evaluate(() => { const ar = document.querySelector('.esent').textContent, x = window.AL.senses.all.find(q => q.plain === ar); return [...document.querySelectorAll('[data-many=pick]')].findIndex(b => b.textContent === x.en); });
    await page.click(`[data-many=pick][data-i="${i ? n : n ? 0 : 1}"]`); await page.click('[data-many=next]');
  }
  assert.match(await page.innerText('.pxend'), /9 of 10/); assert.equal(await page.evaluate(() => Object.keys(window.AL.E.S().many).length), 10);
  assert.deepEqual(errors(), []);
});

test('the Qur’an round is in the Qur’an section, with its own words, goal and marks', async t => {
  const { page, errors } = await openApp(t), go = async h => { await page.evaluate(h => { location.hash = h; }, h); await page.waitForTimeout(50); };
  await page.evaluate(() => { window.AL.E.S().skipPlace = true; location.hash = 'steps'; }); await page.click('[data-a=stepskip]'); await page.waitForSelector('.stepc');
  const pace = () => page.evaluate(() => window.AL.steps.pace()), was = await pace(), dots = () => page.locator('.wk [aria-current] .on').count(), tab = () => page.getAttribute('#tabs a[aria-current]', 'data-r');
  await go('quransteps'); assert.match(await page.innerText('.stepcs'), /Qur’an’s common words[^]*Read the Qur’an[^]*Recite a short surah/); assert.equal(await tab(), 'quranhome');
  await page.click('[aria-label="Fewer words"]'); const q = await pace(); assert.equal(q.goal, was.goal - 1); assert.equal(q.all, 500);
  await page.click('[data-px=stepwords]'); assert.equal(await tab(), 'quranhome');
  for (let i = 0; i < q.goal; i++) { await page.click('[data-px=turn]'); await page.click('[data-px=yes]'); }
  await page.click('#main .pxend a[href="#quransteps"]'); await page.waitForSelector('.stepc');
  assert.equal((await pace()).fresh, q.goal); assert.equal(await dots(), 1);
  assert.equal(await page.evaluate(() => Object.keys(window.AL.E.S().cards || {}).length), 0, 'news words are left alone');
  await page.locator('.stepc').nth(2).locator('a').click(); await page.waitForSelector('#v7'); await page.click('.stepread [data-a=steprecite]');
  assert.match(await page.innerText('.stepread'), /Step 3 is done/);
  await page.click('.stepread a[href="#quransteps"]'); await page.waitForSelector('.stepc'); assert.equal(await dots(), 2);
  await go('steps'); const back = await pace(); assert.deepEqual([back.goal, back.met], [was.goal, was.met]); assert.doesNotMatch(await page.innerText('.stepcs'), /Recite a short surah/); assert.equal(await tab(), 'steps');
  /* An everyday step leaves the Qur'an round as it was. */
  await page.evaluate(() => { window.AL.E.stepDone('read'); window.AL.E.save(); window.AL.render(); }); assert.equal(await dots(), 3); await go('quransteps'); assert.equal(await dots(), 2);
  assert.deepEqual(errors(), []);
});
test('Translate with Claude: clicking a word offers others, and picking one changes only its sentence', async t => {
  const { page, errors } = await openApp(t);
  await page.addInitScript(() => {
    window.asked = [];
    const sample = async p => { window.asked.push(p); if (window.fails) throw { code: 'x' }; return { text: JSON.stringify(/other choices/.test(p)
      ? { options: [{ word: 'سَيَّارَة', sentence: 'هٰذِهِ سَيَّارَةٌ جَدِيدَةٌ.', tr: 'hādhihi', why: 'a <i>car</i>' }, { word: '', sentence: 'x' }] }
      : { text: 'صَبَاحُ الخَيْرِ. هٰذَا كِتَابٌ جَدِيدٌ.', tr: 'ṣabāḥ', more: [], note: 'A note.' }) }; };
    window.claude = { use: async cap => cap === 'sample' ? sample : null };
  });
  await page.evaluate(() => { location.hash = 'translate'; }); await page.reload(); await page.waitForSelector('[data-a=trkind]');
  await page.fill('#trin', 'Good morning. This is a new book.'); await page.click('[data-tl=go]');
  await page.locator('.trswap [role=button]', { hasText: 'كِتَابٌ' }).click(); await page.waitForSelector('.tralt');
  assert.match(await page.evaluate(() => window.asked[1]), /Sentence to change: هٰذَا كِتَابٌ جَدِيدٌ\.\n[^]*The word: كِتَابٌ\n/);
  assert.equal(await page.locator('.tralt').count(), 1, 'a choice with no word is left out');
  assert.equal(await page.locator('.tralt i').count(), 0);
  await page.click('.tralt');
  assert.equal((await page.innerText('.trswap')).trim(), 'صَبَاحُ الخَيْرِ. هٰذِهِ سَيَّارَةٌ جَدِيدَةٌ.');
  assert.equal(await page.evaluate(() => window.asked.length), 2, 'picking a word sends nothing');
  await page.click('[data-tl=undo]');
  assert.equal((await page.innerText('.trswap')).trim(), 'صَبَاحُ الخَيْرِ. هٰذَا كِتَابٌ جَدِيدٌ.');
  await page.evaluate(() => { window.fails = true; });
  await page.locator('.trswap [role=button]').first().press('Enter');
  await page.waitForSelector('.tralts [role=alert]');
  assert.match(await page.innerText('.trswap'), /كِتَابٌ/, 'the translation stays when Claude can’t be reached');
  assert.deepEqual(errors(), []);
});

/* Puts words at a level on the schedule, due today. */
const due = (page, ids, lvl) => page.evaluate(([ids, lvl]) => { const { E } = window.AL, t = Date.now() - 10 * 864e5; ids.forEach(id => { E.S().items[id] = { lvl, reps: 3, lapses: 0, first: t, last: t, ok: 1, due: E.today() }; }); E.save(); window.AL.render(); }, [ids, lvl]);

test('review brings back every kind of word, and every question about them has one right answer', async t => {
  const { page, errors } = await openApp(t);
  await passEverything(page);
  const { ids, problems } = await page.evaluate(broken => {
    const { D, E, L } = window.AL, problems = [], ids = [];
    const all = [...Object.keys(D.TOP).map(r => 'news:' + window.AL_FREQ[r - 1][0]), ...window.AL_QURAN.words.list.map(w => 'quran:' + w[0]), ...D.CONJS.flatMap(c => ['past', 'now', 'egy'].flatMap(k => k === 'egy' && c.more ? [] : c.rows.map((_, i) => `verb:${c.en.replace('to ', '')}:${k}:${i}`))),
      ...window.AL.endings.all.map(q => 'ending:' + q.key), ...window.AL.senses.all.map(x => 'many:' + x.key)];
    for (const id of all) {
      const it = E.item(id); if (!it) { problems.push(`${id} is not found`); continue; } ids.push(id);
      for (const stage of [0, 1, 2]) {
        const type = L.typeAt(it, stage, 'review'); if (!type) { problems.push(`${id} has no question`); continue; }
        L.start({ title: 'Check', mode: 'review', steps: [L.question(it, type, 'review')] });
        const run = document.querySelector('.run'), st = L.peek(), right = st.opts && st.opts.filter(o => o.id === id).length, shown = [...run.querySelectorAll('.opt')].map(o => o.innerText.trim());
        if (new RegExp(broken).test(run.innerText)) problems.push(`${id} ${type}: shows a missing value`);
        if (st.opts && (right !== 1 || shown.length < 2 || new Set(shown).size !== shown.length)) problems.push(`${id} ${type}: ${right} right of ${shown.join(' | ')}`);
      }
    }
    return { ids, problems };
  }, BROKEN.source);
  assert.deepEqual([...problems.slice(0, 20), ...errors()], []);
  assert.ok(ids.length > 1000, `only ${ids.length} words`);
});

test('the review page counts all kinds together, and one kind can be reviewed alone', async t => {
  const { page, errors } = await openApp(t);
  await page.evaluate(() => { location.hash = 'qwords'; });
  await page.click('[data-qw=know][data-i="0"]');
  await page.evaluate(() => { const { E } = window.AL; E.cardDone('في', false); E.cardDone('study:past:0', false, 'conj'); E.cardDone('prep:0', false, 'endings'); E.save(); location.hash = 'review'; });
  await page.waitForSelector('.duecard');
  assert.match(await page.innerText('.duecard'), /3\s*items due today[^]*News words · 1[^]*Verb forms · 1[^]*Case endings · 1/);
  await page.click('[data-a=kindrev][data-k=ending]');
  assert.match(await page.innerText('.run'), /Which ending/);
  await page.waitForTimeout(750);
  await page.evaluate(() => { const st = window.AL.L.peek(); document.querySelectorAll('.run .opt')[st.opts.findIndex(o => o.id === st.it.id)].click(); });
  await page.waitForSelector('.runf.ok'); assert.match(await page.innerText('.runf'), /noun straight after a preposition/);
  await page.click('.run [data-a=next]');
  assert.match(await page.innerText('.veil'), /Session complete/);
  await page.click('.veil .btn.p');
  assert.match(await page.innerText('.duecard'), /2\s*items due/);
  await page.evaluate(() => { location.hash = 'mywords'; }); await page.waitForSelector('.fold');
  assert.match(await page.innerText('#main'), /Qur’an words[^]*Verb forms|News words[^]*Qur’an words/);
  assert.deepEqual(errors(), []);
});

test('a word that is ready is typed, a slip gets a second try, and choices keep it at its level', async t => {
  const { page, errors } = await openApp(t);
  await passEverything(page);
  const pick = await page.evaluate(() => { const { E, L, D } = window.AL; return D.VOCAB.u13.map(x => E.ITEMS[x.id]).filter(it => L.canDict(it) && E.letters(it.ar).length >= 4 && !/\s/.test(it.ar)).slice(0, 2).map(it => [it.id, E.bare(it.ar)]); });
  const start = i => page.evaluate(id => { const { L, E } = window.AL; L.start({ title: 'x', mode: 'review', steps: [L.question(E.item(id), 'type', 'review')] }); }, pick[i][0]);
  await due(page, pick.map(x => x[0]), 3);
  await start(0);
  assert.equal(await page.evaluate(() => document.activeElement.id), 'dictin');
  await page.keyboard.type(pick[0][1].slice(0, -1)); await page.waitForTimeout(750); await page.keyboard.press('Enter');
  assert.match(await page.innerText('#dtip'), /Nearly/);
  await page.fill('#dictin', pick[0][1]); await page.keyboard.press('Enter');
  await page.waitForSelector('.runf.ok');
  assert.match(await page.innerText('.runf'), /Back in 16 days/);
  await page.click('.run [data-a=next]'); await page.click('.veil .btn.p');
  await start(1); await page.click('[data-a=choices]');
  await page.waitForTimeout(750);
  await page.evaluate(() => { const st = window.AL.L.peek(); document.querySelectorAll('.run .opt')[st.opts.findIndex(o => o.id === st.it.id)].click(); });
  await page.waitForSelector('.runf.ok');
  assert.deepEqual(await page.evaluate(ids => ids.map(id => window.AL.E.rec(id).lvl), pick.map(x => x[0])), [4, 3]);
  assert.deepEqual(await page.evaluate(() => window.AL.E.S().answers.map(a => a[5])), ['type', 'pick']);
  assert.deepEqual(errors(), []);
});

test('a session gets easier after misses and harder after a good run, and the learner’s own choice is kept', async t => {
  const { page, errors } = await openApp(t);
  await passEverything(page);
  const ids = await page.evaluate(() => { const { E, L, D } = window.AL; return ['u8', 'u10', 'u11', 'u13'].flatMap(u => D.VOCAB[u] || []).map(x => E.ITEMS[x.id]).filter(it => it && L.canDict(it) && E.letters(it.ar).length <= 7 && !/\s/.test(it.ar)).slice(0, 20).map(it => it.id); });
  const run = () => page.evaluate(ids => { const { L, E } = window.AL; L.start({ title: 'x', mode: 'review', steps: ids.map(id => ({ kind: 'q', it: E.item(id), type: null, mode: 'review' })) }); }, ids);
  const stage = () => page.evaluate(() => window.AL.L.peek().stage);
  const answer = ok => page.evaluate(ok => { const L = window.AL.L, st = L.peek(); st.shownAt = 1; const hit = q => document.querySelector('.run ' + q).click();
    if (st.type === 'type' || st.type === 'dict') { if (ok) { document.getElementById('dictin').value = window.AL.E.bare(st.it.ar); hit('[data-a=check]'); } else hit('[data-a=dictskip]'); }
    else if (st.type === 'speak') hit('[data-a=selfok]');
    else if (st.type === 'spell') { for (const c of ok ? window.AL.E.letters(st.it.ar) : ['']) { const i = st.tiles.findIndex(t => !t.used && (!c || t.c === c)); hit(`[data-a=tile][data-i="${i}"]`); } hit('[data-a=check]'); }
    else { const i = st.opts.findIndex(o => (o.id === st.it.id) === ok); hit(`.opt[data-i="${i}"]`); } }, ok).then(() => page.waitForSelector('.run [data-a=next]')).then(() => page.click('.run [data-a=next]'));
  await due(page, ids, 2); await run();
  assert.equal(await stage(), 1);
  await answer(false); await answer(false);
  assert.equal(await stage(), 0, 'two misses should make it easier');
  for (let i = 0; i < 5; i++) await answer(true);
  assert.ok(await stage() === 2 || await page.evaluate(() => window.AL.L.peek().again), 'five in a row should make it harder');
  await page.evaluate(() => { document.querySelector('.run [data-a=quit]').click(); window.AL.L.unfinished().forEach(x => window.AL.L.letGo(x.key)); });
  await due(page, ids, 2); await run();
  await page.click('[data-a=lift][data-v="-1"]');
  assert.equal(await stage(), 0); assert.ok(await page.isDisabled('[data-a=lift][data-v="-1"]'));
  assert.equal(await page.evaluate(() => JSON.parse(localStorage.getItem('arabic-lab-v2')).settings.lift), -1);
  assert.deepEqual(errors(), []);
});

test('one kind of Arabic first: chosen in Settings, shown on the course, and off to begin with', async t => {
  const { page, errors } = await openApp(t);
  await page.evaluate(() => { const { E, D } = window.AL; E.applyPlacement(D.UNITS.filter(u => !u.branch).slice(0, 6).map(u => u.id)); E.save(); location.hash = 'settings'; });
  await page.waitForSelector('#oneArabic'); assert.equal(await page.inputValue('#oneArabic'), '');
  await page.selectOption('#oneArabic', 'fusha');
  await page.evaluate(() => { location.hash = 'course'; }); await page.waitForSelector('.track');
  assert.match(await page.innerText('.track >> nth=4'), /Waits for the Arabic you chose first/);
  await page.click('.node[data-u=b1]'); assert.match(await page.innerText('.veil'), /Locked: Waits while you learn Standard Arabic first/);
  assert.deepEqual(errors(), []);
});

test('ear training plays a real recording, hides the word until it is answered, and remembers the answer', async t => {
  const { page, errors } = await openApp(t);
  await page.evaluate(() => { window.played = []; window.AL.E.playClip = async mp3 => { window.played.push(mp3); return true; }; location.hash = 'ears'; });
  assert.equal(await page.locator('.earcard').count(), 8);
  for (const id of ['h', 'a', 's', 't', 'd', 'q', 'hk', 'kg']) {
    await page.click(`[data-ear=start][data-c=${id}]`); await page.waitForSelector('.earopts');
    const c = await page.evaluate(id => { const c = window.AL.ears.list.find(c => c.id === id); return [c.wa.length, c.wb.length]; }, id);
    assert.ok(Math.min(...c) >= 6, `${id} has too few recordings: ${c}`);
    await page.click('[data-ear=stop]');
  }
  await page.click('[data-ear=start][data-c=h]'); await page.waitForSelector('.earopts');
  assert.equal(await page.locator('.earword .ar').count(), 0, 'the word would give the answer away');
  for (let i = 0; i < 12; i++) { await page.click('[data-ear=pick] >> nth=0'); assert.equal(await page.locator('.earword .hit').count() > 0, true); await page.click('[data-ear=next]'); }
  assert.match(await page.innerText('.pxend'), /\d+ of 12/);
  const r = await page.evaluate(() => window.AL.E.S().ears.h);
  assert.equal(r.n, 12); assert.equal(r.h.length, 12);
  assert.ok(await page.evaluate(() => window.played.length >= 20 && window.played.every(Boolean)));
  assert.deepEqual(errors(), []);
});

test('writing from memory shows the answer only on Compare, and moves the word in the review schedule', async t => {
  const { page, errors } = await openApp(t);
  await page.evaluate(() => { location.hash = 'write'; }); await page.waitForSelector('[data-wr=start]');
  assert.equal(await page.locator('[data-wr=start]:not([disabled])').count(), 0, 'nothing to write before the first letters');
  await passEverything(page); await page.evaluate(() => { window.AL.E.S().answers = []; });
  await page.click('[data-wr=start][data-k=words]'); await page.waitForSelector('#wpad');
  const ink = () => page.evaluate(() => { const c = document.getElementById('wpad'); return c.getContext('2d').getImageData(0, 0, c.width, c.height).data.some((v, i) => i % 4 === 3 && v); });
  assert.equal(await ink(), false); assert.equal(await page.locator('.wans').count(), 0);
  const b = await page.locator('#wpad').boundingBox();
  await page.mouse.move(b.x + 200, b.y + 60); await page.mouse.down(); await page.mouse.move(b.x + 80, b.y + 90, { steps: 5 }); await page.mouse.up();
  assert.equal(await ink(), true); await page.click('[data-wr=clear]'); assert.equal(await ink(), false);
  await page.click('[data-wr=show]'); assert.equal(await ink(), true); assert.equal(await page.locator('.wans .ar').count(), 2);
  await page.click('[data-wr=no]');
  for (let i = 0; i < 8; i++) { await page.click('[data-wr=show]'); await page.click('[data-wr=yes]'); }
  assert.match(await page.innerText('.pxend'), /7 of 8/, 'the missed word comes back once and does not count twice');
  assert.equal(await page.evaluate(() => Object.values(window.AL.E.S().items).filter(r => r.last > Date.now() - 6e4).length), 8);
  assert.deepEqual(errors(), []);
});

test('a story is told back three times with less help each time, and the offer can be turned off', async t => {
  const { page, errors } = await openApp(t);
  await passEverything(page);
  await page.evaluate(() => { const E = window.AL.E; E.canRecord = () => false; E.storyDone('r-cats', 'read', 100); location.hash = 'retell'; });
  await page.click('[data-rt=open]');
  await page.click('[data-rt=go]'); assert.equal(await page.locator('.rhelp li').count(), 5); assert.match(await page.innerText('.rhelp'), /[a-z]/); await page.click('[data-rt=end]');
  await page.click('[data-rt=fix] >> nth=2');
  await page.click('[data-rt=go]'); assert.doesNotMatch(await page.innerText('.rhelp'), /[a-z]/); await page.click('[data-rt=end]');
  await page.click('[data-rt=go]'); assert.equal(await page.locator('.rhelp li').count(), 1, 'only the line that was marked'); await page.click('[data-rt=end]');
  assert.match(await page.innerText('.pxend'), /3 times/);
  assert.equal(await page.evaluate(() => window.AL.E.S().retold['r-cats'].n), 1);
  const offer = () => page.evaluate(() => window.AL.retell.offer(window.AL.D.STORIES[0]) !== '');
  assert.equal(await offer(), true); await page.evaluate(() => { window.AL.E.S().settings.retell = 'off'; }); assert.equal(await offer(), false);
  assert.deepEqual(errors(), []);
});

test('vowel marks fade word by word, never in the Qur’an, and the fading can be turned off', async t => {
  const { page, errors } = await openApp(t);
  await passEverything(page);
  const r = await page.evaluate(() => {
    const { E } = window.AL, marks = s => (s.match(/[ً-ْ]/g) || []).length, its = Object.values(E.ITEMS).filter(x => x.ar === 'مَدْرَسَة'), at = lvl => { its.forEach(x => { E.S().items[x.id] = { lvl }; }); return marks(E.vow('مَدْرَسَة', { tag: 'fusha' })); };
    const out = { full: marks('مَدْرَسَة'), new: at(0), mid: at(3), old: at(6), quran: E.vow('ٱلْحَمْدُ', { tag: 'quran' }) };
    at(0); E.S().settings.fade = 'off'; out.off = marks(E.vow('مَدْرَسَة', { tag: 'fusha' }));
    return out;
  });
  assert.equal(r.new, r.full); assert.ok(r.mid < r.full); assert.equal(r.old, 0); assert.equal(r.quran, 'ٱلْحَمْدُ'); assert.ok(r.off < r.full);
  assert.deepEqual(errors(), []);
});

test('words tapped in a story come back in review', async t => {
  const { page, errors } = await openApp(t);
  await passEverything(page);
  await page.evaluate(() => { location.hash = 'stories'; }); await page.click('[data-shelf=short] summary'); await page.click('[data-a=story][data-s=r-cats][data-m=read] >> visible=true'); await page.waitForSelector('.story');
  await page.click('.story .tok[data-l="1"][data-p="0"]');
  for (const q of [0, 1]) await page.click(`[data-a=sq][data-q="${q}"][data-o="0"]`);
  await page.click('[data-a=ssubmit]');
  assert.match(await page.innerText('.note.gold'), /The word you looked up comes back in your reviews/);
  assert.equal(await page.evaluate(() => Object.keys(window.AL.E.S().items).filter(id => id.startsWith('story:')).length), 1);
  await page.evaluate(() => { location.hash = 'mywords'; }); await page.waitForSelector('#main .phead');
  assert.match(await page.innerText('#main'), /Words from stories/);
  /* It moves up to typing like any other word, and ear training counts as study. */
  const joined = await page.evaluate(() => {
    const { E, L, D, reads } = window.AL, ids = D.STORIES.flatMap(st => E.pieces(st).flat().map(p => reads.wordId(p, st))).filter(id => id && id.startsWith('story:') && L.canDict(E.item(id)));
    const types = new Set(Array.from({ length: 60 }, () => L.typeAt(E.item(ids[0]), 2, 'review'))), n = () => ((E.S().study || {})[E.today()] || {}).n || 0, before = n();
    E.earDone('h-H', true, 1000); return { typed: types.has('type'), more: n() - before };
  });
  assert.deepEqual(joined, { typed: true, more: 1 });
  assert.deepEqual(errors(), []);
});

test('the day card welcomes people back, sets a study time and says when to stop', async t => {
  const { page, errors } = await openApp(t);
  const setUp = (due, ...ago) => page.evaluate(([due, ago]) => { const { E } = window.AL; E.reset(); const S = E.S(); [...E.unitItems.u1, ...E.unitItems.u2].slice(0, due).forEach(x => { S.items[x.id] = { lvl: 2, reps: 3, lapses: 0, first: 1, last: 1, due: E.today() }; }); ago.forEach(k => { S.days[E.addDays(E.today(), -k)] = 50; }); E.save(); location.hash = 'path'; window.AL.render(); }, [due, ago]);
  const card = () => page.innerText('.daycard');
  await setUp(14, 8, 9, 10);
  assert.match(await card(), /Welcome back[\s\S]*about two minutes[\s\S]*3 days studied in all/); assert.doesNotMatch(await card(), /lost|broke|0 of 2/i);
  assert.ok(await page.evaluate(() => document.querySelector('.daycard').compareDocumentPosition(document.querySelector('.band')) & 4), 'it comes first on the page');
  await page.click('[data-habit=round]'); assert.equal(await page.evaluate(() => window.AL.L.active()), true);
  await page.click('.runh [data-a=quit]');
  await page.evaluate(() => { const { E } = window.AL; E.waiting().slice(0, 10).forEach(id => E.grade(id, true)); E.save(); window.AL.render(); });
  assert.match(await card(), /Today counts\s[\s\S]*4 words can wait/);
  await page.evaluate(() => { const { E } = window.AL; E.waiting().forEach(id => E.grade(id, true)); E.save(); window.AL.render(); });
  assert.match(await card(), /You’re done for today[\s\S]*good place to stop/);
  assert.match(await page.evaluate(() => window.AL.habit.end({ kept: [{ id: 'a' }, { id: 'a' }, { id: 'b' }] })), /2 words<\/b> you hadn’t seen for a week[\s\S]*Nothing is left/);
  /* A day off */
  await setUp(5, 1); const left = await page.evaluate(() => window.AL.E.skipsLeft()); assert.equal(left, 2);
  await page.click('[data-habit=off]'); assert.match(await card(), /A day off/);
  /* A browser has no reminders, so it offers the calendar. */
  await page.click('.daycard [data-habit=time]'); await page.click('[data-habit=cue][data-k=own]'); await page.fill('.dayown input', 'After <b>school</b>'); await page.fill('.dayat input', '15:40');
  const [file] = await Promise.all([page.waitForEvent('download'), page.click('[data-habit=calendar]')]); assert.equal(file.suggestedFilename(), 'Arabic study time.ics');
  await page.click('.sheet .btn.p'); assert.match(await card(), /Study time: After <b>school<\/b>, 15:40/);
  await page.evaluate(() => { location.hash = 'settings'; }); assert.match(await page.innerText('.daytime'), /After <b>school<\/b>, 15:40/);
  assert.deepEqual(errors(), []);
});

test('a reminder is set through the app, and is only on once the device allows it', async t => {
  const { page, errors } = await openApp(t);
  await page.addInitScript(() => { window.sent = []; window.claude = { native: true, platform: 'mac', use: async k => k === 'reminders' ? { ask: async () => window.allow, set: async l => { window.sent.push(l); return true; } } : null }; });
  await page.reload(); await page.evaluate(() => { window.AL.E.learn('Lا'); window.AL.E.save(); window.AL.render(); });
  await page.click('.daycard [data-habit=time]'); await page.click('[data-k=fajr]'); await page.click('[data-habit=remind]');
  await page.waitForSelector('#toast:not([hidden])'); assert.match(await page.innerText('#toast'), /System Settings/);
  assert.equal(await page.getAttribute('[data-habit=remind]', 'aria-checked'), 'false');
  await page.evaluate(() => { window.allow = true; }); await page.click('[data-habit=remind]');
  await page.waitForSelector('[data-habit=remind][aria-checked=true]'); await page.waitForFunction(() => window.sent.length);
  assert.equal(await page.evaluate(() => window.sent.pop().length), 5);
  await page.click('[data-habit=remind]'); await page.waitForFunction(() => window.sent.length && !window.sent[window.sent.length - 1].length);
  assert.deepEqual(errors(), []);
});

test('the learning engine plans the day, shares it between everyday and Qur’anic Arabic, and changes only when told', async t => {
  const { page, errors } = await openApp(t);
  await passEverything(page);
  assert.match(await page.innerText('.plancard'), /Make my plan/);
  await page.evaluate(() => { const { E } = window.AL; E.S().settings.plan = { why: 'both', min: 60, like: 'words', target: 0, by: '', words: 0, look: E.today() }; Object.values(E.S().items).forEach((r, i) => { if (i > 11) r.due = E.addDays(E.today(), 30 + i % 40); else r.due = E.today(); r.first -= 9 * 864e5; }); E.save(); location.hash = 'engine'; });
  await page.waitForSelector('.planl'); assert.equal(await page.getAttribute('#tabs a[aria-current]', 'data-r'), 'me');
  let text = await page.innerText('.planl'); assert.match(text, /New everyday words/); assert.match(text, /New Qur’an words/);
  await page.click('[data-coach=mix][data-v="100"]'); text = await page.innerText('.planl'); assert.doesNotMatch(text, /everyday/); assert.equal(await page.evaluate(() => window.AL.E.S().settings.plan.why), 'quran');
  await page.click('[data-coach=mix][data-v="0"]'); assert.doesNotMatch(await page.innerText('.planl'), /Qur’an/);
  const n = await page.evaluate(() => window.AL.coach.pace()); await page.click('[aria-label="Fewer words"]'); assert.equal(await page.evaluate(() => window.AL.coach.pace()), n - 1);
  await page.click('.planl [data-coach=words]'); await page.waitForSelector('[data-px=turn]'); assert.equal(await page.evaluate(() => location.hash), '#practice');
  await page.evaluate(() => { location.hash = 'path'; }); await page.click('.planl [data-coach=review]'); assert.ok(await page.evaluate(() => window.AL.L.active()));
  assert.deepEqual(errors(), []);
});

test('a plan in your own words goes through Claude, and only a sensible answer is offered', async t => {
  const { page, errors } = await openApp(t);
  const replies = ['{"min": 500, "mix": 50, "like": "even", "by": "", "say": "x"}', 'Here you are: {"min": 15, "mix": 75, "like": "say", "by": "", "say": "Fifteen minutes with <b>more</b> Qur’an."}'];
  await page.evaluate(r => { window.asked = []; window.claude = { use: async k => k === 'sample' ? async p => { window.asked.push(p); return { text: r.shift() }; } : null }; const { E } = window.AL; E.S().skipPlace = true; E.S().settings.plan = { why: 'both', min: 20, like: 'even', target: 0, by: '', words: 0, look: E.today() }; return E.initAI().then(() => { location.hash = 'engine'; }); }, replies);
  await page.fill('#coachtext', 'Khutbah, 15 minutes'); await page.click('[data-coach=ask]'); await page.waitForSelector('.note:has-text("couldn’t turn")');
  assert.equal(await page.inputValue('#coachtext'), 'Khutbah, 15 minutes');
  await page.click('[data-coach=ask]'); await page.click('[data-coach=take]');
  assert.deepEqual(await page.evaluate(() => [window.AL.E.S().settings.plan.min, window.AL.E.S().settings.plan.like, window.AL.coach.mix()]), [15, 'say', 75]);
  assert.deepEqual(errors(), []);
});

test('the mystery opens after the letters, and its first chapter can be read to the end', async t => {
  const { page, errors } = await openApp(t);
  await page.evaluate(() => { location.hash = 'mystery'; }); await page.waitForSelector('#main h1');
  assert.equal(await page.locator('button.mcase, button.mchap').count(), 0, 'closed for a new learner');
  await page.evaluate(() => { const { D, E } = window.AL; E.applyPlacement(D.UNITS.slice(0, 5).map(u => u.id)); E.save(); window.AL.render(); });
  assert.equal(await page.locator('button.mcase').count(), 3, 'three to choose from'); await page.click('.mcase[data-c=map]'); await page.click('[data-ms=open]');
  const c = await page.evaluate(() => window.AL.D.MYSTERY.chapters[0]);
  /* A wrong guess is never marked right, and the right one stays written under the word. */
  for (const [id] of c.find) {
    const at = await page.evaluate(id => { const { chapters: [c], words } = window.AL.D.MYSTERY; const tok = [...document.querySelectorAll('.tok.q[data-ms]')].find(x => { const [p, l] = x.dataset.l.split('.'); return c.papers.find(q => q.id === p).lines[l - 1].w[x.dataset.i][1] === id; }); tok.click(); return words[id][1]; }, id);
    await page.waitForSelector('[data-ms=guess]');
    if (id === c.find[0][0]) { await page.locator('[data-ms=guess]').filter({ hasNotText: at }).first().click(); assert.deepEqual(await page.evaluate(() => window.AL.E.S().mystery?.c?.[1]?.w || []), []); }
    await page.evaluate(g => [...document.querySelectorAll('[data-ms=guess]')].find(b => b.dataset.g === g.replace(/^\((.*)\)$/, '$1')).click(), at);
  }
  assert.equal(await page.evaluate(() => window.AL.E.S().mystery.c[1].w.length), c.find.length);
  const opt = v => page.evaluate(v => [...document.querySelectorAll('.mtask .opt')].find(o => o.dataset.o === v).click(), v), on = () => page.click('[data-ms=next]');
  if (await page.locator('[data-ms=next]').count()) await on();
  for (const s of c.spot) for (const q of [s.q, ...s.drills]) { await opt(q[1]); await on(); }
  for (const q of c.prove) { await opt(q[1]); await page.click(`.prove[data-l="${q[4]}"]`); await on(); }
  for (const r of c.reply) { for (let i = 0; i < r.ar.split(' ').length; i++) await page.click(`[data-ms=tile][data-i="${i}"]`); await page.click('[data-ms=check]'); await on(); }
  await page.waitForSelector('.mend'); assert.doesNotMatch(await page.innerText('#main'), BROKEN);
  await page.click('[data-ms=case]'); assert.equal(await page.locator('button.mchap:not([disabled])').count(), 2, 'chapter 2 is open');
  assert.equal(await page.evaluate(() => { const { E } = window.AL, S = E.S(); return Object.keys(S.items).filter(id => !E.item(id)).length; }), 0, 'every word it schedules can be looked up');
  assert.deepEqual(errors(), []);
});

test('each stage of mysteries opens only when its unit is passed', async t => {
  const { page, errors } = await openApp(t); const order = ['u5', 'u11', 'u9', 'u17', 'u22', 'u26'];
  const count = () => page.evaluate(() => document.querySelectorAll('.mcase').length);
  /* Everything but the units: points, words, a finished case, and a made-up button. */
  await page.evaluate(() => { const { E } = window.AL, S = E.S(); E.award(5000, 'Check'); Object.values(E.ITEMS).forEach(i => { S.items[i.id] = { lvl: 6, due: E.today(), first: Date.now(), n: 9, ok: 9 }; }); E.save(); location.hash = 'mystery'; });
  await page.waitForSelector('#main h1'); assert.equal(await count(), 0);
  const force = n => page.evaluate(n => { const b = document.createElement('button'); b.dataset.ms = 'open'; b.dataset.n = n; document.body.append(b); b.click(); b.remove(); return !!document.querySelector('.mpapers'); }, n);
  assert.equal(await force('bag.1'), false);
  const units = await page.evaluate(() => window.AL.D.UNITS.filter(u => !u.branch).map(u => u.id)); let want = 0;
  for (const u of units) {
    await page.evaluate(u => { const { E } = window.AL; E.S().units[u] = { passed: Date.now(), best: 90, tries: 1 }; E.save(); window.AL.render(); }, u);
    if (order.includes(u)) want += 3; assert.equal(await count(), want, `after ${u}`); assert.equal(await page.evaluate(u => window.AL.mystery.opens(u), u), order.includes(u) ? 3 : 0);
  }
  assert.equal(want, 18); assert.equal(await force('bag.2'), false, 'part 2 waits for part 1'); assert.deepEqual(errors(), []);
});

test('every case can be solved from its papers, from the first word to the last', async t => {
  const { page, errors } = await openApp(t); await passEverything(page); await page.evaluate(() => { location.hash = 'mystery'; }); await page.waitForSelector('.mcase');
  const stuck = await page.evaluate(() => {
    const { D: { MYSTERY: M }, E } = window.AL, bad = [], $ = q => document.querySelector(q), all = q => [...document.querySelectorAll(q)];
    const press = (el, what) => { if (!el || el.disabled) throw new Error(what); el.click(); if (/undefined|NaN|\[object/.test($('#main').innerText)) throw new Error('broken text: ' + what); };
    const opt = v => press(all('.mtask .opt').find(o => o.dataset.o === v), 'choice ' + v), on = () => press($('[data-ms=next]'), 'next');
    for (const k of M.cases) for (const c of k.parts) try {
      if (c.n.endsWith('.1')) press($(`.mcase[data-n="${c.n}"]`), 'card');
      for (const [id] of c.find) {
        const tok = all('.tok.q[data-ms]').find(x => { const [p, l] = x.dataset.l.split('.'); return c.papers.find(q => q.id === p)?.lines[l - 1].w[x.dataset.i][1] === id; });
        if (!tok) { press(all('[data-ms=tape]')[0], 'tape for ' + id); }
        press(tok || all('.tok.q[data-ms]').find(x => { const [p, l] = x.dataset.l.split('.'); return c.papers.find(q => q.id === p).lines[l - 1].w[x.dataset.i][1] === id; }), 'word ' + id);
        press(all('[data-ms=guess]').find(b => b.dataset.g === M.words[id][1].replace(/^\((.*)\)$/, '$1')), 'guess ' + id);
      }
      if ($('[data-ms=next]')) on();
      for (const s of c.spot) for (const q of [s.q, ...s.drills]) { opt(q[1]); on(); }
      for (const q of c.prove) { opt(q[1]); press($(`.prove[data-l="${q[4]}"]`), 'proof ' + q[4]); on(); }
      if (c.puzzle) {
        const line = id => { const [p, n] = id.split('.'); return k.parts.flatMap(x => x.papers).find(x => x.id === p).lines[n - 1]; };
        if (c.puzzle.order) c.puzzle.order.forEach((x, i) => { if (!line(x)) throw new Error('strip ' + x); press($(`[data-ms=put][data-i="${i}"]`), 'strip ' + i); });
        else c.puzzle.sort.flatMap(([, xs], g) => xs.map(() => g)).forEach((g, i) => press($(`[data-ms=sort][data-i="${i}"][data-g="${g}"]`), 'sort ' + i));
        press($('[data-ms=check]'), 'check the puzzle'); on();
      }
      for (const r of c.reply) { r.ar.split(' ').forEach((_, i) => press($(`[data-ms=tile][data-i="${i}"]`), 'tile ' + i)); press($('[data-ms=check]'), 'check the reply'); on(); }
      if (!$('.mend')) throw new Error('no ending');
      if (c.n.endsWith('.1')) { press($('[data-ms=hunch]'), 'hunch'); press($('.mend [data-ms=open]'), 'part 2'); } else press($('.mend [data-ms=home]'), 'back to the list');
    } catch (e) { bad.push(`${c.n}: ${e.message}`); break; }
    const S = E.S(); Object.keys(S.items).filter(id => !E.item(id)).forEach(id => bad.push('cannot look up ' + id)); if (Object.keys(S.mystery.c).length !== 34) bad.push('not every part was saved');
    return bad;
  });
  assert.deepEqual(stuck, []); assert.match(await page.innerText('#main'), /17 of 18 cases solved/); assert.deepEqual(errors(), []);
});

test('the plan for the day and the card on Path never offer the mystery twice', async t => {
  const { page, errors } = await openApp(t); await passEverything(page);
  await page.evaluate(async () => { const { D, E } = window.AL; await window.AL.load.file('mystery'); E.S().mystery = { c: { 1: { w: [D.MYSTERY.chapters[0].find[0][0]], t: Date.now() } } }; });   /* begun, so Path has a card for it */
  for (const day of [0, 1]) {
    await page.evaluate(day => { const { E } = window.AL, S = E.S(); if (!day) { S.settings.plan = { why: 'talk', min: 20, like: 'even', target: 0, by: '', words: 0, look: E.today() }; } else { const real = E.today; E.today = d => real(d || new Date(Date.now() + 864e5)); } location.hash = 'path'; window.AL.render(); }, day);
    assert.equal(await page.locator('#main [data-ms=open]').count(), 1, `day ${day}`);
  }
  assert.deepEqual(errors(), []);
});

test('lettering, words you already know and the extra verbs work', async t => {
  const { page, errors } = await openApp(t); await passEverything(page);
  await page.evaluate(() => { location.hash = 'labels'; }); await page.click('[data-lb=open]');
  const words = await page.evaluate(() => window.AL.D.LABELS[0].words);
  for (const w of words) { await page.click(`.opt[data-v="${w[1]}"]`); await page.click('[data-lb=next]'); }
  assert.match(await page.innerText('#main'), new RegExp(`${words.length} of ${words.length}`));
  await page.evaluate(() => { location.hash = 'hands'; }); await page.click('[data-hd=open][data-v=ruqaa]'); await page.click('.opt');
  await page.waitForFunction(() => document.fonts.size && [...document.fonts].some(f => /ruqaa/i.test(f.family) && f.status === 'loaded'));
  await page.evaluate(() => { location.hash = 'verbs'; }); await page.click('[data-a=vmore]'); await page.click('[data-a=verb][data-i="14"]');
  assert.match(await page.innerText('#main'), /Telling someone to do it/); assert.doesNotMatch(await page.innerText('#main'), BROKEN);
  /* A question made from a line already read has one right answer among four. */
  const gap = await page.evaluate(() => { const { E, lines } = window.AL; Object.values(E.unitItems).flat().forEach(x => E.learn && !E.S().items[x.id] && E.learn(x.id)); window.AL.D.STORIES.forEach(s => { E.S().stories[s.id] = { read: 100 }; }); return Object.keys(E.S().items).map(id => E.item(id)).filter(x => x && x.kind === 'word' && lines.hasGap(x)).map(x => { const g = lines.gap(x); return [x.id, g.opts.length, g.opts.filter(o => o.ar === g.form).length, new Set(g.opts.map(o => o.ar)).size]; }); });
  assert.ok(gap.length > 40, `${gap.length} words with a line`); assert.deepEqual(gap.filter(g => g[1] !== 4 || g[2] !== 1 || g[3] !== 4), []);
  assert.deepEqual(errors(), []);
});

test('the first opening asks four questions, makes a plan at the chosen pace, and then finds the level', async t => {
  const { page, errors } = await openApp(t);
  const main = () => page.innerText('#main'), plan = () => page.evaluate(() => { const { E, coach } = window.AL; return { ...E.S().settings.plan, start: coach.start(), pace: coach.pace() }; });
  assert.match(await main(), /Question 1 of 4/); assert.equal(await page.locator('.askopt.sel').count(), 0, 'nothing looks chosen yet');
  await page.click('[data-setup=pick][data-v=talk]'); await page.click('[data-setup=back]'); assert.equal(await page.getAttribute('[data-v=talk]', 'aria-pressed'), 'true');
  await page.click('[data-v=talk]'); await page.click('[data-setup=pick][data-v="30"]'); await page.click('[data-setup=pick][data-v=say]');
  const n = (await page.locator('.askopt b').allInnerTexts()).map(x => +x.match(/\d+/)[0]); assert.ok(n[0] < n[1] && n[1] < n[2], `the three starts differ: ${n}`);
  await page.click('[data-setup=pick][data-v=easy]');
  const p = await plan(); assert.deepEqual([p.why, p.min, p.like, p.start, p.pace], ['talk', 30, 'say', 'easy', n[0]]);
  assert.match(await main(), /Find my level/);
  await page.reload(); assert.match(await main(), /Your plan[\s\S]*Find my level/i, 'the plan is kept if the app closes here');
  await page.click('[data-a=zero]'); await page.waitForSelector('.plancard');
  await page.evaluate(() => { location.hash = 'steps'; }); await page.waitForSelector('.stepc'); assert.equal(await page.locator('.ask').count(), 0, 'Three steps does not ask again');
  /* Later: another start, from the learning engine. */
  await page.evaluate(() => { location.hash = 'start'; }); await page.waitForSelector('[data-v=talk].sel');
  for (const v of ['talk', '30', 'say', 'quick']) await page.click(`[data-setup=pick][data-v="${v}"]`);
  assert.equal((await plan()).pace, n[2]); assert.match(await main(), /See today’s plan/);
  await page.click('.planready a[href="#path"]'); await page.waitForSelector('.plancard');
  await page.evaluate(() => { location.hash = 'start'; }); await page.waitForSelector('.ask'); await page.click('[data-setup=skip]'); await page.waitForFunction(() => location.hash === '#engine'); assert.equal((await plan()).pace, n[2], 'cancelling changes nothing');
  assert.doesNotMatch(await main(), BROKEN); assert.deepEqual(errors(), []);
});

test('skipping the first questions still gives a plan', async t => {
  const { page, errors } = await openApp(t);
  await page.click('[data-setup=skip]'); assert.match(await page.innerText('.planready'), /20 minutes/); assert.deepEqual(errors(), []);
});

test('hours count while the app is used or playing, and stop when it is left alone', async t => {
  const { page, errors } = await openApp(t);
  await page.clock.install(); await page.evaluate(() => { window.AL.E.S().skipPlace = true; }); await page.reload();
  const total = () => page.evaluate(() => { window.AL.hours.count(); return window.AL.hours.sums().total; });
  const saved = await page.evaluate(() => localStorage.getItem('arabic-lab-v2'));
  await page.clock.runFor(60e3); let n = await total(); assert.ok(n >= 59 && n <= 62, `a minute: ${n}`);
  assert.equal(await page.evaluate(() => localStorage.getItem('arabic-lab-v2')), saved, 'counting never saves the progress');
  await page.clock.runFor(20 * 60e3); n = await total(); assert.ok(n >= 165 && n <= 200, `stops after three minutes: ${n}`);
  await page.evaluate(() => { window.AL.E.audible = () => true; location.hash = 'surah/112'; }); await page.clock.runFor(10 * 60e3); const m = await total(); assert.ok(Math.abs(m - n - 600) < 20, `counts while playing: ${m - n}`);
  assert.ok(await page.evaluate(() => window.AL.hours.sums().parts.quran) > 580);
  await page.evaluate(() => { window.AL.E.audible = () => false; }); await page.reload(); assert.ok(await total() >= m, 'kept without a save');
  await page.evaluate(() => { const { E } = window.AL; E.S().time.phone = { d: { '2026-01-05': 7200 }, p: { read: 7200 } }; E.S().study = { '2026-01-06': { s: 600, d: 1 } }; location.hash = 'me'; });
  await page.waitForSelector('.hours'); const text = await page.innerText('.hours'); assert.match(text, /2 h 2\d min[\s\S]*5 January 2026/); assert.match(text, /Stories and listening/); assert.doesNotMatch(text, BROKEN);
  assert.deepEqual(await page.evaluate(() => [0, 40, 1500, 3600, 11100, 475200].map(window.AL.hours.say)), ['0 min', 'Under a minute', '25 min', '1 h', '3 h 5 min', '132 hours']);
  assert.deepEqual(errors(), []);
});

/* ---------- search, photos, other apps and the month ---------- */
test('one search finds a word in English or Arabic, with its root, verb, stories and verses, and saves it', async t => {
  const { page, errors } = await openApp(t); await passEverything(page);
  await page.keyboard.press('Control+k'); await page.waitForSelector('.sbox input'); assert.equal(await page.evaluate(() => location.hash), '#search');
  await page.fill('.sbox input', 'book'); await page.waitForSelector('.stop'); assert.match(await page.innerText('.stop'), /كِتَاب[\s\S]*book/);
  await page.fill('.sbox input', 'كتب'); await page.waitForFunction(() => /he wrote/.test(document.querySelector('.stop')?.innerText)); await page.waitForSelector('.sverse', { timeout: 20000 });
  const all = await page.innerText('#main'); for (const part of ['Same root', 'The verb', 'Qur’an']) assert.ok(all.includes(part), `${part} is missing`);
  /* The verse is shown exactly as published. */
  assert.ok(await page.evaluate(() => [...document.querySelectorAll('.sverse')].every(v => v.querySelector('.ayah').innerText.trim().length > 5)));
  const saved = await page.evaluate(() => { const x = { ar: 'شوربة', en: 'soup', tr: 'shūrba' }; AL.search.save(x); const id = AL.search.idOf(x), on = AL.search.isSaved(x), due = !!AL.E.S().items[id]; AL.search.unsave(x); return [id, on, due, AL.search.isSaved(x), !!AL.E.item(id)]; });
  assert.deepEqual(saved, ['saved:شوربه', true, true, false, false]); assert.deepEqual(errors(), []);
});
test('a photo is read on the device, a tapped word shows its meaning and can be corrected, and the photo is not kept', async t => {
  const { page, errors } = await openApp(t); await passEverything(page);
  await page.evaluate(() => { location.hash = 'photo'; }); await page.setInputFiles('#phfile', path.join(__dirname, 'fixtures', 'sign.png')); await page.waitForSelector('.phline', { timeout: 60000 });
  assert.match(await page.innerText('.phtext'), /مدخل السيارات[\s\S]*ممنوع الوقوف/); assert.equal(await page.locator('.phw').count(), 4);
  await page.locator('.phtw').first().click(); await page.waitForSelector('.phword'); await page.click('.phfix summary'); await page.fill('#phfix', 'كتاب'); await page.press('#phfix', 'Enter'); await page.locator('#phfix').blur().catch(() => {});
  await page.waitForFunction(() => /book/.test(document.querySelector('.phword').innerText));
  assert.ok(!await page.evaluate(() => JSON.stringify(localStorage).includes('image/')), 'the photo was stored'); assert.deepEqual(errors(), []);
});
test('Claude reads a photo only when asked, and is sent the picture', async t => {
  const { page, errors } = await openApp(t);
  await page.addInitScript(() => { window.sent = []; window.claude = { native: true, use: async k => k === 'sample' ? async (q, o) => { window.sent.push((o.images || []).map(b => b.type)); return { text: '{"lines":[{"ar":"ممنوع الوقوف","en":"No parking"}]}' }; } : null }; });
  await page.reload(); await page.evaluate(() => { location.hash = 'photo'; }); await page.setInputFiles('#phfile', path.join(__dirname, 'fixtures', 'sign.png')); await page.waitForSelector('.phline', { timeout: 60000 });
  assert.deepEqual(await page.evaluate(() => window.sent), []); await page.click('[data-ph=claude]'); await page.waitForFunction(() => /No parking/.test(document.querySelector('.phtext')?.innerText));
  assert.deepEqual(await page.evaluate(() => window.sent), [['image/jpeg']]); assert.deepEqual(errors(), []);
});
test('Arabic selected in another app: the window shows its meaning, saves it and never runs what was selected', async t => {
  const { page, errors } = await openApp(t);
  const r = await page.evaluate(async () => { const one = await AL.anywhere.show('مدرسة'), saved = await AL.anywhere.act({ a: 'save', i: 0 }), bad = await AL.anywhere.show('<img src=x onerror=alert(1)> كتاب'), none = await AL.anywhere.show(''); return { one, saved, bad, none }; });
  assert.match(r.one, /school/); assert.match(r.one, /Save to reviews/); assert.match(r.saved, /In your reviews/); assert.ok(!/<img/.test(r.bad)); assert.match(r.none, /No Arabic there/); assert.deepEqual(errors(), []);
});
test('the month adds up its days, words that stuck and what was finished', async t => {
  const { page, errors } = await openApp(t);
  const text = await page.evaluate(() => {
    const E = AL.E, S = E.S(), at = new Date(); at.setHours(12, 0, 0, 0); const id = Object.keys(E.ITEMS).filter(i => E.ITEMS[i].kind === 'word').slice(0, 3), now = at.getTime();
    S.study = { [E.today()]: { d: 1, n: 12, w: 5 } }; S.time = { a: { d: { [E.today()]: 3900 }, p: { learn: 3900 } } }; id.forEach(i => { S.items[i] = { lvl: 2, reps: 3, lapses: 0, due: E.addDays(E.today(), 9), first: now - 9e8, last: now }; });
    S.answers = [[now, id[0], 1, 9, 2, 'pick', 0], [now, id[1], 1, 3, 2, 'pick', 0], [now, id[2], 0, 9, 2, 'pick', 0]]; S.units.u1 = { passed: now, best: 90 }; S.units.u2 = { passed: now, best: 80, placed: true };
    AL.D.MYSTERY.cases[0].parts.forEach(c => { ((S.mystery = S.mystery || { c: {}, x: {}, h: {}, l: {} }).c)[c.n] = { d: now }; }); location.hash = 'month'; AL.render(); const x = AL.month.sums();
    return { all: document.querySelector('#main').innerText, stuck: x.stuck.map(s => s.id), slipped: x.slipped.map(s => s.id), id, units: x.units.map(u => u.id) };
  });
  assert.match(text.all, /1 h 5 min on Arabic, over 1 day\./); assert.deepEqual(text.stuck, [text.id[0]]); assert.deepEqual(text.slipped, [text.id[2]]); assert.deepEqual(text.units, ['u1']); assert.match(text.all, /Solved “The bag nobody claimed”/); assert.ok(!BROKEN.test(text.all)); assert.deepEqual(errors(), []);
});

/* The app as it is on the Mac: Claude, speech recognition and a voice, all played by the test. window.hear says what the learner says next, and window.answers what Claude answers. */
const phone = async (page, how = {}) => {
  await page.addInitScript(how => {
    const L = { p: [], f: [], s: [] }, V = []; window.asked = []; window.spoken = []; window.hear = []; window.answers = []; window.recorded = 0; window.over = [];
    const dictation = { start: async () => { if (how.press && !window.pressed) { const e = new Error('no_gesture'); e.code = 'no_gesture'; throw e; } window.pressed = false; const t = window.hear.shift(); setTimeout(() => { if (t) { L.p.forEach(f => f({ text: t.split(' ')[0] })); L.f.forEach(f => f({ text: t })); } if (t !== null) L.s.forEach(f => f({ state: 'idle' })); }, 20); }, stop: async () => { },
      onPartial: f => L.p.push(f), onFinal: f => L.f.push(f), onState: f => L.s.push(f), replay: async o => { window.over.push(o || {}); return true; }, record: async () => { window.recorded++; } };
    const tts = { speak: async t => { window.spoken.push(t); setTimeout(() => V.forEach(f => f({ state: 'speaking' })), 5); setTimeout(() => V.forEach(f => f({ state: 'idle' })), how.slow || 30); }, stop: async () => { }, onState: f => V.push(f), voices: async () => [{ id: 'x', name: 'X', lang: 'ar' }] };
    const sample = async p => { window.asked.push(p); const a = window.answers.shift(); if (!a) throw new Error('nothing'); return { text: JSON.stringify(a) }; };
    window.claude = { native: true, use: async k => ({ dictation: how.deaf ? null : dictation, tts, sample }[k] || null) };
  }, how);
  await page.reload(); await page.waitForFunction(() => window.AL.E.canAI());
};
const LINE = (ar, more) => Object.assign({ ar, tr: 'tr', en: 'english', end: false, next: { ar: 'نَعَمْ', tr: 'naʿam', en: 'yes' } }, more);
const FIXES = { good: 'You answered at once.', fixes: [{ n: 1, said: 'انا يريد قهوة', wrong: 'يريد', ar: 'أُرِيدُ قَهْوَةً', tr: 'urīdu qahwa', en: 'I want a coffee', right: 'أُرِيدُ', rightTr: 'urīdu', rightEn: 'I want', type: 'verb', why: '“I” takes a different start.', other: 'يُرِيدُ' }], better: [{ ar: 'مِنْ فَضْلِكَ', tr: 'min faḍlika', en: 'please' }] };

test('a phone call goes back and forth by itself, corrects nothing until the end, and keeps the corrections', async t => {
  const { page, errors } = await openApp(t); await phone(page);
  await passEverything(page);
  await page.evaluate(F => { window.answers = [{ ar: 'أَهْلًا', tr: 'ahlan', en: 'Welcome', next: null }, { ar: 'تَفَضَّلْ', tr: 'tafaḍḍal', en: 'Here you are' }, F]; window.hear = ['انا يريد قهوة', null]; window.AL.mistakes = { add: (l, o) => { window.kept = [l, o]; return l.length; } }; location.hash = 'talk'; }, FIXES);
  await page.click('[data-a=scen][data-s=cafe]');
  await page.waitForFunction(() => window.spoken.length === 2 && document.querySelector('.cface.listen'));
  assert.deepEqual(await page.evaluate(() => window.spoken), ['أَهْلًا', 'تَفَضَّلْ']);
  assert.match(await page.evaluate(() => window.asked[1]), /Learner: انا يريد قهوة/);
  assert.equal(await page.locator('.cline').count(), 0, 'the words are hidden until they are asked for');
  await page.click('[data-call=words]'); assert.match(await page.innerText('.cline'), /تَفَضَّلْ/);
  await page.click('[data-call=hint]'); assert.match(await page.innerText('.chint'), /Here you are/);
  assert.doesNotMatch(await page.innerText('.callcard'), /أُرِيدُ/);
  await page.click('[data-call=end]'); await page.waitForSelector('.cfixes');
  assert.match(await page.innerText('.callcard'), /One thing to put right[\s\S]*أُرِيدُ قَهْوَةً/);
  assert.match(await page.evaluate(() => window.asked[2]), /speech recognition/);
  const [list, from] = await page.evaluate(() => window.kept); assert.deepEqual(from, { from: 'call', kind: 'egy' }); assert.equal(list[0].right, 'أُرِيدُ'); assert.ok(list[0].line.includes(list[0].right));
  assert.equal(await page.evaluate(() => window.AL.E.S().calls.length), 1); assert.equal(await page.evaluate(() => window.AL.E.busy), false);
  await page.click('[data-call=practise]'); await page.waitForSelector('.shline'); assert.match(await page.innerText('.shline'), /قَهْوَةً/);
  await page.click('[data-sh=stop]'); await page.waitForSelector('[data-call=close]'); await page.click('[data-call=close]');
  assert.match(await page.innerText('.cscript summary'), /At a café, one correction/);
  assert.deepEqual(errors(), []);
});

test('a call waits for a press where it must, goes on hold when you leave, and survives Claude not answering', async t => {
  const { page, errors } = await openApp(t); await phone(page, { press: true });
  await passEverything(page);
  await page.evaluate(L => { window.answers = [L, L]; location.hash = 'talk'; }, LINE('مَرْحَبًا'));
  await page.click('[data-a=scen][data-s=cafe]'); await page.waitForSelector('.cface.tap');
  await page.evaluate(() => { window.pressed = true; window.hear = ['مرحبا']; }); await page.click('[data-call=answer]');
  await page.waitForFunction(() => window.spoken.length === 2 && document.querySelector('.cface.tap'));
  await page.evaluate(() => { location.hash = 'me'; }); await page.waitForTimeout(50); await page.evaluate(() => { location.hash = 'talk'; });
  await page.waitForSelector('.cface.paused'); await page.click('[data-call=resume]'); await page.waitForSelector('.cface.tap');
  await page.click('[data-call=type]'); await page.fill('#callin', 'شكرا'); await page.press('#callin', 'Enter');
  await page.waitForSelector('.cface.lost'); await page.evaluate(L => { window.answers = [L]; }, LINE('عَفْوًا', { end: true })); await page.click('[data-call=resume]');
  await page.waitForSelector('[data-call=mark]'); assert.match(await page.innerText('.cscript'), /Everything/);   /* the goodbye ended the call, and the corrections failed */
  await page.evaluate(F => { window.answers = [{ good: '', fixes: [], better: [] }]; }); await page.click('[data-call=mark]'); await page.waitForSelector('[data-call=close]');
  assert.match(await page.innerText('.callcard'), /nothing to put right/);
  assert.deepEqual(errors(), []);
});

test('60-second answers: a surprise question, the clock, the words heard, corrections, and a second try', async t => {
  const { page, errors } = await openApp(t); await phone(page);
  await page.evaluate(() => { location.hash = 'talk'; }); await page.click('[data-a=way][data-v=minute]');
  assert.match(await page.innerText('.minute'), /opens in Unit 6/);
  await passEverything(page);
  await page.click('[data-min=new]'); await page.waitForFunction(() => window.spoken.length === 1);
  await page.evaluate(() => { window.hear = ['انا يريد قهوة', 'مع السكر', null]; }); await page.click('[data-min=go]');
  await page.waitForFunction(() => /السكر/.test(document.querySelector('#minheard').textContent)); assert.match(await page.innerText('#mintime'), /^(1:00|0:5\d)$/);
  await page.evaluate(() => { const now = Date.now; Date.now = () => now() + 58000; }); await page.waitForSelector('[data-min=again]', { timeout: 5000 });
  assert.match(await page.innerText('.minute'), /60 seconds and 5 words/);
  await page.evaluate(F => { window.answers = [F]; }, FIXES); await page.click('[data-min=check]'); await page.waitForSelector('.cfixes');
  assert.equal(await page.evaluate(() => Object.values(window.AL.E.S().minute)[0].w), 5);
  await page.evaluate(() => { window.hear = ['اريد قهوة', null]; }); await page.click('[data-min=again]'); await page.waitForSelector('#mintime'); await page.waitForTimeout(80); await page.click('[data-min=end]');
  assert.match(await page.innerText('.minute'), /3 fewer than the first time/);
  assert.deepEqual(errors(), []);
});

test('shadowing records you under the voice, then plays both in step', async t => {
  const { page, errors } = await openApp(t); await phone(page);
  await passEverything(page); await page.evaluate(() => { location.hash = 'shadow'; });
  await page.click('[data-sh=story] >> nth=0');
  assert.equal(await page.isDisabled('[data-sh=both]'), true);
  await page.click('[data-sh=listen]'); await page.waitForSelector('[data-sh=along].p:enabled');
  await page.click('[data-sh=along]'); await page.waitForSelector('[data-sh=both].p:enabled'); assert.equal(await page.evaluate(() => window.recorded), 1);
  await page.click('[data-sh=both]'); await page.waitForFunction(() => window.over.length === 1);
  const o = await page.evaluate(() => window.over[0]); assert.equal(o.over, true); assert.ok(o.from > .8 && o.from < 1.6, `started ${o.from} s into the recording`);
  await page.waitForSelector('[data-sh=next].p');
  while (await page.locator('[data-sh=next]').count()) await page.click('[data-sh=next]');
  assert.match(await page.innerText('.pxend'), /1 of \d/); assert.equal(await page.evaluate(() => Object.keys(window.AL.E.S().shadow).length), 1);
  assert.deepEqual(errors(), []);
});

test('where the app can’t hear Arabic, a call is typed, and a browser records and plays both voices itself', async t => {
  const { page, errors } = await openApp(t); await phone(page, { deaf: true });
  await passEverything(page);
  await page.evaluate(L => { window.answers = [L]; location.hash = 'talk'; }, LINE('مَرْحَبًا'));
  await page.click('[data-a=scen][data-s=cafe]'); await page.waitForSelector('#callin'); assert.match(await page.innerText('.cnote'), /can’t hear Arabic/);
  await page.click('[data-call=end]'); await page.waitForSelector('[data-a=scen]');
  /* A microphone made of a tone. */
  await page.evaluate(() => { navigator.mediaDevices.getUserMedia = async () => { const c = new AudioContext(), o = c.createOscillator(), d = c.createMediaStreamDestination(); o.connect(d); o.start(); return d.stream; };
    const go = AudioBufferSourceNode.prototype.start; AudioBufferSourceNode.prototype.start = function (w, at) { window.over.push(at); return go.call(this, w, at); }; location.hash = 'shadow'; });
  await page.click('[data-sh=phrases]'); await page.click('[data-sh=along]'); await page.waitForSelector('[data-sh=both]:enabled', { timeout: 8000 });
  await page.click('[data-sh=both]'); await page.waitForFunction(() => window.over.length === 1); assert.ok(await page.evaluate(() => window.over[0] > .8));
  assert.deepEqual(errors(), []);
});

test('a reading speed counts only when the questions about this reading are right', async t => {
  const { page, errors } = await openApp(t); await passEverything(page);
  await page.evaluate(() => { location.hash = 'stories'; }); await page.click('a[href="#timed"]'); await page.waitForSelector('[data-tm=open]');
  const lines = () => page.evaluate(() => window.AL.D.TIMED.length); assert.ok(await lines() >= 12);
  await page.click('[data-tm=open][data-s=t-day]');
  const read = async right => {
    await page.click('[data-tm=go]'); const text = await page.innerText('.trtext .ar'); await page.click('[data-tm=done]');
    assert.equal(await page.locator('.trtext').count(), 0); assert.doesNotMatch(await page.innerText('.px'), /[ء-ي]/, 'no Arabic is left to look at');
    /* Answers from what was on the page, compared without vowel marks. */
    const picks = await page.evaluate(({ text, right }) => { const { E, D } = window.AL, x = D.TIMED.find(x => x.id === 't-day'), said = E.norm(text); return [...new Set([...document.querySelectorAll('[data-tm=pick]')].map(b => b.dataset.g))].map((g, i) => { const n = x.lines.find(l => l[0].includes(`{${g}}`))[0], v = x.gaps[g].v.findIndex(o => said.includes(E.norm(n.replace(`{${g}}`, o.ar).replace(/\{(\w+)\}/g, '')))); return [g, i < right ? v : (v + 1) % 3]; }); }, { text, right });
    assert.equal(picks.length, 5);
    for (const [g, o] of picks) { assert.ok(o >= 0, g); await page.click(`[data-tm=pick][data-g="${g}"][data-o="${o}"]`); }
    await page.click('[data-tm=check]'); return text;
  };
  const first = await read(5); assert.match(await page.innerText('.pxend'), /words a minute, with 5 of 5/); assert.equal(await page.evaluate(() => window.AL.timed.counted().length), 1);
  const second = await read(3); assert.match(await page.innerText('.pxend'), /doesn’t count/); assert.equal(await page.evaluate(() => window.AL.timed.counted().length), 1); assert.notEqual(first, second, 'the details changed');
  assert.equal(await page.evaluate(() => window.AL.E.S().timed['t-day'].length), 2);
  /* Skimming: the text goes by itself. */
  await page.evaluate(() => { window.AL.E.S().timed['t-day'][0][1] = 400; }); await page.click('[data-tm=skim]'); await page.waitForSelector('[data-tm=pick]', { timeout: 15000 });
  await page.click('[data-tm=stop]'); assert.doesNotMatch(await page.innerText('#main'), BROKEN); assert.deepEqual(errors(), []);
});

test('real-world reading: every piece can be finished, by tapping and by choosing', async t => {
  const { page, errors } = await openApp(t); await passEverything(page); await page.evaluate(() => { location.hash = 'realread'; }); await page.waitForSelector('.rrcard');
  for (const p of await page.evaluate(() => window.AL.D.REAL.map(p => ({ id: p.id, qs: p.qs })))) {
    await page.click(`[data-rr=open][data-p="${p.id}"]`);
    for (const [q, a] of p.qs) { assert.equal(await page.innerText('.rrtask h2'), q); await page.click(typeof a === 'number' ? `[data-rr=line][data-i="${a}"]` : '[data-rr=pick][data-o="0"]'); }
    assert.match(await page.innerText('.pxend'), /You found everything/, p.id); await page.click('[data-rr=line] >> nth=1'); assert.ok(await page.locator('.rrwhat').count()); assert.doesNotMatch(await page.innerText('#main'), BROKEN); await page.click('.crumb');
  }
  assert.equal(await page.evaluate(() => Object.values(window.AL.E.S().real).every(x => x === 100)), true); assert.deepEqual(errors(), []);
});

test('one idea, three ways: the parts match up, and the quiz has one right answer', async t => {
  const { page, errors } = await openApp(t); await passEverything(page); await page.evaluate(() => { location.hash = 'phrases'; }); await page.click('[data-a=ptab][data-p=ideas]');
  assert.equal(await page.locator('.idcard').count(), await page.evaluate(() => window.AL.D.IDEAS.length)); await page.click('#idea-station .idkey .idp >> nth=0'); assert.equal(await page.locator('.idrows .idp.on').count(), 3);
  assert.deepEqual(await page.evaluate(() => { const { D, E, ideas } = window.AL; return D.IDEAS.filter(x => new Set(['fusha', 'egy', 'lev'].map(k => E.norm(ideas.plain(x, k)))).size < 3).map(x => x.id); }), [], 'two kinds spelled the same');
  await page.click('[data-wy=quiz]'); for (let i = 0; i < 8; i++) { await page.click('[data-wy=pick] >> nth=0'); assert.equal(await page.locator('.opt.right').count(), 1); await page.click('[data-wy=next]'); }
  assert.match(await page.innerText('.pxend'), /of 8/); assert.equal(await page.evaluate(() => Object.keys(window.AL.E.S().ideas).length), 8); assert.deepEqual(errors(), []);
});

test('missions are ticked off, and a trip plan fits the days there are', async t => {
  const { page, errors } = await openApp(t); await passEverything(page); await page.evaluate(() => { location.hash = 'talk'; }); await page.click('a[href="#missions"]');
  /* Every phrase named in a mission or a step exists, in at least one kind of Arabic, and so do the readings. */
  assert.deepEqual(await page.evaluate(() => { const { missions: X, D } = window.AL, out = []; for (const m of [...X.LIST, ...X.STEPS]) { for (const p of m.say) if (!['fusha', 'egy', 'lev'].some(k => X.phrase(p, k))) out.push(p); if (m.real && !D.REAL.some(r => r.id === m.real)) out.push(m.real); if (m.mission && !X.LIST.some(x => x.id === m.mission)) out.push(m.mission); } return out; }), []);
  for (const m of await page.evaluate(() => window.AL.missions.LIST.map(m => m.id))) { await page.click(`[data-mi=open][data-m="${m}"]`); assert.doesNotMatch(await page.innerText('.msnb'), BROKEN, m); }
  await page.click('[data-mi=open][data-m=drink]'); await page.click('[data-mi=hide]'); assert.ok(await page.locator('[data-mi=peek]').count() >= 3); await page.click('[data-mi=done][data-how=stuck]');
  assert.deepEqual(await page.evaluate(() => window.AL.missions.done().map(m => [m.id, m.how])), [['drink', 'stuck']]); await page.click('[data-mi=undo]'); assert.equal(await page.evaluate(() => window.AL.missions.done().length), 0);
  await page.click('nav.sub a[href="#missions/trip"]'); await page.waitForSelector('#tripf');
  const spread = days => page.evaluate(days => { const { E, missions: X } = window.AL, date = E.addDays(E.today(), days); return X.plan({ to: 'egypt', date, from: E.today() }).map(s => [s.day >= E.today(), s.day < date]).flat().every(Boolean); }, days);
  for (const n of [1, 2, 5, 13, 14, 15, 60]) assert.ok(await spread(n), `${n} days`);
  await page.selectOption('#trip-to', 'jordan'); await page.fill('#trip-date', await page.evaluate(() => window.AL.E.addDays(window.AL.E.today(), 5))); await page.click('#tripf .btn.p');
  assert.match(await page.innerText('.triphead'), /5 days to go[\s\S]*Jordan[\s\S]*Levantine/i); assert.equal(await page.locator('.tripl li').count(), 14); await page.click('[data-mi=step]'); assert.match(await page.innerText('#tripstep'), /Step 2/i);
  await page.click('[data-mi=see][data-i="3"]'); await page.click('[data-mi=read]'); await page.waitForSelector('.rr-form'); await page.evaluate(() => { location.hash = 'talk'; }); await page.waitForSelector('a[href="#missions/trip"]');
  assert.doesNotMatch(await page.innerText('#main'), BROKEN); assert.deepEqual(errors(), []);
});

/* Listening pages: every line is noted and takes a moment, as there is no Arabic voice here. */
const withVoice = page => page.evaluate(() => { const { E } = window.AL; window.said = []; E.canPlay = () => true; E.sayDone = async (t, o = {}) => { window.said.push([t, o.lang || 'ar']); await new Promise(r => setTimeout(r, 30)); return true; }; });

test('Listen on the go asks due words first, brings them back, and saves only what the learner marks', async t => {
  const { page, errors } = await openApp(t); await withVoice(page);
  await page.evaluate(() => { location.hash = 'listen'; }); await page.waitForSelector('.lgo');
  assert.equal(await page.locator('[data-lgo=start]').count(), 0, 'nothing to listen to before any words are met');
  const due = await page.evaluate(() => { const { E, D } = window.AL; E.applyPlacement(D.UNITS.map(u => u.id)); const ids = window.AL.listen.words().slice(30, 36).map(x => x.id); ids.forEach(id => { E.S().items[id].due = E.today(); E.S().items[id].last = Date.now() - 5 * 864e5; }); E.save(); window.AL.listen.gap = () => 20; window.AL.render(); return ids.sort(); });
  assert.deepEqual(await page.evaluate(() => window.AL.listen.words().slice(0, 6).map(x => x.id).sort()), due);
  assert.match(await page.innerText('.lgo'), /6 words due/);
  await page.click('[data-lgo=start]'); await page.waitForFunction(() => window.said.length >= 3);
  const [q, a, b] = await page.evaluate(() => window.said); assert.equal(q[1], 'en'); assert.doesNotMatch(q[0], /[\u0600-\u06ff()]/); assert.deepEqual([a[1], b], ['ar', a]);
  await page.waitForFunction(() => window.said.length >= 13);
  const asked = await page.evaluate(() => window.said.filter(x => x[1] === 'en').map(x => x[0])); assert.equal(asked[4], asked[0], 'the first word comes back on the fifth turn');
  await page.click('[data-lgo=miss]'); await page.click('[data-lgo=pause]'); await page.waitForTimeout(80); const n = await page.evaluate(() => window.said.length);
  await page.waitForTimeout(400); assert.equal(await page.evaluate(() => window.said.length), n, 'paused means silent'); assert.equal(await page.evaluate(() => window.AL.E.busy), false);
  await page.click('.lbtns [data-lgo=stop]'); await page.waitForSelector('[data-lgo=save]');
  assert.equal(await page.evaluate(() => window.AL.E.S().answers.length), 0, 'nothing is marked while it plays');
  assert.equal(await page.locator('.lknew .no').count(), 1);
  await page.click('[data-lgo=yes]:not(.yes) >> nth=0'); await page.click('[data-lgo=save]');
  assert.equal(await page.evaluate(() => Object.values(window.AL.E.S().items).filter(r => r.last > Date.now() - 6e4).length) <= 2, true, 'words left blank stay as they were');
  assert.deepEqual(errors(), []);
});

test('fast speech: right words in the right order, and the joins are explained', async t => {
  const { page, errors } = await openApp(t); await withVoice(page); await passEverything(page);
  await page.evaluate(() => { const { E, D } = window.AL; D.STORIES.slice(0, 12).forEach(s => E.storyDone(s.id, 'read', 100)); location.hash = 'realears'; });
  await page.click('[data-rl=start]'); await page.waitForSelector('.rltiles');
  const line = await page.evaluate(() => window.said[0][0]);
  for (const w of line.split(/\s+/).map(w => w.replace(/[.؟?!،؛:«»]/g, ''))) await page.evaluate(w => [...document.querySelectorAll('.rltiles .btn:enabled')].find(b => b.textContent === w).click(), w);
  await page.click('[data-rl=check]'); assert.match(await page.innerText('[role=status]'), /Right/);
  const joins = (l, tag = 'fusha') => page.evaluate(([l, tag]) => window.AL.realears.joins(l, tag).map(j => [j.ar, j.notes.join(' ')]), [l, tag]);
  const [first, last] = await joins('فِي السَّاعَةِ.'); assert.equal(first[0], 'فِي السَّاعَةِ'); assert.match(first[1], /drops out.*cut short.*second s/); assert.match(last[1], /just -a/);
  assert.match((await joins('مِنْ بَيْتٍ'))[0][1], /said as m/);
  assert.deepEqual((await joins('وَالِدِي هُنَا')), [], 'wālid doesn’t begin with wa-l-');
  assert.deepEqual(await joins('أَرُوح المَحَطَّة', 'egy'), [], 'in Egyptian il- keeps its vowel after a consonant');
  assert.deepEqual(errors(), []);
});

test('numbers: prices, times and phone numbers are typed in figures, and the level moves', async t => {
  const { page, errors } = await openApp(t); await withVoice(page);
  await page.evaluate(async () => { await window.AL.load.file('realears'); window.asks = []; const N = window.AL.numbers, ask = N.ask; N.ask = (...a) => { const q = ask(...a), last = window.asks.at(-1); if (!last || last[1] !== q.is) window.asks.push([a[2], q.is]); return q; /* the page asks again for the same number twice running */ }; location.hash = 'realears'; });
  await page.click('[data-a=rl-tab][data-v=numbers]');
  for (const type of ['price', 'time', 'phone']) {
    await page.click(`[data-a=rl-type][data-v=${type}]`); await page.evaluate(() => { window.asks = []; }); await page.click('[data-rl=start]');
    for (let i = 0; i < 8; i++) { await page.waitForSelector('#rlin'); const is = await page.evaluate(() => window.asks.at(-1)[1]); await page.fill('#rlin', i === 7 ? '1' : i % 2 ? is.replace(/\d/g, d => '٠١٢٣٤٥٦٧٨٩'[d]) : is); await page.press('#rlin', 'Enter'); assert.match(await page.innerText('[role=status]'), i === 7 ? /Not quite/ : /Right/); await page.click('[data-rl=next]'); }
    assert.match(await page.innerText('.pxend'), /7 of 8/); assert.deepEqual(await page.evaluate(() => window.asks.map(x => x[0])), [0, 0, 1, 1, 2, 2, 2, 2]);
    await page.click('.pxend [data-rl=stop]');
  }
  const N = f => page.evaluate(f);
  assert.deepEqual(await N(() => ['3', '3:00', '300', '3.00', '٣'].map(x => window.AL.numbers.same('time', x, '3:00'))), Array(5).fill(true));
  assert.deepEqual(await N(() => ['30', '3:15', 'three', ''].map(x => window.AL.numbers.same('time', x, '3:00'))), Array(4).fill(false));
  assert.deepEqual(errors(), []);
});

test('background noise plays under a recording, gets louder when right, and never touches the review schedule', async t => {
  const { page, errors } = await openApp(t); await withVoice(page); await passEverything(page);
  await page.evaluate(async () => { await window.AL.load.file('realears'); const Z = window.AL.noise; window.beds = []; window.clips = 0; Z.start = async (p, l) => { window.beds.push([p, l]); }; Z.play = async mp3 => { if (mp3) window.clips++; }; window.was = JSON.stringify(window.AL.E.S().items); location.hash = 'realears'; });
  await page.click('[data-a=rl-tab][data-v=noise]'); await page.click('[data-rl=start]');
  for (let i = 0; i < 8; i++) {
    await page.waitForSelector('.vqopts .opt:enabled'); await page.waitForFunction(i => window.clips > i, i); assert.equal(await page.locator('.vqopts .opt').count(), 4);
    await page.click('.vqopts .opt >> nth=0'); await page.click('[data-rl=next]');
  }
  const r = await page.evaluate(() => ({ h: window.AL.E.S().heard['cafe-words'], beds: window.beds, same: window.was === JSON.stringify(window.AL.E.S().items) }));
  assert.equal(r.h.n, 8); assert.equal(r.same, true);
  let lvl = 0, row = 0; [...r.h.h].forEach((x, i) => { assert.deepEqual(r.beds[i], ['cafe', lvl]); if (x === '1') { if (++row === 2) { lvl = Math.min(5, lvl + 1); row = 0; } } else { row = 0; lvl = Math.max(0, lvl - 1); } });
  assert.deepEqual(errors(), []);
});

test('similar verses: every set compares and asks fairly, and a round is kept', async t => {
  const { page, errors } = await openApp(t);
  const r = await page.evaluate(async () => {
    const X = window.AL.similar, Q = window.AL_QURAN, bad = []; let n = 0; await window.AL.load.file('similar');
    await Promise.all(Q.surahs.map(s => window.AL.quran.load(s.id)));
    for (const x of X.sets) {
      if (x.refs.length < 2 || x.refs.some(v => { const [s, a] = v.split(':').map(Number); return !Q.text[s].ar[a - 1]; })) bad.push(x.id);
      for (const q of X.asks(x)) { n++; if (q.opts.filter(o => o === q.right).length !== 1 || q.opts.length < 2) bad.push(`${x.id} ${q.r}`); }
    }
    return { bad, n, ids: new Set(X.sets.map(x => x.id)).size === X.sets.length };
  });
  assert.deepEqual(r.bad, []); assert.ok(r.n > 2000); assert.ok(r.ids);
  await page.evaluate(() => { location.hash = 'similar/2:35'; }); await page.click('.simrow'); await page.waitForSelector('.simset .diff');
  assert.match(await page.innerText('#main'), /Two verses side by side[^]*2:35[^]*7:19/);
  /* The verses are the published text, whatever is marked. */
  assert.ok(await page.evaluate(() => document.querySelector('.simset .ayah').textContent.startsWith(window.AL_QURAN.text[2].ar[34])));
  await page.click('[data-sim=start]');
  for (let i = 0; i < 4; i++) { await page.waitForSelector('.opts .opt'); await page.click('.opts .opt >> nth=0'); assert.equal(await page.locator('.opt.right').count(), 1); await page.click('[data-sim=next]'); if (await page.locator('.pxend').count()) break; }
  assert.match(await page.innerText('.pxend'), /right first time/);
  assert.equal(await page.evaluate(() => Object.keys(window.AL.E.S().similar).length), 1);
  /* While learning by heart, the reader leads to them. */
  await page.evaluate(() => { location.hash = 'similar/114'; }); await page.waitForSelector('#simpick'); assert.doesNotMatch(await page.innerText('#main'), BROKEN);
  assert.deepEqual(errors(), []);
});

test('tajweed colours: off to begin with, painted on whole letters without changing the text, and gone while words are hidden', async t => {
  const { page, errors } = await openApp(t), painted = () => page.evaluate(() => [...CSS.highlights].filter(([k, v]) => /^tj-/.test(k) && v.size).map(([k]) => k).sort());
  const bad = await page.evaluate(async () => {
    const X = window.AL.tajweed, Q = window.AL_QURAN, out = [], MARK = /[\u064b-\u065f\u0670\u06d6-\u06dc\u06df-\u06e8\u06ea-\u06ed]/;
    await Promise.all([X.load(), ...Q.surahs.map(s => window.AL.quran.load(s.id))]);
    for (const s of Q.surahs) for (let a = 1; a <= s.n; a++) { const v = Q.text[s.id].ar[a - 1]; for (const [g, from, to] of X.places(s.id, a)) if (!X.RULES.some(r => r[0] === g) || to > v.length || MARK.test(v[from]) || (v[to] && MARK.test(v[to]))) out.push(`${s.id}:${a} ${g} ${from}`); }
    return out;
  });
  assert.deepEqual(bad, []);
  await page.evaluate(() => { location.hash = 'surah/2'; }); await page.waitForSelector('#v5'); const before = await page.innerText('#v5 .ayah'); assert.deepEqual(await painted(), []);
  await page.evaluate(() => { window.AL.E.S().settings.quranTaj = 'all'; window.AL.render(); }); await page.waitForFunction(() => [...CSS.highlights].some(([k, v]) => /^tj-/.test(k) && v.size));
  assert.ok((await painted()).length > 4); assert.equal(await page.innerText('#v5 .ayah'), before);
  await page.evaluate(() => { window.AL.E.S().settings.quranTaj = 'q'; window.AL.render(); }); await page.waitForTimeout(100); assert.deepEqual(await painted(), ['tj-q']);
  assert.deepEqual(errors(), []);
});

test('the prayer line by line: every word has a meaning, the lines run in order, and the test is kept', async t => {
  const { page, errors } = await openApp(t);
  assert.deepEqual(await page.evaluate(() => { const P = window.AL.pray, D = window.AL.D; return [D.PRAYER.filter(x => x.id !== 'a-basmala' && (P.GLOSS[x.id] || []).length !== x.ar.split(' ').length).map(x => x.id), D.PRAYER.filter(x => x.id !== 'a-basmala' && !P.IDS.includes(x.id)).map(x => x.id), P.IDS.filter(i => !/^1:[1-7]$/.test(i) && !D.PRAYER.some(x => x.id === i))]; }), [[], [], []]);
  await page.evaluate(() => { location.hash = 'quran'; }); await page.click('a[href="#quran/line"]'); await page.waitForSelector('.simlist'); assert.equal(await page.getAttribute('#tabs a[aria-current]', 'data-r'), 'quranhome');
  await page.click('a[href="#quran/line/1"].btn'); let n = 1;
  for (; ; n++) { await page.waitForSelector('.praywords li'); assert.doesNotMatch(await page.innerText('#main'), BROKEN); if (!await page.locator('#praynext').count()) break; await page.click('#praynext'); /* The address changes before the page does, so wait for the new line's own Next. */ await page.waitForFunction(k => { const x = document.querySelector('#praynext'); return document.querySelector('.praycard') && (x ? x.getAttribute('href') === `#quran/line/${k + 1}` : k === 25); }, n + 1); }
  assert.equal(n, 25);
  /* al-Fātiḥa is the published text, and the test hides every meaning until asked. */
  await page.evaluate(() => { location.hash = 'quran/line/3'; }); await page.waitForFunction(() => document.querySelector('.prayar.ofq')); assert.equal(await page.textContent('.prayar'), await page.evaluate(() => window.AL_QURAN.text[1].ar[1]));
  await page.evaluate(() => { const { E } = window.AL; E.grade('a-ruku', true); location.hash = 'quran/line'; }); await page.click('[data-pray=test]');
  assert.equal(await page.locator('.prayen,.praywords,.praycard .tr').count(), 0);
  const reps = () => page.evaluate(() => window.AL.E.S().items['a-ruku'].reps), was = await reps();
  for (let i = 0; i < 24; i++) { await page.click('[data-pray=show]'); await page.waitForSelector('.prayen'); await page.click(i === 1 ? '[data-pray=no]' : '[data-pray=yes]'); }
  assert.match(await page.innerText('.pxend'), /23 of 24/); assert.equal(await reps(), was + 1, 'a line on the review schedule is graded there too');
  assert.equal(await page.evaluate(() => Object.values(window.AL.E.S().pray).filter(x => x.k).length), 23);
  await page.click('[data-pray=stop]'); assert.match(await page.innerText('.learnbar'), /23 of 24/);
  assert.deepEqual(errors(), []);
});

test('the review list and the rare words are not loaded at first, and come in when they are needed', async t => {
  const { page, errors } = await openApp(t), asked = []; page.on('request', r => asked.push(new URL(r.url()).pathname));
  await page.reload(); await page.waitForSelector('#main h1, #main h2'); assert.ok(!asked.some(u => /review\.js|freq-rest/.test(u)), 'a big file was loaded before the page was drawn');
  await page.waitForFunction(() => window.AL_FREQ.length === 10000); assert.ok(!asked.includes('/js/review.js'));
  await page.evaluate(() => { location.hash = 'review'; }); await page.hover('a[href="#teacher"]'); await page.waitForFunction(() => window.AL_REVIEW);
  await page.click('a[href="#teacher"]'); await page.waitForSelector('.tset'); assert.deepEqual(errors(), []);
});

test('a big file that can’t be read says so, and opens on the next try', async t => {
  const { page } = await openApp(t); let down = true; await page.route('**/js/review.js', r => down ? r.abort() : r.continue());
  await page.evaluate(() => { location.hash = 'review'; }); await page.waitForSelector('.duecard'); await page.evaluate(() => { location.hash = 'teacher'; });
  await page.waitForFunction(() => /didn’t load/.test(document.querySelector('#main').innerText)); down = false;
  await page.evaluate(() => { location.hash = 'review'; }); await page.waitForSelector('.duecard'); await page.evaluate(() => { location.hash = 'teacher'; }); await page.waitForSelector('.tset');
});

test('drawing a page again gives what a new page would, and keeps what has not changed', async t => {
  const { page, errors } = await openApp(t); await passEverything(page);
  const bad = await page.evaluate(async () => {
    const { AL } = window, out = [], seen = []; await Promise.all([AL.load.file('review'), AL.load.file('freq')]);
    for (const [r] of AL.parts.pages()) { location.hash = r; await new Promise(d => setTimeout(d, 30)); seen.push([r, document.querySelector('#main').innerHTML]); }
    /* Every page turned into the next one, and back. */
    const at = document.createElement('div'), want = document.createElement('div'); at.innerHTML = seen[0][1];
    for (const [r, html] of [...seen, ...seen.slice().reverse()]) { AL.draw(at, html); want.innerHTML = html; if (!at.isEqualNode(want)) out.push(r); }   /* the order attributes are written in doesn't matter */
    at.innerHTML = '<button data-a="one">Go</button><input id="x" value="a"><ul><li>1</li><li>2</li></ul>'; const [b, x, ul] = at.children; x.value = 'typed';
    AL.draw(at, '<p>New</p><button data-a="two">Go</button><input id="x" value="a"><ul><li>1</li><li>3</li></ul>');
    if (at.querySelector('button') === b) out.push('a button was reused for another job'); if (at.querySelector('#x') !== x || at.querySelector('ul') !== ul) out.push('something unchanged was made again'); if (x.value !== 'a') out.push('typed text stayed');
    return out;
  });
  assert.deepEqual(bad, []); await page.evaluate(() => { location.hash = 'top'; }); await page.fill('#tq', 'كتاب'); await page.waitForFunction(() => document.querySelectorAll('.news .wr').length === 3);
  assert.equal(await page.evaluate(() => document.activeElement.id), 'tq'); assert.deepEqual(errors(), []);
});

test('My words fills a closed unit when it is opened, and long results come 200 at a time', async t => {
  const { page, errors } = await openApp(t); await passEverything(page); await page.evaluate(() => { location.hash = 'mywords'; }); await page.waitForSelector('.fold');
  const rows = i => page.evaluate(i => document.querySelectorAll('.fold')[i].querySelectorAll('.wr').length, i), said = i => page.evaluate(i => parseInt(document.querySelectorAll('.fold')[i].querySelector('.mut').textContent.split('· ').pop()), i);
  assert.equal(await rows(0), await said(0)); assert.equal(await rows(2), 0); await page.click('.fold:nth-of-type(3) summary'); assert.equal(await rows(2), await said(2));
  await page.evaluate(() => window.AL.render()); assert.equal(await rows(2), await said(2)); await page.fill('#mq', 'a'); const n = () => page.evaluate(() => document.querySelectorAll('#main .wr').length);
  assert.equal(await n(), 200); await page.click('[data-a=wordmore]'); assert.equal(await n(), 400); assert.deepEqual(errors(), []);
});

test('the monthly level check finds a level, marks writing with Claude, and keeps the recording', async t => {
  const { page, errors } = await openApp(t); await phone(page, { deaf: true }); await passEverything(page);
  await page.evaluate(() => { navigator.mediaDevices.getUserMedia = async () => { const c = new AudioContext(), o = c.createOscillator(), d = c.createMediaStreamDestination(); o.connect(d); o.start(); return d.stream; };
    window.AL.E.S().levels = { '2026-01-05': { r: { t: 1, l: 2, q: [['l2-room', 4]] }, x: ['l2-room'] } }; window.AL.E.save(); location.hash = 'path'; });
  await page.click('.extras a[href="#level"]');
  /* Reading starts at the last level. right: how many of the five to get right. */
  const solve = async right => {
    const picks = await page.evaluate(right => { const { E, D } = window.AL, x = D.LEVEL.TEXTS.find(x => x.t === document.querySelector('.lvask h2').innerText), el = document.querySelector('.lvtext'), said = E.bare(el ? el.innerText : window.spoken.slice(-5).join(' '));
      return [x.lvl, Object.keys(x.gaps).map((g, i) => [g, i < right ? x.gaps[g].v.findIndex(o => said.includes(E.bare(x.lines[i][0].replace(/\{\w\}/, o.ar)))) : 3])]; }, right);
    for (const [g, o] of picks[1]) { assert.ok(o >= 0, g); await page.click(`[data-lv=pick][data-g="${g}"][data-o="${o}"]`); }
    await page.click('[data-lv=next]'); return picks[0];
  };
  await page.click('[data-lv=part][data-k=r]'); assert.deepEqual([await solve(4), await solve(5), await solve(3)], [2, 3, 4]);
  assert.match(await page.innerText('.lvafter'), /Level 3/); assert.match(await page.innerText('.lvrows'), /Up 1 since 5 January/);
  await page.click('[data-lv=part][data-k=l]'); const first = await page.innerText('.lvask'); assert.doesNotMatch(first, /[ء-ي]/, 'the words are only heard');
  await page.click('[data-lv=play]'); await page.waitForSelector('[data-lv=play]:not([disabled])', { timeout: 10000 }); await solve(0); await page.click('[data-lv=quit]');
  assert.equal(await page.evaluate(() => Object.values(window.AL.E.S().levels).pop().l), undefined, 'a part that was left isn’t marked');
  await page.evaluate(() => { window.answers = [{ level: 9 }, { level: 2, why: 'Short sentences.', good: 'Clear.', fixes: [] }]; });
  await page.click('[data-lv=part][data-k=w]'); await page.fill('#lvtext', 'انا في البيت'); await page.click('[data-lv=hand]');
  await page.click('.lvafter [data-lv=mark]'); await page.waitForFunction(() => /Level 2/.test(document.querySelector('.lvafter').innerText));   /* a mark that makes no sense is refused, and can be asked for again */
  assert.doesNotMatch(await page.evaluate(() => window.asked[0]), /Units passed/, 'the marker isn’t told what to expect');
  await page.click('[data-lv=part][data-k=s]'); await page.click('[data-lv=talk]'); await page.waitForTimeout(400); await page.click('[data-lv=stop]'); await page.waitForSelector('[data-lv=hear]');
  await page.click('[data-lv=quit]'); await page.waitForSelector('[data-lv=voice]', { state: 'attached' });
  await page.reload(); await page.waitForSelector('[data-lv=voice]', { state: 'attached' });
  await page.click('details:has([data-lv=voice]) summary'); await page.click('[data-lv=voice]'); await page.waitForFunction(() => window.AL.E.audible());
  assert.deepEqual(errors(), []);
});
