/* Opens the released app on an emulated phone the size of a Galaxy and uses it with real touches. Run by .github/workflows/samsung.yml. */
const { _android } = require('playwright');
const { execFileSync, spawn } = require('node:child_process');
const fs = require('node:fs');
const { visit } = require('../../tests/apps/pages');
const PKG = 'io.github.m1mcr.arabiclab';
const adb = (...a) => execFileSync('adb', a, { maxBuffer: 1 << 28 }), sh = c => adb('shell', c).toString();
const wait = ms => new Promise(r => setTimeout(r, ms));
fs.mkdirSync('shots', { recursive: true });
const shot = n => fs.writeFileSync(`shots/${n}.png`, adb('exec-out', 'screencap', '-p'));
const GROUP = process.env.GROUP, IN = { setup: 'pages', lesson: 'pages', film: 'film', audit: 'sizes', 'every page': 'sizes', ultra: 'sizes', dark: 'modes', sideways: 'modes', 'big text': 'modes', 'swipe bar': 'modes', keyboard: 'modes', sheet: 'modes' };
const part = async (name, f) => { if ((IN[name] || 'pages') !== GROUP) return; try { await f(); console.log('done', name); } catch (e) { console.log('PART FAILED', name, String(e).slice(0, 600)); try { shot('zz-failed-' + name); } catch (_) { } } };
let device, p;
const start = async () => { for (let n = 0; ; n++) try {
  sh(`am start -W -n ${PKG}/.MainActivity`); const pid = sh(`pidof ${PKG}`).trim();
  for (let i = 0; i < 30 && !device.webViews().some(v => String(v.pid()) === pid); i++) await wait(1000);
  const q = await device.webViews().find(v => String(v.pid()) === pid).page();
  await q.waitForFunction(() => window.AL && AL.render && document.querySelector('#main').innerText.length > 40); return q;
} catch (e) { if (n > 4) throw e; await wait(2000); } };
/* Where the web page starts on the screen, from Android itself. */
const top = () => { for (let i = 0; i < 6; i++) try { sh('uiautomator dump /sdcard/ui.xml'); const m = sh('cat /sdcard/ui.xml').match(/class="android.webkit.WebView"[^>]*bounds="\[(\d+),(\d+)\]\[(\d+),(\d+)\]"/); if (m) return m.slice(1).map(Number); } catch (e) { } return [0, 0, 0, 0]; };
let at;
const tap = async sel => { const b = await p.evaluate(s => { const e = [...document.querySelectorAll(s)].find(x => x.offsetHeight); if (!e) return null; const q = e.getBoundingClientRect(); if (q.top < 60 || q.bottom > innerHeight - 90) if (!e.closest('#tabs')) e.scrollIntoView({ block: 'center' }); const r = e.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2, d: devicePixelRatio }; }, sel);
  if (!b) throw new Error('nothing to tap: ' + sel); await wait(300); sh(`input tap ${Math.round(at[0] + b.x * b.d)} ${Math.round(at[1] + b.y * b.d)}`); await wait(1300); };
