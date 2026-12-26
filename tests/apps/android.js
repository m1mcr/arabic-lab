/* Installs the built Android app on an emulator, opens it and uses it with real taps. Run by .github/workflows/apps.yml. */
const { _android } = require('playwright');
const { execFileSync } = require('node:child_process');
const fs = require('node:fs');
const { visit, check, translate } = require('./pages');

const PKG = 'io.github.m1mcr.arabiclab';
const adb = (...a) => execFileSync('adb', a, { maxBuffer: 1 << 28 });
const sh = c => adb('shell', c).toString();
const wait = ms => new Promise(r => setTimeout(r, ms));
/* The emulator can be slow, so wait for a thing to become true rather than for a fixed time. */
const until = async (what, tries = 30) => { for (let i = 0; i < tries; i++) { try { if (await what()) return true; } catch (e) { } await wait(1000); } return false; };
fs.mkdirSync('shots', { recursive: true });
const shot = name => fs.writeFileSync(`shots/${name}.png`, adb('exec-out', 'screencap', '-p'));

/* Android's own screens (file picker, permissions): find something by its words and tap it. */
const nodes = () => { for (let i = 0; i < 5; i++) { try { sh('uiautomator dump /sdcard/ui.xml'); return [...sh('cat /sdcard/ui.xml').matchAll(/<node [^>]*>/g)].map(m => m[0]); } catch (e) { } } return []; };
const middle = n => { const [a, b, c, d] = n.match(/bounds="\[(-?\d+),(-?\d+)\]\[(-?\d+),(-?\d+)\]"/).slice(1).map(Number); return [(a + c) / 2, (b + d) / 2, a, b]; };
const seen = re => nodes().find(n => re.test((n.match(/ text="([^"]*)"/) || [])[1] || '') || re.test((n.match(/content-desc="([^"]*)"/) || [])[1] || ''));
const tapText = async re => { for (let i = 0; i < 15; i++) { const n = seen(re); if (n) { const [x, y] = middle(n); sh(`input tap ${x} ${y}`); await wait(1200); return true; } await wait(1000); } shot('no-' + String(re).replace(/\W/g, '')); return false; };

