/* Arabic lab: the Case endings page (#endings). First choose the ending a word needs, then tap the word that makes it so.
   The sentences are D.ENDINGS in practice-data.js. */
(function (AL) {
const D = AL.D, E = AL.E, esc = E.esc, X = AL.endings = {}, ROUND = 10;
let run = null;
const stay = s => s.replace(/(^|\s)-(?=[a-z])/g, '$1\u2011');   /* “-i” keeps its hyphen on the same line */
const all = D.ENDINGS.flatMap(g => g.s.map(([ar, tr, en, why], i) => {
  const words = ar.split(' '), at = words.findIndex(w => w[0] === '*'), by = words.findIndex(w => w[0] === '^'), ws = words.map(w => w.replace(/^[*^]/, ''));
  const form = ws[at].replace(/[؟.،]/g, ''); return { g, key: `${g.id}:${i}`, ws, at, by, form, forms: D.endingsOf(ws[at], g.verb), ar: ws.join(' '), tr, en, why: why || g.rule };
}));
X.all = all;
/* In review only the ending is asked for; finding its cause stays on this page. */
E.source('ending', { get: key => { const q = all.find(q => q.key === key); return q ? { kind: 'ending', tag: 'fusha', ar: q.ar, tr: q.tr, en: q.en, form: q.form, forms: q.forms, why: q.why,
  line: q.ws.map((w, i) => i === q.at ? `<span class="hit">${esc(bare(w.replace(/[؟.،]/g, '')))}</span>` : esc(w)).join(' ') } : null; } });
const seen = q => (E.S().endings || {})[q.key], known = q => !!(seen(q) || {}).k;
const of = id => all.filter(q => id === 'all' || q.g.id === id);
const start = id => {
  const stage = q => known(q) ? 2 : seen(q) ? 0 : 1, list = E.shuffle(of(id)).sort((a, b) => stage(a) - stage(b) || (stage(a) !== 1 ? seen(a).t - seen(b).t : 0)).slice(0, ROUND);
  run = { id, qs: E.shuffle(list), n: list.length, at: 0, right: 0, again: [], pick: null, tap: null };
};
/* The ending is taken off the word while it is being asked for. */
const bare = w => w.replace(/ًا$/, '').replace(/[ً-ِْ](ّ?)$/, '$1');

const home = () => {
  const { libHead, mix } = AL.parts;
  return `${libHead('endings', 'In careful Arabic the last vowel of a word shows its job in the sentence. Something nearby always causes it, so learn to spot the cause and the ending follows.')}
  <div class="card peach learnbar"><div><b>Mixed practice</b><span class="mut">${all.filter(known).length} of ${all.length} sentences right last time</span></div><button class="btn p" data-ce="start" data-g="all">Start ${ROUND} sentences</button></div>
  <div class="sec"><h2>One rule at a time</h2><div class="grid g2">${D.ENDINGS.map(g => { const l = of(g.id), q = l.find(x => !known(x)) || l[0]; return `<div class="card erule"><div class="chead"><h3>${esc(g.t)}</h3><span class="ar" style="font-size:26px">${esc(g.ar)}</span></div><p>${mix(stay(g.rule))}</p>${AL.parts.wlist([AL.parts.wrow({ ar: q.ar, tr: q.tr, en: q.en })])}
    <div class="row foot"><button class="btn" data-ce="start" data-g="${g.id}">Practise this</button><span class="mut">${l.filter(known).length} of ${l.length}</span></div></div>`; }).join('')}</div></div>
  <p class="note">These sentences are new, and no teacher has checked them yet. In everyday speech most of these endings are dropped. Reading aloud, the news and the Qur’an keep them.</p>`;
};
X.page = () => {
  if (!run) return home();
  const r = run, q = r.qs[r.at], head = '<header class="phead"><div class="ptop"><button class="crumb" data-ce="stop">Case endings</button></div><h1>Case endings</h1></header>';
  if (!q) return `${head}<div class="px"><div class="card pxend peach"><b class="num">${r.right} of ${r.n}</b><p>with both the ending and its cause right first time.</p><div class="row"><button class="btn p" data-ce="start" data-g="${r.id}">Go again</button><button class="btn" data-ce="stop">Back to the rules</button></div></div>
    ${r.again.length ? `<div class="card"><h3>Worth another look</h3>${AL.parts.wlist(r.again.map(x => AL.parts.wrow({ ar: x.ar, tr: x.tr, en: x.en })))}</div>` : ''}</div>`;
  const picked = r.pick !== null, done = r.tap !== null, okEnd = picked && q.forms[r.pick] === q.form, ok = okEnd && r.tap === q.by;
  const word = (w, i) => i === q.at ? `<span class="ew ask">${esc(picked ? w : bare(w.replace(/[؟.،]/g, '')) + (w.match(/[؟.،]$/) || [''])[0])}</span>`
    : done ? `<span class="ew${i === q.by ? ' because' : ''}">${esc(w)}</span>` : picked ? `<span class="ew" role="button" tabindex="0" data-ce="tap" data-i="${i}">${esc(w)}</span>` : `<span class="ew">${esc(w)}</span>`;
  return `${head}<div class="px run-off"><div class="bar pxbar" role="img" aria-label="Sentence ${r.at + 1} of ${r.qs.length}"><i style="width:${Math.round(100 * r.at / r.qs.length)}%"></i></div>
    <div class="card vqask"><p class="mut" id="ceask">${!picked ? 'Which ending does the yellow word need?' : !done ? `${okEnd ? 'Yes.' : `It is <span class="ar">${esc(q.form)}</span>.`} Now tap the word that makes it end that way.` : 'The green word is the cause.'}</p>
      <div class="ar esent" lang="ar">${q.ws.map(word).join(' ')}</div><p>${esc(q.en)}</p></div>
    <div class="opts vqopts three3">${q.forms.map((f, i) => `<button class="opt pair-t${!picked ? '' : f === q.form ? ' right' : i === r.pick ? ' wrong' : ''}" data-ce="pick" data-i="${i}" ${picked ? 'disabled' : ''}><span class="ar">${esc(f)}</span></button>`).join('')}</div>
    ${done ? `<div class="card ${ok ? 'sage' : 'yel'} vqwhy" role="status"><div><b>${ok ? 'Right.' : okEnd ? 'The ending is right, but not the cause.' : r.tap === q.by ? 'You found the cause. Look again at the ending.' : 'Not this time.'}</b> ${esc(stay(q.why))}<p class="tr">${esc(q.tr)}</p></div>${AL.parts.say(q.ar)}</div>${ok ? '' : AL.why.box({ q: `Which ending does the word “${bare(q.form)}” need, and which word causes it? ${q.ar} (${q.en})`, right: `${q.form}, because of ${q.ws[q.by]}`, mine: `${q.forms[r.pick]}, because of ${q.ws[r.tap]}`, about: q.why })}<div class="row pxbtns"><button class="btn p" data-ce="next">${r.at + 1 < r.qs.length ? 'Next' : 'Finish'}</button></div>` : ''}</div>`;
};
document.addEventListener('click', e => {
  const b = e.target.closest('[data-ce]'); if (!b || b.disabled) return; const a = b.dataset.ce;
  if (a === 'start') { start(b.dataset.g); window.scrollTo(0, 0); }
  else if (a === 'stop') run = null;
  else if (a === 'pick') run.pick = +b.dataset.i;
  else if (a === 'tap') {
    const r = run, q = r.qs[r.at]; r.tap = +b.dataset.i; const ok = q.forms[r.pick] === q.form && r.tap === q.by, first = r.at < r.n;
    if (first) { E.cardDone(q.key, ok, 'endings', 'pick'); E.skill('reading', ok); if (ok) r.right++; else r.again.push(q); }
    if (!ok) r.qs.push(q);
    E.save();
  } else if (a === 'next') { run.at++; run.pick = run.tap = null; window.scrollTo(0, 0); if (run.at === run.qs.length) { E.award(run.right || 1, 'Case endings'); E.checkBadges(); E.save(); } }
  AL.render();
  const to = document.querySelector({ start: '.vqopts .opt', next: '.vqopts .opt,[data-ce=start]', pick: '[data-ce=tap]', tap: '[data-ce=next]', stop: '[data-ce=start]' }[a]); if (to) to.focus({ preventScroll: true });
});
window.addEventListener('hashchange', () => { run = null; }, true);
})(window.AL = window.AL || {});
