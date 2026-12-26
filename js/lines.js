/* Arabic lab: words in the lines you have read. What a word is made of, its relatives, every line you have met it in, a review question made from
   one of those lines (type gap in js/lesson.js), and reading a line aloud with something listening. Used by Stories and the mystery. */
(function (AL) {
const D = AL.D, E = AL.E, esc = E.esc, X = AL.lines = {}, S = () => E.S();
const clean = t => t.replace(/[؟،.!:«»…]/g, '').trim(), the = t => /^ال/.test(E.bare(clean(t)));

/* ---------- every line read so far ----------
   { title, ar, tr, en, tag, toks: [[text, word id or null, meaning]] }. A story counts once its questions are answered, a mystery paper once its chapter's words are worked out. */
let all = [], byId = new Map(), stamp = null;
const read = () => {
  const st = S().stories || {}, now = Object.keys(st).filter(k => st[k].read || st[k].listen).join() + '|' + AL.mystery.readKey();
  if (now === stamp) return; stamp = now; byId = new Map();
  all = D.STORIES.filter(s => st[s.id] && (st[s.id].read || st[s.id].listen)).flatMap(s => E.pieces(s).map((ps, i) => ({ title: s.t, ar: s.lines[i][1], tr: s.lines[i][2], en: s.lines[i][3], tag: s.tag, toks: ps.map(p => [p.text, AL.reads.wordId(p, s), p.en]) }))).concat(AL.mystery.readLines());
  all.forEach(l => l.toks.forEach(([t, id], i) => { if (!id) return; const a = byId.get(id) || []; if (!a.some(x => x.line === l)) a.push({ line: l, at: i }); byId.set(id, a); }));
};
/* Lines with this word, the shortest first. */
X.find = id => { read(); return (byId.get(id) || []).slice().sort((a, b) => a.line.toks.length - b.line.toks.length); };

/* ---------- the gap question ----------
   A line you know, with one word taken out and four to choose from. The wrong ones come from other lines you have read, never from this one, and have
   al- only if the right one does, so its shape alone doesn't give the answer away. Null when there aren't enough lines yet. */
X.gap = it => {
  const fits = X.find(it.id).filter(({ line, at }) => line.toks.length > 1 && line.toks.length < 12 && !/\s/.test(line.toks[at][0]) && line.toks.filter(t => t[1] === it.id).length === 1);
  for (const f of E.shuffle(fits)) { const g = gapIn(it, f); if (g) return g; }
  return null;
};
const gapIn = (it, { line, at }) => {
  const right = clean(line.toks[at][0]), here = new Set(line.toks.map(t => E.norm(t[0]))), opts = [{ id: it.id, ar: right }], got = new Set([E.norm(right)]);
  for (const [t, id, en] of E.shuffle(all.filter(l => l.tag === line.tag).flatMap(l => l.toks))) {
    const k = E.norm(t); if (opts.length > 3) break;
    if (!id || id === it.id || /\s/.test(t) || k.length < 3 || got.has(k) || here.has(k) || the(t) !== the(right) || en === line.toks[at][2]) continue;
    got.add(k); opts.push({ id, ar: clean(t) });
  }
  return opts.length < 4 ? null : { line, at, form: right, opts: E.shuffle(opts) };
};
X.hasGap = it => X.find(it.id).length > 0 && !!X.gap(it);
X.gapHtml = g => `<div class="qbig"><span class="ar esent" lang="ar">${g.line.toks.map(([t], i) => i === g.at ? '<span class="gapline" role="img" aria-label="missing word"></span>' : esc(E.vow(t, { tag: g.line.tag }))).join(' ')}</span><p class="mut">${esc(g.line.en)}</p><small class="mut">From “${esc(g.line.title)}”</small></div>`;

/* ---------- about a word ---------- */
const rootOf = id => { const it = E.ITEMS[id] || {}, w = AL.mystery.word(id); return it.root && it.root.length < 8 ? it.root : w ? w[4] : ''; };
/* Its relatives: words of the course and of the mystery with the same root, without the same word twice. */
X.family = id => {
  const root = rootOf(id), own = E.item(id), got = new Set([own ? E.norm(own.ar) : '']); if (!root) return { root, words: [] };
  const list = Object.values(E.ITEMS).filter(x => x.root === root && x.kind === 'root').map(x => [x.ar, x.en]).concat(AL.mystery.metWords().filter(w => w[4] === root && w[3] !== 'name').map(w => [w[0], w[1]]));
  return { root, words: list.filter(([ar]) => { const k = E.norm(ar); return !got.has(k) && got.add(k); }).slice(0, 6) };
};
/* skip: the line on the page now, which doesn't need repeating. */
X.about = (id, skip) => {
  if (!id) return ''; const f = X.family(id), seen = X.find(id).filter(x => x.line.ar !== skip).slice(0, 4);
  return `${AL.hooks ? AL.hooks.row(id) : ''}${f.words.length ? `<div class="wfam"><h4>Same root, <span class="ar">${esc(f.root)}</span></h4><ul>${f.words.map(([ar, en]) => `<li><span class="ar">${esc(ar)}</span> ${esc(en)}</li>`).join('')}</ul></div>` : ''}
    ${seen.length ? `<div class="wseen"><h4>Where you have read it</h4><ul>${seen.map(({ line, at }) => `<li><span class="ar" lang="ar">${line.toks.map(([t], i) => i === at ? `<mark>${esc(t)}</mark>` : esc(t)).join(' ')}</span><span class="mut">${esc(line.en)} <small>${esc(line.title)}</small></span></li>`).join('')}</ul></div>` : ''}`;
};

/* ---------- meanings under the words ---------- */
X.under = () => S().settings.under === true;
X.underBtn = () => `<button class="btn sm${X.under() ? ' b' : ''}" data-ln="under" aria-pressed="${X.under()}">Meanings under words</button>`;

/* ---------- reading a line aloud ----------
   Only where something can listen (E.canDictate). It checks the letters, not the vowels or the melody, and says so. */
let said = null, busy = null;
X.aloud = ar => !E.canDictate() ? '' : `<button class="btn sm${busy === ar ? ' b' : ''}" data-ln="aloud" data-t="${esc(ar)}">${busy === ar ? 'Listening…' : 'Read it aloud'}</button>${said && said.ar === ar ? `<span class="heardas s${said.k}" role="status">${['Not caught. Try again, a little slower.', 'Nearly. Listen once and try again.', 'Clear.'][said.k]}</span>` : ''}`;
document.addEventListener('click', async e => {
  const b = e.target.closest('[data-ln]'); if (!b) return;
  if (b.dataset.ln === 'under') { S().settings.under = !X.under(); E.save(); return AL.render(); }
  const ar = b.dataset.t; if (busy === ar) return E.stopListening();
  busy = ar; said = null; AL.render(); let t = '';
  try { t = await E.listen(() => { }); } catch (err) { AL.toast('Speech recognition isn’t available just now.'); }
  if (busy === ar) { busy = null; if (t) { const p = E.similar(t, ar); said = { ar, k: p >= .85 ? 2 : p >= .6 ? 1 : 0 }; E.skill('speaking', p >= .7); E.save(); } AL.render(); }
});
window.addEventListener('hashchange', () => { if (busy) E.stopListening(); busy = said = null; }, true);
})(window.AL = window.AL || {});