const go = async h => { await p.evaluate(h => { location.hash = h; scrollTo(0, 0); }, h); await wait(1500); };
/* Small targets, text cut off, and things on top of each other, as numbers to look into. */
const audit = async tag => { for (const h of ['path', 'steps', 'review', 'library', 'quranhome', 'talk', 'me', 'settings', 'surah', 'stories', 'translate', 'course']) { await go(h); const r = await p.evaluate(() => {
  const vis = e => { const r = e.getBoundingClientRect(); return r.width && r.height && getComputedStyle(e).visibility !== 'hidden'; }, name = e => (e.innerText || e.getAttribute('aria-label') || e.className || e.tagName).toString().trim().slice(0, 28);
  const cut = [...document.querySelectorAll('#main *, #tabs *')].filter(e => vis(e) && e.scrollWidth > e.clientWidth + 2 && /hidden|clip/.test(getComputedStyle(e).overflowX) && e.innerText && e.clientWidth > 12).map(name);
  const off = [...document.querySelectorAll('#main button, #main a, #main p, #main h1, #main h2, #main h3')].filter(e => { if (!vis(e)) return false; const r = e.getBoundingClientRect(); if (r.right <= innerWidth + 1 && r.left >= -1) return false; for (let q = e.parentElement; q; q = q.parentElement) if (/auto|scroll|hidden/.test(getComputedStyle(q).overflowX) && q !== document.body) return false; return true; }).map(name);
  const small = [...document.querySelectorAll('#main button, #main a.btn, #tabs a')].filter(e => { if (!vis(e)) return false; const r = e.getBoundingClientRect(); return r.height < 32 || r.width < 32; }).map(e => { const r = e.getBoundingClientRect(); return name(e) + ` ${Math.round(r.width)}x${Math.round(r.height)}`; });
  return { wide: document.documentElement.scrollWidth - innerWidth, cut: cut.slice(0, 6), off: off.slice(0, 6), small: small.length, eg: small.slice(0, 5) }; }); console.log('AUDIT', tag, h, JSON.stringify(r)); } };

