/* Arabic lab: Write from memory (#write). Hear a letter or a short word, write it by hand with nothing to copy, then lay the right one over it and judge it yourself.
   The learner marks it themselves; Claude looks at writing on paper in js/handcheck.js. Answers move the item's place in the review schedule: E.grade(id, ok, { how: 'write' }). */
(function (AL) {
const D = AL.D, E = AL.E, esc = E.esc, I = AL.L.I, X = AL.write = {}, ROUND = 8;
const WHERE = { iso: ['on its own', 'by itself'], ini: ['at the start of a word', 'joined to the next letter'], med: ['in the middle of a word', 'joined on both sides'], fin: ['at the end of a word', 'joined to the letter before'] };
let run = null;
const lvl = it => (E.rec(it.id) || {}).lvl || 0;
const letters = () => Object.keys(D.LETTERS).map(c => E.ITEMS['L' + c]).filter(x => x && E.seen(x.id));
const words = () => { const met = new Set(letters().map(x => x.ar)); return Object.values(E.ITEMS).filter(x => ['word', 'root'].includes(x.kind) && x.tag === 'fusha' && E.seen(x.id) && !/[\s…]/.test(x.ar.trim()) && E.letters(x.ar).length >= 2 && E.letters(x.ar).length <= 5 && E.letters(x.ar).every(c => !D.LETTERS[c] || met.has(c))); };
/* Due ones first, then the weakest, with a little chance so rounds differ. */
const next = list => E.shuffle(list).sort((a, b) => E.isDue(b.id) - E.isDue(a.id) || lvl(a) - lvl(b)).slice(0, ROUND);
/* A letter is asked for on its own until it is fairly well known, then in the shapes it takes inside a word. */
const shapeOf = it => { const f = D.forms(it.ar), more = ['ini', 'med', 'fin'].filter(k => f[k] !== f.iso); return lvl(it) < 2 || !more.length ? 'iso' : E.pick(['iso', ...more], 1)[0]; };
const start = kind => { const list = next(kind === 'words' ? words() : letters()); if (!list.length) return; run = { kind, at: 0, n: list.length, right: 0, qs: E.shuffle(list).map(it => ({ it, shape: kind === 'words' ? null : shapeOf(it), lines: [] })) }; AL.render(); window.scrollTo(0, 0); say(); };
/* These letters, each in the shape given: [{ it, shape }]. Used by Check my handwriting. */
let asked = null;
X.open = list => { if (!list.length) return; asked = list; location.hash = 'write'; };
const say = () => { const q = run && run.qs[run.at]; if (q) { E.initTTS(); E.say(q.it.ar); } };
const target = q => q.shape ? D.forms(q.it.ar)[q.shape] : E.bare(q.it.ar);

const home = () => {
  const { libHead } = AL.parts, l = letters(), w = words();
  const card = (tint, t, about, kind, list, later) => `<div class="card opt-card ${tint}"><h3>${t}</h3><p class="mut">${about}</p><button class="btn${list.length ? ' p' : ''}" data-wr="start" data-k="${kind}" ${list.length ? '' : 'disabled'}>${list.length ? `Write ${Math.min(ROUND, list.length)}` : later}</button></div>`;
  return `${libHead('write', 'Hear it, write it by hand without looking, then compare. Writing a letter from memory fixes its shape better than typing or looking at it.')}
  <div class="grid g2">${card('peach', 'Letters', `${l.length} of ${Object.keys(D.LETTERS).length} letters met. Each one on its own first, then as it looks inside a word.`, 'letters', l, 'Meet letters in Unit 1 first')}
    ${card('sage', 'Short words', `${w.length} words of two to five letters that you have met. Leave out the vowel marks, as in most Arabic writing.`, 'words', w, 'Learn a few words first')}</div>
  <p class="note">Use a finger, a stylus or the mouse. Pen and paper is just as good: write there, then press Compare. Here you mark it yourself, so be honest. To have Claude look at your writing, use <a href="#handcheck">Check my handwriting</a>.</p>`;
};
X.page = () => {
  if (!run) return home();
  const r = run, q = r.qs[r.at], head = '<header class="phead"><div class="ptop"><button class="crumb" data-wr="stop">Write from memory</button></div></header>';
  if (!q) return `${head}<div class="px"><div class="card pxend peach"><b class="num">${r.right} of ${r.n}</b><p>written from memory first time. The ones you missed come back sooner in your reviews.</p><div class="row"><button class="btn p" data-wr="start" data-k="${r.kind}">Write more</button><button class="btn" data-wr="stop">Finish</button></div></div></div>`;
  const it = q.it, w = !q.shape;
  return `${head}<div class="px run-off"><div class="bar pxbar" role="img" aria-label="${r.at + 1} of ${r.qs.length}"><i style="width:${Math.round(100 * r.at / r.qs.length)}%"></i></div>
    <div class="card wask"><h2>${w ? esc(it.en) : `${esc(it.name)} <span class="tr">${esc(it.tr)}</span>`}</h2><p class="mut">${w ? `Write the word you hear${E.showTr() ? `: <span class="tr">${esc(it.tr)}</span>` : ''}` : `Write it as it looks <b>${WHERE[q.shape][0]}</b>, ${WHERE[q.shape][1]}`}</p>
      <div class="row pxbtns"><button class="btn sm" data-a="say" data-t="${esc(it.ar)}">${I('play')} Play</button>${q.open ? '' : '<button class="btn sm" data-wr="undo">Undo</button><button class="btn sm" data-wr="clear">Clear</button>'}</div>
      <canvas class="wpad${w ? ' wide' : ''}" id="wpad" width="${w ? 1200 : 700}" height="${w ? 600 : 700}" aria-label="Writing pad"></canvas>
      ${q.open ? `<div class="wans"><span class="ar" lang="ar">${esc(target(q))}</span>${w ? `<span class="ar" lang="ar">${esc(it.ar)}</span>` : ''}</div><p class="mut">${w ? `${E.letters(it.ar).length} letters, right to left. Check each one, its dots and where it joins.` : esc(it.tip)}</p>` : ''}</div>
    <div class="row pxbtns">${q.open ? '<button class="btn" data-wr="no">Not yet</button><button class="btn p" data-wr="yes">I got it right</button>' : '<button class="btn p" data-wr="show">Compare</button>'}</div></div>`;
};

/* ---------- the pad ---------- */
const css = v => getComputedStyle(document.body).getPropertyValue(v).trim();
/* A colour as the page shows it, because a canvas can't read light-dark(). */
const paint = v => { const s = document.createElement('span'); s.style.color = `var(${v})`; document.body.appendChild(s); const c = getComputedStyle(s).color; s.remove(); return c; };
/* Where the ink is, in a text drawn at 300px: { c, x, y, w, h }. */
const drawn = text => {
  const c = document.createElement('canvas'); c.width = 1800; c.height = 900; const x = c.getContext('2d', { willReadFrequently: true });
  x.font = '300px ' + css('--arf'); x.textAlign = 'center'; x.textBaseline = 'middle'; x.direction = 'rtl'; x.fillStyle = paint('--orange'); x.fillText(text, 900, 430);
  const d = x.getImageData(0, 0, 1800, 900).data; let x0 = 1800, x1 = -1, y0 = 900, y1 = -1;
  for (let j = 0; j < 900; j += 2) for (let i = 0; i < 1800; i += 2) if (d[4 * (j * 1800 + i) + 3] > 60) { if (i < x0) x0 = i; if (i > x1) x1 = i; if (j < y0) y0 = j; if (j > y1) y1 = j; }
  return x1 < 0 ? null : { c, x: x0, y: y0, w: x1 - x0 + 2, h: y1 - y0 + 2 };
};
const redraw = () => {
  const c = document.getElementById('wpad'), q = run && run.qs[run.at]; if (!c || !q) return; const x = c.getContext('2d'), W = c.width, H = c.height; x.clearRect(0, 0, W, H);
  if (q.open) {
    /* The right one, set to the size and place of what they wrote, or in the middle if they used paper. */
    const t = drawn(target(q)), p = q.lines.flat();
    if (t) {
      let cx = W / 2, cy = H / 2, k = Math.min(W * .7 / t.w, H * .6 / t.h);
      if (p.length > 1) { const xs = p.map(a => a[0]), ys = p.map(a => a[1]), w = Math.max(...xs) - Math.min(...xs), h = Math.max(...ys) - Math.min(...ys); if (Math.max(w, h) > 40) { cx = Math.min(...xs) + w / 2; cy = Math.min(...ys) + h / 2; k = Math.min(W * .9 / t.w, H * .9 / t.h, Math.sqrt((w * w + h * h) / (t.w * t.w + t.h * t.h))); } }
      const w = t.w * k, h = t.h * k; cx = Math.max(w / 2, Math.min(W - w / 2, cx)); cy = Math.max(h / 2, Math.min(H - h / 2, cy));
      x.globalAlpha = .5; x.drawImage(t.c, t.x, t.y, t.w, t.h, cx - w / 2, cy - h / 2, w, h); x.globalAlpha = 1;
    }
  }
  x.strokeStyle = x.fillStyle = getComputedStyle(c).color; x.lineWidth = q.open ? 9 : 18; x.lineCap = x.lineJoin = 'round';
  q.lines.forEach(l => { x.beginPath(); if (l.length < 3) { x.arc(l[0][0], l[0][1], q.open ? 9 : 13, 0, 7); x.fill(); return; } x.moveTo(...l[0]); l.slice(1).forEach(p => x.lineTo(...p)); x.stroke(); });
};
X.setup = () => {
  const c = document.getElementById('wpad'), q = run && run.qs[run.at]; if (!c || !q) return; redraw();
  if (document.fonts) document.fonts.ready.then(redraw);
  if (q.open) return; let line = null;
  const at = e => { const r = c.getBoundingClientRect(); return [(e.clientX - r.left) * c.width / r.width, (e.clientY - r.top) * c.height / r.height]; };
  c.onpointerdown = e => { e.preventDefault(); c.setPointerCapture(e.pointerId); line = [at(e)]; q.lines.push(line); redraw(); };
  c.onpointermove = e => { if (line) { line.push(at(e)); redraw(); } };
  c.onpointerup = c.onpointercancel = () => { line = null; };
};
document.addEventListener('click', e => {
  const b = e.target.closest('[data-wr]'); if (!b || b.disabled) return; const a = b.dataset.wr, q = run && run.qs[run.at];
  if (a === 'start') return start(b.dataset.k);
  if (a === 'undo') { q.lines.pop(); return redraw(); }
  if (a === 'clear') { q.lines = []; return redraw(); }
  if (a === 'stop') { E.quiet(); run = null; }
  else if (a === 'show') q.open = true;
  else {
    const ok = a === 'yes';
    if (!q.again) { E.grade(q.it.id, ok, { how: 'write' }); E.skill('writing', ok); if (ok) run.right++; }
    /* A missed one comes back at the end of the round, once. */
    if (!ok && !q.again) run.qs.push({ it: q.it, shape: q.shape, lines: [], again: true });
    run.at++; if (run.at === run.qs.length) { E.award(run.n, 'Wrote from memory'); E.checkBadges(); }
    E.save();
  }
  AL.render(); if (a === 'yes' || a === 'no') { window.scrollTo(0, 0); say(); }
  const to = document.querySelector({ show: '[data-wr=yes]' }[a] || 'none'); if (to) to.focus({ preventScroll: true });
});
window.addEventListener('hashchange', () => { run = asked ? { kind: 'letters', at: 0, n: asked.length, right: 0, qs: asked.map(q => ({ it: q.it, shape: q.shape, lines: [] })) } : null; if (asked) setTimeout(say, 300); asked = null; }, true);
})(window.AL = window.AL || {});
