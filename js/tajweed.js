/* Arabic lab: tajweed colours in the Qur'an reader, switched on under Display.
   Where each rule applies comes from js/quran/tajweed.js, made by tools/quran/tajweed.py from Quranpedia's published data and loaded when first needed.
   The letters are painted with the browser's highlights, so the verse stays one unbroken piece of text and exactly as published: elements around
   single letters would break the joins between them. The names are the usual ones; the English explanations are ours and unchecked. */
(function (AL) {
const E = AL.E, esc = E.esc, Q = window.AL_QURAN, X = AL.tajweed = {};
/* In the order of the key: letter in the data, name, Arabic, what the reader does. The colours are ::highlight(tj-…) in index.html. */
const RULES = X.RULES = [
  ['g', 'Ghunnah', 'غُنَّة', 'A doubled n or m, held in the nose for about two counts.'],
  ['k', 'Ikhfāʾ', 'إِخْفَاء', 'The n or m is half hidden, and becomes a nasal sound.'],
  ['d', 'Idghām', 'إِدْغَام', 'The n or m runs into the letter after it.'],
  ['b', 'Iqlāb', 'إِقْلَاب', 'The n turns into an m before b.'],
  ['q', 'Qalqalah', 'قَلْقَلَة', 'A letter with no vowel is said with a slight bounce.'],
  ['m', 'Long madd', 'مَدّ', 'The vowel is stretched for four or five counts.'],
  ['l', 'Longest madd', 'مَدّ لَازِم', 'The vowel is stretched for six counts.'],
  ['s', 'Silent', 'لَا يُلْفَظ', 'Written, but not said.'],
];
const can = X.can = !!(window.CSS && CSS.highlights && window.Highlight);
const shown = X.shown = () => { const v = E.S().settings.quranTaj; return can && (v === 'all' || RULES.some(r => r[0] === v)) ? v : 'none'; };

let file = null, failed = false;
const load = X.load = () => file = file || new Promise((ok, no) => { const el = document.createElement('script'); el.src = 'js/quran/tajweed.js'; el.onload = () => Q.tajweed ? ok() : no(); el.onerror = no; document.head.appendChild(el); }).then(() => { failed = false; }, () => { file = null; failed = true; });
/* The rules in a verse as [letter, from, to], in the characters of its text. */
const places = X.places = (s, a) => { let at = 0; return [...(Q.tajweed[s][a - 1] || '').matchAll(/([a-z])(\d+)(?:\+(\d+))?/g)].map(([, g, skip, n]) => { const from = at + +skip; at = from + +(n || 1); return [g, from, at]; }); };

const inWord = new WeakMap();   /* the rules in each word on the page, for its label */
const mark = (ayah, s, a, only, found) => {
  const list = places(s, a); let i = 0, start = 0;
  const walk = document.createTreeWalker(ayah, NodeFilter.SHOW_TEXT);
  for (let n = walk.nextNode(); n && i < list.length; start += n.length, n = walk.nextNode()) {
    for (let j = i; j < list.length && list[j][1] < start + n.length; j++) {
      const [g, from, to] = list[j]; if (to <= start) { i = j + 1; continue; }
      const w = n.parentElement.closest('.w'); if (w) inWord.set(w, (inWord.get(w) || new Set()).add(g));
      if (only === 'all' || only === g) found[g].push(new StaticRange({ startContainer: n, startOffset: Math.max(0, from - start), endContainer: n, endOffset: Math.min(n.length, to - start) }));
    }
  }
};
/* Paints the surah on the page, or clears it. off: the words are hidden to be recalled, and colour would give them away. */
X.paint = (s, off) => {
  if (!can) return; RULES.forEach(([g]) => CSS.highlights.delete('tj-' + g));
  const only = off || !s ? 'none' : shown(); if (only === 'none') return;
  if (!Q.tajweed) return failed ? null : load().then(() => document.dispatchEvent(new Event('al-tajweed')));
  const found = Object.fromEntries(RULES.map(([g]) => [g, []])), open = document.querySelector('.quran .basmala');
  /* The opening line is verse 1:1. Two surahs spell its first letter differently, so there it stays plain. */
  if (open && Q.text[1] && open.textContent === Q.text[1].ar[0]) mark(open, 1, 1, only, found);
  document.querySelectorAll('.quran .vs').forEach(v => mark(v.querySelector('.ayah'), s, +v.dataset.v, only, found));
  for (const [g, list] of Object.entries(found)) if (list.length) { const h = new Highlight(); list.forEach(r => h.add(r)); CSS.highlights.set('tj-' + g, h); }
};
/* For the label on a word: the rules in it, by name. */
X.about = w => { const has = shown() !== 'none' && w && inWord.get(w); return has ? `<small class="tjw">Tajweed: ${RULES.filter(r => has.has(r[0])).map(r => esc(r[1])).join(', ')}</small>` : ''; };

/* The switch and the key, in the reader's Display panel. */
X.panel = () => {
  const on = shown(), { seg } = AL.parts;
  return `<div class="qset"><span>Tajweed colours</span>${can ? seg('Tajweed colours', [['none', 'Off'], ['all', 'On']], on === 'none' ? 'none' : 'all', 'qtaj', 'v') : '<span class="mut">This device’s browser is too old to show them</span>'}</div>
  ${on === 'none' ? '' : failed ? '<p>The colours didn’t load. <button class="btn sm" data-a="qtajretry">Try again</button></p>' : `<div class="tjkey" role="group" aria-label="What the colours mean">${RULES.map(([g, name, ar, what]) => `<button data-a="qtaj" data-v="${on === g ? 'all' : g}" aria-pressed="${on === g}"><b class="tj-${g}">${esc(name)} <span class="ar" lang="ar">${esc(ar)}</span></b><small>${esc(what)}</small></button>`).join('')}</div>
  <p class="mut">Press a rule to see it alone. Tap a word to see which rules are in it. Learn how each one sounds from a reciter or a teacher: these short explanations were written for this app and nobody has checked them yet. A few places in the Qur’an have no colour in the data. When you stop on a word, its last letter can follow another rule.</p>`}`;
};
document.addEventListener('click', e => { if (!e.target.closest('[data-a=qtajretry]')) return; failed = false; AL.render(); });
})(window.AL = window.AL || {});
