/* Arabic lab: words you already know (#labels). Names and borrowed words to read from the letters alone, in five sets that go alongside the first
   units. Each set ends with a word from the missing mapmaker's box that its letters are enough to read. The words are D.LABELS (js/mystery-data.js). */
(function (AL) {
const D = AL.D, E = AL.E, esc = E.esc, I = AL.L.I, X = AL.labels = {}, best = i => ((E.S().mystery || {}).l || {})[i];
let run = null;
/* The unit by which all of a set's letters have been taught. */
const unitOf = s => Math.max(...s.letters.map(c => D.UNITS.findIndex(u => u.id === (E.ITEMS['L' + c] || {}).unit))), ready = s => s.letters.every(c => !E.ITEMS['L' + c] || E.seen('L' + c));
const home = () => {
  const { libHead } = AL.parts;
  return `${libHead('labels', 'You already know hundreds of words that Arabic shares with English: names, places, coffee, chocolate. Reading them shows that you can really read, because you will recognise what you hear yourself say.')}
  <div class="labgrid">${D.LABELS.map((s, i) => { const b = best(i), u = D.UNITS[unitOf(s)]; return `<div class="card opt-card ${b !== undefined ? 'sage' : ready(s) ? 'yel' : ''}"><h3>${esc(s.t)}</h3><p class="ar lablet" aria-label="Letters">${s.letters.map(c => `<span>${c}</span>`).join(' ')}</p><p class="mut">${s.words.length} words. ${b !== undefined ? `Best: ${b} of ${s.words.length} right first time.` : ready(s) ? 'You have met all its letters.' : `Uses letters up to Unit ${esc(u.n)}. You can try it now, too.`}</p><button class="btn${ready(s) && b === undefined ? ' p' : ''}" data-lb="open" data-i="${i}">${b !== undefined ? 'Read again' : 'Read them'}</button></div>`; }).join('')}</div>
  <p class="note">Arabic has no p, v or hard g, so those sounds are written with their nearest neighbours: b, f, and gh or j.</p>`;
};
const order = (list, salt) => list.map((x, i) => [x, (i * 7 + salt * 5) % 11, i]).sort((a, b) => a[1] - b[1] || a[2] - b[2]).map(x => x[0]);
X.page = () => {
  if (!run) return home();
  const s = D.LABELS[run.i], w = s.words[run.at], head = `<header class="phead"><div class="ptop"><button class="crumb" data-lb="stop">Words you already know</button></div><h1>${esc(s.t)}</h1>${run.at ? '' : `<p class="lead">${esc(s.about)}</p>`}</header>`;
  if (!w) {
    const next = D.LABELS[run.i + 1];
    return `${head}<div class="px"><div class="card pxend peach"><b class="num">${run.right} of ${s.words.length}</b><p>right first time.</p></div>
      <div class="card labfound"><p>${esc(s.story)}</p><span class="ar">${esc(s.found)}</span><button class="play sm" data-a="say" data-t="${esc(s.found)}" aria-label="Play">${I('play')}</button></div>
      <div class="row pxbtns">${next ? `<button class="btn p" data-lb="open" data-i="${run.i + 1}">Next: ${esc(next.t)}</button>` : '<a class="btn p" href="#mystery">Open the box</a>'}<button class="btn" data-lb="stop">All five sets</button></div></div>`;
  }
  const others = order(s.words.filter(x => x !== w).map(x => x[1]), run.at).slice(0, 3), opts = order([w[1], ...others], run.at + run.i);
  return `${head}<div class="px run-off"><div class="bar pxbar" role="img" aria-label="Word ${run.at + 1} of ${s.words.length}"><i style="width:${Math.round(100 * run.at / s.words.length)}%"></i></div>
    <div class="card labword"><p class="mut">Say it aloud, letter by letter, from right to left. What is it?</p><span class="ar">${esc(w[0])}</span>${run.ok ? `<div class="row pxbtns"><button class="play sm" data-a="say" data-t="${esc(w[0])}" aria-label="Play">${I('play')}</button></div>` : run.clue ? `<p class="note">${esc(w[2])}</p>` : '<button class="btn sm" data-lb="clue">Give me a clue</button>'}</div>
    <div class="opts">${opts.map(o => `<button class="opt${run.ok && o === w[1] ? ' right' : run.bad.includes(o) ? ' wrong' : ''}" data-lb="pick" data-v="${esc(o)}" ${run.ok || run.bad.includes(o) ? 'disabled' : ''}>${esc(o)}</button>`).join('')}</div>
    ${run.ok ? `<div class="row pxbtns"><button class="btn p" data-lb="next">${run.at + 1 < s.words.length ? 'Next' : 'Finish'}</button></div>` : ''}</div>`;
};
document.addEventListener('click', e => {
  const b = e.target.closest('[data-lb]'); if (!b || b.disabled) return; const a = b.dataset.lb;
  if (a === 'open') { run = { i: +b.dataset.i, at: 0, right: 0, bad: [], ok: false, clue: false }; window.scrollTo(0, 0); }
  else if (a === 'stop') run = null;
  else if (a === 'clue') run.clue = true;
  else if (a === 'pick') {
    const w = D.LABELS[run.i].words[run.at], ok = b.dataset.v === w[1]; if (!run.bad.length) E.skill('script', ok);
    if (ok) { run.ok = true; if (!run.bad.length) run.right++; E.say(w[0]); } else run.bad.push(b.dataset.v);
  }
  else if (a === 'next') {
    Object.assign(run, { at: run.at + 1, bad: [], ok: false, clue: false }); window.scrollTo(0, 0);
    if (run.at === D.LABELS[run.i].words.length) { const l = AL.mystery.store().l; if (l[run.i] === undefined) E.award(10, 'Read: ' + D.LABELS[run.i].t); l[run.i] = Math.max(l[run.i] || 0, run.right); E.checkBadges(); }
  }
  E.save(); AL.render();
  const to = document.querySelector({ open: '.opts .opt', next: '.opts .opt,.pxbtns .btn', clue: '.opts .opt', pick: '[data-lb=next],.opt:not(:disabled)' }[a] || 'none'); if (to) to.focus({ preventScroll: true });
});
window.addEventListener('hashchange', () => { run = null; }, true);
})(window.AL = window.AL || {});
