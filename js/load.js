/* Arabic lab: big files that the app can open without. index.html loads what every page needs; the rest comes in here, when a page asks for it,
   when the pointer or a finger is on a link to it, or once the app is open and has nothing else to do.
   - js/review.js, the teacher review sheet: Teacher review and the tutor call on Talk.
   - js/freq-rest.js, words 2,001 to 10,000: the Top 10,000 page, search, and the meaning of a word you point at.
   Surahs have a loader of their own (AL.quran.load in js/quran.js), which ahead() uses too. */
(function (AL) {
const FILES = { review: ['js/review.js', () => !!window.AL_REVIEW], freq: ['js/freq-rest.js', () => (window.AL_FREQ || []).length > 2000] };
const going = {}, X = AL.load = {};
X.has = k => FILES[k][1]();
/* Gives true once the file is in, or false if it couldn't be read; the next call then tries again. Tells the page with an al-file event. */
X.file = k => X.has(k) ? Promise.resolve(true) : going[k] = going[k] || new Promise(done => {
  const el = document.createElement('script'); el.src = FILES[k][0];
  const end = () => { const ok = X.has(k); if (!ok) { el.remove(); delete going[k]; } done(ok); if (ok) document.dispatchEvent(new CustomEvent('al-file', { detail: k })); };
  el.onload = end; el.onerror = end; document.head.appendChild(el);
});
/* The file a page can't be drawn without. */
const NEEDS = { teacher: 'review' };
X.missing = r => NEEDS[r] && !X.has(NEEDS[r]) ? NEEDS[r] : null;

if (typeof document === 'undefined' || !document.addEventListener) return;
/* On a link to a page, fetch what it needs before the press ends. */
const saving = () => !!(navigator.connection && navigator.connection.saveData);
X.ahead = href => {
  const [r, s] = String(href || '').replace(/^#/, '').split('/');
  if (r === 'teacher' || r === 'talk') X.file('review'); else if (r === 'top' || r === 'search') X.file('freq');
  else if (r === 'surah' && +s >= 1 && +s <= 114) AL.quran.ahead(+s); else if (r === 'surahwords') AL.surahWords.fetch().catch(() => { });
};
let last = null, rest = null;
const toward = e => {
  const a = e.target.closest && e.target.closest('a[href^="#"]'), go = () => X.ahead(a.getAttribute('href'));
  if (e.type !== 'pointerover') { if (a) go(); return; }
  /* A pointer only passing over a list asks for nothing. */
  if (a === last) return; last = a; clearTimeout(rest); if (a && e.pointerType === 'mouse' && !saving()) rest = setTimeout(go, 80);
};
for (const t of ['pointerover', 'pointerdown', 'focusin']) document.addEventListener(t, toward, { passive: true });
/* fn, once the page is drawn and nothing is waiting to be. Safari has no requestIdleCallback. */
X.idle = fn => setTimeout(() => window.requestIdleCallback ? requestIdleCallback(fn, { timeout: 4000 }) : fn(), 600);
if (!saving()) X.idle(() => X.file('freq'));
/* Finding the words of every story is the slowest part of opening Stories, so it is done beforehand, one story at a time between other things. */
const warm = i => { const st = AL.D.STORIES[i]; if (!st) return; if (!document.hidden && !AL.L.active()) { AL.E.pieces(st); i++; } setTimeout(warm, 40, i); };
X.idle(() => setTimeout(warm, 1500, 0));
/* The surah after the one being read. */
const after = () => { const s = +(location.hash.match(/^#surah\/(\d+)/) || [])[1]; if (s && s < 114 && !saving()) X.idle(() => { if (location.hash.startsWith('#surah/' + s)) AL.quran.ahead(s + 1); }); };
window.addEventListener('hashchange', after); X.idle(after);
})(window.AL = window.AL || {});
