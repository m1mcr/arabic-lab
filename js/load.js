/* Arabic lab: files that the app can open without. index.html loads what every page needs; the rest comes in here, when a page asks for it,
   when the pointer or a finger is on a link to it, or once the app is open and has nothing else to do.
   Each: the files, in the order they have to run, and how to tell that they have.
   - review: the teacher review sheet and its PDF and Excel files. Teacher review, and the tutor call on Talk.
   - freq: words 2,001 to 10,000. The Top 10,000 page, search, and the meaning of a word you point at.
   - mystery: the papers of the mysteries. Their names and words are in js/mystery-index.js, which every page has, because the words come back in reviews.
   - intros, topics, similar: what stands around the text in the Qur'an section.
   - timed, realears, translate, photo, video, handcheck, level: pages that nothing else is made from (handcheck also needs photo, for the camera).
   - ink: the Ink page. Its block on Review is in js/front.js.
   - layout: Edit layout. Laying a page out is in js/layout.js, which every page has.
   Surahs have a loader of their own (AL.quran.load in js/quran.js), which ahead() uses too. */
(function (AL) {
const D = () => AL.D || {}, Q = () => window.AL_QURAN || {};
const FILES = {
  review: [['review-files', 'review'], () => !!window.AL_REVIEW], freq: [['freq-rest'], () => (window.AL_FREQ || []).length > 2000],
  mystery: [['mystery-data', 'cases-data'], () => !!(D().MYSTERY || {}).whole],
  intros: [['quran/goals', 'intros'], () => !!AL.intros], topics: [['quran/topics'], () => !!Q().topics], similar: [['quran/similar'], () => !!Q().similar],
  timed: [['timed-data'], () => !!D().TIMED], realears: [['numbers', 'noise', 'realears'], () => !!AL.realears], translate: [['translate'], () => !!AL.translate], photo: [['photo'], () => !!AL.photo],
  level: [['level-data', 'level-run'], () => !!(AL.level && AL.level.page)], handcheck: [['handcheck'], () => !!AL.handcheck], video: [['video'], () => !!AL.video], ink: [['ink'], () => !!AL.ink], layout: [['layout-edit'], () => !!AL.layout.edit] };
const going = {}, X = AL.load = {};
X.has = k => FILES[k][1]();
const script = X.script = f => new Promise(done => { const el = document.createElement('script'); el.src = `js/${f}.js`; el.onload = () => done(true); el.onerror = () => { el.remove(); done(false); }; el.async = false; document.head.appendChild(el); });
/* Gives true once the files are in, or false if one couldn't be read; the next call then tries again. Tells the page with an al-file event. */
X.file = k => X.has(k) ? Promise.resolve(true) : going[k] = going[k] || Promise.all(FILES[k][0].map(script)).then(() => {
  const ok = X.has(k); if (!ok) delete going[k]; else document.dispatchEvent(new CustomEvent('al-file', { detail: k })); return ok;
});
/* fn once a file is in, for a button that leads to it. */
X.then = (k, fn) => X.has(k) ? fn() : X.file(k).then(ok => ok ? fn() : AL.toast('That didn’t load. Check your connection and try again.'));
/* The files a page can't be drawn without, by its address. A surah also needs what stands around its text. */
const NEEDS = { ink: ['ink'], teacher: ['review'], mystery: ['mystery'], topics: ['topics', 'intros'], similar: ['similar'], timed: ['timed'], realears: ['realears'], translate: ['translate'], photo: ['photo'], own: ['photo'], level: ['level'], handcheck: ['photo', 'handcheck'], video: ['video'] };
const needs = href => { const [r, s] = String(href || '').replace(/^#/, '').split('/'); return r === 'surah' ? s ? ['intros', 'similar'] : [] : NEEDS[r] || []; };
X.missing = href => needs(href).filter(k => !X.has(k));
X.files = list => Promise.all(list.map(X.file)).then(all => all.every(Boolean));

if (typeof document === 'undefined' || !document.addEventListener) return;
/* On a link to a page, fetch what it needs before the press ends. */
const saving = () => !!(navigator.connection && navigator.connection.saveData);
X.ahead = href => {
  const [r, s] = String(href || '').replace(/^#/, '').split('/');
  X.files(X.missing(href)); if (r === 'talk') X.file('review'); else if (r === 'top' || r === 'search') X.file('freq');
  else if (r === 'surah' && +s >= 1 && +s <= 114) AL.quran.ahead(+s); else if (r === 'surahwords') AL.surahWords.fetch().catch(() => { });
};
let last = null, rest = null;
const toward = e => {
  const a = e.target.closest && e.target.closest('a[href^="#"],[data-ms]'), go = () => a.dataset.ms ? X.file('mystery') : X.ahead(a.getAttribute('href'));
  if (e.type !== 'pointerover') { if (a) go(); return; }
  /* A pointer only passing over a list asks for nothing. */
  if (a === last) return; last = a; clearTimeout(rest); if (a && e.pointerType === 'mouse' && !saving()) rest = setTimeout(go, 80);
};
for (const t of ['pointerover', 'pointerdown', 'focusin']) document.addEventListener(t, toward, { passive: true });
/* fn, once the page is drawn and nothing is waiting to be. Safari has no requestIdleCallback. */
X.idle = fn => setTimeout(() => window.requestIdleCallback ? requestIdleCallback(fn, { timeout: 4000 }) : fn(), 600);
if (!saving()) X.idle(() => X.file('freq'));
/* Lines from papers already read can be asked in reviews (js/lines.js), so whoever has begun a mystery gets the papers too. */
X.idle(() => { const m = AL.E.S().mystery || {}; if (Object.keys(m.c || {}).length) X.file('mystery'); });
X.idle(() => AL.E.readySave());
/* Finding the words of every story is the slowest part of opening Stories, so it is done beforehand, one story at a time between other things. */
const warm = i => { const st = AL.D.STORIES[i]; if (!st) return; if (!document.hidden && !AL.L.active()) { AL.E.pieces(st); i++; } setTimeout(warm, 40, i); };
X.idle(() => setTimeout(warm, 1500, 0));
/* The surah after the one being read. */
const after = () => { const s = +(location.hash.match(/^#surah\/(\d+)/) || [])[1]; if (s && s < 114 && !saving()) X.idle(() => { if (location.hash.startsWith('#surah/' + s)) AL.quran.ahead(s + 1); }); };
window.addEventListener('hashchange', after); X.idle(after);
})(window.AL = window.AL || {});
