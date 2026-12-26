/* Arabic lab: the words of one surah (#surahwords/12): those that stand out in it, those found nowhere else in the Qur'an, and the prophets it names.
   The lists are js/quran/surah-words.js, made by tools/quran/surah_words.py and loaded when the page is first opened. Learning them uses the
   flashcards and matching pairs of the Practice page (practice.js), under the set name s12. */
(function (AL) {
const E = AL.E, esc = E.esc, Q = window.AL_QURAN, X = AL.surahWords = {}, FIRST = 12;
let file = null, failed = false, all = false;
const load = () => file = file || new Promise((ok, no) => { const el = document.createElement('script'); el.src = 'js/quran/surah-words.js'; el.onload = () => Q.surahWords ? ok() : no(); el.onerror = no; document.head.appendChild(el); })
  .catch(() => { file = null; failed = true; }).then(() => { if (/^#surahwords(\/|$)/.test(location.hash)) AL.render(); });
X.fetch = load;   /* js/search.js reads the roots in it */
const at = () => { const n = +location.hash.split('/')[1]; return Q.surahs[n - 1] ? n : (E.S().quran || {}).s || 1; };
const times = n => n === 1 ? 'once' : n === 2 ? 'twice' : `${n.toLocaleString()} times`;

/* The surah's words as flashcards. They share their progress with the Qur'an words page. */
const made = {};
const cards = X.cards = s => made[s] = made[s] || (d => [...d.main, ...d.only].map(([root, ar, tr, en, n, of, a, i]) => ({ key: ar, ar, tr, en, n, of, root, eg: [s, a, i], say: AL.practice.voiced(ar), box: 'qwords' })))(Q.surahWords.surahs[s]);

/* For review: every surah's words once the file is here, and a way to fetch it when a word on the schedule is only in there. */
let every = null;
X.loaded = () => Q.surahWords ? every = every || Object.keys(Q.surahWords.surahs).flatMap(cards) : [];
X.need = () => { if (Q.surahWords || failed || !Object.keys(E.S().items).some(id => id.startsWith('quran:') && !E.item(id))) return; load().then(() => { if (!AL.L.active()) AL.render(); }); };

const row = c => { const [s, a] = c.eg, ok = AL.practice.known(c);
  return `<li class="wr"><div class="w-en"><b>${esc(c.en)}</b><small>Root <bdi class="swroot" lang="ar">${[...c.root].join(' ')}</bdi> · ${c.n === c.of ? `${times(c.n)}, only here` : `${times(c.n)} here, ${c.of.toLocaleString()} in the Qur’an`} · <a class="nowrap" href="#surah/${s}/${a}">verse ${s}:${a}</a></small></div>
    <div class="w-side"><button class="btn sm${ok ? ' have' : ''}" data-sw="know" data-k="${esc(c.key)}" aria-pressed="${ok}">${ok ? '✓ Known' : 'I know it'}</button></div><div class="w-ar"><span class="ar" lang="ar" data-en="${esc(c.en)}" data-tr="${esc(c.tr)}">${esc(c.ar)}</span><span class="tr">${esc(c.tr)}</span></div>${AL.parts.say(c.say)}</li>`; };

X.page = () => {
  const s = at(), x = Q.surahs[s - 1], near = (n, l) => Q.surahs[n - 1] ? `<a href="#surahwords/${n}">${l === 'prev' ? '‹ ' : ''}${esc(Q.surahs[n - 1].tr)}${l === 'next' ? ' ›' : ''}</a>` : '<span></span>';
  const head = `<header class="phead"><div class="ptop"><div class="qback">${/\//.test(location.hash) ? '' : '<a class="crumb" href="#quranhome">Qur’an</a>'}<a class="crumb" href="#surah/${s}">Read ${esc(x.tr)}</a></div><nav class="sub qnear" aria-label="Next to this surah">${near(s - 1, 'prev')}${near(s + 1, 'next')}</nav></div>
    <div class="qhead"><div><h1>Words of ${esc(x.tr)}</h1><p class="lead">Learn these first, and you will catch them as you read or listen.</p></div><span class="ar" lang="ar" aria-hidden="true">${esc(x.ar)}</span></div></header>
    <div class="ctls"><label class="qwpick">Surah <select id="swpick">${Q.surahs.map(y => `<option value="${y.id}"${y.id === s ? ' selected' : ''}>${y.id}. ${esc(y.tr)}</option>`).join('')}</select></label></div>`;
  if (!Q.surahWords) { if (failed) return `${head}<div class="card"><p>The words didn’t load. Check your connection and try again.</p><button class="btn b" data-sw="retry">Try again</button></div>`; load(); return `${head}<div class="card"><p class="mut">Opening the words…</p></div>`; }
  const d = Q.surahWords.surahs[s], list = cards(s), main = list.slice(0, d.main.length), only = list.slice(d.main.length), known = list.filter(AL.practice.known).length, { wlist } = AL.parts;
  const fig = (n, l) => `<div class="card"><b class="num">${n.toLocaleString()}</b><span class="mut">${l}</span></div>`;
  return `${head}
  <div class="swfigs">${fig(x.n, 'verses')}${fig(d.words, 'words')}${fig(d.roots, 'different roots')}${fig(d.alone, d.alone === 1 ? 'root found only here' : 'roots found only here')}</div>
  <div class="card peach learnbar"><div><b>Learn these words</b><span class="mut">${known} of ${list.length} known</span></div><div class="row"><button class="btn p" data-px="cards" data-k="s${s}">Flashcards</button><button class="btn" data-px="match" data-k="s${s}">Match the pairs</button></div></div>
  <div class="sec"><h2>Words that stand out</h2><p class="mut">${main.some(c => c.n === 1) ? 'The words most special to this surah come first.' : 'From roots this surah uses more than the rest of the Qur’an does. The most special to it come first.'}</p><div class="card">${wlist(main.map(row), 'sided')}</div></div>
  ${only.length ? `<div class="sec"><h2>Found only in this surah</h2><p class="mut">${only.length === 1 ? 'This root comes' : 'These roots come'} nowhere else in the Qur’an. They are in the order you meet them.</p><div class="card">${wlist((all ? only : only.slice(0, FIRST)).map(row), 'sided')}${only.length > FIRST && !all ? `<button class="btn sm swall" data-sw="all">Show all ${only.length}</button>` : ''}</div></div>` : ''}
  ${d.names.length ? `<div class="sec"><h2>Prophets named here</h2><p class="mut">How many times each is mentioned by name. Press one to read the first verse.</p><div class="chips">${d.names.map(([i, n, a]) => { const [tr, en] = Q.surahWords.prophets[i]; return `<a class="pill" href="#surah/${s}/${a}">${esc(tr)}${en ? ` (${esc(en)})` : tr === 'Muḥammad' ? ' ﷺ' : ''} · ${times(n)}</a>`; }).join('')}</div></div>` : ''}
  <details class="card fold about"><summary><b>About these lists</b></summary><p>A computer counted them from published data, and nothing was added by hand but the prophets’ names in English. Words from one root count together, so “he wrote” and “book” are one row, shown as the form this surah uses most. A root can have several meanings, so check the verse.</p>
    <p class="mut">Arabic: Tanzil Quran Text, <a href="https://tanzil.net/" target="_blank" rel="noopener">tanzil.net</a> (CC BY 3.0). Roots, meanings and transliteration: Quranic Arabic Corpus, <a href="https://corpus.quran.com/" target="_blank" rel="noopener">corpus.quran.com</a> (GNU General Public License). The idea of listing each surah’s key words comes from the Qur’an Companion by A.B. al-Mehri.</p></details>`;
};

document.addEventListener('click', e => {
  const b = e.target.closest('[data-sw]'); if (!b) return; const a = b.dataset.sw;
  if (a === 'retry') failed = false; else if (a === 'all') all = true;
  else { const c = cards(at()).find(c => c.key === b.dataset.k); E.claim(c.key, !AL.practice.known(c), 'qwords'); E.save(); }
  AL.render();
  const to = a === 'know' ? [...document.querySelectorAll('[data-sw=know]')].find(x => x.dataset.k === b.dataset.k) : a === 'all' ? document.querySelectorAll('[data-sw=know]')[cards(at()).length - Q.surahWords.surahs[at()].only.length + FIRST] : null; if (to) to.focus({ preventScroll: true });
});
document.addEventListener('change', e => { if (e.target.id === 'swpick') location.hash = `surahwords/${e.target.value}`; });
window.addEventListener('hashchange', () => { if (!AL.place.returning()) all = false; }, true);
})(window.AL = window.AL || {});
