/* Arabic lab: One idea, three ways. A part of the Phrasebook: the same sentence in Fuṣḥā, Egyptian and Levantine with matching parts in matching
   colours, and a short quiz. Progress is ideas[id], { k: known last time, t: when, f: the day first answered }. */
(function (AL) {
const D = AL.D, E = AL.E, esc = E.esc, I = AL.L.I, X = AL.ideas = {};
const NAME = { fusha: 'Fuṣḥā', egy: 'Egyptian', lev: 'Levantine' }, KINDS = Object.keys(NAME), LEN = 8;
let run = null, lit = null;
const end = x => /^(What|Where|How|Why|Do) /.test(x.en) ? '؟' : '';
const plain = X.plain = (x, k) => x.say[k].map(p => p.ar).join(' ').replace('ـ ', '') + end(x);
const said = (x, k) => x.say[k].map(p => p.tr).join(' ').replace('- ', '-') + (end(x) ? '?' : '');
const row = (x, k) => `<li class="idrow"><span class="tag-${k}">${NAME[k]}</span><div class="idsay"><div class="ar" lang="ar" dir="rtl">${x.say[k].map(p => `<span role="button" tabindex="0" class="idp c${p.n}${lit === x.id + p.n ? ' on' : ''}" data-wy="part" data-i="${x.id}" data-n="${p.n}" data-en="${esc(x.parts[p.n - 1])}" data-tr="${esc(p.tr)}">${esc(k === 'fusha' ? E.vow(p.ar, { tag: k }) : p.ar)}</span>`).join(' ')}</div><span class="tr">${esc(said(x, k))}</span></div>${AL.parts.say(plain(x, k), `Play in ${NAME[k]}`)}</li>`;
const card = x => `<div class="card idcard" id="idea-${x.id}"><h3>${esc(x.en)}</h3><div class="idkey">${x.parts.map((p, i) => `<span class="idp c${i + 1}${lit === x.id + (i + 1) ? ' on' : ''}" role="button" tabindex="0" data-wy="part" data-i="${x.id}" data-n="${i + 1}">${esc(p)}</span>`).join('')}</div><ul class="plain idrows">${KINDS.map(k => row(x, k)).join('')}</ul><p class="why">${AL.parts.mix(x.note)}</p></div>`;
/* The Phrasebook asks for this, with what was typed in its search box. */
X.find = q => D.IDEAS.filter(x => !q || x.en.toLowerCase().includes(q) || KINDS.some(k => said(x, k).toLowerCase().includes(q) || (E.norm(q) && E.norm(plain(x, k)).includes(E.norm(q)))));
X.html = (q = '') => {
  const list = X.find(q); if (!list.length) return ''; if (run && !q) return quiz();
  const known = D.IDEAS.filter(x => ((E.S().ideas || {})[x.id] || {}).k).length;
  return `${q ? '' : `<div class="card learnbar"><div><b>Can you tell them apart?</b><span class="mut">${known ? `You had ${known} of ${D.IDEAS.length} right last time you met them.` : 'Eight questions: which kind of Arabic is it, and how would they say it?'}</span></div><button class="btn p" data-wy="quiz">Start the quiz</button></div>
    <p class="mut">Parts in the same colour mean the same thing. Tap one to see it in all three.</p>`}<div class="grid g2">${list.map(card).join('')}</div>${q ? '' : '<p class="mut">Not yet checked by a teacher. The Egyptian is Cairo’s, and the Levantine is close to what people say in Amman and Damascus.</p>'}`;
};

/* ---------- the quiz ----------
   Half ask which kind a sentence is, half how one kind says it. The ones missed last time come first, then the ones never asked. */
const deal = () => {
  const s = E.S().ideas || {}, rank = x => s[x.id] ? s[x.id].k ? 2 : 0 : 1;
  const list = E.shuffle(D.IDEAS).sort((a, b) => rank(a) - rank(b) || (s[a.id] || { t: 0 }).t - (s[b.id] || { t: 0 }).t).slice(0, LEN);
  return E.shuffle(list).map((x, i) => ({ x, how: i % 2 ? 'say' : 'which', k: E.pick(KINDS, 1)[0], o: E.shuffle(KINDS) }));
};
const quiz = () => {
  if (run.i >= run.list.length) return `<div class="card pxend sage"><b class="num">${run.ok} of ${run.list.length}</b><p>${run.ok === run.list.length ? 'You can tell all three apart.' : 'The ones you missed come first next time.'}</p><div class="row"><button class="btn p" data-wy="quiz">Another round</button><button class="btn" data-wy="stop">See the sentences</button></div></div>`;
  const q = run.list[run.i], got = run.got, opt = o => `<button class="opt${got ? o === q.k ? ' right' : o === got ? ' wrong' : '' : ''}" data-wy="pick" data-k="${o}"${got ? ' disabled' : ''}>${q.how === 'which' ? NAME[o] : `<span class="ar" lang="ar">${esc(plain(q.x, o))}</span>`}</button>`;
  return `<div class="px run-off"><div class="card" style="text-align:center"><p class="over">${run.i + 1} of ${run.list.length}</p>${q.how === 'which' ? `<h2>Which kind of Arabic is this?</h2><p class="ar idbig" lang="ar">${esc(plain(q.x, q.k))}</p><p class="tr">${esc(said(q.x, q.k))}</p>${AL.parts.say(plain(q.x, q.k))}` : `<h2>How do you say it in ${NAME[q.k]}?</h2><p class="idbig">${esc(q.x.en)}</p>`}
    <div class="idopts">${q.o.map(opt).join('')}</div>${got ? `<div class="note${got === q.k ? ' gold' : ''}"><b>${got === q.k ? 'Yes.' : `It was ${q.how === 'which' ? NAME[q.k] : `<span class="ar">${esc(plain(q.x, q.k))}</span>`}.`}</b> ${q.how === 'which' ? esc(q.x.en) + ' ' : ''}${AL.parts.mix(q.x.note)}</div>${got === q.k ? '' : AL.why.box({ q: q.how === 'which' ? `Which kind of Arabic is this? ${plain(q.x, q.k)} (${q.x.en})` : `How do you say “${q.x.en}” in ${NAME[q.k]}?`, right: q.how === 'which' ? NAME[q.k] : plain(q.x, q.k), mine: q.how === 'which' ? NAME[got] : `${plain(q.x, got)}, which is ${NAME[got]}`, about: `${KINDS.map(k => `${NAME[k]}: ${plain(q.x, k)}`).join('. ')}. ${q.x.note}`, tag: q.k })}<button class="btn p" data-wy="next">${run.i + 1 < run.list.length ? 'Next' : 'Finish'}</button>` : ''}</div></div><p><button class="lnk" data-wy="stop">Stop the quiz</button></p>`;
};
document.addEventListener('click', e => {
  const b = e.target.closest('[data-wy]'); if (!b || !/^(part|quiz|stop|pick|next)$/.test(b.dataset.wy) || !location.hash.startsWith('#phrases')) return; const a = b.dataset.wy;
  if (a === 'part') { const k = b.dataset.i + b.dataset.n; lit = lit === k ? null : k; document.querySelectorAll('.idp').forEach(p => p.classList.toggle('on', lit === p.dataset.i + p.dataset.n)); return; }
  if (a === 'quiz') run = { list: deal(), i: 0, ok: 0, got: null };
  else if (a === 'stop') run = null;
  else if (a === 'pick') {
    const q = run.list[run.i], ok = b.dataset.k === q.k; run.got = b.dataset.k; if (ok) run.ok++;
    E.studied(); E.ideaDone(q.x.id, ok); E.skill('vocab', ok); if (run.i + 1 === run.list.length) E.award(run.ok, 'One idea, three ways'); E.save();
  } else if (a === 'next') { run.i++; run.got = null; }
  AL.render(); const to = document.querySelector({ pick: '[data-wy=next]', next: '[data-wy=pick]', quiz: '[data-wy=pick]' }[a] || 'none'); if (to) to.focus({ preventScroll: true });
});
window.addEventListener('hashchange', () => { run = null; lit = null; }, true);
})(window.AL = window.AL || {});
