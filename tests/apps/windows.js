/* Installs the built Windows app on a real Windows machine, opens it and uses it. Run by .github/workflows/apps.yml. */
const { chromium } = require('playwright');
const { spawn, execFileSync } = require('node:child_process');
const fs = require('node:fs'), path = require('node:path'), os = require('node:os');
const { visit, check, translate } = require('./pages');

const EXE = path.join(process.env.LOCALAPPDATA, 'Programs', 'Arabic lab', 'Arabic lab.exe');
const drive = path.join(os.homedir(), 'My Drive'), saved = path.join(drive, 'Arabic lab', 'Arabic lab progress.json');
const ps = c => execFileSync('powershell', ['-NoProfile', '-Command', c]).toString().trim();
const wait = ms => new Promise(r => setTimeout(r, ms));
fs.mkdirSync('shots', { recursive: true });
const screen = name => ps(`Add-Type -AssemblyName System.Windows.Forms,System.Drawing; $b=[Windows.Forms.Screen]::PrimaryScreen.Bounds; $i=New-Object Drawing.Bitmap $b.Width,$b.Height; $g=[Drawing.Graphics]::FromImage($i); $g.CopyFromScreen(0,0,0,0,$i.Size); $i.Save('${path.resolve('shots', name + '.png')}')`);

const start = async () => {
  let why = '';
  spawn(EXE, [], { detached: true, stdio: 'ignore' }).unref();
  for (let i = 0; i < 40; i++) { try { const b = await chromium.connectOverCDP('http://127.0.0.1:9222'); const p = b.contexts()[0].pages()[0]; if (p && p.url().includes('index.html')) return { b, p }; await b.close(); } catch (e) { why = e; } await wait(1000); }
  screen('did-not-start'); console.log(String(why).slice(0, 600), await fetch('http://127.0.0.1:9222/json').then(r => r.text(), e => String(e))); throw new Error('the app did not open');
};
const stop = async ({ b }) => { await b.close().catch(() => { }); ps(`Get-Process 'Arabic lab' | % { $_.CloseMainWindow() | Out-Null }; Start-Sleep 3`); };
const items = p => p.evaluate(() => Object.keys(AL.E.S().items).sort().join());

