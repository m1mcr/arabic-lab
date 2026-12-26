/* Arabic lab: "Read your own" (#own). Paste any Arabic text and point at its words. The meanings come from meaning.js, and a word it doesn't know stays blank.
   The text is kept on this device only: it isn't part of the saved progress and is never sent anywhere by this page. */
(function (AL) {
const E = AL.E, esc = E.esc, X = AL.own = {}, KEY = 'arabic-lab-own', MOST = 20000;
const read = () => { try { return localStorage.getItem(KEY) || ''; } catch (e) { return ''; } };
let text = read(), typing = !text, under = false;
const keep = t => { text = t.slice(0, MOST); try { if (text) localStorage.setItem(KEY, text); else localStorage.removeItem(KEY); } catch (e) { } };
const ARABIC = /[ء-ي]/;
/* An example made from a story that is in the course. */
const sample = () => AL.D.STORIES[0].lines.map(l => l[1]).join('\n');

/* Under a word there is only room for its first meaning. Pointing at the word shows it all. */
const short = en => { const s = en.replace(/\s*\([^)]*\)/g, '').split(/[;,]/)[0].trim() || en; return s.length > 32 ? s.slice(0, 30).trim() + '…' : s; };
const word = (w, unknown, given) => {
  if (!ARABIC.test(w)) return esc(w);
  const g = given && given(w); if (g) return `<span class="ow" data-own="${esc(short(g.en))}" data-en="${esc(g.en)}" data-tr="${esc(g.tr || '')}">${esc(w)}</span>`;
  const x = AL.meaning.word(w); if (!x) unknown.add(w.replace(/[^ء-يٱً-ْٰ]/g, ''));
  return `<span class="ow${x ? '' : ' no'}" data-own="${esc(x ? short(x.en) : '')}">${esc(w)}</span>`;
};
/* One line of a text, with whatever goes beside it (js/video.js shows transcripts with it too). unknown collects the words without a meaning.
   given(word) can answer with its own { en, tr }, which wins over the dictionary. */
X.short = short;
X.line = (l, unknown, side, given) => { const ar = ARABIC.test(l); return `<div class="oline"><p ${ar ? 'class="ar" lang="ar" dir="rtl"' : 'dir="auto"'}>${l.trim().split(/\s+/).map(w => word(w, unknown, given)).join(' ')}</p>${side !== undefined ? side : ar ? AL.parts.say(l.trim(), 'Play this line') : ''}</div>`; };
X.page = () => {
  const head = AL.parts.libHead('own', 'Paste a message, a news story or anything else in Arabic. Then point at a word, or tap it, to see what it means.') + AL.photo.tabs('own');
  if (typing) return `${head}<div class="card"><label for="owntext"><b>Your text</b></label><textarea id="owntext" dir="auto" lang="ar" maxlength="${MOST}" placeholder="Paste or type Arabic here">${esc(text)}</textarea>
    <div class="row"><button class="btn p" data-own-a="read">Read it</button>${text ? '' : '<button class="btn" data-own-a="sample">Try an example</button>'}</div><p class="mut ownnote">The text stays on this device.</p></div>`;
  if (!AL.meaning) { setTimeout(AL.render); return head; }   /* meaning.js loads last */
  const unknown = new Set(), lines = text.split(/\n+/).filter(l => l.trim());
  const html = lines.map(l => X.line(l, unknown)).join('');
  const all = text.split(/\s+/).filter(w => ARABIC.test(w)).length, no = [...html.matchAll(/class="ow no"/g)].length;
  return `${head}
  <div class="ctls ownbar"><button class="btn sm" data-own-a="edit">Change the text</button><button class="btn sm${under ? ' b' : ''}" data-own-a="under" aria-pressed="${under}">Meanings under the words</button><button class="btn sm" data-own-a="translate">Translate all of it</button><span class="mut hint">${all ? `Meanings for ${all - no} of ${all} words` : 'There is no Arabic in this text.'}</span></div>
  <div class="card owntext${under ? ' under' : ''}">${html}</div>
  ${no ? '<p class="note">A dotted line marks a word this app has no meaning for. It is left blank rather than guessed.</p>' : ''}
  <details class="card fold about"><summary><b>Where the meanings come from</b></summary><p>Words from your lessons come first. For the rest it uses a dictionary list of common words that no one has checked for this app, and says so when you point at one. Without vowel marks one spelling can be several words, so the meaning shown may not be the one meant here.</p><p>Select several words to see them side by side.${E.canAI() ? ' From there Claude can translate the whole phrase, which sends the words you selected to Claude.' : ''}</p></details>`;
};
/* From the Translate page: read this text here. */
X.open = t => { keep(t); typing = false; location.hash = 'own'; };
document.addEventListener('click', e => {
  const b = e.target.closest('[data-own-a]'); if (!b) return; const a = b.dataset.ownA;
  if (a === 'translate') return AL.load.then('translate', () => AL.translate.open(text));
  if (a === 'under') under = !under;
  else if (a === 'edit') typing = true;
  else {
    const t = a === 'sample' ? sample() : document.querySelector('#owntext').value.trim();
    if (!t) { keep(''); return AL.toast('Paste some Arabic first.'); }
    if (a === 'sample') text = t; else keep(t);
    typing = false;
  }
  AL.render(); const to = document.querySelector(typing ? '#owntext' : a === 'under' ? '[data-own-a=under]' : '[data-own-a=edit]'); if (to) to.focus({ preventScroll: true });
});
})(window.AL = window.AL || {});
