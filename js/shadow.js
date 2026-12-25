/* Arabic lab: Shadowing (#shadow). Hear a line, speak along with it, then hear both voices together.
   The recording starts just before the voice does, and `lead` is how long before, so the two can be played back in step. */
(function (AL) {
const D = AL.D, E = AL.E, esc = E.esc, I = AL.L.I, X = AL.shadow = {}, READY = 900, TAIL = 900;
let run = null, all = false;
const rec = id => (E.S().shadow || {})[id], $ = s => document.querySelector(s), here = () => location.hash.slice(1).split('/')[0] === 'shadow', draw = () => { if (here()) AL.render(); };
const wait = ms => new Promise(ok => setTimeout(ok, ms));
const phrases = () => Object.values(E.ITEMS).filter(x => x.speak && E.seen(x.id) && !x.ar.includes('…'));
const stories = () => { const read = st => { const r = (E.S().stories || {})[st.id]; return !!(r && (r.read || r.listen)); }; return D.STORIES.filter(E.storyOpen).sort((a, b) => ((rec(a.id) || {}).n || 0) - ((rec(b.id) || {}).n || 0) || read(b) - read(a)); };

/* { title, lines: [{ ar, tr, en }], id, tag, back } */
X.open = set => { stop(); if (!set.lines.length) return; run = { set, i: 0, slow: false, hide: false, take: false, step: 0, on: '' }; E.initTTS(); if (here()) draw(); else { X.coming = true; location.hash = 'shadow'; } window.scrollTo(0, 0); };
const home = () => {
  const { libHead, wlist, tags } = AL.parts, ph = phrases(), list = stories(), some = all ? list : list.slice(0, 6);
  return `${libHead('shadow', 'Speak along with each line, just behind the voice, then hear the two together. It trains rhythm and speed.')}
  ${E.audio.ok() ? '' : `<div class="card"><p>${AL.noVoice()}</p></div>`}
  <div class="card learnbar"><div><b>Phrases you know</b><span class="mut">${ph.length ? `Ten of the ${ph.length} you have met` : 'They appear here from Unit 6'}</span></div><button class="btn p" data-sh="phrases" ${ph.length ? '' : 'disabled'}>Start</button></div>
  <div class="sec"><h2>Stories</h2>${list.length ? `<div class="card">${wlist(some.map(st => { const n = (rec(st.id) || {}).n; return `<li class="wr"><div class="w-en"><b>${esc(st.t)}</b><small>${st.lines.length} lines${n ? ` · done ${n === 1 ? 'once' : n + ' times'}` : ''}</small></div><div class="w-side">${tags(st.tag)}</div><div class="w-ar"><span class="ar">${esc(st.ar)}</span></div><button class="btn sm" data-sh="story" data-s="${st.id}">Start</button></li>`; }), 'sided')}${list.length > some.length ? `<div class="row"><button class="btn" data-sh="all">All ${list.length} stories</button></div>` : ''}</div>` : '<div class="card"><p>Stories open as you pass units.</p><a class="btn" href="#path">Go to your path</a></div>'}</div>
  <p class="mut">The voice is the computer’s, not a person’s: the app has no recordings of whole sentences yet.${E.canTake() ? ' Your recording stays on this device and is replaced by the next one.' : ''}</p>`;
};
X.page = () => {
  if (!run) return home();
  const r = run, n = r.set.lines.length, l = r.set.lines[r.i], can = E.canTake() && !r.noMic, busy = !!r.on;
  const head = `<header class="phead"><div class="ptop"><button class="crumb" data-sh="stop">${r.set.back ? 'Back' : 'Shadowing'}</button></div><h1>${esc(r.set.title)}</h1></header>`;
  if (!l) return `${head}<div class="px"><div class="card pxend peach"><b class="num">${r.did} of ${n}</b><p>${r.did === 1 ? 'line' : 'lines'} spoken along with the voice.</p><div class="row"><button class="btn" data-sh="redo">Do it again</button><button class="btn p" data-sh="stop">${r.set.back ? 'Go back' : 'Choose another'}</button>${AL.steps.back()}</div></div></div>`;
  const vow = r.set.tag === 'fusha' ? E.vow(l.ar, { tag: 'fusha' }) : l.ar, p = k => r.step === k && !busy ? ' p' : '';
  const say = { listen: 'Listen…', ready: 'Get ready…', along: 'Speak along now', both: 'Both voices', me: 'Just you' }[r.on] || ['First, listen.', can ? 'Now speak along, just behind the voice.' : 'Now speak along with it.', can ? 'Hear how close you were.' : 'Say it again, or go on.'][r.step];
  return `${head}<div class="px"><div class="prog" role="img" aria-label="Line ${r.i + 1} of ${n}"><i style="width:${Math.round(100 * r.i / n)}%"></i></div>
  <div class="card shcard"><p class="cstate" role="status">${say}</p>
    <div class="shline${r.hide ? ' hid' : ''}"><span class="ar" lang="ar">${r.hide ? '…' : esc(vow)}</span>${!r.hide && l.tr && E.showTr() ? `<span class="tr">${esc(l.tr)}</span>` : ''}<span>${esc(l.en)}</span></div>
    <div class="shsteps"><button class="btn${p(0)}" data-sh="listen" ${busy ? 'disabled' : ''}>${I('play')} Listen</button><button class="btn${p(1)}" data-sh="along" ${busy ? 'disabled' : ''}>${I('mic')} Speak along</button>${can ? `<button class="btn${p(2)}" data-sh="both" ${busy || !r.take ? 'disabled' : ''}>${I('play')} Both voices</button>` : ''}</div>
    <div class="row cmore">${busy ? '<button class="btn sm" data-sh="halt">Stop</button>' : `${r.take ? '<button class="btn sm" data-sh="me">Just you</button>' : ''}<button class="btn sm" data-sh="slow" aria-pressed="${r.slow}">${r.slow ? 'Usual speed' : 'Slower'}</button><button class="btn sm" data-sh="hide" aria-pressed="${r.hide}">${r.hide ? 'Show the Arabic' : 'Hide the Arabic'}</button><button class="btn sm${r.step > 2 ? ' p' : ''}" data-sh="next">${r.i + 1 < n ? 'Next line' : 'Finish'}</button>`}</div></div>
  <p class="mut">${can ? 'Use headphones if you can. Otherwise the recording picks up the computer’s voice as well as yours.' : 'This version can’t record you while it speaks, so listen for the places where you and the voice come apart.'}</p></div>`;
};
/* r.on is what is happening, and r.turn changes when it is stopped, so a late end of a sound is ignored. */
const act = async (name, f) => { const r = run, turn = r.turn = {}; r.on = name; draw(); const ok = () => run === r && r.turn === turn; try { await f(r, ok); } catch (e) { } if (ok()) { r.on = ''; draw(); const b = $('.shcard .btn.p'); if (b) b.focus({ preventScroll: true }); } };
const halt = () => { if (run) { run.turn = {}; run.on = ''; } E.quiet(); E.stopTake(); };
const stop = () => { halt(); run = null; };
const noVoice = ok => { if (!ok) AL.toast(AL.noVoice()); return ok; };
const along = () => act('ready', async (r, ok) => {
  const l = r.set.lines[r.i], slow = r.slow, began = () => { if (ok()) { r.on = 'along'; draw(); } };
  r.take = false; let spoke = false;
  if (E.canTake() && !r.noMic) {
    let done = null; const t = { at: 0, lead: READY / 1000 };
    const taken = E.recordTake(45000, () => { t.at = Date.now(); done = (async () => { await wait(READY); if (!ok()) return false; const said = await E.sayDone(l.ar, { slow, onStart: () => { t.lead = (Date.now() - t.at) / 1000; began(); } }); if (said) await wait(TAIL); E.stopTake(); return said; })(); });
    let got = false; try { got = await taken; } catch (e) { r.noMic = true; if (ok()) AL.toast('The microphone isn’t available here, so speak along without recording.'); return; }
    spoke = await done; if (!ok()) return;
    if (got && spoke) Object.assign(r, { take: true, lead: t.lead, was: slow });
  } else { await wait(READY); if (!ok()) return; spoke = await E.sayDone(l.ar, { slow, onStart: began }); if (!ok()) return; }
  if (!noVoice(spoke)) return;
  if (!r.done) r.done = new Set(); r.done.add(r.i); r.step = Math.max(r.step, 2);
});
const both = () => act('both', async (r, ok) => { await E.readyTake(); if (!ok()) return; const said = await E.sayDone(r.set.lines[r.i].ar, { slow: r.was, onStart: () => { if (ok()) E.takeOver(r.lead); } }); if (said) await wait(TAIL); if (ok()) r.step = 3; });
document.addEventListener('click', e => {
  const b = e.target.closest('[data-sh]'); if (!b) return; const a = b.dataset.sh, r = run;
  if (a === 'phrases') return X.open({ title: 'Phrases you know', lines: E.pick(phrases(), 10).map(x => ({ ar: x.ar, tr: x.tr, en: x.en })), again: true });
  if (a === 'story') { const st = D.STORIES.find(s => s.id === b.dataset.s); return X.open({ id: st.id, tag: st.tag, title: st.t, lines: st.lines.map(l => ({ ar: l[1], tr: l[2], en: l[3] })) }); }
  if (a === 'all') { all = true; return draw(); }
  if (!r) return;
  if (a === 'stop') { const back = r.set.back; stop(); if (back) location.hash = back; else draw(); return; }
  if (a === 'redo') return X.open(r.set);
  if (a === 'halt') { halt(); return draw(); }
  if (a === 'listen') return act('listen', async (r, ok) => { const said = await E.sayDone(r.set.lines[r.i].ar, { slow: r.slow }); if (ok() && noVoice(said)) r.step = Math.max(r.step, 1); });
  if (a === 'along') return along();
  if (a === 'both') return both();
  if (a === 'me') return E.replay().then(ok => { if (!ok) AL.toast('There’s no recording to play.'); });
  if (a === 'slow') { r.slow = !r.slow; return draw(); }
  if (a === 'hide') { r.hide = !r.hide; return draw(); }
  if (a === 'next') {
    halt(); r.i++; r.step = 0; r.take = false; r.did = r.done ? r.done.size : 0;
    if (r.i >= r.set.lines.length && r.did) { if (r.set.id) E.shadowDone(r.set.id); E.stepDone('say'); E.award(Math.min(15, r.did * 2), 'Shadowing: ' + r.set.title); E.save(); }
    draw(); const p = $('.px .btn.p'); if (p) p.focus({ preventScroll: true });
  }
});
window.addEventListener('hashchange', () => { if (X.coming) { X.coming = false; return; } if (!here()) stop(); }, true);
})(window.AL = window.AL || {});
