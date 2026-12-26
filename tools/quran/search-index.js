/* Makes js/quran/find-*.js, the small lists the search uses to find verses without loading all 114 surahs (js/search.js reads them).
     node tools/quran/search-index.js
   Run it again after tools/quran/build.py, or after a change to E.norm or AL.practice.voiced: it opens the app in a browser and uses their spelling.
   find-ar.js: every spelling the Arabic is looked up by, and for each verse the numbers of its words, in order.
   find-<translation>.js: every word of the translation, and the verses it is in, each as the distance from the one before.
   Nothing here is shown: a verse on screen always comes from its own surah's file. tests/search.test.js compares both ways of searching. */
const fs = require('node:fs'), path = require('node:path');
const { chromium } = require('playwright');
const OUT = path.join(__dirname, '../../js/quran');
/* Whole numbers as text: one letter below 60, two below 2,760, three below 19,688. X.number in js/search.js reads them back. */
const ABC = Array.from({ length: 95 }, (_, i) => String.fromCharCode(32 + i)).filter(c => !'"\\<'.includes(c)).join('');
const num = n => n < 60 ? ABC[n] : (n -= 60) < 30 * 90 ? ABC[60 + Math.floor(n / 90)] + ABC[n % 90] : (n -= 2700, ABC[90 + Math.floor(n / 8464)] + ABC[Math.floor(n / 92) % 92] + ABC[n % 92]);

(async () => {
  const browser = await chromium.launch(), page = await browser.newPage();
  await page.goto('file://' + path.join(__dirname, '../../index.html'));
  const all = await page.evaluate(async () => {
    const { AL, AL_QURAN: Q } = window, E = AL.E; for (let s = 1; s <= 114; s++) await AL.quran.load(s);
    const today = w => E.norm(AL.practice.voiced(w)), verses = [], pairs = {}, langs = {}; Object.keys(Q.trans).forEach(t => { langs[t] = []; });
    for (let s = 1; s <= 114; s++) {
      const T = Q.text[s]; T.ar.forEach((ar, i) => { verses.push(ar.split(' ').filter(w => /[ء-يٱ]/.test(w)).map(w => { const a = E.norm(w), b = today(w); return a === b ? a : a + '/' + b; })); for (const t in langs) langs[t].push(T[t][i].replace(/\[\d+\]/g, '')); });
      if (Object.keys(T.pairs).length) pairs[s] = T.pairs;
    }
    return { verses, pairs, langs };
  });
  await browser.close(); if (all.verses.length !== 6236) throw new Error(`${all.verses.length} verses`);
  const head = what => `/* ${what} Only for finding verses, never shown. Made by tools/quran/search-index.js from the texts in this folder, whose sources and terms are in\n   QURAN-SOURCES.md. Do not edit by hand. */\n(window.AL_QURAN.find = window.AL_QURAN.find || {})`;
  const count = new Map(); all.verses.flat().forEach(w => count.set(w, (count.get(w) || 0) + 1));
  const words = [...count.keys()].sort((a, b) => count.get(b) - count.get(a) || (a < b ? -1 : 1)), at = new Map(words.map((w, i) => [w, i]));
  if (words.length > 19688) throw new Error('too many spellings for three letters');
  if (words.some(w => /[ "]/.test(w))) throw new Error('a word with a space in it');
  const write = (name, what, data) => { const f = path.join(OUT, `find-${name}.js`); fs.writeFileSync(f, `${head(what)}[${JSON.stringify(name)}]=${JSON.stringify(data)};\n`); console.log(path.basename(f), fs.statSync(f).size); };
  /* A verse ends with a line break, which no number uses. */
  write('ar', 'The spellings of the Arabic, and where each is.', { words: words.join(' '), verses: all.verses.map(v => v.map(w => num(at.get(w))).join('')).join('\n'), pairs: all.pairs });
  for (const [t, list] of Object.entries(all.langs)) {
    const where = new Map(); list.forEach((x, i) => new Set(x.toLowerCase().match(/\p{L}+/gu)).forEach(w => where.has(w) ? where.get(w).push(i) : where.set(w, [i])));
    const ws = [...where.keys()].sort();
    write(t, 'The words of a translation, and the verses each is in.', { words: ws.join(' '), verses: ws.map(w => where.get(w).map((v, i, a) => num(v - (i ? a[i - 1] : 0))).join('')).join('\n') });
  }
})();
