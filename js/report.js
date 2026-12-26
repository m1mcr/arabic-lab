/* Arabic lab: Report a problem. Loaded before everything else, so it also hears what goes wrong while the app is opening.
   Nothing is sent anywhere: the report is copied, and the person pastes it where they want. It holds no words they typed, no names and no key
   (see clean), except their own answer to “What went wrong?”. */
(function (AL) {
const X = AL.report = {}, KEY = 'arabic-lab-problems', MAX = 12;
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
/* Folders with the person's name in them, email addresses and keys never go into a report. */
const clean = X.clean = s => String(s).replace(/(\/Users\/|\/home\/|[A-Z]:\\+Users\\+)[^\/\\\s:]+/gi, '$1…').replace(/[\w.+-]+@[\w-]+\.[\w.-]+/g, '…@…').replace(/sk-[\w-]{8,}/g, 'sk-…').replace(/(?:https?|file):\/\/[^\s)]*?\/((?:js\/)?(?:quran\/)?[\w.-]+\.(?:js|html))/g, '$1');
/* Only the page's own name and short numbers after it: a search or anything typed is left out. */
const page = () => { const [a, ...b] = location.hash.split('/'); return (a || '#path') + b.map(x => /^[\w.-]{1,12}$/.test(x) && a !== '#search' ? '/' + x : '/…').join(''); };
const read = () => { try { return JSON.parse(localStorage.getItem(KEY)) || []; } catch (e) { return []; } };
const trail = [];
let problems = read();
const note = X.note = (what, at = '') => {
  what = clean(what).slice(0, 300); if (!what || /ResizeObserver loop/.test(what)) return;
  const last = problems[problems.length - 1];
  if (last && last.what === what && last.page === page()) { last.n++; last.t = Date.now(); }
  else problems.push({ t: Date.now(), page: page(), what, at: clean(at).split('\n').map(x => x.trim()).filter(x => x && !what.includes(x)).slice(0, 5).join(' < ').slice(0, 500), n: 1 });
  problems = problems.slice(-MAX); try { localStorage.setItem(KEY, JSON.stringify(problems)); } catch (e) { }
};
let offered = false;
window.addEventListener('error', e => {
  if (e.target && e.target !== window && e.target.tagName) { if (e.target.tagName === 'SCRIPT') { note(`Couldn’t load ${e.target.getAttribute('src') || 'a script'}`); stuck(); } return; }
  if (!e.message || e.message === 'Script error.') return;
  note(e.message, e.error && e.error.stack || `${e.filename}:${e.lineno}`); stuck(); if (!/ResizeObserver loop/.test(e.message)) offer();
}, true);
window.addEventListener('unhandledrejection', e => { const r = e.reason; note(`Unfinished: ${r && (r.message || r.code) || r}`, r && r.stack || ''); });
const { error } = console; console.error = function (...a) { note(a.map(x => x && x.message || String(x)).join(' '), (a.find(x => x && x.stack) || {}).stack || ''); return error.apply(console, a); };
window.addEventListener('hashchange', () => { trail.push(page()); trail.splice(0, trail.length - 8); });

/* ---------- the report ---------- */
const ago = t => { const m = Math.round((Date.now() - t) / 60000); return m < 1 ? 'just now' : m < 60 ? `${m} min ago` : m < 2880 ? `${Math.round(m / 60)} h ago` : `${Math.round(m / 1440)} days ago`; };
const attempt = f => { try { return f(); } catch (e) { return `couldn’t tell (${clean(e.message)})`; } };
const kb = n => `${Math.round(n / 1024).toLocaleString('en')} KB`;
let info = null;
/* What the app around the page knows: its build, the system's version, and how the last update went. */
const about = async () => { if (info) return info; try { const a = window.claude && window.claude.native && await window.claude.use('app'); info = a ? await a.info() : {}; } catch (e) { info = {}; } return info || {}; };
X.text = async (said = '') => {
  const i = await about(), E = AL.E, lines = ['Arabic lab problem report', `When: ${new Date().toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short' })}`];
  const add = (l, f) => { const v = attempt(f); if (v) lines.push(`${l}: ${v}`); };
  if (said.trim()) lines.push(`What went wrong: ${said.trim()}`);
  add('App', () => `${{ mac: 'Mac app', windows: 'Windows app', android: 'Android app' }[E ? E.app() : ''] || (window.claude ? 'claude.ai' : 'browser')}${i.build ? `, build ${i.build}` : ''}${i.system ? `, ${i.system}` : ''}, features of ${AL.news ? AL.news.latest() : 'unknown'}`);
  add('Device', () => `${navigator.userAgent}; window ${innerWidth} × ${innerHeight} at ${devicePixelRatio}×; ${navigator.onLine ? 'online' : 'offline'}`);
  add('Page', () => `${page()}${AL.L && AL.L.active() ? ', in a lesson' : ''}${trail.length > 1 ? `; before that ${trail.slice(0, -1).reverse().join(', ')}` : ''}`);
  add('Look', () => { const l = E.S().settings.look || {}; return `${l.theme || 'standard'}, ${l.mode || 'follows the device'}`; });
  add('Saving', () => `${{ device: 'on this device only', folder: 'cloud folder', account: 'Claude account' }[E.sync.mode]}${E.sync.at ? `, last saved there ${ago(E.sync.at)}` : ''}${E.sync.err ? `, problem: ${E.sync.err}` : ''}${E.trouble ? `, trouble: ${E.trouble}` : ''}`);
  add('Progress', () => { const s = E.S(); return `${kb(JSON.stringify(s).length)}, ${Object.keys(s.items).length} words met, ${Object.values(s.units).filter(u => u.passed).length} units passed`; });
  add('Copies', () => { const b = AL.backups.state; return `${b.names ? b.names.length : 'not looked at yet'}${b.err ? `, problem: ${b.err}` : ''}`; });
  add('Voice', () => `${E.audio.ok() ? E.audio.name() : 'none found'}; Claude ${E.S().settings.ai === false ? 'off' : 'on'}`);
  if (i.update) lines.push(`Last update: ${clean(i.update)}`);
  add('Tried on this device', () => AL.check && AL.check.text());
  lines.push(problems.length ? `Errors kept by the app (${problems.length}):` : 'Errors kept by the app: none');
  problems.slice().reverse().forEach(p => lines.push(`- ${ago(p.t)}, ${p.page}: ${p.what}${p.n > 1 ? ` (${p.n} times)` : ''}${p.at ? `\n  at ${p.at}` : ''}`));
  return lines.map(clean).join('\n');
};
/* The clipboard can be refused, and then the old way still works in most places. */
X.copy = async text => {
  try { await navigator.clipboard.writeText(text); return true; } catch (e) { }
  const t = document.createElement('textarea'); t.value = text; t.style.cssText = 'position:fixed;opacity:0'; document.body.appendChild(t); t.select();
  let ok = false; try { ok = document.execCommand('copy'); } catch (e) { } t.remove(); return ok;
};
X.open = async () => {
  if (document.querySelector('#repsaid')) return;
  await about();
  const v = AL.modal('Report a problem', `<label for="repsaid">What went wrong? <span class="mut">You can leave this empty.</span></label><textarea id="repsaid" rows="3" placeholder="For example: I pressed Play and heard nothing"></textarea>
    <p style="margin:14px 0">Copy the report, then paste it into your Arabic Lab chat with Claude. It says which page you were on, what the app noticed and what kind of device this is. Your name, your diary and your key are left out, and nothing is sent by itself.</p>
    <div class="row"><button class="btn p" data-rep="copy">Copy the report</button></div>
    <details class="fold" style="margin-top:16px"><summary><b>See what’s in it</b></summary><pre id="reptext" class="reptext" tabindex="0"></pre></details>`);
  const show = async () => { const t = v.querySelector('#reptext'); if (t) t.textContent = await X.text(v.querySelector('#repsaid').value); };
  v.querySelector('#repsaid').addEventListener('input', show); show(); v.querySelector('#repsaid').focus();
  v.querySelector('[data-rep=copy]').addEventListener('click', async e => {
    const b = e.currentTarget, ok = await X.copy(await X.text(v.querySelector('#repsaid').value));
    if (ok) { b.textContent = 'Copied'; AL.toast('Copied. Paste it into your chat with Claude.'); }
    else { await show(); v.querySelector('details').open = true; const r = document.createRange(); r.selectNodeContents(v.querySelector('#reptext')); getSelection().removeAllRanges(); getSelection().addRange(r); AL.toast('Copying isn’t allowed here. The report is selected: copy it yourself.'); }
  });
};
X.card = () => `<div class="card"><h3>Something not working?</h3><p>One button copies what the app noticed, for you to paste into your chat with Claude.</p><button class="btn sm" data-report>Report a problem</button></div>`;
document.addEventListener('click', e => { if (e.target.closest('[data-report]')) X.open(); });
/* After an error, one quiet offer, at most once each time the app is opened. */
const offer = () => {
  if (offered || !AL.modal) return; offered = true;
  const b = document.createElement('div'); b.className = 'repoffer'; b.setAttribute('role', 'status');
  b.innerHTML = '<span>Something went wrong on this page.</span><button class="btn sm" data-report>Report it</button><button class="btn sm">Not now</button>';
  b.addEventListener('click', e => { if (e.target.closest('button')) b.remove(); }); document.body.appendChild(b); setTimeout(() => b.remove(), 15000);
};
/* The app never opened: its own pages and buttons can't be counted on, so this stands by itself. */
let waiting = false;
const stuck = () => {
  if (waiting) return; waiting = true;
  const look = () => setTimeout(() => {
    waiting = false; const m = document.querySelector('#main'); if (!m || !/^Loading your course/.test(m.textContent.trim())) return;
    m.innerHTML = `<div class="card"><h1>Arabic lab couldn’t open</h1><p>Your progress is still on this device. Try again first. If it keeps happening, copy the report and paste it into your chat with Claude.</p><div class="row"><button class="btn p" id="repagain">Try again</button><button class="btn" id="repcopy">Copy the report</button></div><pre class="reptext" id="repraw"></pre></div>`;
    m.querySelector('#repagain').onclick = () => location.reload();
    m.querySelector('#repcopy').onclick = async e => { const b = e.currentTarget, t = await X.text(); m.querySelector('#repraw').textContent = t; b.textContent = await X.copy(t) ? 'Copied' : 'Copy the text below'; };
  }, 1500);
  if (document.readyState === 'complete') look(); else window.addEventListener('load', look, { once: true });
};
})(window.AL = window.AL || {});
