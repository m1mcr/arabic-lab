/* What the Windows and Android checks share: open every page in the real app and look for problems. */
const HASHES = ['path', 'course', 'steps', 'review', 'teacher', 'library', 'talk', 'me', 'skills', 'badges', 'settings'];
exports.visit = async (page, shot) => {
  const errors = []; page.on('pageerror', e => errors.push(e.message));
  await page.waitForFunction(() => window.AL && AL.render && document.querySelector('#main').innerText.length > 40);
  await page.evaluate(() => { location.hash = 'library'; });
  await page.waitForSelector('.libcard');
  const more = await page.$$eval('.libcard', as => as.map(a => a.getAttribute('href').slice(1)));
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
