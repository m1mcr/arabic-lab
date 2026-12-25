/* Arabic lab: the Qur'an words page (#qwords). The 500 written words the Qur'an uses most, commonest first, and how much of its text the known ones cover.
   The list is js/quran/words.js, made by tools/quran/words.py. The cards themselves are on the Practice page (practice.js). */
(function (AL) {
const E = AL.E, esc = E.esc, X = AL.qwords = {};
const W = window.AL_QURAN.words, BAND = 50, NEXT = 10, MARKS = [[50, 'just over a quarter'], [100, 'over a third'], [300, 'about half'], [500, 'more than half']];
let band = null, fresh = false;
const cover = list => list.reduce((n, c) => n + c.n, 0) / W.total, pct = x => (x && x < .01 ? '1' : Math.floor(100 * x)) + '%';

X.page = () => {
  const all = AL.practice.quran(), known = AL.practice.known, have = all.filter(known), { libHead, seg, wlist, say, mix } = AL.parts;
  const share = cover(have), at = band === null ? Math.max(0, Math.floor(all.findIndex(c => !known(c)) / BAND)) : band, goal = MARKS.find(([n]) => n > have.length);
  const rows = all.map((c, i) => [c, i + 1]).slice(at * BAND, (at + 1) * BAND).filter(([c]) => !fresh || !known(c));
  return `${libHead('qwords', 'A small number of words make up much of the Qur’an. Learn the commonest first, and watch how much of the text you recognise.')}
  <div class="grid g2">
    <div class="card yel qshare"><p class="mut">You recognise about</p><b class="num" id="qshare">${pct(share)}</b><p>of the words in the Qur’an</p><div class="bar" role="img" aria-label="${pct(share)}"><i style="width:${100 * share}%"></i></div>
      <p class="mut">${have.length} of ${all.length} words known${goal ? `. Know the first ${goal[0]} and it is ${goal[1]}.` : '. That is the whole list.'}</p></div>
    <div class="card opt-card peach"><h3>${have.length ? 'Learn the next ones' : 'Start with the commonest'}</h3><p class="mut">${NEXT} cards at a time. Each answer shows the word in a verse. Words you miss come back first, and the figure goes up as you know more.</p>
      <div class="row foot"><button class="btn p" data-px="cards" data-k="qur">Flashcards</button><button class="btn" data-px="match" data-k="qur">Match the pairs</button></div></div></div>
  <div class="sec"><h2>The words</h2>
    <div class="ctls"><label class="qwpick">Words <select id="qwband" aria-label="Which words to show">${Array.from({ length: all.length / BAND }, (_, i) => `<option value="${i}"${i === at ? ' selected' : ''}>${i * BAND + 1} to ${(i + 1) * BAND}</option>`).join('')}</select></label>
      <button class="btn sm ${fresh ? 'b' : ''}" data-qw="fresh" aria-pressed="${fresh}">Only words I don’t know</button></div>
    <div class="card">${rows.length ? wlist(rows.map(([c, rank]) => { const ok = known(c), [s, a] = c.eg; return `<li class="wr"><span class="w-lead rank">${rank}</span><div class="w-en"><b>${esc(c.en)}</b><small>${c.n.toLocaleString()} times · <a href="#surah/${s}/${a}">see verse ${s}:${a}</a></small></div>
      <div class="w-side"><button class="btn sm${ok ? ' have' : ''}" data-qw="know" data-i="${rank - 1}" aria-pressed="${ok}">${ok ? '✓ Known' : 'I know it'}</button></div><div class="w-ar"><span class="ar" data-en="${esc(c.en)}" data-tr="${esc(c.tr)}">${esc(c.ar)}</span><span class="tr">${esc(c.tr)}</span></div>${say(c.say)}</li>`; }), 'sided') : '<p class="mut">You know every word here. Pick another group above.</p>'}</div></div>
  <details class="card fold about"><summary><b>About this list</b></summary><p>It counts all ${W.total.toLocaleString()} words of the Qur’an as they are written, so ${mix('وَلَا')} (and not) is counted apart from ${mix('لَا')} (not). Spellings that differ only in the last vowel count as one word, because that vowel changes with the word’s place in the sentence.</p><p>Recognising a word is not the same as understanding a verse. A word can mean different things in different places, and these are only its one or two commonest meanings. The reader shows the meaning in each verse.</p>
    <p class="mut">Arabic: Tanzil Quran Text, <a href="https://tanzil.net/" target="_blank" rel="noopener">tanzil.net</a> (CC BY 3.0). Meanings and transliteration: Quranic Arabic Corpus, <a href="https://corpus.quran.com/" target="_blank" rel="noopener">corpus.quran.com</a> (GNU General Public License).</p></details>`;
};

document.addEventListener('click', e => {
  const b = e.target.closest('[data-qw]'); if (!b) return;
  if (band === null) band = +document.querySelector('#qwband').value;   /* stay on this group while ticking words off */
  if (b.dataset.qw === 'fresh') fresh = !fresh;
  else { const c = AL.practice.quran()[b.dataset.i]; E.cardDone(c.key, !AL.practice.known(c), 'qwords'); E.save(); }
  AL.render();
  const to = document.querySelector(b.dataset.qw === 'fresh' ? '[data-qw=fresh]' : `[data-qw=know][data-i="${b.dataset.i}"]`); if (to) to.focus({ preventScroll: true });
});
document.addEventListener('change', e => { if (e.target.id === 'qwband') { band = +e.target.value; AL.render(); document.querySelector('#qwband').focus({ preventScroll: true }); } });
window.addEventListener('hashchange', () => { band = null; });
})(window.AL = window.AL || {});
