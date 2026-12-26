/* Arabic lab: one word, several meanings.
   In the Qur'an reader, clicking a word shows how it is translated in other verses (js/quran/senses.js, made by tools/quran/senses.py).
   #many is a page of everyday words whose meaning depends on the sentence, with a short quiz (D.MANY in practice-data.js). */
(function (AL) {
const D = AL.D, E = AL.E, esc = E.esc, Q = window.AL_QURAN, X = AL.senses = {}, ROUND = 10;

/* ---------- in the Qur'an reader ---------- */
/* The same spelling rule as key() in tools/quran/words.py: the last vowel, pause signs and joining signs don't count. */
const key = X.key = w => {
  w = w.normalize('NFD'); w = w.replace(/ٰ/g, /[ىو]ٰ/.test(w) ? '' : 'ا').replace(/[^ء-غف-يٱً-ِّٔ]/g, '').replace(/ٱ/g, 'ا');
  return w.replace(/ّ([ً-ِ])/g, '$1ّ').replace(/^(.[ً-ِ]?)ّ/, '$1').replace(/[ً-ِ]+(ّ?)$/, '$1');
};
let file = null;
const load = () => file = file || new Promise((ok, no) => { const el = document.createElement('script'); el.src = 'js/quran/senses.js'; el.onload = ok; el.onerror = () => { file = null; no(); }; document.head.appendChild(el); });
const times = n => n === 1 ? 'once' : n === 2 ? 'twice' : `${n.toLocaleString()} times`;
document.addEventListener('click', async e => {
  const w = e.target.closest('.quran .ayah .w'); if (!w || w.closest('.h-rest,.h-all') || !getSelection().isCollapsed || !AL.meaning) return;
  try { await load(); } catch (err) { return; }
  const x = w.isConnected && Q.senses[key(w.textContent)]; if (!x) return;
  const [n, ...list] = x, r = document.createRange(); r.selectNodeContents(w);
  AL.meaning.card(r, `<div class="mbody"><div class="here"><span class="ar" lang="ar">${esc(w.textContent)}</span><span><small class="mut">In this verse</small><b>${esc(w.dataset.en)}</b>${AL.meaning.showTr() ? `<span class="tr">${esc(w.dataset.tr)}</span>` : ''}${AL.tajweed.about(w)}</span></div>
    <p class="mut">This word comes ${times(n)} in the Qur’an. It is translated as:</p>
    <ul class="senses">${list.map(([en, c, s, a]) => `<li><b>${esc(en)}</b><small>${times(c)} · <a href="#surah/${s}/${a}">see ${s}:${a}</a></small></li>`).join('')}</ul></div>
    <p class="mut">Some of these are different meanings, and some are only different wording. Quranic Arabic Corpus, corpus.quran.com</p><div class="row"><button class="btn sm" data-mean="x">Close</button></div>`);
});

/* ---------- everyday words ---------- */
const all = X.all = D.MANY.flatMap(([ar, tr, list]) => list.map(([en, ex, exTr, exEn], i) => ({ ar, tr, en, i, list, key: `${ar}:${i}`, ex, plain: ex.replace('*', ''), exTr, exEn })));
/* Without "the" and the last vowel. A word written with its vowels has to agree in them, so عَمِلَ (he worked) isn't taken for عَمَل (work). */
const form = s => s.normalize('NFC').replace(/[^ء-يٱً-ِّْ]/g, '').replace(/ْ/g, '').replace(/ٱ/g, 'ا').replace(/^ال/, '').replace(/ًا$/, '').replace(/[ً-ِ]+(ّ?)$/, '$1'), letters = s => E.norm(s).replace(/^ال/, '');
/* For the small label over a word: its other meanings, when it is one of these words. */
X.also = (word, shown) => {
  const marked = /[ً-ِ]/.test(word), x = D.MANY.find(m => marked ? form(m[0]) === form(word) : letters(m[0]) === letters(word)); if (!x || (!marked && x[0] === 'مِنْ')) return '';
  const has = E.senses(shown), more = x[2].map(m => m[0]).filter(en => !E.senses(en).some(s => has.some(h => h.includes(s) || s.includes(h))));
  return more.length ? `<small>Can also mean: ${esc(more.join('; '))}</small>` : '';
};
E.source('many', { get: key => { const x = all.find(x => x.key === key); return x ? { kind: 'many', tag: 'fusha', ar: x.plain, tr: x.exTr, en: x.en, line: line(x), why: x.exEn, choices: x.list.map(m => m[0]) } : null; } });
const line = x => x.ex.split(' ').map(w => w[0] === '*' ? `<span class="hit">${esc(w.slice(1))}</span>` : esc(w)).join(' ');
const seen = x => (E.S().many || {})[x.key], known = x => !!(seen(x) || {}).k;
let run = null;
const start = () => {
  const stage = x => known(x) ? 2 : seen(x) ? 0 : 1, list = E.shuffle(all).sort((a, b) => stage(a) - stage(b)).slice(0, ROUND);
  run = { qs: E.shuffle(list).map(x => ({ x, opts: E.shuffle(x.list.map(m => m[0])) })), at: 0, right: 0, again: [], pick: null };
};
const home = () => `${AL.parts.libHead('many', 'Many Arabic words mean different things in different sentences, as “light” does in English. The words around it tell you which meaning is right.')}
  <div class="card peach learnbar"><div><b>Which meaning is it?</b><span class="mut">${all.filter(known).length} of ${all.length} sentences right last time</span></div><button class="btn p" data-many="start">Start ${ROUND} sentences</button></div>
  <div class="sec"><h2>The words</h2><div class="grid g2">${D.MANY.map(([ar, tr]) => { const l = all.filter(x => x.ar === ar); return `<div class="card many"><div class="chead"><h3>${l.length} meanings</h3><span><span class="ar">${esc(ar)}</span> <span class="tr">${esc(tr)}</span></span></div>
    <ol>${l.map(x => `<li><b>${esc(x.en)}</b><div class="mex"><div><span class="ar" lang="ar">${line(x)}</span><span class="tr">${esc(x.exTr)}</span></div>${AL.parts.say(x.plain)}</div><span class="mut">${esc(x.exEn)}</span></li>`).join('')}</ol></div>`; }).join('')}</div></div>
  <p class="note">These sentences are new, and no teacher has checked them yet. In the Qur’an reader, click a word to see how it is translated in other verses.</p>`;
X.page = () => {
  if (!run) return home();
  const r = run, q = r.qs[r.at], head = '<header class="phead"><div class="ptop"><button class="crumb" data-many="stop">Several meanings</button></div><h1>Which meaning is it?</h1></header>';
  if (!q) return `${head}<div class="px"><div class="card pxend peach"><b class="num">${r.right} of ${r.qs.length}</b><p>right first time.</p><div class="row"><button class="btn p" data-many="start">Go again</button><button class="btn" data-many="stop">Back to the words</button></div></div>
    ${r.again.length ? `<div class="card"><h3>Worth another look</h3>${AL.parts.wlist(r.again.map(x => AL.parts.wrow({ ar: x.plain, tr: x.exTr, en: x.exEn, note: `${x.tr}: ${x.en}` })))}</div>` : ''}</div>`;
  const { x, opts } = q, done = r.pick !== null, ok = done && opts[r.pick] === x.en;
  return `${head}<div class="px run-off"><div class="bar pxbar" role="img" aria-label="Sentence ${r.at + 1} of ${r.qs.length}"><i style="width:${Math.round(100 * r.at / r.qs.length)}%"></i></div>
    <div class="card vqask"><p class="mut">What does the yellow word mean here?</p><div class="ar esent" lang="ar">${line(x)}</div><span class="tr">${esc(x.exTr)}</span></div>
    <div class="opts vqopts">${opts.map((o, i) => `<button class="opt pair-t${!done ? '' : o === x.en ? ' right' : i === r.pick ? ' wrong' : ''}" data-many="pick" data-i="${i}" ${done ? 'disabled' : ''}>${esc(o)}</button>`).join('')}</div>
    ${done ? `<div class="note vqwhy" role="status"><div><b>${ok ? 'Yes.' : `Here it means “${esc(x.en)}”.`}</b><p>${esc(x.exEn)}</p></div>${AL.parts.say(x.plain)}</div>${ok ? '' : AL.why.box({ q: `What does ${x.ar} (${x.tr}) mean in this sentence? ${x.plain}`, right: x.en, mine: opts[r.pick], about: `The sentence means: ${x.exEn}` })}<div class="row pxbtns"><button class="btn p" data-many="next">${r.at + 1 < r.qs.length ? 'Next' : 'See how you did'}</button></div>` : ''}</div>`;
};
document.addEventListener('click', e => {
  const b = e.target.closest('[data-many]'); if (!b || b.disabled) return; const a = b.dataset.many;
  if (a === 'start') start(); else if (a === 'stop') run = null; else if (a === 'next') { run.at++; run.pick = null; }
  else { const { x, opts } = run.qs[run.at], ok = opts[run.pick = +b.dataset.i] === x.en; if (ok) run.right++; else run.again.push(x); E.cardDone(x.key, ok, 'many', 'pick'); E.skill('reading', ok); E.save(); }
  AL.render(); if (a !== 'pick') window.scrollTo(0, 0);
  const to = document.querySelector({ start: '.opts .opt', next: '.opts .opt,[data-many=start]', pick: '[data-many=next]', stop: '[data-many=start]' }[a]); if (to) to.focus({ preventScroll: true });
});
window.addEventListener('hashchange', () => { run = null; }, true);
})(window.AL = window.AL || {});