(async () => {
  /* Lets the test look inside the page. Set as a policy, because an app run by an administrator, as here, ignores the environment. */
  ps(`$k='HKLM:\\SOFTWARE\\Policies\\Microsoft\\Edge\\WebView2\\AdditionalBrowserArguments'; New-Item $k -Force | Out-Null; Set-ItemProperty $k 'Arabic lab.exe' '--remote-debugging-port=9222 --use-fake-device-for-media-stream'`);
  execFileSync(path.resolve('windowsapp/build/Arabic-lab-Windows-Setup.exe'), ['/VERYSILENT', '/SUPPRESSMSGBOXES', '/TASKS=desktopicon']);
  check(fs.existsSync(EXE), 'the installer puts the app in place, with no administrator password');
  check(ps(`Test-Path ([Environment]::GetFolderPath('Desktop') + '\\Arabic lab.lnk')`) === 'True', 'a desktop shortcut');

  let app = await start(); let { p } = app;
  screen('window');
  check(await p.evaluate(() => claude.platform === 'windows' && claude.native), 'the page knows it is in the Windows app');
  const problems = await visit(p); console.log(problems.join('\n')); check(!problems.length, 'every page opens');
  await translate(p);
  await p.evaluate(() => { location.hash = 'settings'; }); await wait(1500); screen('settings');
  check(/Saved only on this PC/.test(await p.innerText('#main')), 'a guest’s progress stays on this PC');

  /* Google Drive keeps its files in "My Drive": stand in for it, with progress from another device already there. */
  fs.mkdirSync(path.dirname(saved), { recursive: true });
  const other = { app: 'arabic-lab', v: 1, t: 1, items: { Lb: { lvl: 3, reps: 3, lapses: 0, due: '2099-01-01', last: 3 } }, units: {}, days: {}, badges: {}, log: [], earned: 40, points: 40, filler: 'x'.repeat(50000) };
  fs.writeFileSync(saved, JSON.stringify(other));
  await p.evaluate(() => { AL.E.learn('La'); AL.E.save(); });
  await p.click('.card [data-save=open]'); await p.waitForSelector('.sheet'); console.log(await p.innerText('.sheet')); screen('where-to-save');
  await p.click('.sheet [data-save=GoogleDrive]'); await wait(4000);
  check(/Saved on this PC and in Google Drive/.test(await p.innerText('#main')), 'Google Drive can be chosen');
  check(await items(p) === 'La,Lb', 'progress from the other device is added');
  const onDrive = JSON.parse(fs.readFileSync(saved, 'utf8')); check(Object.keys(onDrive.items).sort().join() === 'La,Lb', 'and both go back to the drive');
  fs.writeFileSync(saved, ''); await p.evaluate(() => AL.E.initSync()); await p.evaluate(() => { AL.E.learn('Lc'); AL.E.save(); }); await wait(4000);
  check(fs.readFileSync(saved, 'utf8') === '', 'a copy that can’t be read is left alone');
  fs.writeFileSync(saved, JSON.stringify(onDrive));

  console.log('voices:', await p.evaluate(() => JSON.stringify(speechSynthesis.getVoices().map(v => v.name + ' ' + v.lang))));
  await p.evaluate(() => { AL.E.initTTS(); AL.E.initDictation(); });
  check(await p.evaluate(async () => { setTimeout(() => AL.E.stopTake(), 1500); try { return await AL.E.recordTake(); } catch (e) { return String(e); } }) === true, 'the microphone records, for Hear yourself');
  check(await p.evaluate(() => AL.E.canRecord()), 'speaking practice offers to record');
  /* Copies of the progress: a file on the PC and one in the drive, read back whole, and no other file can be reached. */
  const copies = await p.evaluate(async () => { const b = await claude.use('backups'); await AL.backups.before('back'); const n = (await b.list()).find(x => x.endsWith('back.json')); const text = n && await b.read(n); const bad = await b.read('../settings.json').then(() => 'read', () => 'refused'); return { n, items: text && Object.keys(JSON.parse(text).items).length, now: Object.keys(AL.E.S().items).length, bad }; });
  check(copies.items === copies.now && copies.bad === 'refused', 'a copy of the progress is kept and can be read back'); console.log(JSON.stringify(copies));
  check(fs.existsSync(require('node:path').join(require('node:path').dirname(saved), 'Backups', copies.n || '-')), 'and there is one in the drive');
  check((await p.evaluate(async () => (await claude.use('app')).info())).build === Number(process.env.TEST_BUILD || 1), 'the app knows its build number');
  /* The study reminder: Windows keeps it, and shows it at its time. */
  const inHistory = () => ps(`[Windows.UI.Notifications.ToastNotificationManager,Windows.UI.Notifications,ContentType=WindowsRuntime] | Out-Null; ([Windows.UI.Notifications.ToastNotificationManager]::History.GetHistory('ArabicLab.App') | % { $_.Content.GetXml() }) -join ' '`);
  const kept = () => ps(`[Windows.UI.Notifications.ToastNotificationManager,Windows.UI.Notifications,ContentType=WindowsRuntime] | Out-Null; ([Windows.UI.Notifications.ToastNotificationManager]::CreateToastNotifier('ArabicLab.App').GetScheduledToastNotifications() | % { $_.Content.GetXml() }) -join ' '`);
  console.log('reminders allowed:', await p.evaluate(async () => { try { return await (await claude.use('reminders')).ask(); } catch (e) { return String(e); } }));
  console.log('reminders set:', await p.evaluate(async () => { const r = await claude.use('reminders'), at = Date.now(); try { await r.set([{ at: at + 9e6, title: 'Old', body: 'Old' }]); return await r.set([{ at: at + 25000, title: 'Time for Arabic', body: '12 reviews & “more” are ready.' }, { at: at + 864e5, title: 'Tomorrow', body: 'x' }]); } catch (e) { return String(e); } }));
  let now = kept(); check(/Tomorrow/.test(now) && !/Old/.test(now), 'reminders are kept by Windows, in place of the last ones'); console.log(now.slice(0, 600));
  /* Does this machine show notifications at all? Tried with PowerShell's own, so a failure below can be told apart. */
  console.log('machine:', ps(`$ErrorActionPreference='Continue'; Get-Service 'WpnService','WpnUserService*' | % { "$($_.Name) $($_.Status)" }; $x=[Windows.Data.Xml.Dom.XmlDocument,Windows.Data.Xml.Dom,ContentType=WindowsRuntime]::new(); $x.LoadXml('<toast><visual><binding template="ToastGeneric"><text>Try</text></binding></visual></toast>'); $id='{1AC14E77-02E7-4E5D-B744-2EB1AE5198B7}\\WindowsPowerShell\\v1.0\\powershell.exe'; foreach ($a in $id,'ArabicLab.App') { try { $n=[Windows.UI.Notifications.ToastNotificationManager,Windows.UI.Notifications,ContentType=WindowsRuntime]::CreateToastNotifier($a); $n.Show([Windows.UI.Notifications.ToastNotification]::new($x)); Start-Sleep 2; "$a setting $($n.Setting) shown $([Windows.UI.Notifications.ToastNotificationManager]::History.GetHistory($a).Count)" } catch { "$a $_" } }`));
  await stop(app); await wait(25000); screen('reminder'); console.log('still set:', kept().length);
  check(/Time for Arabic/.test(inHistory()), 'a reminder comes at its time with the app closed');
  ps(`Start-Process 'arabiclab:open'`);

  app = await start(); p = app.p; await wait(3000);
  check(await items(p) === 'La,Lb,Lc', 'progress is still there after closing and opening');
  check(await p.evaluate(() => AL.E.sync.place) === 'Google Drive', 'and it still saves to the drive');
  await stop(app);

  execFileSync(path.resolve('windowsapp/build/Arabic-lab-Windows-Setup.exe'), ['/VERYSILENT', '/SUPPRESSMSGBOXES']);
  app = await start(); await wait(2000);
  check(await items(app.p) === 'La,Lb,Lc', 'installing a new version over the old one keeps progress');
  /* The page's process ends, as in a crash: the same page comes back by itself. */
  await app.p.evaluate(() => { location.hash = 'roots'; }); await wait(1500);
  (await app.p.context().newCDPSession(app.p)).send('Page.crash').catch(() => { }); await wait(6000); await app.b.close().catch(() => { });
  { const b = await chromium.connectOverCDP('http://127.0.0.1:9222'); app = { b, p: b.contexts()[0].pages()[0] }; }
  await app.p.waitForFunction(() => window.AL && AL.render && document.querySelector('#main h1'), null, { timeout: 20000 }); screen('after-a-crash');
  check(await app.p.evaluate(() => location.hash) === '#roots' && await items(app.p) === 'La,Lb,Lc', 'after a crash the same page comes back, with the progress');
  check(/The page stopped and was opened again/.test(await app.p.evaluate(() => AL.report.text())), 'and the problem report says so');
  await stop(app);

  /* An Arabic voice, added the way the app tells people to. Only when asked for, because Windows takes many minutes to fetch it. */
  if (process.env.VOICE) try {
    ps(`Add-WindowsCapability -Online -Name 'Language.Basic~~~ar-SA~0.0.1.0' | Out-Null; Add-WindowsCapability -Online -Name 'Language.TextToSpeech~~~ar-SA~0.0.1.0' | Out-Null`);
    app = await start(); await wait(3000);
    console.log('voices with Arabic added:', await app.p.evaluate(() => JSON.stringify(speechSynthesis.getVoices().map(v => v.name + ' ' + v.lang))));
    check(await app.p.evaluate(() => AL.E.audio.ok()), 'the app finds an Arabic voice added in Windows Settings');
    await stop(app);
  } catch (e) { console.log('note: the Arabic voice could not be added on this machine:', String(e.message).slice(0, 300)); }
  process.exit();
})().catch(e => { console.error(e); try { screen('failed'); } catch (_) { } process.exit(1); });
