/* Arabic lab: lettering (#hands). Words the learner knows, written the way signs, posters and people write them, without vowel marks.
   Every style is a font under the SIL Open Font License, kept in the app (js/font-*.js) and loaded when the page opens. */
(function (AL) {
const D = AL.D, E = AL.E, esc = E.esc, X = AL.hands = {}, best = k => ((E.S().mystery || {}).h || {})[k];
const N = 8, STYLES = [
  { id: 'amiri', t: 'Naskh', where: 'Books, newspapers and this app', sample: 'كتاب جديد', look: 'The style you have been reading. Every letter sits on one line and keeps its full shape, which is why books use it.' },
  { id: 'kufi', t: 'Kufic', where: 'Logos, headlines and shop fronts', sample: 'محطة القطار', look: 'Straight lines and square corners. The bowls of letters like ن and ي turn flat, and ك loses its curl.' },
  { id: 'ruqaa', t: 'Ruqʿah', where: 'Everyday handwriting', sample: 'شكرا يا صديقي', look: 'Quick and slanting. Words step down towards the left, the teeth of س and ش can melt into a line, and two dots can become a dash.' },
  { id: 'nastaliq', t: 'Nastaʿlīq', where: 'Poetry, and nearly everything in Urdu and Persian', sample: 'بيت قديم', look: 'Letters hang from the top right and fall to the left. Read down the slope of each word before you move on.' },
  { id: 'rakkas', t: 'Poster', where: 'Film posters, sweets and cafés', sample: 'قهوة وشاي', look: 'Thick, playful strokes drawn to fill a space. Dots are large, so use them to tell ب, ت and ث apart.' },
  { id: 'playpen', t: 'Marker pen', where: 'Notes, school walls and price tags', sample: 'خبز وجبن', look: 'Naskh drawn with a felt pen. Lines wobble and joins are loose, but nothing is left out.' },
];
let run = null;
const known = () => {
  const ok = x => ['word', 'root'].includes(x.kind) && x.tag === 'fusha' && x.ar.trim().split(/\s+/).length === 1 && E.letters(x.ar).length > 2, got = new Set();
  return E.knownWords().filter(ok).filter(x => { const k = E.norm(x.ar); return !got.has(k) && got.add(k); }).map(x => [E.bare(x.ar), x.en, x.tr]);
};
/* With fewer than a round's worth of known words, borrowed ones, which can be read from their letters. */
const pool = () => { const k = known(); return k.length >= N + 4 ? k : D.LABELS.flatMap(s => s.words.map(([ar, en]) => [E.bare(ar), en, ''])); };
const start = id => {
  const all = E.shuffle(pool()), qs = all.slice(0, N).map(w => { const opts = [w[1]]; for (const x of E.shuffle(all)) if (opts.length < 4 && !opts.includes(x[1])) opts.push(x[1]); return { w, opts: E.shuffle(opts), pick: null }; });
  run = { id, qs, at: 0, right: 0 };
};
const home = () => {
  STYLES.forEach(s => AL.look.loadFont(s.id));
  return `${AL.parts.libHead('hands', 'Signs, posters and people don’t write like a textbook. These are the same letters in six styles you will meet outside, and the words are ones you know.')}
  <div class="grid g2 handgrid run-off">${STYLES.map(s => `<div class="card opt-card"><div class="handsample h-${s.id}" lang="ar" dir="rtl">${s.sample}</div><h3>${s.t}</h3><p class="mut">${s.where}</p><p>${AL.parts.mix(s.look)}</p><div class="row foot"><button class="btn" data-hd="open" data-v="${s.id}">Read ${N} words</button>${best(s.id) === undefined ? '' : `<span class="mut">Best: ${best(s.id)} of ${N}</span>`}</div></div>`).join('')}</div>
  <details class="card fold about"><summary><b>About these styles</b></summary><p>Each is one typeface in that style, and people’s own handwriting varies far more. Thuluth, the tall style on mosque walls, is left out because no freely licensed typeface of it was found.</p><p class="mut">Amiri, Noto Kufi Arabic, Aref Ruqaa, Noto Nastaliq Urdu, Rakkas and Playpen Sans Arabic, all under the SIL Open Font License 1.1.</p></details>`;
};
X.page = () => {
  if (!run) return home();
  const s = STYLES.find(x => x.id === run.id), q = run.qs[run.at], head = `<header class="phead"><div class="ptop"><button class="crumb" data-hd="stop">Lettering</button></div><h1>${s.t}</h1></header>`;
  if (!q) return `${head}<div class="px"><div class="card pxend peach"><b class="num">${run.right} of ${N}</b><p>read right in ${s.t}.</p><div class="row"><button class="btn p" data-hd="open" data-v="${s.id}">${N} more</button><button class="btn" data-hd="stop">Another style</button></div></div></div>`;
  const done = q.pick !== null, ok = q.pick === q.w[1];
  return `${head}<div class="px run-off"><div class="bar pxbar" role="img" aria-label="Word ${run.at + 1} of ${N}"><i style="width:${Math.round(100 * run.at / N)}%"></i></div>
    <div class="card handword"><p class="mut">What does this say?</p><div class="handsample big h-${s.id}" lang="ar" dir="rtl">${esc(q.w[0])}</div></div>
    <div class="opts">${q.opts.map(o => `<button class="opt${done && o === q.w[1] ? ' right' : done && o === q.pick ? ' wrong' : ''}" data-hd="pick" data-v="${esc(o)}" ${done ? 'disabled' : ''}>${esc(o)}</button>`).join('')}</div>
    ${done ? `<div class="card ${ok ? 'sage' : 'yel'} handwhy" role="status"><div><b>${ok ? 'Right.' : 'Not this time.'}</b> In plain print it is <span class="ar">${esc(q.w[0])}</span>${q.w[2] ? ` <span class="tr">${esc(q.w[2])}</span>` : ''}.</div>${AL.parts.say(q.w[0])}</div><div class="row pxbtns"><button class="btn p" data-hd="next">${run.at + 1 < N ? 'Next' : 'Finish'}</button></div>` : ''}</div>`;
};
document.addEventListener('click', e => {
  const b = e.target.closest('[data-hd]'); if (!b || b.disabled) return; const a = b.dataset.hd;
  if (a === 'open') { start(b.dataset.v); AL.look.loadFont(b.dataset.v); window.scrollTo(0, 0); }
  else if (a === 'stop') run = null;
  /* Not reading a word in a new style says little about knowing the word, so it doesn't touch the word's reviews. */
  else if (a === 'pick') { const q = run.qs[run.at], ok = b.dataset.v === q.w[1]; q.pick = b.dataset.v; if (ok) run.right++; E.skill('script', ok); E.say(q.w[0]); }
  else if (a === 'next') { run.at++; window.scrollTo(0, 0); if (run.at === N) { const h = AL.mystery.store().h; h[run.id] = Math.max(h[run.id] || 0, run.right); E.award(run.right || 1, 'Lettering'); E.checkBadges(); } }
  E.save(); AL.render();
  const to = document.querySelector({ open: '.opts .opt', pick: '[data-hd=next]', next: '.opts .opt,[data-hd=open]' }[a] || 'none'); if (to) to.focus({ preventScroll: true });
});
window.addEventListener('hashchange', () => { run = null; }, true);
})(window.AL = window.AL || {});
