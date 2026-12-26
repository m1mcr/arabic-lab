/* Arabic lab: Word partners (#partners): words that go together, and at #partners/opposites the opposites and near-twins (texts in js/partners-data.js).
   Related words are easy to mix up when they are met on the same day, so the second of a pair opens only once the first is learned: right on three separate days. */
(function (AL) {
const D = AL.D, E = AL.E, L = AL.L, esc = E.esc, X = AL.partners = {}, NEW = 5;
const GAP = '<span class="gapline" role="img" aria-label="missing word"></span>', bare = s => s.replace(/\*/g, '');
const big = (html, en) => `<div class="qbig"><span class="ar esent gapsent" lang="ar">${html}</span><p class="mut">${esc(en)}</p></div>`;

/* ---------- as review items ---------- */
const P = Object.fromEntries(D.PARTNERS.map(x => [x[0], x])), W = Object.fromEntries(D.TWINS.map(x => [x.k, x]));
E.source('partner', { get: key => {
  const x = P[key]; if (!x) return null; const [, en, phrase, tr, lit, wrong] = x, id = 'partner:' + key, right = phrase.match(/\*(.+)\*/)[1];
  return { kind: 'partner', tag: 'fusha', full: true, what: 'word pair', ar: bare(phrase), tr, en, note: `Word for word: “${lit}”.`, why: `Word for word: “${lit}”.`,
    ask: () => ({ prompt: 'Which word goes here?', html: big(esc(phrase).replace(/\*.+\*/, GAP), en), opts: E.shuffle([{ id, ar: right }, ...wrong.map(ar => ({ id: '', ar }))]) }) };
} });
/* Opposites are twin:<key>. A near-twin is two items, twin:<key>.1 and .2: a sentence that needs the first word, and one that needs the second. */
E.source('twin', { get: key => {
  const [k, n] = key.split('.'), x = W[k], id = 'twin:' + key; if (!x || !!x.q !== !!n) return null;
  if (!x.q) {
    const others = () => E.shuffle(D.TWINS.filter(y => !y.q && y.g === x.g && y !== x && y.b[0] !== x.b[0] && y.b[0] !== x.a[0] && !(x.not || []).includes(y.b[0]))).slice(0, 3).map(y => ({ id: '', ar: y.b[0] }));
    const note = `The opposite of ${x.a[1]}, “${x.a[2]}”.`;
    return { kind: 'twin', tag: 'fusha', full: true, what: 'opposite', ar: x.b[0], tr: x.b[1], en: x.b[2], note, why: note, typeHtml: `<div class="en">the opposite of “${esc(x.a[2])}”</div>`,
      ask: () => ({ prompt: 'Which word is the opposite of this one?', html: big(esc(x.a[0]), x.a[2]), opts: E.shuffle([{ id, ar: x.b[0] }, ...others()]) }) };
  }
  const q = x.q[n - 1], me = n === '1' ? x.a : x.b; if (!q) return null; const html = big(esc(q[1]).replace('___', GAP), q[0]);
  return { kind: 'twin', tag: 'fusha', full: true, what: 'near-twin', ar: q[2], tr: '', en: me[2], why: x.why, typeHtml: html,
    ask: () => ({ prompt: 'Which one fits this sentence?', html, opts: E.shuffle([{ id, ar: q[2] }, { id: '', ar: q[3] }]) }) };
} });
const ids = x => x.q ? [`twin:${x.k}.1`, `twin:${x.k}.2`] : [`twin:${x.k}`];
const met = x => ids(x).some(E.seen), known = x => ids(x).every(E.learned), ready = x => E.learned(x.base);

/* ---------- learning a few ---------- */
const ask = it => ({ kind: 'q', it, type: null, mode: 'practice' });
const learnPartners = () => { const its = D.PARTNERS.map(x => E.item('partner:' + x[0])).filter(it => !E.seen(it.id)).slice(0, NEW); L.start({ title: 'Word partners', mode: 'practice', steps: its.flatMap(it => [{ kind: 'teach', it }, L.question(it, 'ask', 'practice')]).concat(E.shuffle(its).map(it => L.question(it, 'ask', 'practice'))) }); };
/* The card for a near-twin shows the second word and how it differs. */
const card = x => x.q ? Object.assign({}, E.item(ids(x)[1]), { ar: x.b[0], tr: x.b[1], en: x.b[2], note: x.why }) : E.item(ids(x)[0]);
const learnTwins = () => { const xs = D.TWINS.filter(x => ready(x) && !met(x)).slice(0, NEW), qs = xs.flatMap(ids).map(E.item); L.start({ title: 'Opposites and near-twins', mode: 'practice', steps: xs.flatMap(x => [{ kind: 'teach', it: card(x) }, L.question(E.item(ids(x)[ids(x).length - 1]), 'ask', 'practice')]).concat(E.shuffle(qs).map(it => L.question(it, 'ask', 'practice'))) }); };
const practise = list => L.start({ title: 'Word partners', mode: 'practice', steps: E.shuffle(list.filter(E.seen).sort((a, b) => E.strength(a) - E.strength(b)).slice(0, 10)).map(id => ask(E.item(id))) });

/* ---------- the page ---------- */
const lit = p => esc(p).replace(/\*(.+)\*/, '<mark>$1</mark>'), tick = on => on ? '<span class="tag-done">Learned</span>' : '';
const together = () => {
  const seen = D.PARTNERS.filter(x => E.seen('partner:' + x[0])).length, done = D.PARTNERS.filter(x => E.learned('partner:' + x[0])).length, left = D.PARTNERS.length - seen;
  return `<div class="card peach learnbar"><div><b>${left ? seen ? `Learn ${Math.min(NEW, left)} more` : 'Start with five' : 'You have met them all'}</b><span class="mut">${done} of ${D.PARTNERS.length} learned${seen > done ? `, ${seen - done} on the way` : ''}</span></div><div class="row">${seen ? '<button class="btn" data-pt="again">Practise</button>' : ''}${left ? '<button class="btn p" data-pt="learn">Learn</button>' : ''}</div></div>
  <div class="sec"><div class="card">${AL.parts.wlist(D.PARTNERS.map(([k, en, ar, tr, l]) => AL.parts.wrow({ ar: bare(ar), arHtml: lit(ar), tr, en, note: `Word for word: ${esc(l)}`, side: tick(E.learned('partner:' + k)) })), 'sided')}</div></div>`;
};
const pairRow = x => `<li class="twinrow"><div><b>${esc(x.a[2])}</b><span class="ar">${esc(x.a[0])}</span></div><div><b>${esc(x.b[2])}</b><span class="ar">${esc(x.b[0])}</span></div>${x.why ? `<p class="mut">${esc(x.why)}</p>` : ''}</li>`;
const opposites = () => {
  const mine = D.TWINS.filter(met), next = D.TWINS.filter(x => ready(x) && !met(x)), wait = D.TWINS.filter(x => !ready(x) && !met(x)), done = mine.filter(known).length;
  const list = (t, xs) => xs.length ? `<div class="sec"><h2>${t}</h2><div class="card"><ul class="twins">${xs.map(pairRow).join('')}</ul></div></div>` : '';
  return `<div class="card peach learnbar"><div><b>${next.length ? `${next.length} ready to learn` : mine.length ? 'Nothing new is ready yet' : 'These open as you learn'}</b><span class="mut">${next.length ? 'You know the first word of each well, so its partner can join it.' : 'A pair opens when you have learned its first word: right on three separate days. Meeting both at once is how they get mixed up.'}</span></div><div class="row">${mine.length ? '<button class="btn" data-pt="again2">Practise</button>' : ''}${next.length ? `<button class="btn p" data-pt="learn2">Learn ${Math.min(NEW, next.length)}</button>` : ''}</div></div>
  ${list(`Opposites you have met`, mine.filter(x => !x.q))}${list('Near-twins you have met', mine.filter(x => x.q))}
  ${wait.length ? `<details class="card fold waitl"><summary><b>Opening later</b><span class="mut">${wait.length}</span></summary><p class="mut">Each one opens once you know this word well:</p><p class="chips">${wait.map(x => { const it = E.item(x.base); return `<span class="pill"><span class="ar">${esc(x.a[0])}</span> ${esc(x.a[2])}${it && E.seen(x.base) ? ' · on the way' : ''}</span>`; }).join('')}</p></details>` : ''}
  ${done ? `<p class="mut">${done} learned so far.</p>` : ''}`;
};
X.page = () => {
  const opp = location.hash.split('/')[1] === 'opposites';
  return `${AL.parts.libHead('partners', opp ? 'Opposites, and words that nearly mean the same, each joined to a word you already know.' : 'In English you make a decision; in Arabic you take one. Learn the two words together and you won’t have to guess.')}
  <div class="ctls">${AL.parts.seg('Which words', [['', 'Go together'], ['opposites', 'Opposites and near-twins']], opp ? 'opposites' : '', 'pttab', 'v')}</div>${opp ? opposites() : together()}
  <p class="note">New and not yet checked by a teacher.</p>`;
};
document.addEventListener('click', e => {
  const t = e.target.closest('[data-a=pttab]'); if (t) { location.hash = t.dataset.v ? 'partners/' + t.dataset.v : 'partners'; return; }
  const b = e.target.closest('[data-pt]'); if (!b) return;
  ({ learn: learnPartners, learn2: learnTwins, again: () => practise(D.PARTNERS.map(x => 'partner:' + x[0])), again2: () => practise(D.TWINS.flatMap(ids)) })[b.dataset.pt]();
});
})(window.AL = window.AL || {});
