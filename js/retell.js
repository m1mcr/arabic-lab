/* Arabic lab: Tell it back (#retell). Say a story you have read in your own words, three times, with less time and less help each time.
   Nothing scores it. With a microphone and no speech recognition the last try can be played back (E.recordTake). */
(function (AL) {
const D = AL.D, E = AL.E, esc = E.esc, I = AL.L.I, X = AL.retell = {};
const TIME = [12, 9, 6];   /* seconds a line, each time */
const HELP = ['the story in English, and its main words', 'only the main words', 'only the title and the lines you marked'];
let run = null, clock = null;
const story = id => D.STORIES.find(s => s.id === id), rec = id => (E.S().retold || {})[id];
const secs = (st, n) => Math.round(st.lines.length * TIME[n] / 5) * 5, mmss = s => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
/* The words that carry each line: its two longest, leaving out the little ones. */
const keys = st => E.pieces(st).map(l => l.filter(p => p.src !== 'common' && E.letters(p.text).length > 2).map((p, i) => [p, i]).sort(([a, i], [b, j]) => E.letters(b.text).length - E.letters(a.text).length || i - j).slice(0, 2).sort((a, b) => a[1] - b[1]).map(([p]) => p.text.replace(/[؟،.!:«»]/g, '')));
const shown = (st, ar) => st.tag === 'fusha' ? E.vow(ar, { tag: 'fusha' }) : ar;
const stop = () => { clearInterval(clock); clock = null; E.stopTake(); };

const read = () => D.STORIES.filter(st => { const r = (E.S().stories || {})[st.id]; return E.storyOpen(st) && r && (r.read || r.listen); });
const home = () => {
  const { libHead, wlist, tags } = AL.parts, list = read().sort((a, b) => ((rec(a.id) || {}).n || 0) - ((rec(b.id) || {}).n || 0));
  return `${libHead('retell', 'Pick a story you have read and say it aloud in your own words, three times. Each time you get less time and less help, so the words have to come faster.')}
  <div class="card"><h3>Why three times?</h3><p style="margin:0">Finding the words is hard the first time. Saying the same thing again frees your attention, so you pause less and say more. In studies this helped most once learners could already make sentences. Mistakes don’t matter here.</p></div>
  <div class="sec"><h2>Stories you have read</h2>${list.length ? `<div class="card">${wlist(list.map(st => { const n = (rec(st.id) || {}).n; return `<li class="wr"><div class="w-en"><b>${esc(st.t)}</b><small>${st.lines.length} lines${n ? ` · told back ${n === 1 ? 'once' : n + ' times'}` : ''}</small></div><div class="w-side">${tags(st.tag)}</div><div class="w-ar"><span class="ar">${esc(st.ar)}</span></div><button class="btn sm${n ? '' : ' p'}" data-rt="open" data-s="${st.id}">Tell it</button></li>`; }), 'sided')}</div>`
    : `<div class="card"><p>Read a story first, then come back and tell it.</p><a class="btn p" href="#stories">Choose a story</a></div>`}</div>`;
};
/* At the end of a story, unless they turned it off in Settings. */
X.offer = st => E.S().settings.retell === 'off' ? '' : `<div class="card sage learnbar" style="margin-top:16px"><div><b>Now tell it back</b><span class="mut">Say the story in your own words, three times. About ${Math.ceil((secs(st, 0) + secs(st, 1) + secs(st, 2)) / 60)} minutes.</span></div><button class="btn" data-rt="open" data-s="${st.id}">Tell it back</button></div>`;

const help = (st, n) => {
  const k = keys(st), row = (l, i) => `<li>${n ? '' : `<span>${esc(l[3])}</span>`}<span class="ar" lang="ar" dir="rtl">${k[i].map(w => esc(shown(st, w))).join(' · ')}</span></li>`;
  if (n > 1) return run.fix.size ? `<ul class="rhelp">${st.lines.map((l, i) => run.fix.has(i) ? row(l, i) : '').join('')}</ul>` : '';
  return `<ul class="rhelp">${st.lines.map((l, i) => n && !k[i].length ? '' : row(l, i)).join('')}</ul>`;
};
X.page = () => {
  if (!run) return home();
  const r = run, st = story(r.id), done = r.n > 2;
  const steps = `<ol class="rsteps">${TIME.map((_, i) => `<li class="${i < r.n ? 'did' : i === r.n ? 'on' : ''}">${i < r.n ? '✓ ' : ''}${['First', 'Second', 'Third'][i]} time <span>${mmss(secs(st, i))}</span></li>`).join('')}</ol>`;
  const take = r.take && !r.on ? `<button class="btn" data-rt="hear">${I('play')} Hear yourself</button>` : '';
  /* Between tries: check against the story, and mark what to put right next time. */
  const check = r.n && !done && !r.on ? `<div class="card"><h3>Before the next time, check yourself</h3><p>Read the story through. Mark any line you left out or got stuck on, and say it aloud once.</p><ul class="rcheck">${st.lines.map((l, i) => `<li><button class="btn sm${r.fix.has(i) ? ' b' : ''}" data-rt="fix" data-i="${i}" aria-pressed="${r.fix.has(i)}" aria-label="Line ${i + 1}: ${r.fix.has(i) ? 'marked' : 'mark it'}">${r.fix.has(i) ? 'Marked' : 'Mark'}</button><div><span class="ar" lang="ar">${esc(shown(st, l[1]))}</span><span class="mut">${esc(l[3])}</span></div><button class="play sm" data-a="say" data-t="${esc(l[1])}" aria-label="Play line ${i + 1}">${I('play')}</button></li>`).join('')}</ul></div>` : '';
  const text = r.text && !check ? `<div class="card"><h3>The story</h3>${AL.parts.wlist(st.lines.map(l => AL.parts.wrow({ ar: l[1], arHtml: esc(shown(st, l[1])), en: l[3] })), 'long')}</div>` : '';
  return `<header class="phead"><div class="ptop"><button class="crumb" data-rt="stop">Tell it back</button></div><div class="chead"><h1>${esc(st.t)}</h1><span class="ar">${esc(st.ar)}</span></div></header>
  <div class="px">${steps}${done ? `<div class="card pxend peach"><b class="num">3 times</b><p>You told the whole story three times, each time faster.</p><div class="row">${take}<button class="btn" data-rt="open" data-s="${st.id}">Tell it again</button><button class="btn p" data-rt="stop">Another story</button>${AL.steps.back()}</div></div>`
    : `<div class="card" style="text-align:center">${r.on ? `<p class="mut" style="margin:0">Tell the story now. Keep going, even with mistakes.</p><div class="rtime" id="rtime" role="timer">${mmss(r.left)}</div><button class="btn p" data-rt="end">I’ve finished</button>`
      : `<h2>${r.n ? 'Tell the same story again' : 'Tell the story in Arabic'}</h2><p>${r.n ? 'This time there is less help and less time. Check yourself below first.' : 'Say as much as you can, in your own words.'} You have <b>${secs(st, r.n)} seconds</b>. You will see: ${HELP[r.n]}.</p><div class="row pxbtns">${take}${r.n ? '' : `<button class="btn" data-rt="text" aria-pressed="${!!r.text}">${r.text ? 'Hide' : 'Look at'} the story</button>`}<button class="btn p" data-rt="go">Start</button></div>`}
      ${r.on ? help(st, r.n) : ''}</div>`}${r.on ? '' : check + text}</div>`;
};
const tick = () => { if (!run || !run.on) return stop(); run.left = Math.max(0, Math.ceil((run.until - Date.now()) / 1000)); const t = document.getElementById('rtime'); if (t) t.textContent = mmss(run.left); if (!run.left) { end(); AL.render(); } };
const end = () => {
  if (!run || !run.on) return; const r = run; stop(); r.on = false; r.n++;
  if (r.n > 2) { E.retoldDone(r.id); E.stepDone('say'); E.award(15, 'Told back: ' + story(r.id).t); E.checkBadges(); E.save(); }
};
document.addEventListener('click', e => {
  const b = e.target.closest('[data-rt]'); if (!b) return; const a = b.dataset.rt;
  if (a === 'hear') { E.replay().then(ok => { if (!ok) AL.toast('There’s no recording to play.'); }); return; }
  if (a === 'open') { stop(); run = { id: b.dataset.s, n: 0, on: false, text: false, take: false, fix: new Set() }; window.scrollTo(0, 0); if (location.hash !== '#retell') { X.coming = true; location.hash = 'retell'; return; } }
  else if (a === 'stop') { stop(); run = null; }
  else if (a === 'text') run.text = !run.text;
  else if (a === 'fix') { const i = +b.dataset.i; if (!run.fix.delete(i)) run.fix.add(i); }
  else if (a === 'go') {
    const r = run, s = secs(story(r.id), r.n); Object.assign(r, { on: true, text: false, take: false, left: s, until: Date.now() + s * 1000 });
    E.quiet(); clearInterval(clock); clock = setInterval(tick, 250); window.scrollTo(0, 0);
    if (E.canRecord()) E.recordTake((s + 5) * 1000).then(ok => { r.take = ok; if (run === r && !r.on) AL.render(); }).catch(() => { });
  }
  else if (a === 'end') end();
  AL.render();
  const to = document.querySelector({ go: '[data-rt=end]', end: '[data-rt=go],.pxend .btn', open: '[data-rt=go]' }[a] || 'none'); if (to) to.focus({ preventScroll: true });
});
/* Leaving the page stops the clock and the microphone. */
window.addEventListener('hashchange', () => { if (X.coming) { X.coming = false; return; } stop(); run = null; }, true);
})(window.AL = window.AL || {});
