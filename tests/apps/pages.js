/* What the Windows and Android checks share: open every page in the real app and look for problems. */
const HASHES = ['path', 'course', 'steps', 'review', 'teacher', 'library', 'quranhome', 'talk', 'me', 'skills', 'badges', 'settings', 'backups', 'check', 'new'];
exports.visit = async (page, shot) => {
  const errors = []; page.on('pageerror', e => errors.push(e.message));
  await page.waitForFunction(() => window.AL && AL.render && document.querySelector('#main').innerText.length > 40);
  await page.evaluate(() => { location.hash = 'library'; });
  await page.waitForSelector('.libcard');
  const cards = () => page.$$eval('.libcard', as => as.map(a => a.getAttribute('href').slice(1))), more = await cards();
  await page.evaluate(() => { location.hash = 'quranhome'; });
  await page.waitForSelector('.qnow'); more.push(...await cards());
  const problems = [];
  for (const h of [...new Set([...HASHES, ...more])]) {
    await page.evaluate(h => { location.hash = h; }, h);
    await page.waitForTimeout(350);
    const r = await page.evaluate(() => ({ text: document.querySelector('#main').innerText, wide: document.documentElement.scrollWidth - innerWidth }));
    if (r.text.trim().length < 40 || /\bundefined\b|\bNaN\b|\[object Object\]/.test(r.text)) problems.push(`${h}: wrong text`);
    if (r.wide > 1) problems.push(`${h}: ${r.wide}px too wide`);
    if (shot) await shot(h);
  }
  return [...problems, ...errors];
};
exports.check = (ok, what) => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${what}`); if (!ok) process.exitCode = 1; };
/* The real translator in the real app: fetches the models, translates both ways, and still works after they are let go. */
exports.translate = async page => {
  await page.evaluate(() => { location.hash = 'translate'; });
  await page.fill('#trin', 'Good evening. Where is the nearest pharmacy?');
  const from = Date.now(); await page.click('[data-tl=get]');
  await page.waitForSelector('.trtext, #trout [role=alert]', { timeout: 240000 });
  const says = async () => page.evaluate(() => document.querySelector('#trout').innerText); console.log(`${Math.round((Date.now() - from) / 1000)} s to download, start and translate:`, await says());
  exports.check(/صيدلية/.test(await says()), 'the translator downloads and turns English into Arabic');
  const then = Date.now(); await page.fill('#trin', 'أريد أن أتعلم اللغة العربية');
  await page.waitForFunction(() => /learn/i.test((document.querySelector('.trtext') || {}).innerText || ''), null, { timeout: 90000 }).catch(() => { });
  console.log(`${Date.now() - then} ms:`, await says()); exports.check(/learn Arabic/i.test(await says()), 'and Arabic into English');
};
