/* Arabic lab: Listen on the go (#listen). Hands free: the English is read out, there is a gap to say the Arabic in, then the answer is said twice.
   It uses the words that are due, then the ones closest to being forgotten, and only words already met. Nothing is marked while it plays, because nobody is
   looking at the screen: at the end the learner says which ones they knew, and only those answers go to the review schedule (E.grade).
   Every wait goes through the app where it can (the listening capability on Android), because a page with the screen off gets its timers slowed down. */
(function (AL) {
const D = AL.D, E = AL.E, esc = E.esc, I = AL.L.I, X = AL.listen = {};
const MINS = [5, 10, 20], GAPS = { short: ['Short', .7], normal: ['Medium', 1], long: ['Long', 1.6] }, LEAST = 5;
/* A word comes back 4 turns after it is first asked, then 9 turns after that. A missed one comes back sooner. */
const AGAIN = [4, 9], SOON = 3;
const NOT = ['letter', 'mark', 'pair', 'ending', 'many'];
const set = () => Object.assign({ mins: 10, gap: 'normal' }, E.S().settings.listen);
let run = null, last = null, app = null, lock = null, turn = 0;

/* ---------- the words ---------- */
const fits = it => it && it.ar && it.en && !NOT.includes(it.kind) && !/…|\.\.\.|___/.test(it.ar + it.en) && it.ar.trim().split(/\s+/).length <= 7;
const same = (used, it) => { const k = [E.norm(it.ar), ...E.senses(it.en)]; if (k.some(x => used.has(x))) return true; k.forEach(x => used.add(x)); return false; };
X.words = () => {
  const due = E.dueItems(), isDue = new Set(due), rest = Object.keys(E.S().items).filter(id => !isDue.has(id)).map(id => [E.recall(id), id]).sort((a, b) => a[0] - b[0]).map(x => x[1]), used = new Set();
  return [...due, ...rest].map(E.item).filter(it => fits(it) && !same(used, it));
};
/* The English as it should be read out: no Arabic, no brackets, and at most two meanings. */
const KIND = { egy: 'In Egyptian: ', lev: 'In Levantine: ' };
const aside = (m, x) => { const t = x.split(';')[0].trim(); return /[؀-ۿ“:]/.test(t) || !t ? '' : `, ${t}`; };
X.english = it => (KIND[it.tag] || '') + it.en.replace(/\s*\(([^)]*)\)/g, aside).replace(/\s*·?\s*[؀-ۿ]+/g, '').split(/\s*[;·]\s*/).filter(Boolean).slice(0, 2).join(', or ').replace(/\s*\/\s*/g, ' or ').replace(/([?!]),/g, '$1').replace(/\s+/g, ' ').trim();
/* Long enough to find the word and say it: longer for a longer phrase. */
X.gap = it => Math.round((2200 + 130 * E.letters(it.ar).length) * GAPS[set().gap][1]);

/* ---------- playing ---------- */
const sleep = ms => { const r = run; return new Promise(ok => { r.wake = ok; const end = () => { if (r.wake === ok) r.wake = null; ok(); }; if (app) app.wait(ms).then(end, () => setTimeout(end, ms)); else setTimeout(end, ms); }); };
const wake = () => { if (run && run.wake) { const w = run.wake; run.wake = null; w(); } };
/* What to ask next: a word whose turn has come back, or else a new one, or else whichever comes back first. */
const pick = r => {
  const back = r.back.sort((a, b) => a.at - b.at), left = r.pool.length > r.next;
  if (back.length && (back[0].at <= r.n + 1 || !left)) return back.shift().w;
  if (!left) return null;
  const w = { it: r.pool[r.next++], asked: 0, miss: false }; r.list.push(w); return w;
};
const again = (r, w) => { const step = w.redo ? SOON : AGAIN[w.asked - 1]; w.redo = false; if (step) r.back.push({ w, at: r.n + step }); };
const elapsed = r => r.ms + (r.paused ? 0 : Date.now() - r.from);
/* While it plays only what changed is drawn again, so a button being pressed stays where it is. */
const show = () => {
  if (location.hash !== '#listen') return;
  const now = run && document.querySelector('.lnow'); if (!now) return AL.render();
  const t = document.createElement('div'); t.innerHTML = X.page();
  now.replaceWith(t.querySelector('.lnow')); document.querySelector('.pxbar').replaceWith(t.querySelector('.pxbar'));
  document.querySelectorAll('.lbtns .btn').forEach((b, i) => { const n = t.querySelectorAll('.lbtns .btn')[i]; b.textContent = n.textContent; b.disabled = n.disabled; });
};
const loop = async () => {
  const me = ++turn, r = run, live = () => me === turn && run === r && !r.paused;
  while (live()) {
    if (!r.now) { if (elapsed(r) >= r.mins * 60000) return finish(); r.now = pick(r); if (!r.now) return finish(); r.n++; r.now.asked++; }
    const w = r.now, it = w.it;
    r.part = 'ask'; show();
    if (!await E.sayDone(X.english(it), { lang: 'en', rate: 1 }) && live()) return stopped('There’s no English voice on this device to read the questions.');
    if (!live()) return; r.part = 'gap'; show(); await sleep(X.gap(it));
    if (!live()) return; r.part = 'answer'; show();
    if (!await E.sayDone(it.say || it.ar) && live()) return stopped('There’s no Arabic voice on this device to say the answers.');
    if (!live()) return; await sleep(X.gap(it) * .6);
    if (!live()) return; if (!await E.sayDone(it.say || it.ar) && !live()) return;
    if (!live()) return; again(r, w); r.now = null; r.part = 'rest'; await sleep(Math.min(900, X.gap(it)));
  }
};
const stay = async on => {
  E.busy = on;   /* so the hours count the silent gaps too */
  if (app) { app[on ? 'start' : 'stop']('Arabic lab', 'Listen on the go').catch(() => { }); return; }
  try { if (on) lock = await navigator.wakeLock.request('screen'); else if (lock) { await lock.release(); lock = null; } } catch (e) { lock = null; }
};
const start = async () => {
  const pool = X.words(); if (pool.length < LEAST) return;
  await E.initTTS(); try { app = app || (window.claude && window.claude.native ? await window.claude.use('listening') : null); } catch (e) { app = null; }
  if (location.hash !== '#listen') return;
  last = null; run = { mins: set().mins, pool, next: 0, n: 0, list: [], back: [], now: null, part: 'ask', paused: false, ms: 0, from: Date.now() };
  stay(true); window.scrollTo(0, 0); loop();
};
const pause = on => {
  const r = run; if (!r || r.paused === on) return;
  if (on) { r.ms = elapsed(r); r.paused = true; turn++; wake(); E.quiet(); } else { r.paused = false; r.from = Date.now(); loop(); }
  E.busy = !on; if (app) app.state(on ? 'paused' : 'playing').catch(() => { });
  show();
};
const skip = () => { const r = run; if (!r || !r.now) return; again(r, r.now); r.now = null; turn++; wake(); E.quiet(); if (r.paused) { r.paused = false; r.from = Date.now(); E.busy = true; } loop(); };
/* The end, by the clock, by running out of words or by pressing Stop. Words that were only just reached and never answered aren't listed. */
const finish = () => {
  const r = run; if (!r) return; const done = elapsed(r) >= r.mins * 60000 || !r.now && !r.back.length; r.ms = elapsed(r); r.paused = true; turn++; run = null; wake(); E.quiet(); stay(false);
  const list = r.list.filter(w => w !== r.now || w.asked > 1 || r.part === 'answer');
  last = list.length ? { ms: r.ms, list: list.map(w => ({ it: w.it, ok: w.miss ? false : null })) } : null;
  if (done && last) E.stepDone('say'); if (last) E.save(); show();
};
const stopped = why => { finish(); AL.toast(why + ' You can add one in your device’s settings.'); };
/* The pause and stop buttons in Android's notification, on headphones, or a phone call. */
window.__alListen = what => { if (what === 'pause') pause(true); else if (what === 'play') pause(false); else if (what === 'toggle') pause(!(run || {}).paused); else if (what === 'next') skip(); else if (what === 'stop') finish(); };

/* ---------- the page ---------- */
const mm = ms => { const s = Math.max(0, Math.round(ms / 1000)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
const phone = () => E.app() === 'android';
const home = () => {
  const { libHead, seg } = AL.parts, s = set(), words = X.words(), due = words.filter(it => E.isDue(it.id)).length, ready = words.length >= LEAST;
  return `${libHead('listen', 'Practise while you walk or drive. You hear the English, say the Arabic in the gap, then hear the answer twice.')}
  <div class="card peach lgo"><h2>${ready ? (due ? `${due} word${due === 1 ? '' : 's'} due for review` : 'Nothing is due, so it’s your weakest words') : 'Learn a few words first'}</h2>
    <p>${ready ? 'Each one comes back later in the round, so it’s asked more than once.' : `This uses words you have already met. You need at least ${LEAST}.`}</p>
    ${ready ? `<div class="lset"><span>How long</span>${seg('How long', MINS.map(m => [m, `${m} min`]), s.mins, 'lgo-mins', 'v')}<span>Time to answer</span>${seg('Time to answer', Object.entries(GAPS).map(([k, x]) => [k, x[0]]), s.gap, 'lgo-gap', 'v')}</div>
    <button class="btn p" data-lgo="start">${I('play')} Start listening</button>` : '<a class="btn p" href="#path">Go to your path</a>'}</div>
  <p class="note">${phone() ? 'It keeps playing with the screen off. Pause or stop it from the notification or your headphones.' : 'Keep this page open. It keeps the screen awake where your device allows.'} If you’re driving, start it before you set off and leave the screen alone.</p>`;
};
const ended = () => {
  const x = last, left = x.list.filter(w => w.ok === null).length, on = (w, v) => w.ok === v;
  const row = (w, i) => `<li class="wr"><div class="w-en"><b>${esc(w.it.en)}</b></div><div class="w-ar"><span class="ar">${esc(E.vow(w.it.ar, w.it))}</span></div><div class="lknew" role="group" aria-label="${esc(w.it.en)}"><button class="btn sm${on(w, true) ? ' yes' : ''}" data-lgo="yes" data-i="${i}" aria-pressed="${on(w, true)}">Knew it</button><button class="btn sm${on(w, false) ? ' no' : ''}" data-lgo="no" data-i="${i}" aria-pressed="${on(w, false)}">Missed it</button></div></li>`;
  return `<header class="phead"><div class="ptop"><button class="crumb" data-lgo="drop">Listen on the go</button></div><h1>Which did you know?</h1><p class="lead">${x.list.length} words in ${mm(x.ms)}. Mark the ones you said right the first time. Nothing is saved to your reviews until you press Save, and words you leave blank stay as they were.</p></header>
  <div class="card"><div class="row lall"><button class="btn sm" data-lgo="rest" ${left ? '' : 'disabled'}>I knew ${left === x.list.length ? 'all of them' : 'the rest'}</button></div>${AL.parts.wlist(x.list.map(row), 'lend')}</div>
  <div class="row pxbtns lsave"><button class="btn" data-lgo="drop">Don’t save</button><button class="btn p" data-lgo="save" ${left === x.list.length ? 'disabled' : ''}>Save to my reviews</button></div>`;
};
X.page = () => {
  if (last) return ended(); if (!run) return home();
  const r = run, w = r.now, it = w && w.it, open = r.part === 'answer' || r.part === 'rest', say = r.paused ? 'Paused' : { ask: 'Listen', gap: 'Say it in Arabic', answer: 'The answer', rest: 'Next' }[r.part];
  return `<header class="phead"><div class="ptop"><button class="crumb" data-lgo="stop">Listen on the go</button></div><h1 class="sr">Listening</h1></header>
  <div class="px"><div class="bar pxbar" role="img" aria-label="${mm(elapsed(r))} of ${r.mins} minutes"><i style="width:${Math.min(100, 100 * elapsed(r) / (r.mins * 60000))}%"></i></div>
    <div class="card lnow${r.part === 'gap' && !r.paused ? ' gapnow' : ''}"><p class="lsay">${say}</p>${it ? `<h2>${esc(it.en)}</h2><div class="ar big" lang="ar">${open ? esc(E.vow(it.ar, it)) : '&nbsp;'}</div>` : ''}</div>
    <div class="lbtns"><button class="btn p" data-lgo="pause">${r.paused ? 'Carry on' : 'Pause'}</button><button class="btn" data-lgo="miss" ${it && !w.miss ? '' : 'disabled'}>${w && w.miss ? 'Marked as missed' : 'I missed that'}</button><button class="btn" data-lgo="skip">Skip</button><button class="btn" data-lgo="stop">Stop</button></div></div>`;
};
document.addEventListener('click', e => {
  const s = e.target.closest('[data-a^=lgo-]'); if (s) { E.S().settings.listen = Object.assign(set(), s.dataset.a === 'lgo-mins' ? { mins: +s.dataset.v } : { gap: s.dataset.v }); E.save(); AL.render(); return; }
  const b = e.target.closest('[data-lgo]'); if (!b || b.disabled) return; const a = b.dataset.lgo;
  if (a === 'start') return start();
  if (a === 'pause') pause(!run.paused); else if (a === 'skip') return skip(); else if (a === 'stop') { finish(); window.scrollTo(0, 0); }
  else if (a === 'miss') { run.now.miss = run.now.redo = true; show(); }
  else if (a === 'yes' || a === 'no') { const w = last.list[+b.dataset.i], v = a === 'yes'; w.ok = w.ok === v ? null : v; AL.render(); const to = document.querySelector(`[data-lgo=${a}][data-i="${b.dataset.i}"]`); if (to) to.focus({ preventScroll: true }); }
  else if (a === 'rest') { last.list.forEach(w => { if (w.ok === null) w.ok = true; }); AL.render(); }
  else if (a === 'drop') { last = null; AL.render(); }
  else if (a === 'save') {
    const done = last.list.filter(w => w.ok !== null); done.forEach(w => E.grade(w.it.id, w.ok, { how: 'card' }));
    const right = done.filter(w => w.ok).length; if (right) E.award(right, 'Listen on the go'); E.checkBadges(); E.save();
    last = null; AL.render(); window.scrollTo(0, 0); AL.toast(`${done.length} word${done.length === 1 ? '' : 's'} saved to your reviews.`);
  }
});
/* The screen lock is let go when the page is hidden, so ask again. Leaving the page stops the sound and keeps the list for coming back to. */
document.addEventListener('visibilitychange', () => { if (!document.hidden && run && !app) stay(!run.paused); });
window.addEventListener('hashchange', () => { if (run && location.hash !== '#listen') finish(); }, true);
})(window.AL = window.AL || {});