(async () => {
  for (const c of ['cmd overlay enable-exclusive --category com.android.internal.systemui.navbar.threebutton', 'settings put global window_animation_scale 1']) try { sh(c); } catch (e) { console.log(c, 'no'); }
  adb('install', '-r', '/tmp/app.apk');
  console.log('phone:', sh('getprop ro.build.version.release').trim(), sh('wm size').trim(), sh('wm density').trim(), sh(`dumpsys package ${PKG} | grep -m2 version`).trim(), sh('dumpsys webviewupdate | grep -m1 -i current').trim());
  await wait(20000); [device] = await _android.devices({ omitDriverInstall: true });
  const t0 = Date.now(); p = await start(); console.log('first opening ms (software graphics)', Date.now() - t0); await wait(3500); at = top(); console.log('page at', at, await p.evaluate(() => `${innerWidth}x${innerHeight} at ${devicePixelRatio} ${navigator.userAgent}`));
  shot('01-first-opening');
  await part('setup', async () => { await tap('[data-setup=skip]'); shot('02-after-skip'); await tap('[data-a=zero]'); shot('03-home-new'); });
  await part('lesson', async () => {
    await p.evaluate(() => { const b = [...document.querySelectorAll('#main button,#main a')].find(e => e.offsetHeight && /^(start|begin)/i.test(e.innerText.trim())); if (b) b.id = 'go1'; }); await tap('#go1'); shot('04-lesson');
    for (let i = 0; i < 3; i++) { await p.evaluate(() => { const b = [...document.querySelectorAll('#layer button')].filter(e => e.offsetHeight && !e.disabled); const c = b.find(e => /continue|next|got it|start|begin/i.test(e.innerText)) || b.find(e => e.matches('.opt,.choice,[data-o]')); document.querySelectorAll('#nx').forEach(e => e.removeAttribute('id')); if (c) c.id = 'nx'; }); await tap('#nx'); shot('05-lesson-' + (i + 1)); }
  });
  if (GROUP === 'pages') { sh(`am force-stop ${PKG}`); await wait(800); p = await start(); }
  /* A learner some way in. Made up, and only on this phone. */
  await p.evaluate(() => { const { E, D } = AL; E.applyPlacement(D.UNITS.slice(0, 6).map(u => u.id)); E.award(120, 'Example'); D.UNITS[6].id && E.unitItems(D.UNITS[6].id).slice(0, 8).forEach(x => E.learn(x.id || x)); E.save(); AL.render(); }).catch(e => console.log('sample', String(e).slice(0, 300)));
  await go('path'); shot('10-home');
  for (const h of ['steps', 'review', 'library', 'quranhome', 'talk', 'me']) await part('tab ' + h, async () => { await tap(`#tabs a[data-r=${h}]`); shot('11-' + h); const where = await p.evaluate(() => location.hash); if (where !== '#' + h) throw new Error('went to ' + where); });
  for (const h of ['surah', 'stories', 'topics', 'translate', 'settings', 'appearance', 'letters', 'roots', 'phrases']) await part(h, async () => { await go(h); shot('12-' + h); });
  await part('keyboard', async () => { await go('translate'); await tap('#trin'); await wait(2500); shot('13-keyboard'); console.log('with the keyboard:', await p.evaluate(() => { const r = document.querySelector('#trin').getBoundingClientRect(); return JSON.stringify([innerHeight, r.top, r.bottom, document.activeElement.id]); })); sh('input text "Good%smorning"'); await wait(1000); shot('13-keyboard-typed'); sh('input keyevent 4'); await wait(1200); });
  await part('sheet', async () => { await go('settings'); await tap('.card [data-save=open]'); shot('14-where-to-save'); sh('input keyevent 4'); await wait(800); });
  await part('audit', () => audit('S size 360dp'));
  await part('every page', async () => console.log('EVERY PAGE problems:', JSON.stringify(await visit(p))));
  await part('film', async () => {
    await go('path'); sh('input keyevent 3'); await wait(1500); shot('20-phone-home');
    const rec = spawn('adb', ['shell', 'screenrecord --time-limit 45 --bit-rate 8000000 /sdcard/f.mp4']), ended = new Promise(r => rec.on('exit', r)); await wait(1500);
    sh(`am start -n ${PKG}/.MainActivity`); await wait(2500);
    const sw = (a, b) => sh(`input swipe 540 ${a} 540 ${b} 500`); const scroll = async () => { sw(1700, 700); await wait(900); sw(1700, 700); await wait(900); sw(700, 1800); await wait(500); sw(700, 1800); await wait(700); };
    await scroll(); for (const h of ['review', 'library', 'quranhome', 'me']) { await tap(`#tabs a[data-r=${h}]`); await wait(600); await scroll(); } await ended; await wait(1000); adb('pull', '/sdcard/f.mp4', 'shots/film.mp4');
  });
  await part('dark', async () => { sh('cmd uimode night yes'); await wait(2000); await go('path'); shot('30-dark-home'); await go('quranhome'); shot('30-dark-quran'); await go('surah'); shot('30-dark-surah'); sh('cmd uimode night no'); await wait(1500); });
  await part('sideways', async () => { await go('path'); sh('settings put system accelerometer_rotation 0; settings put system user_rotation 1'); await wait(2500); shot('31-sideways'); sh('settings put system user_rotation 0'); await wait(2000); });
  await part('big text', async () => { sh('settings put system font_scale 1.3'); await wait(2500); await go('path'); shot('32-bigger-text-home'); await go('library'); shot('32-bigger-text-library'); await go('surah'); shot('32-bigger-text-surah'); await audit('S size, text 130%'); sh('settings put system font_scale 1.0'); await wait(1500); });
  await part('ultra', async () => { sh('wm density 450'); await wait(3500); p = await start(); await wait(1500); console.log('bigger Galaxy', await p.evaluate(() => `${innerWidth}x${innerHeight} at ${devicePixelRatio}`)); for (const h of ['path', 'library', 'quranhome', 'surah']) { await go(h); shot('40-big-' + h); } await audit('Ultra size 384dp'); sh('wm density 480'); await wait(2500); });
  await part('swipe bar', async () => { sh('cmd overlay enable-exclusive --category com.android.internal.systemui.navbar.gestural'); await wait(3000); p = await start(); await go('path'); shot('41-swipe-gestures'); });
  const crash = sh('logcat -d -b crash'); console.log(crash.includes(`Process: ${PKG}`) ? 'CRASHED ' + crash.slice(0, 3000) : 'the app never crashed');
  process.exit();
})().catch(e => { console.error(e); try { shot('zz-failed'); } catch (_) { } process.exit(1); });
