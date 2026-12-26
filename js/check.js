/* Arabic lab: Check this device (#check, linked from Me, Settings). Some things can only be tried on a real Mac, PC or phone.
   The first list is worked out here. The second is for the person to try, and their answers go into the report (js/report.js).
   Answers belong to the device, so they are kept on it and never synced. */
(function (AL) {
const E = AL.E, esc = E.esc, X = AL.check = {}, KEY = 'arabic-lab-check';
/* id, what to try, how, the page, and the apps it is for ('' is a browser). Never reuse an id. */
const TRY = [
  ['lookup', 'Look up a word in another app', 'Open Notes or Safari, select an Arabic word and press ⇧⌘E. A small window with its meaning should appear.', '', ['mac']],
  ['closed', 'Look up with the window closed', 'Close the Arabic lab window with the red button, then try ⇧⌘E again.', '', ['mac']],
  ['update', 'Update in one click', 'When a new version is offered, choose Update and restart. Arabic lab should close and open again by itself, with your progress there.', '', ['mac']],
  ['voice', 'Hear a word and a sentence', 'Open any story and press play on a word, then on a line.', '#stories', ['mac', 'windows', 'android', '']],
  ['speak', 'Say something', 'Start a 60-second answer and speak. Your words should appear as you talk.', '#talk', ['mac', 'android']],
  ['call', 'Phone call with Claude', 'Start a call and answer once. Claude should reply, and the corrections come at the end.', '#talk', ['mac', 'windows', 'android', '']],
  ['shadow', 'Shadowing with headphones', 'Speak along with one line, then play both voices together.', '#shadow', ['mac', 'windows', 'android']],
  ['level', 'Keep a recording', 'Open the monthly level check, start Speaking and answer the first question. Then press Hear it.', '#level', ['mac', 'windows', 'android', '']],
  ['photo', 'Read a photo', 'Photograph or choose a sign or menu in Arabic, then point at a word.', '#photo', ['mac', 'windows', 'android', '']],
  ['tajweed', 'Tajweed colours', 'Open a surah, choose Display, and turn the colours on. The letters should stay joined.', '#quran', ['mac', 'windows', 'android', '']],
  ['go', 'Listen with the screen off', 'Start Listen on the go, lock the phone and wait for three words. Then use the pause button on your headphones.', '#listen', ['android']],
  ['remind', 'The study reminder', 'Set your study time a few minutes from now and close the app. A notification should appear.', '#settings', ['mac', 'windows', 'android']],
  ['share', 'Progress on two devices', 'Choose the same cloud folder on both, learn a word on one, then open the other.', '#settings', ['mac', 'windows', 'android']],
];
const here = () => TRY.filter(t => t[4].includes(E.app()));
const saved = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } };
let auto = null;
/* [what, true or false or null for “not here”, detail] */
const run = async () => {
  const out = [], put = (what, ok, why = '') => out.push([what, ok, why]);
  try { localStorage.setItem(KEY + '-t', '1'); put('Progress can be saved on this device', localStorage.getItem(KEY + '-t') === '1' && E.trouble !== 'full'); localStorage.removeItem(KEY + '-t'); } catch (e) { put('Progress can be saved on this device', false); }
  await AL.backups.daily(); put('Daily copies are kept', !AL.backups.state.err, AL.backups.state.err ? 'Save a copy as a file instead.' : '');
  if (E.sync.mode === 'device') put('Progress reaches your other devices', null, 'Saved only here. Choose a cloud folder in Settings to share it.');
  else { await E.flush(); put('Progress reaches your other devices', !E.sync.err, E.sync.err); }
  await E.initTTS(); put('There is an Arabic voice', !!E.audio.ok(), E.audio.ok() ? E.audio.name() : 'Settings shows how to add one.');
  const d = window.claude && window.claude.use ? await window.claude.use('dictation').catch(() => null) : null;
  put('Arabic speech can be heard and checked', d ? true : null, d ? '' : 'Not on this device, so you record and compare instead.');
  await E.initAI(); put('Claude can answer', E.ask && await E.initAI() ? true : null, await E.initAI() ? '' : 'Talk and the diary’s corrections need it.');
  return out;
};
/* One line for the report. */
X.text = () => { const s = saved(), a = here().filter(t => s[t[0]]).map(t => `${t[1]}: ${s[t[0]].ok ? 'works' : 'doesn’t work'}`), b = (auto || []).filter(x => x[1] === false).map(x => `${x[0]}: no`); return [...b, ...a].join('; '); };
const mark = ok => `<span class="pill${ok ? ' s' : ''}">${ok ? 'Works' : ok === false ? 'Not working' : 'Not here'}</span>`;
X.page = () => {
  const s = saved(), list = here(), left = list.filter(t => !s[t[0]]).length;
  if (!auto) { auto = []; run().then(r => { auto = r; }, e => { AL.report.note(`Check this device: ${e.message}`, e.stack); auto = [['The check itself', false, 'It stopped early.']]; }).then(() => { if (location.hash === '#check') AL.render(); }); }
  return `${AL.parts.pageHead('<a class="crumb" href="#settings">Settings</a>', null, 'check', 'Check this device', 'A few things can only be tried on your own device. Try what you like, mark how it went, then copy the results for Claude.')}
  <div class="sec"><h2>Checked for you</h2><div class="card">${auto.length ? `<ul class="wlist">${auto.map(([w, ok, why]) => `<li class="wr"><div class="w-en"><b>${esc(w)}</b>${why ? `<small>${esc(why)}</small>` : ''}</div>${mark(ok)}</li>`).join('')}</ul>` : '<p style="margin:0">Checking…</p>'}</div></div>
  <div class="sec"><h2>For you to try</h2><div class="card"><ul class="wlist">${list.map(([id, t, how, to]) => { const v = s[id]; return `<li class="wr chk"><div class="w-en"><b>${esc(t)}</b><small>${esc(how)}${to ? ` <a href="${to}">Open it</a>` : ''}</small></div><div class="row" role="group" aria-label="${esc(t)}"><button class="btn sm${v && v.ok ? ' p' : ''}" data-chk="${id}" data-ok="1" aria-pressed="${!!(v && v.ok)}">Works</button><button class="btn sm${v && !v.ok ? ' b' : ''}" data-chk="${id}" data-ok="0" aria-pressed="${!!(v && !v.ok)}">Doesn’t</button></div></li>`; }).join('')}</ul></div>
  <div class="card row" style="justify-content:space-between;gap:16px;flex-wrap:wrap"><p style="margin:0">${left === list.length ? 'Nothing tried yet.' : left ? `${list.length - left} of ${list.length} tried.` : 'All tried.'}</p><button class="btn p" data-report>Copy the results</button></div></div>`;
};
X.card = () => `<div class="card"><h3>Check this device</h3><p>See what works on this device, and try the few things only you can test.</p><a class="btn sm" href="#check">Start the check</a></div>`;
document.addEventListener('click', e => {
  const b = e.target.closest('[data-chk]'); if (!b) return;
  const s = saved(), ok = b.dataset.ok === '1', was = s[b.dataset.chk]; if (was && was.ok === ok) delete s[b.dataset.chk]; else s[b.dataset.chk] = { ok, t: Date.now() };
  try { localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) { } const y = window.scrollY; AL.render(); window.scrollTo(0, y);
  const f = document.querySelector(`[data-chk="${b.dataset.chk}"][data-ok="${b.dataset.ok}"]`); if (f) f.focus({ preventScroll: true });
});
})(window.AL = window.AL || {});
