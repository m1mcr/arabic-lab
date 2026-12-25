/* Arabic lab: Ear training (#ears). A person says a word, and the learner says which of two sounds was in it.
   It uses the word recordings in js/voices.js, never the computer voice: any word with one sound of the pair and not the other will do, so it needs no
   pairs of near-identical words. The Arabic is hidden until they have answered. */
(function (AL) {
const D = AL.D, E = AL.E, esc = E.esc, I = AL.L.I, X = AL.ears = {}, ROUND = 12;
/* The sounds English speakers mix up most come first. how: what to listen for. */
const C = X.list = [
  { id: 'h', a: 'ح', b: 'ه', t: 'ḥ or h', how: 'ḥ is a strong breath from deep in the throat, like breathing on glass. h is the soft English h.' },
  { id: 'a', a: 'ع', b: 'ء', t: 'ʿayn or hamza', how: 'ʿayn is a voiced squeeze in the throat that colours the vowel next to it. Hamza is a clean catch, as in “uh-oh”.' },
  { id: 's', a: 'ص', b: 'س', t: 'ṣ or s', how: 'ṣ is heavy: the vowels beside it sound darker and further back. s is the light English s.' },
  { id: 't', a: 'ط', b: 'ت', t: 'ṭ or t', how: 'ṭ is heavy, with dark vowels around it. t is light, with a little puff of air.' },
  { id: 'd', a: 'ض', b: 'د', t: 'ḍ or d', how: 'ḍ is heavy, with dark vowels around it. d is the light English d.' },
  { id: 'q', a: 'ق', b: 'ك', t: 'q or k', how: 'q is made at the very back of the mouth. k is further forward, as in English.' },
  { id: 'hk', a: 'ح', b: 'خ', t: 'ḥ or kh', how: 'ḥ is smooth breath. kh scrapes, like the end of Scottish “loch”.' },
  { id: 'kg', a: 'خ', b: 'غ', t: 'kh or gh', how: 'Both are made in the same place. kh is only breath. gh has your voice in it, like a gargle.' },
];
const FORMS = { ء: 'ءأإآؤئ' }, has = (w, c) => [...E.bare(w.normalize('NFC'))].some(x => (FORMS[c] || c).includes(x));
const by = id => C.find(c => c.id === id), rec = id => (E.S().ears || {})[id];
const last = (id, n) => { const r = rec(id); return r ? r.h.slice(-n) : ''; }, share = h => [...h].filter(x => x === '1').length / h.length;
let run = null, words = null, state = '';

/* Each recording once: { ar, mp3, en, tr }. */
const load = async () => {
  if (words) return; await E.loadVoices(); const V = window.AL_VOICES; if (!V) { state = 'off'; return; }
  const about = {}; Object.values(D.TOP).forEach(x => { about[E.sayKey(x.ar)] = { en: x.en }; });
  Object.values(E.ITEMS).forEach(x => { if (['word', 'root'].includes(x.kind)) about[E.sayKey(x.ar)] = { en: x.en, tr: x.tr }; });
  const clips = {}; Object.entries(V.say).forEach(([ar, i]) => { const m = about[ar] || {}; if (!clips[i] || (!clips[i].en && m.en)) clips[i] = Object.assign({ ar, mp3: V.clips[i][1] }, m); });
  words = Object.values(clips); C.forEach(c => { c.wa = words.filter(w => has(w.ar, c.a) && !has(w.ar, c.b)); c.wb = words.filter(w => has(w.ar, c.b) && !has(w.ar, c.a)); });
};
/* Short words, or ones that start with the sound, until eight of the last ten are right. Then every word. */
const wide = c => (rec(c.id) || { n: 0 }).n >= 12 && share(last(c.id, 10)) >= .8;
const simple = (w, ch) => has([...w.ar][0], ch) || E.letters(w.ar).length <= 3;
const choose = (c, side, used) => {
  const ch = side ? c.b : c.a, all = side ? c.wb : c.wa, easy = all.filter(w => simple(w, ch)), list = wide(c) || easy.length < 4 ? all : easy;
  const w = E.pick(list.filter(x => !used.has(x.ar)), 1)[0] || E.pick(all.filter(x => !used.has(x.ar)), 1)[0] || E.pick(all, 1)[0]; used.add(w.ar); return w;
};
/* The mix asks most about the pairs they get wrong most, among the ones they have tried (or the first three). */
const mixOf = () => { const on = C.filter(c => rec(c.id)), list = on.length >= 2 ? on : C.slice(0, 3); return Array.from({ length: ROUND }, () => { const ws = list.map(c => 1.2 - (last(c.id, 20) ? share(last(c.id, 20)) : .5)); let x = Math.random() * ws.reduce((a, b) => a + b, 0); return list[Math.max(0, ws.findIndex(w => (x -= w) <= 0))]; }); };
const start = async id => {
  if (!words) { state = 'wait'; AL.render(); await load(); if (location.hash !== '#ears') return; if (!words) return AL.render(); state = ''; }
  const used = new Set(), cs = id === 'mix' ? mixOf() : Array(ROUND).fill(by(id));
  run = { id, at: 0, right: 0, miss: {}, qs: cs.map(c => { const side = Math.random() < .5 ? 1 : 0; return { c, side, w: choose(c, side, used) }; }) };
  AL.render(); window.scrollTo(0, 0); ask();
};
const play = (w, slow) => E.playClip(w.mp3, slow ? .7 : 1);
const ask = () => { const q = run && run.qs[run.at]; if (!q) return; q.shown = Date.now(); play(q.w); };
const letter = ch => { const L = D.LETTERS[ch] || D.EXTRAS[ch]; return L ? { name: L.name, tr: L.tr } : { name: 'hamza', tr: 'ʾ' }; };
const lit = (ar, ch) => (ar.match(/.[ً-ْٰ]*/gu) || []).map(c => (FORMS[ch] || ch).includes(c[0]) ? `<span class="hit">${esc(c)}</span>` : esc(c)).join('');

const minutes = () => Object.values(E.S().ears || {}).reduce((n, r) => n + r.ms, 0) / 60000;
const home = () => {
  const { libHead } = AL.parts, m = Math.round(minutes()), tried = C.filter(c => rec(c.id));
  const card = c => { const r = rec(c.id), h = last(c.id, 20); return `<div class="card earcard"><div class="chead"><h3>${esc(c.t)}</h3><span class="ar">${c.a} · ${c.b}</span></div><p>${esc(c.how)}</p>
    <div class="row foot"><button class="btn${r ? '' : ' p'}" data-ear="start" data-c="${c.id}">Train this pair</button><span class="mut">${h.length >= 10 ? `${Math.round(100 * share(h))}% of your last ${h.length}` : r ? `${r.n} answered` : 'Not tried yet'}</span></div></div>`; };
  return `${libHead('ears', 'A real person says a word. Pick the sound you heard, find out at once, then say the word yourself. The hardest sounds for English speakers come first.')}
  ${state === 'off' ? '<p class="note">The recordings couldn’t be loaded. Try again in a moment.</p>' : ''}
  <div class="card peach learnbar"><div><b>Mixed training</b><span class="mut">${tried.length >= 2 ? 'More of the pairs you miss most.' : 'The three hardest pairs together.'} About three minutes.</span></div><button class="btn p" data-ear="start" data-c="mix" ${state === 'wait' ? 'disabled' : ''}>${state === 'wait' ? 'Loading the voices…' : `Start ${ROUND} words`}</button></div>
  <div class="sec"><h2>One pair at a time</h2><div class="grid g2">${C.map(card).join('')}</div></div>
  <div class="sec"><h2>Your ear so far</h2><div class="card"><p><b>${m} minute${m === 1 ? '' : 's'}</b> of training. In studies the gains kept growing up to about 400 minutes in total, so a few minutes a day is plenty.</p><div class="bar" role="img" aria-label="${m} of 400 minutes"><i style="width:${Math.min(100, Math.round(m / 4))}%"></i></div></div></div>
  <p class="note">The voices are two native speakers from Morocco. The recordings have not been checked by a teacher yet. Hearing words that differ by just one sound is a separate drill on <a href="#sounds">Sounds</a>.</p>`;
};
/* Saying it after hearing it: record and compare where the device allows, otherwise just aloud. */
const canTry = () => E.canReplay() || E.canRecord();
const sayIt = q => `<div class="row pxbtns">${canTry() ? `<button class="btn" data-ear="try">${I('mic')} ${q.on ? 'Stop' : 'Say it yourself'}</button>` : ''}${q.take && !q.on ? `<button class="btn" data-ear="me">${I('play')} Hear yourself</button>` : ''}</div>`;
X.page = () => {
  if (!run) return home();
  const r = run, q = r.qs[r.at], head = `<header class="phead"><div class="ptop"><button class="crumb" data-ear="stop">Ear training</button></div><h1>${r.id === 'mix' ? 'Mixed training' : esc(by(r.id).t)}</h1></header>`;
  if (!q) {
    const worst = Object.entries(r.miss).sort((a, b) => b[1] - a[1])[0];
    return `${head}<div class="px"><div class="card pxend peach"><b class="num">${r.right} of ${r.qs.length}</b><p>${worst ? `Listen for this next time. ${esc(by(worst[0]).how)}` : 'Every one right.'}</p><div class="row"><button class="btn p" data-ear="start" data-c="${r.id}">Go again</button><button class="btn" data-ear="stop">All pairs</button></div></div></div>`;
  }
  const done = q.pick !== undefined, ok = q.pick === q.side, right = q.side ? q.c.b : q.c.a, L = letter(right);
  return `${head}<div class="px run-off"><div class="bar pxbar" role="img" aria-label="Word ${r.at + 1} of ${r.qs.length}"><i style="width:${Math.round(100 * r.at / r.qs.length)}%"></i></div>
    <div class="card vqask earword"><p class="mut">${done ? 'The word was' : 'Which sound is in this word?'}</p>${done ? `<div class="ar" lang="ar">${lit(q.w.ar, right)}</div><p>${q.w.tr ? `<span class="tr">${esc(q.w.tr)}</span> ` : ''}<b>${esc(q.w.en || '')}</b></p>` : ''}
      <div class="row pxbtns"><button class="btn" data-ear="play">${I('play')} Play</button><button class="btn" data-ear="slow">${I('slow')} Slowly</button></div></div>
    <div class="opts vqopts earopts">${[q.c.a, q.c.b].map((ch, i) => `<button class="opt${!done ? '' : i === q.side ? ' right' : i === q.pick ? ' wrong' : ''}" data-ear="pick" data-i="${i}" ${done ? 'disabled' : ''}><span class="ar">${ch}</span><b>${esc(letter(ch).name)} · ${esc(letter(ch).tr)}</b></button>`).join('')}</div>
    ${done ? `<div class="card ${ok ? 'sage' : 'yel'}" role="status"><p><b>${ok ? 'Right.' : `It was ${esc(L.name)}.`}</b> ${ok ? 'Now say the word aloud, copying the voice.' : esc(q.c.how) + ' Play it again, then say it aloud.'}</p>${q.other ? `<p>Compare: <span class="ar" style="font-size:26px">${lit(q.other.ar, q.side ? q.c.a : q.c.b)}</span> has ${esc(letter(q.side ? q.c.a : q.c.b).name)}.</p>` : ''}
      <div class="row"><button class="btn sm" data-ear="other">${I('play')} Hear one with the other sound</button></div></div>${sayIt(q)}
      <div class="row pxbtns"><button class="btn p" data-ear="next">${r.at + 1 < r.qs.length ? 'Next word' : 'Finish'}</button></div>` : ''}</div>`;
};
const attempt = async q => {
  if (q.on) { E.stopTake(); E.stopListening(); return; }
  q.on = true; q.take = false; AL.render();
  try { if (E.canReplay()) { await E.listen(); q.take = true; } else q.take = await E.recordTake(6000); } catch (e) { AL.toast('The microphone isn’t available here. Say it aloud and compare by ear.'); }
  q.on = false; if (run && run.qs[run.at] === q) AL.render();
};
document.addEventListener('click', e => {
  const b = e.target.closest('[data-ear]'); if (!b || b.disabled) return; const a = b.dataset.ear, q = run && run.qs[run.at];
  if (a === 'start') return start(b.dataset.c);
  if (a === 'play') return play(q.w); if (a === 'slow') return play(q.w, true);
  if (a === 'try') return attempt(q);
  if (a === 'me') return E.replay();
  if (a === 'stop') { E.quiet(); E.stopTake(); run = null; }
  else if (a === 'other') { if (!q.other) q.other = choose(q.c, q.side ? 0 : 1, new Set([q.w.ar])); play(q.other); }
  else if (a === 'pick') {
    q.pick = +b.dataset.i; const ok = q.pick === q.side; q.said = Date.now();
    E.earDone(q.c.id, ok, Math.min(30000, Date.now() - q.shown)); E.skill('listening', ok); if (ok) run.right++; else run.miss[q.c.id] = (run.miss[q.c.id] || 0) + 1; E.save();
  } else if (a === 'next') {
    E.stopTake(); E.S().ears[q.c.id].ms += Math.min(30000, Date.now() - q.said); run.at++;
    if (run.at === run.qs.length) { E.quiet(); if (run.right) E.award(run.right, 'Ear training'); E.checkBadges(); E.save(); }
  }
  AL.render(); if (a === 'next') { window.scrollTo(0, 0); ask(); }
  const to = document.querySelector({ pick: '[data-ear=next]', next: '[data-ear=play],.pxend .btn' }[a] || 'none'); if (to) to.focus({ preventScroll: true });
});
window.addEventListener('hashchange', () => { if (run) { E.stopTake(); E.quiet(); } run = null; }, true);
})(window.AL = window.AL || {});
