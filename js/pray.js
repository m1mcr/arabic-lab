/* Arabic lab: the prayer line by line, a second way through the Prayer page (#quran).
   #quran/line shows the parts of the prayer, and #quran/line/9 its ninth line. al-Fātiḥa comes from the published text (js/quran/); every other line is PRAYER in js/data.js.
   The meaning of each word in GLOSS is ours and unchecked, as the page says. How each line went is `pray` in the progress, by the line's id or its verse, as 1:3. */
(function (AL) {
const E = AL.E, D = AL.D, Q = window.AL_QURAN, esc = E.esc, P = AL.pray = {};
/* One meaning for each word of a line, in its order. */
const GLOSS = P.GLOSS = {
  'a-takbir': ['God', 'is the greatest'],
  'a-ruku': ['glory be to', 'my Lord', 'the Magnificent'],
  'a-sami': ['hears', 'God', 'the one who', 'praises Him'],
  'a-rabbana': ['our Lord', 'and to You belongs', 'the praise'],
  'a-sujud': ['glory be to', 'my Lord', 'the Most High'],
  'a-ighfir': ['my Lord', 'forgive', 'me'],
  'a-tahiyyat': ['the greetings', 'are for God', 'and the prayers', 'and the good things'],
  'a-salam-nabi': ['peace', 'be upon you', 'O', 'Prophet', 'and the mercy of', 'God', 'and His blessings'],
  'a-salam-alayna': ['peace', 'be upon us', 'and upon', 'the servants of', 'God', 'the righteous'],
  'a-shahada': ['I bear witness', 'that', 'there is no', 'god', 'except', 'God'],
  'a-shahada-2': ['and I bear witness', 'that', 'Muhammad', 'is His servant', 'and His messenger'],
  'a-salli': ['O God', 'send mercy', 'on', 'Muhammad', 'and on', 'the family of', 'Muhammad'],
  'a-kama-sallayta': ['as', 'You sent mercy', 'on', 'Abraham', 'and on', 'the family of', 'Abraham'],
  'a-innaka-hamid': ['You are indeed', 'worthy of all praise', 'full of glory'],
  'a-barik': ['O God', 'send blessing', 'on', 'Muhammad', 'and on', 'the family of', 'Muhammad'],
  'a-kama-barakta': ['as', 'You sent blessing', 'on', 'Abraham', 'and on', 'the family of', 'Abraham'],
  'a-taslim': ['peace', 'be upon you', 'and the mercy of', 'God'],
};
/* The parts of the prayer in order, each with its lines. */
const PARTS = P.PARTS = [
  ['Standing', ['a-takbir', '1:1', '1:2', '1:3', '1:4', '1:5', '1:6', '1:7']],
  ['Bowing', ['a-ruku']],
  ['Rising from the bow', ['a-sami', 'a-rabbana']],
  ['Prostrating', ['a-sujud']],
  ['Sitting between prostrations', ['a-ighfir']],
  ['The tashahhud', ['a-tahiyyat', 'a-salam-nabi', 'a-salam-alayna', 'a-shahada', 'a-shahada-2']],
  ['Blessings on the Prophet', ['a-salli', 'a-kama-sallayta', 'a-innaka-hamid', 'a-barik', 'a-kama-barakta', 'a-innaka-hamid']],
  ['Ending the prayer', ['a-taslim']],
];
const LINES = P.LINES = PARTS.flatMap(([part, ids]) => ids.map((id, i) => ({ id, part, i, of: ids.length }))), IDS = P.IDS = [...new Set(LINES.map(x => x.id))];
const did = id => (E.S().pray || {})[id], known = P.known = id => !!(did(id) || {}).k;
const verseOf = id => /^1:/.test(id) ? +id.slice(2) : 0, item = id => D.PRAYER.find(x => x.id === id);
let test = null, failed = false;

/* ---------- a line ---------- */
/* What a line needs, wherever it comes from: { ar, tr, en, words: [[Arabic, meaning]], play, src }. en is ready to show as it is. */
const lineOf = id => {
  const a = verseOf(id);
  if (!a) { const x = item(id); return { ar: x.ar, tr: x.tr, en: esc(x.en), when: x.when, words: x.ar.split(' ').map((w, i) => [w, GLOSS[id][i]]), play: AL.parts.say(x.ar, 'Hear this line') }; }
  const box = document.createElement('div'); box.innerHTML = AL.quran.example(1, a, 0); const ws = [...box.querySelectorAll('.ayah .w')];
  return { ar: Q.text[1].ar[a - 1], tr: ws.map(w => w.dataset.tr).join(' '), en: box.querySelector('p').innerHTML, when: `Al-Fātiḥa, verse ${a}`, words: ws.map(w => [w.textContent, w.dataset.en]), verse: a,
    play: `<button class="play sm" data-pray="hear" data-v="${a}" aria-label="Hear this verse recited">${AL.L.I('play')}</button>`, src: box.querySelector('small').innerHTML };
};
const ready = () => { if (Q.text[1]) return true; if (!failed) AL.quran.load(1).then(() => { failed = !Q.text[1]; if (P.on() && !AL.L.active()) AL.render(); }); return false; };
const wait = () => failed ? '<div class="card"><p>Al-Fātiḥa didn’t load. Check your connection and try again.</p><button class="btn b" data-pray="retry">Try again</button></div>' : '<div class="card"><p class="mut">Opening the prayer…</p></div>';
const words = l => `<ul class="praywords run-off" aria-label="Word by word">${l.words.map(([ar, en]) => `<li><span class="ar" lang="ar">${esc(ar)}</span><span>${esc(en)}</span></li>`).join('')}</ul>`;
const NOTE = { 'a-takbir': 'It is also said when moving between positions, except when rising from the bow.', '1:7': 'After al-Fātiḥa, a short surah or some verses follow in the first two units. <a href="#byheart">Learn one by heart</a>.' };
const card = (id, open) => { const l = lineOf(id); return `<div class="card praycard"><p class="mut praywhen">${esc(l.when)}</p><div class="prayar ${l.verse ? 'ofq' : 'ar'} run-off" lang="ar" dir="rtl">${esc(l.ar)}</div>
  ${open ? `<p class="tr">${esc(l.tr)}</p><p class="prayen">${l.en}</p>` : ''}<div class="prayplay">${l.play}</div>${open ? words(l) : ''}${l.src && open ? `<small class="mut">${l.src}</small>` : ''}</div>`; };
const crumb = t => `<div class="ptop"><a class="crumb" href="#quran/line">${t}</a></div>`;

/* ---------- pages ---------- */
const tally = P.tally = () => IDS.filter(known).length;
const about = () => `<details class="card fold about"><summary><b>Where these words come from</b></summary><p>Al-Fātiḥa is the published text and translation used across the app. The tashahhud is Ibn Masʿūd’s wording (Ṣaḥīḥ al-Bukhārī 831), and the blessings are Ṣaḥīḥ al-Bukhārī 3370. For the rest, read the hadiths on <a href="https://hadeethenc.com/en/browse/hadith/3105" target="_blank" rel="noopener">the takbīrs</a>, <a href="https://hadeethenc.com/en/browse/hadith/3727" target="_blank" rel="noopener">bowing and prostrating</a>, <a href="https://hadeethenc.com/en/browse/hadith/65104" target="_blank" rel="noopener">sitting between prostrations</a> and <a href="https://hadeethenc.com/en/browse/hadith/10945" target="_blank" rel="noopener">ending the prayer</a> at HadeethEnc.com.</p>
  <p>This is for understanding the words, not a guide to how to pray. Schools differ in some wordings, and some add words that aren’t here, such as an opening supplication. Follow what your teacher taught you.</p><p>Apart from al-Fātiḥa, the English and the word meanings were written for this app, and no scholar has checked them.</p></details>`;
const home = () => {
  const n = tally(); let at = 0;
  return `<header class="phead"><div class="ptop"><a class="crumb" href="#quran">Prayer</a></div><h1>The prayer, line by line</h1><p class="lead">Go through what you say in the prayer, in order, and learn what each word means.</p></header>
  <div class="card peach learnbar"><div><b>${n} of ${IDS.length} lines known</b><span class="mut">A line counts once you say you knew its meaning.</span></div><div class="row"><a class="btn p" href="#quran/line/1">Start</a><button class="btn" data-pray="test">Test yourself</button></div></div>
  <div class="card simcard"><ul class="simlist">${PARTS.map(([t, ids]) => { const first = at + 1, u = [...new Set(ids)], k = u.filter(known).length; at += ids.length; return `<li><a class="simrow" href="#quran/line/${first}"><b>${t}</b><small class="mut">${k === u.length ? '✓ Known' : k ? `${k} of ${u.length} known` : u.length === 1 ? '1 line' : `${u.length} lines`}</small></a></li>`; }).join('')}</ul></div>${about()}`;
};
const bar = (i, n, w) => `<div class="bar pxbar" role="img" aria-label="${w} ${i + 1} of ${n}"><i style="width:${Math.round(100 * (i + 1) / n)}%"></i></div>`;
const step = n => {
  const x = LINES[n], note = NOTE[x.id] || (x.id === 'a-innaka-hamid' && x.i > 2 ? 'The same line again, now closing the prayer for blessing.' : '');
  return `<header class="phead">${crumb('The prayer, line by line')}<h1>${x.part}</h1></header><div class="px">${bar(n, LINES.length, 'Line')}${card(x.id, true)}${note ? `<p class="mut praynote">${note}</p>` : ''}
  <div class="row pxbtns">${n ? `<a class="btn" href="#quran/line/${n}">Back</a>` : ''}${n + 1 < LINES.length ? `<a class="btn p" id="praynext" href="#quran/line/${n + 2}">Next</a>` : '<button class="btn p" data-pray="test">Test yourself</button>'}</div></div>`;
};
const quiz = () => {
  const t = test, head = `<header class="phead"><div class="ptop"><button class="crumb" data-pray="stop">The prayer, line by line</button></div><h1>What does it mean?</h1></header>`, id = t.ids[t.at];
  if (!id) return `${head}<div class="px"><div class="card pxend peach"><b class="num">${t.ids.length - t.missed.length} of ${t.ids.length}</b><p>${t.missed.length ? 'lines you knew.' : 'You knew every line.'}</p><div class="row">${t.missed.length ? '<button class="btn p" data-pray="missed">Go over the ones you missed</button>' : ''}<button class="btn${t.missed.length ? '' : ' p'}" data-pray="stop">Back to the prayer</button></div></div></div>`;
  return `${head}<div class="px">${bar(t.at, t.ids.length, 'Line')}${card(id, t.open)}<div class="row pxbtns">${t.open ? '<button class="btn" data-pray="no">Not yet</button><button class="btn p" data-pray="yes">I knew it</button>' : '<button class="btn p" data-pray="show">Show the meaning</button>'}</div></div>`;
};
/* Those not known yet, in the prayer's order, or all of them once every line is known. */
const begin = ids => { test = { ids: ids || (tally() < IDS.length ? IDS.filter(id => !known(id)) : IDS), at: 0, open: false, missed: [] }; };
const answer = ok => {
  const id = test.ids[test.at], all = E.S().pray = E.S().pray || {}, was = all[id];
  all[id] = { k: ok ? 1 : 0, t: Date.now(), f: was ? was.f : E.today() };
  /* A line already met in a lesson moves on the review schedule too. */
  if (E.S().items[id]) E.grade(id, ok, { how: 'card' }); else E.studied();
  E.save(); if (!ok) test.missed.push(id); test.at++; test.open = false;
};
P.on = () => /^#quran\/line(\/|$)/.test(location.hash);
P.page = () => { const n = +location.hash.split('/')[2]; return !ready() ? `<header class="phead"><div class="ptop"><a class="crumb" href="#quran">Prayer</a></div><h1>The prayer, line by line</h1></header>${wait()}` : test ? quiz() : LINES[n - 1] ? step(n - 1) : home(); };
/* On the Prayer page: the way in. */
P.way = () => { const n = tally(); return `<div class="card peach learnbar"><div><b>The prayer, line by line</b><span class="mut">${n ? `${n} of ${IDS.length} lines known` : 'What you say from beginning to end, and what each word means'}</span></div><a class="btn p" href="#quran/line">${n ? 'Carry on' : 'Open'}</a></div>`; };

document.addEventListener('click', e => {
  const b = e.target.closest('[data-pray]'); if (!b) return; const a = b.dataset.pray;
  if (a === 'hear') return AL.quran.one(1, +b.dataset.v);
  if (a === 'test') begin(); else if (a === 'missed') begin(test.missed); else if (a === 'stop') test = null; else if (a === 'show') test.open = true; else if (a === 'retry') failed = false; else answer(a === 'yes');
  if (a === 'stop' && location.hash !== '#quran/line') { location.hash = 'quran/line'; return; }
  AL.render(); if (a !== 'show') window.scrollTo(0, 0);
  const to = document.querySelector(test ? '.pxbtns .p,.pxend .btn' : '[data-pray=test]'); if (to) to.focus({ preventScroll: true });
});
window.addEventListener('hashchange', () => { test = null; }, true);
})(window.AL = window.AL || {});
