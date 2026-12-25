/* Arabic lab: 60-second answers (on Talk). A question you haven't chosen, and a minute to answer it aloud. Then hear yourself, or let Claude go through it, and
   answer the same question again: saying it twice is where most of the gain is. */
(function (AL) {
const D = AL.D, E = AL.E, esc = E.esc, I = AL.L.I, X = AL.minute = {}, LONG = 60;
let run = null, clock = null;
const Q = D.MINUTE.map(([id, u, ar, tr, en, ideas]) => ({ id, u, ar, tr, en, ideas }));
const open = () => Q.filter(q => E.unlocked(q.u)), rec = id => (E.S().minute || {})[id];
const $ = s => document.querySelector(s), here = () => location.hash.slice(1).split('/')[0] === 'talk', draw = () => { if (here()) AL.render(); };
const count = t => (t.match(/[\u0621-\u064A\u0671][\u0621-\u0652\u0670\u0671]*/g) || []).length;
const last = () => Object.values(E.S().minute || {}).reduce((n, r) => n + r.n, 0);
/* One you haven't had, or the one longest ago. */
const next = not => { const all = open().filter(q => q.id !== not), fresh = all.filter(q => !rec(q.id)); return fresh.length ? E.pick(fresh, 1)[0] : all.sort((a, b) => rec(a.id).t - rec(b.id).t)[0]; };
X.on = () => !!run;
X.page = () => {
  const r = run, n = last();
  if (!r) return open().length ? `<div class="card minute"><h2>A surprise question, 60 seconds</h2><p>You see a question and answer it aloud before the time runs out. Don’t plan it. Keep talking, and leave the mistakes for afterwards.</p><div class="row"><button class="btn p" data-min="new">Surprise me</button></div>${n ? `<p class="mut">${n === 1 ? 'One answer' : `${n} answers`} so far.</p>` : ''}</div>`
    : '<div class="card minute"><h2>A surprise question, 60 seconds</h2><p>This opens in Unit 6, once you can say a few sentences.</p><a class="btn p" href="#path">Go to your path</a></div>';
  const q = r.q, ask = `<p class="over">${r.round ? 'The same question again' : 'Your question'}</p><h2>${esc(q.en)}</h2><div class="mask-q"><span class="ar" lang="ar">${esc(q.ar)}</span>${AL.parts.say(q.ar, 'Play the question')}</div>${E.showTr() ? `<p class="tr">${esc(q.tr)}</p>` : ''}`;
  const ideas = `<p class="mut">If you get stuck: ${q.ideas.map(esc).join(', ')}.</p>`;
  if (r.phase === 'ready') return `<div class="card minute">${ask}<p>Answer in any kind of Arabic.</p><div class="row"><button class="btn p" data-min="go">Start talking</button>${r.round ? '' : '<button class="btn" data-min="new">Another question</button>'}<button class="btn" data-min="stop">Close</button></div></div>`;
  if (r.phase === 'on') return `<div class="card minute">${ask}<div class="rtime" id="mintime" role="timer">${left()}</div>${r.ears ? `<p class="ar cheard" id="minheard" lang="ar" dir="rtl">${esc(r.text)}</p>` : ''}${ideas}<div class="row"><button class="btn p" data-min="end">I’ve finished</button></div></div>`;
  const w = count(r.text), was = r.before;
  const hear = r.take ? `<button class="btn" data-min="hear">${I('play')} Hear yourself</button>` : '';
  const more = r.report ? `${X.reported(r)}` : r.busy ? '<p role="status">Claude is going through what you said…</p>'
    : E.canAI() ? `${r.problem ? `<p role="status">${esc(r.problem)}</p>` : ''}${r.ears && w ? '' : `<label class="minown">Write down roughly what you said, and Claude can correct it<textarea id="mintext" rows="3" lang="ar" dir="auto">${esc(r.typed || '')}</textarea></label>`}<div class="row"><button class="btn" data-min="check">Correct it with Claude</button></div>` : '';
  return `<div class="card minute">${ask}<p><b class="num">${r.used}</b> ${r.used === 1 ? 'second' : 'seconds'}${w ? ` and <b class="num">${w}</b> ${w === 1 ? 'word' : 'words'}${was ? `, ${w > was ? `${w - was} more than` : w < was ? `${was - w} fewer than` : 'the same as'} the first time` : ''}` : ''}.</p>
    ${r.text ? `<p class="ar cheard" lang="ar" dir="rtl">${esc(r.text)}</p>` : r.ears ? '<p class="mut">No words were heard. Check that the microphone is on, and try again.</p>' : ''}
    <div class="row">${hear}<button class="btn p" data-min="${r.round ? 'new' : 'again'}">${r.round ? 'Another question' : 'Answer it again'}</button>${r.round ? '<button class="btn" data-min="again">Answer it again</button>' : '<button class="btn" data-min="new">Another question</button>'}<button class="btn" data-min="stop">Done</button>${AL.steps.back()}</div>${more ? `<div class="minmore">${more}</div>` : ''}</div>`;
};
X.reported = r => `${AL.call.report(r.report, r.kept)}${r.report.fixes.length + r.report.better.length ? '<div class="row"><button class="btn" data-min="practise">Practise these aloud</button></div>' : ''}`;
const secs = () => Math.max(0, Math.ceil((run.until - Date.now()) / 1000)), left = () => { const s = secs(); return s === 60 ? '1:00' : '0:' + String(s).padStart(2, '0'); };
const tick = () => { if (!run || run.phase !== 'on') return clearInterval(clock); const t = $('#mintime'); if (t) t.textContent = left(); if (!secs()) end(); };
const begin = () => {
  const r = run; r.turn = {}; Object.assign(r, { phase: 'on', text: '', take: false, report: null, problem: '', typed: '', from: Date.now(), until: Date.now() + LONG * 1000, ears: E.canDictate() });
  E.quiet(); clearInterval(clock); clock = setInterval(tick, 250);
  if (r.ears) hear(r, r.turn); else if (E.canRecord()) E.recordTake((LONG + 3) * 1000).then(ok => { if (run === r) { r.take = ok; if (r.phase === 'after') draw(); } }).catch(() => { });
  draw(); window.scrollTo(0, 0);
};
/* Speech recognition may stop at a pause, so it is started again until the time is up. On claude.ai it lasts, and can only start from a press. */
const hear = async (r, turn) => {
  let tries = 0;
  while (run === r && r.turn === turn && r.phase === 'on' && secs() > 1) {
    const had = r.text, t0 = Date.now();
    try {
      const t = await E.listen(x => { if (r.turn !== turn || r.phase !== 'on') return; r.text = (had + ' ' + x).trim(); const h = $('#minheard'); if (h) h.textContent = r.text; }, null, { quiet: 0, wait: 0, max: secs() * 1000 });
      if (r.turn !== turn) return; r.text = (had + ' ' + t).trim(); if (E.canReplay()) r.take = true;
    } catch (e) { if (had || r.turn !== turn) break; r.ears = false; if (r.phase === 'on') draw(); break; }
    if (Date.now() - t0 < 800 && ++tries > 4) break;   /* it won't stay on */
  }
  if (run === r && r.turn === turn && r.phase === 'after') draw();
};
const end = () => {
  const r = run; if (!r || r.phase !== 'on') return; clearInterval(clock);
  r.used = Math.min(LONG, Math.max(1, Math.round((Date.now() - r.from) / 1000))); r.phase = 'after'; E.stopListening(); E.stopTake();
  if (r.used >= 10) { E.minuteDone(r.q.id, count(r.text)); E.award(10, '60-second answer'); E.stepDone('say'); E.save(); }
  draw();
};
const stop = () => { clearInterval(clock); if (run) { run.turn = {}; run.phase = 'gone'; } run = null; E.quiet(); E.stopListening(); E.stopTake(); };
const check = async () => {
  const r = run, box = $('#mintext'); if (box) r.typed = box.value.trim(); const text = box ? r.typed : r.text;
  if (!text) { r.problem = 'Write a few words first.'; return draw(); }
  r.busy = true; r.problem = ''; draw(); const v = AL.talk.variety(), turn = r.turn;
  try { const x = await AL.call.check([{ text, before: r.q.ar }], v, 'has just had 60 seconds to answer a question aloud', !box, ' They could answer in any kind of Arabic, so a mix of kinds is not a mistake.'); if (r.turn !== turn) return; r.report = x; r.kept = AL.call.keep(x.fixes, 'minute', v); }
  catch (e) { if (r.turn !== turn) return; r.problem = e && e.code === 'rate_limited' ? 'Claude is busy. Wait a moment, then try again.' : 'Couldn’t reach Claude. Try again.'; }
  r.busy = false; draw();
};
document.addEventListener('click', e => {
  const b = e.target.closest('[data-min]'); if (!b) return; const a = b.dataset.min;
  if (a === 'new') { const q = next(run && run.q.id); stop(); E.initTTS(); run = { q, round: 0, phase: 'ready', text: '' }; draw(); E.say(q.ar); }
  else if (a === 'stop') { stop(); draw(); }
  else if (!run) return;
  else if (a === 'go') begin();
  else if (a === 'end') end();
  else if (a === 'again') { run.before = count(run.text); run.round++; run.busy = false; begin(); }
  else if (a === 'hear') E.replay().then(ok => { if (!ok) AL.toast('There’s no recording to play.'); });
  else if (a === 'check') check();
  else if (a === 'practise') AL.call.practise(run.report, 'talk');
});
/* Leaving in the middle ends the answer. A finished one is still there on the way back. */
window.addEventListener('hashchange', () => { if (!here() && run && run.phase !== 'after') stop(); }, true);
})(window.AL = window.AL || {});
