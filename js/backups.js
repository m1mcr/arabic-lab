/* Arabic lab: automatic copies of the progress, and going back to one (#backups, linked from Me, Settings).
   One copy a day, the first time the app is used that day, and one before anything that replaces the progress. The Mac and Windows apps
   keep them as files, also in the cloud folder if there is one (claude.use('backups')). Elsewhere they are in the browser's own database.
   A copy is the progress as JSON, the same as the synced file, so any of them can also be loaded with “Load a copy from a file”. */
(function (AL) {
const E = AL.E, esc = E.esc, X = AL.backups = {};
const DAYS = 14, WEEKS = 10, EACH = 3;   /* daily copies kept, then one a week, and how many of each kind made before a change */
const WHY = { back: 'before going back to a copy', add: 'before adding from a copy', reset: 'before starting again', update: 'before an update', sync: 'before another device’s progress replaced it' };
const two = n => String(n).padStart(2, '0');

/* The date and the reason are in the name, so the list needs no index of its own:
   “Arabic lab 2026-12-26.json” and “Arabic lab 2026-12-26 at 01.34.07 back.json”. The native apps accept only names like these. */
const NAME = /^Arabic lab (\d{4}-\d\d-\d\d)(?: at (\d\d)\.(\d\d)\.(\d\d) ([a-z]+))?\.json$/;
const nameOf = (why, d = new Date()) => `Arabic lab ${E.today(d)}${why ? ` at ${two(d.getHours())}.${two(d.getMinutes())}.${two(d.getSeconds())} ${why}` : ''}.json`;
const parse = name => { const m = NAME.exec(name); return m && { name, day: m[1], time: m[2] ? `${m[2]}:${m[3]}` : '', sort: m[1] + (m[2] ? m[2] + m[3] + m[4] : ''), why: m[5] || '' }; };
const newestFirst = (a, b) => a.sort < b.sort ? 1 : -1;
/* Monday of the week a day is in. */
const week = day => { const [y, m, d] = day.split('-').map(Number), x = new Date(Date.UTC(y, m - 1, d)); x.setUTCDate(x.getUTCDate() - (x.getUTCDay() + 6) % 7); return x.toISOString().slice(0, 10); };
/* The names no longer needed. Only names we made are ever looked at. */
X.spare = names => {
  const all = names.map(parse).filter(Boolean).sort(newestFirst), daily = all.filter(x => !x.why), keep = new Set(daily.slice(0, DAYS).map(x => x.name)), weeks = {};
  for (const x of daily.slice(DAYS)) weeks[week(x.day)] = weeks[week(x.day)] || x.name;
  Object.keys(weeks).sort().reverse().slice(0, WEEKS).forEach(w => keep.add(weeks[w]));
  const n = {}; for (const x of all.filter(x => x.why)) if ((n[x.why] = (n[x.why] || 0) + 1) <= EACH) keep.add(x.name);
  return all.filter(x => !keep.has(x.name)).map(x => x.name);
};

/* ---------- where they are kept ---------- */
const inBrowser = () => {
  const open = new Promise((ok, no) => { const r = indexedDB.open('arabic-lab-backups', 1); r.onupgradeneeded = () => r.result.createObjectStore('copies'); r.onsuccess = () => ok(r.result); r.onerror = r.onblocked = () => no(r.error || new Error('blocked')); });
  const run = async (mode, f) => { const d = await open; return new Promise((ok, no) => { const t = d.transaction('copies', mode), r = f(t.objectStore('copies')); t.oncomplete = () => ok(r.result); t.onerror = t.onabort = () => no(t.error || new Error('not saved')); }); };
  return { list: () => run('readonly', s => s.getAllKeys()), read: n => run('readonly', s => s.get(n)), write: (n, text) => run('readwrite', s => s.put(text, n)), remove: n => run('readwrite', s => s.delete(n)) };
};
let box = null;
const store = () => box = box || (async () => {
  const native = window.claude && window.claude.native ? await window.claude.use('backups').catch(() => null) : null;
  return native || inBrowser();
})();

/* ---------- making them ---------- */
X.state = { names: null, err: '' };
const nothing = s => !Object.keys(s.items || {}).length && !s.earned && !Object.values(s.units || {}).some(u => u.passed);
/* One at a time, so two copies never tidy up at once. */
let queue = Promise.resolve();
const inTurn = f => { const r = queue.then(f); queue = r.catch(() => { }); return r; };
const load = async () => { X.state.names = (await (await store()).list()).filter(n => NAME.test(n)); return X.state.names; };
const put = (name, s) => {
  const text = JSON.stringify(s);   /* now, before anything changes it */
  return inTurn(async () => {
    const b = await store();
    if (await b.write(name, text) === false) throw new Error('not saved');
    for (const n of X.spare(await load())) await b.remove(n);
    await load(); X.state.err = '';
  }).catch(e => { X.state.err = String(e && e.message || e || 'not saved'); throw e; });
};
/* Before something replaces the progress. False if the copy couldn't be made. */
X.before = async (why, s = E.snapshot()) => { if (nothing(s)) return true; try { await put(nameOf(why), s); return true; } catch (e) { return false; } };
E.beforeReplace = (why, s) => { X.before(why, s); };
let done = '', going = null;
X.daily = () => {
  const day = E.today(); if (done === day || nothing(E.S())) return going || Promise.resolve();
  done = day; return going = daily();
};
const daily = async () => {
  try { if (!(await inTurn(load)).includes(nameOf())) await put(nameOf(), E.snapshot()); } catch (e) { done = ''; X.state.err = X.state.err || String(e && e.message || e); }
};
const later = window.requestIdleCallback ? f => requestIdleCallback(f, { timeout: 5000 }) : f => setTimeout(f, 1500);
later(X.daily);
/* The first time the progress is saved in pieces (js/store.js), a copy is made before the old entry goes. */
if (E.oldEntry) later(async () => { if (await X.before('update')) E.dropOld(); });
/* The app can stay open for days: the next day's copy is made at the first change of that day. */
document.addEventListener('al-save', () => { if (done !== E.today()) later(X.daily); });
/* The Mac app waits for this before it closes to update. */
X.ready = async () => { await Promise.race([Promise.all([X.before('update'), E.flush()]), new Promise(ok => setTimeout(ok, 6000))]); return true; };

/* ---------- the page ---------- */
const nice = day => { const [y, m, d] = day.split('-').map(Number); return new Date(y, m - 1, d).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', ...(y === new Date().getFullYear() ? {} : { year: 'numeric' }) }); };
const when = x => x.day === E.today() ? 'Today' : x.day === E.addDays(E.today(), -1) ? 'Yesterday' : nice(x.day);
const plural = (n, w) => `${n.toLocaleString()} ${w}${n === 1 ? '' : 's'}`;
const where = () => E.app() && E.app() !== 'android' ? `on this ${E.app() === 'mac' ? 'Mac' : 'PC'}${E.sync.mode === 'folder' ? ` and in ${esc(E.sync.place || 'your cloud folder')}` : ''}` : E.app() ? 'in the app on this device' : 'in this browser';
const latest = () => (X.state.names || []).map(parse).filter(Boolean).sort(newestFirst);
/* The card on Me, Settings. */
X.card = () => {
  if (!X.state.names && !X.state.err) inTurn(load).then(() => { if (location.hash === '#settings' && !AL.L.active()) AL.render(); }).catch(e => { X.state.err = String(e && e.message || e); });
  const a = latest(), newest = a.find(x => !x.why);
  return `<div class="card"><h3>Automatic copies</h3><p>${X.state.err ? 'Copies can’t be kept here just now. Save one as a file instead.' : newest ? `A copy is kept every day you study. The newest: ${when(newest)}.` : 'A copy is kept every day you study, so you can go back if something goes wrong. The first is made once you start.'}</p><a class="btn sm" href="#backups">See the copies</a></div>`;
};
X.page = () => {
  if (!X.state.names && !X.state.err) inTurn(load).catch(e => { X.state.err = String(e && e.message || e); }).then(() => { if (location.hash === '#backups') AL.render(); });
  const a = latest(), row = x => `<li class="wr"><div class="w-en"><b>${when(x)}${x.time ? `, ${x.time}` : ''}</b><small>${x.why ? `Made ${WHY[x.why] || 'before a change'}` : 'Daily copy'}</small></div><button class="btn sm" data-bk="look" data-n="${esc(x.name)}">Look</button></li>`;
  return `${AL.parts.pageHead('<a class="crumb" href="#settings">Settings</a>', null, 'backups', 'Copies of your progress', `One is made every day you study, and one before anything big. The last ${DAYS} days are kept, then one a week. They are ${where()}.`)}
  ${X.state.err ? `<div class="card"><p style="margin:0"><b>Copies can’t be kept here just now.</b> Save one as a file instead, and keep it somewhere safe.</p></div>` : ''}
  ${a.length ? `<div class="card"><ul class="wlist">${a.map(row).join('')}</ul></div>` : X.state.err ? '' : `<div class="card"><p style="margin:0">${X.state.names ? 'No copies yet. The first is made once you start learning.' : 'Looking for copies…'}</p></div>`}
  <div class="sec"><h2>As a file</h2><div class="card"><p>To keep a copy somewhere else, or bring one from another device.</p><div class="row"><button class="btn sm" data-bk="save">Save a copy as a file</button><button class="btn sm" data-bk="file">Load a copy from a file</button><input type="file" id="bkfile" accept=".json,application/json" hidden></div></div></div>`;
};
const figures = s => { const it = Object.values(s.items || {}); return [['Words met', it.length], ['Words learned', it.filter(r => r.lvl >= 3).length], ['Units passed', Object.values(s.units || {}).filter(u => u.passed).length], ['Days studied', new Set([...Object.keys(s.days || {}).filter(d => s.days[d] > 0), ...Object.entries(s.study || {}).filter(([, c]) => c.d).map(([d]) => d)]).size]]; };
const read = text => { let o = null; try { o = JSON.parse(text); } catch (e) { } return o && o.app === 'arabic-lab' ? o : null; };
/* What is in a copy next to what is here now, and the two ways to use it. */
const look = (o, title) => {
  const now = figures(E.S()), then = figures(o), shared = E.sync.mode !== 'device';
  AL.modal(title, `<table class="bkt"><thead><tr><td></td><th>This copy</th><th>Now</th></tr></thead><tbody>${then.map(([l, n], i) => `<tr><th>${l}</th><td>${n.toLocaleString()}</td><td>${now[i][1].toLocaleString()}</td></tr>`).join('')}</tbody></table>
    <p><b>Add what’s missing</b> keeps everything you have now and adds anything only this copy has.</p>
    <p><b>Go back to it</b> puts everything back as it was then${shared ? ', on your other devices too' : ''}. What you’ve done since is taken out, and kept as a copy here.</p>`,
    [{ l: 'Cancel' }, { l: 'Go back to it', fn: () => use(o, true) }, { l: 'Add what’s missing', c: 'p', fn: () => use(o, false) }]);
};
const use = async (o, exact) => {
  if (!await X.before(exact ? 'back' : 'add') && exact) return AL.toast('Nothing was changed, because what you have now couldn’t be copied first.');
  let n = 1; if (exact) await E.goBack(o); else { n = E.merge(o, { anyway: true }); if (n) { E.save(); await E.flush(); } }
  if (E.trouble === 'unreadable') E.trouble = '';
  E.personalize(); AL.render(); AL.toast(exact ? 'Your progress is back as it was then.' : n ? 'Added what was missing.' : 'You already have everything in that copy.');
};
X.look = look;
const saveFile = async () => {
  const data = new Blob([JSON.stringify(E.snapshot())], { type: 'application/json' }), filename = `Arabic lab copy ${E.today()}.json`;
  let d = null; try { d = window.claude && window.claude.use ? await window.claude.use('downloads') : null; } catch (e) { }
  try { if (d) await d.save({ filename, data }); else { const a = document.createElement('a'), url = URL.createObjectURL(data); a.href = url; a.download = filename; a.click(); setTimeout(() => URL.revokeObjectURL(url), 1000); } } catch (e) { AL.toast('The file wasn’t saved.'); }
};
document.addEventListener('click', async e => {
  const b = e.target.closest('[data-bk]'); if (!b) return; const k = b.dataset.bk;
  if (k === 'save') return saveFile(); if (k === 'file') return document.querySelector('#bkfile').click();
  const x = k === 'newest' ? latest().find(x => !x.why) || latest()[0] : parse(b.dataset.n); if (!x) { location.hash = 'backups'; return; }
  let o = null; try { o = read(await (await store()).read(x.name)); } catch (e) { }
  if (o) look(o, `${when(x)}${x.time ? `, ${x.time}` : ''}`); else AL.toast('That copy can’t be read. Try another one.');
});
document.addEventListener('change', async e => {
  if (e.target.id !== 'bkfile') return; const f = e.target.files[0]; e.target.value = ''; if (!f) return;
  const o = read(await f.text().catch(() => '')); if (o) look(o, f.name.replace(/\.json$/i, '')); else AL.toast('That isn’t a copy of Arabic lab progress.');
});

/* ---------- when something is wrong ----------
   On Path: progress that couldn't be read or saved, or an empty app on a device that still has copies. */
X.notice = () => {
  const say = (h, p, btn) => `<div class="card notice" role="status"><div><h3>${h}</h3><p>${p}</p></div><div class="row">${btn}</div></div>`;
  if (E.trouble === 'full') return say('Your progress isn’t being saved', 'This device has no room left for it. Save a copy as a file now, then free some space and open Arabic lab again.', '<button class="btn sm p" data-bk="save">Save a copy as a file</button><button class="btn sm" data-report>Report it</button>');
  const part = !nothing(E.S()); if (part && E.trouble !== 'unreadable') return '';
  if (!X.state.names) { if (!X.state.err) inTurn(load).then(n => { if (n.length && ['', '#path'].includes(location.hash)) AL.render(); }).catch(e => { X.state.err = String(e && e.message || e); }); return ''; }
  if (part) return !latest().length ? '' : say('Part of your progress couldn’t be read', 'The rest is safe. There are copies of it: look at the newest one and add what’s missing.', '<button class="btn sm p" data-bk="newest">Look at the newest</button><a class="btn sm" href="#backups">All the copies</a>');
  /* After starting again on purpose, the copies are only on their own page. */
  if (!latest().length || (E.S().era && E.trouble !== 'unreadable')) return '';
  return say(E.trouble === 'unreadable' ? 'Your progress couldn’t be read' : 'Your progress is missing here', 'There are copies of it. Look at the newest one to put it back.', '<button class="btn sm p" data-bk="newest">Look at the newest</button><a class="btn sm" href="#backups">All the copies</a>');
};
document.addEventListener('al-trouble', () => AL.toast('This device is full, so your progress isn’t being saved. Path shows what to do.'));
})(window.AL = window.AL || {});