(async () => {
  adb('install', '-r', 'androidapp/build/Arabic-lab-Android.apk');
  let [device] = await _android.devices({ omitDriverInstall: true });
  /* Right after a restart the page of the old run can still be listed, so try again if it goes away. */
  const start = async there => { for (let n = 0; ; n++) try {
    if (!there) sh(`am start -W -n ${PKG}/.MainActivity`); const pid = sh(`pidof ${PKG}`).trim(); await until(() => device.webViews().some(v => String(v.pid()) === pid));
    const p = await device.webViews().find(v => String(v.pid()) === pid).page();
    await p.waitForFunction(() => window.AL && AL.render && document.querySelector('#main').innerText.length > 40); return p;
  } catch (e) { if (n > 4) throw e; await wait(2000); } };
  let p = await start(); await wait(3000);
  let top; { const w = nodes().find(n => /class="android.webkit.WebView"/.test(n)); top = middle(w).slice(2); console.log('page starts at', top); }
  /* A real finger tap on something in the page. */
  const tap = async (sel, where) => {
    const b = await p.evaluate(([sel, where]) => { const e = document.querySelector(sel); e.scrollIntoView({ block: 'center' }); const r = (() => { if (where !== 'text') return e.getBoundingClientRect(); const w = document.createTreeWalker(e, NodeFilter.SHOW_TEXT); let t = w.nextNode(); while (t && !/[\u0621-\u064a]/.test(t.data)) t = w.nextNode(); const g = document.createRange(); g.selectNodeContents(t); return g.getClientRects()[0]; })(); return { x: r.x + r.width / 2, y: r.y + r.height / 2, d: devicePixelRatio }; }, [sel, where]);
    await wait(400); const x = Math.round(top[0] + b.x * b.d), y = Math.round(top[1] + b.y * b.d); sh(`input tap ${x} ${y}`); await wait(900); return [x, y];
  };

  console.log(await p.evaluate(() => `${navigator.userAgent}\n${innerWidth}x${innerHeight} at ${devicePixelRatio}`));
  shot('1-first');
  check(await p.evaluate(() => claude.platform === 'android' && claude.native), 'the page knows it is in the Android app');
  await p.evaluate(() => { AL.E.applyPlacement(AL.D.UNITS.map(u => u.id)); AL.E.award(50, 'Check'); AL.E.save(); AL.render(); });
  check(await p.evaluate(async () => { const { E, backups } = AL, was = E.snapshot(); E.S().items.La = { lvl: 1, reps: 1, last: 1, due: '2099-01-01' }; await backups.before('add'); const n = backups.state.names; E.S().items = was.items; return !!n && n.some(x => x.endsWith('add.json')); }), 'copies of the progress are kept in the app');
  const problems = await visit(p, async h => { await wait(250); shot('page-' + h); }); console.log(problems.join('\n')); check(!problems.length, 'every page opens and none is wider than the screen');

  await translate(p); shot('1b-translate');

  /* Touch */
  await p.evaluate(() => { location.hash = 'sounds'; }); await wait(800);
  await p.evaluate(() => { [...document.querySelectorAll('#main .ar')].find(e => e.offsetHeight && !e.closest('button,a,[role=button]') && /[\u0621-\u064a]{2}/.test(e.textContent)).id = 'tapme'; });
  await tap('#tapme', 'text');
  check(await p.evaluate(() => !document.querySelector('#mean').hidden), 'tapping an Arabic word shows its meaning'); shot('2-tap-meaning');
  await p.evaluate(() => { location.hash = 'quran'; }); await wait(800);
  const [x, y] = await tap('.ayah .w, .ayah', 'text');
  sh(`input swipe ${x} ${y} ${x} ${y} 900`); await wait(1500);
  check(await p.evaluate(() => !document.querySelector('#means').hidden), 'holding a finger on Arabic selects it and shows the English'); shot('3-hold-meaning');
  await p.evaluate(() => getSelection().removeAllRanges());

  /* The Back button */
  await p.evaluate(() => { location.hash = 'path'; }); await wait(500); await p.evaluate(() => { location.hash = 'settings'; }); await wait(800);
  await p.click('.card [data-save=open]'); await p.waitForSelector('.sheet'); await wait(500); console.log(await p.innerText('.sheet')); shot('4-where-to-save');
  sh('input keyevent 4'); await wait(900); check(await p.evaluate(() => !document.querySelector('.veil') && location.hash === '#settings'), 'Back closes a box and stays on the page');
  sh('input keyevent 4'); await wait(900); check(await p.evaluate(() => location.hash) === '#path', 'Back goes to the page before');
  await p.evaluate(() => { location.hash = 'settings'; }); await wait(800); shot('5-settings');

  /* Saving to a file through Android's own picker */
  await p.evaluate(() => { AL.E.S().items = {}; AL.E.learn('La'); AL.E.save(); });
  await p.click('.card [data-save=open]'); await p.click('.sheet [data-save=new]'); await wait(2500); shot('6-picker');
  check(await tapText(/^save$/i), 'Android asks where to keep the file');
  const where = '/sdcard/Download/Arabic lab progress.json';
  const file = () => JSON.parse(sh(`cat "${where}"`));
  check(await until(() => 'La' in file().items), 'progress is saved in the file'); shot('7-saved');
  const other = file(); other.items = { Lb: { lvl: 3, reps: 3, lapses: 0, due: '2099-01-01', last: 3 } }; other.filler = 'x'.repeat(5000);
  fs.writeFileSync('/tmp/other.json', JSON.stringify(other)); adb('push', '/tmp/other.json', '/sdcard/other.json'); sh(`cat /sdcard/other.json > "${where}"`);
  sh('input keyevent 3'); await wait(1500); p = await start();
  const items = () => p.evaluate(() => ['La', 'Lb', 'Lc'].filter(k => AL.E.S().items[k]).join());
  check(await until(async () => await items() === 'La,Lb'), 'progress from another device is picked up on coming back');
  check(await until(() => ['La', 'Lb'].every(k => k in file().items)), 'and both go back to the file');
  sh(`am force-stop ${PKG}`); await wait(1000); p = await start(); await wait(3000);
  check(await items() === 'La,Lb', 'progress is still there after closing the app');
  check(await until(() => p.evaluate(() => AL.E.sync.mode === 'folder' && !AL.E.sync.err)), 'and it can still reach the file');
  sh(`truncate -s 0 "${where}"`); await p.evaluate(() => AL.E.initSync()); await p.evaluate(() => { AL.E.learn('Lc'); AL.E.save(); }); await wait(4000);
  check(sh(`cat "${where}"`) === '', 'a copy that can’t be read is left alone');
  adb('install', '-r', 'androidapp/build/Arabic-lab-Android.apk'); p = await start(); await wait(2000);
  check(await items() === 'La,Lb,Lc', 'installing a new version over the old one keeps progress');

  /* Speech */
  console.log('speech:', await p.evaluate(async () => { await AL.E.initTTS(); await AL.E.initDictation(); const v = await claude.use('tts'), d = await claude.use('dictation'); return JSON.stringify({ voice: !!v, listens: !!d }); }));
  const take = p.evaluate(async () => { setTimeout(() => AL.E.stopTake(), 9000); try { return await AL.E.recordTake(); } catch (e) { return String(e); } });
  await wait(1500); shot('8-microphone'); await tapText(/while using the app/i);
  check(await take === true, 'the microphone records, for Hear yourself');
  console.log('copying:', await p.evaluate(() => navigator.clipboard.writeText('x').then(() => 'works', e => String(e))));

  /* The study reminder, with the app closed */
  const asked = p.evaluate(async () => (await claude.use('reminders')).ask()); await wait(1500); shot('8d-reminder-permission'); await tapText(/^allow$/i);
  check(await asked === true, 'Android asks before reminders are turned on');
  await p.evaluate(async () => (await claude.use('reminders')).set([{ at: Date.now() + 15000, title: 'Time for Arabic', body: '12 reviews are ready.' }, { at: Date.now() + 864e5, title: 'Tomorrow', body: 'x' }]));
  sh('input keyevent 3'); await wait(500); sh(`am kill ${PKG}`);
  const notes = () => sh('dumpsys notification --noredact');
  check(await until(() => /Time for Arabic/.test(notes()), 90), 'a reminder comes at its time with the app closed'); sh('cmd statusbar expand-notifications'); await wait(1500); shot('8e-reminder');
  check(!/Tomorrow/.test(notes()) && sh('dumpsys alarm').includes(`${PKG}/.Reminder`), 'and the next one waits for its own time');
  await tapText(/Time for Arabic/); await wait(2500); check(sh('dumpsys activity activities').split('\n').some(l => /ResumedActivity/.test(l) && l.includes(PKG)), 'tapping it opens the app');
  sh('cmd statusbar collapse'); p = await start(); await wait(1500);

  /* Listen on the go with the screen off. The emulator may have no Arabic voice, so a line without a recording stands in for one that takes a moment. Recordings are really played: they must not count as another app taking the sound. */
  await p.evaluate(() => { AL.E.applyPlacement(AL.D.UNITS.map(u => u.id)); AL.E.S().settings.listen = { mins: 5, gap: 'short' }; location.hash = 'listen'; }); await wait(800); shot('12-listen');
  await p.evaluate(async () => { const app = await claude.use('listening'); await AL.E.loadVoices(); window.heard = []; AL.E.sayDone = async t => { heard.push([Date.now(), t, document.hidden]); const r = AL.E.recording(t); if (r) { heard.clips = (heard.clips || 0) + 1; AL.E.playClip(r.mp3); } await app.wait(1200); return true; }; });
  await p.click('[data-lgo=start]'); await wait(1500); shot('13-listening');
  /* Playwright makes a page it is attached to believe it is on screen, so let go of it while the screen is off. */
  await p.evaluate(() => { window.told = []; const f = window.__alListen; window.__alListen = w => { told.push([Date.now(), w]); f(w); }; });
  sh('input keyevent 223'); await device.close(); await wait(75000);
  const asleep = !/mWakefulness=Awake/.test(sh('dumpsys power')); [device] = await _android.devices({ omitDriverInstall: true }); p = await start(true);
  const gone = await p.evaluate(() => ({ n: heard.length, clips: heard.clips || 0, longest: Math.max(...heard.slice(1).map((x, i) => x[0] - heard[i][0])), hidden: heard.filter(x => x[2]).length, told, first: heard.slice(0, 9).map(x => x[1]) })); console.log('with the screen off:', asleep, JSON.stringify(gone));
  check(asleep && gone.hidden >= 12 && gone.longest < 10000 && !gone.told.length, 'Listen on the go keeps its pace with the screen off');
  check(/ArabicLab:listen/.test(sh('dumpsys power')) && sh('dumpsys activity services').includes(`${PKG}/.Listen`), 'and Android knows it is playing');
  const said = () => p.evaluate(() => heard.length);
  /* Real headphone buttons reach Android's media service, which passes them to whoever is playing. A key typed by `input` with the screen off doesn't: Android offers it to the window in front, and there is none. So the service is asked directly here, and `input` is used below, with the app in front. */
  const last = () => p.evaluate(() => told.length ? told[told.length - 1][1] : ''); let n0, off;
  sh('cmd media_session dispatch pause'); await wait(2500); n0 = await said(); off = await last(); await wait(8000); check(off === 'pause' && await said() === n0, 'the headphones’ pause button pauses it with the screen off'); if (off !== 'pause') console.log('told:', JSON.stringify(await p.evaluate(() => told)), sh('dumpsys media_session').slice(0, 5000));
  sh('cmd media_session dispatch play'); await wait(6000); check(await last() === 'play' && await said() > n0, 'and the play button carries on');
  sh('input keyevent 224'); await wait(500); sh('wm dismiss-keyguard'); await wait(1500);
  sh('input keyevent 127'); await wait(2500); n0 = await said(); off = await last(); await wait(5000); check(off === 'pause' && await said() === n0, 'the pause button also works with the app in front');
  sh('input keyevent 126'); await wait(5000); check(await last() === 'play' && await said() > n0, 'and so does the play button');
  sh('cmd statusbar expand-notifications'); await wait(2000); shot('14-listen-notification'); sh('cmd statusbar collapse'); await wait(1000);
  await p.evaluate(() => { window.__alListen('stop'); }); await wait(1500); shot('15-listen-end');
  check(await p.evaluate(() => !!document.querySelector('[data-lgo=save]')) && !sh('dumpsys activity services').includes(`${PKG}/.Listen`), 'stopping shows the words and ends the notification');
  await p.evaluate(() => { location.hash = 'path'; }); p = await start();

  /* A lesson, the Back button in it, dark mode and a turned phone */
  await p.evaluate(() => { location.hash = 'path'; AL.render(); }); await wait(600);
  await p.evaluate(() => { AL.E.applyPlacement(AL.D.UNITS.map(u => u.id)); location.hash = 'review'; }); await wait(600);
  await p.click('[data-a=speaking]'); await p.waitForSelector('#mic', { timeout: 5000 }).catch(() => { }); await wait(600); shot('8b-speaking');
  if (await p.$('#mic[data-a=listen]')) { await tap('#mic'); await wait(2500); shot('8c-listening'); console.log('listening says:', await p.innerText('#speak-tip')); await wait(8000); console.log('then:', await p.innerText('#speak-tip')); }
  /* Speaking practice can be left at once. A checkpoint can't be picked up again, so leaving one asks first. */
  sh('input keyevent 4'); await wait(900); check(await p.evaluate(() => !document.querySelector('#layer .run') && !document.querySelector('.veil') && location.hash === '#review'), 'Back leaves a practice and stays in the app');
  await p.evaluate(() => AL.L.start(AL.L.checkpoint('u6'))); await wait(900);
  sh('input keyevent 4'); await wait(900); check(await p.evaluate(() => !!document.querySelector('.veil') && !!document.querySelector('#layer .run')), 'Back asks before leaving a checkpoint');
  sh('input keyevent 4'); await wait(900); check(await p.evaluate(() => !document.querySelector('.veil') && !!document.querySelector('#layer .run')), 'Back again closes the question and keeps the checkpoint');
  sh('cmd uimode night yes'); await wait(2000); shot('9-dark');
  check(await p.evaluate(() => !!document.querySelector('#layer .run')), 'dark mode doesn’t restart the app in the middle of a lesson');
  const isDark = () => p.evaluate(() => getComputedStyle(document.body).backgroundColor.match(/\d+/g).slice(0, 3).every(c => +c < 80));
  check(await until(isDark, 5), 'and the page turns dark straight away');
  sh('settings put system accelerometer_rotation 0; settings put system user_rotation 1'); await wait(2500); shot('10-sideways');
  check(await p.evaluate(() => innerWidth > innerHeight), 'the page turns with the phone');
  sh(`settings put system user_rotation 0; am force-stop ${PKG}`); await wait(1000); p = await start();
  check(await until(isDark, 5), 'the app opens dark when the phone is dark'); shot('11-dark');
  const crash = sh('logcat -d -b crash'); if (crash.trim()) console.log(crash.slice(0, 6000));
  /* Only this app's crashes: the emulator's own screen reader tool (uiautomator) sometimes falls over. */
  check(!crash.includes(`Process: ${PKG}`), 'the app never crashed');
  /* The page's process ends, as when Android frees memory: the same page comes back by itself, in the same app. */
  const pid = sh(`pidof ${PKG}`).trim(); await p.evaluate(() => { location.hash = 'roots'; }); await wait(1500);
  (await p.context().newCDPSession(p)).send('Page.crash').catch(() => { }); await wait(8000); await device.close(); [device] = await _android.devices({ omitDriverInstall: true });
  p = await start(true); await wait(1500); shot('16-after-a-crash');
  check(sh(`pidof ${PKG}`).trim() === pid && await p.evaluate(() => location.hash) === '#roots', 'after a crash the same page comes back');
  check(/The page stopped and was opened again/.test(await p.evaluate(() => AL.report.text())), 'and the problem report says so');
  process.exit();
})().catch(e => { console.error(e); try { shot('failed'); fs.writeFileSync('shots/log.txt', sh('logcat -d -t 800')); } catch (_) { } process.exit(1); });
