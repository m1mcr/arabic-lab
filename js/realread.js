/* Arabic lab: Real-world reading (#realread). Menus, forms, tickets, signs and messages (D.REAL), with something to find in each. They open without
   vowel marks, as in real life. Progress is real[piece], the best share of tasks right, out of 100. */
(function (AL) {
const D = AL.D, E = AL.E, esc = E.esc, I = AL.L.I, X = AL.realread = {};
let at = null, marks = false, tap = null, ans = {}, help = false;
const piece = () => D.REAL.find(p => p.id === at), open = p => E.passed(p.req), best = id => (E.S().real || {})[id];
X.left = () => D.REAL.filter(p => open(p) && best(p.id) === undefined);
const show = ar => esc(marks ? ar : E.bare(ar));
/* Going to one piece from another page (Trip): X.open(id). */
X.open = id => { at = id; tap = null; ans = {}; help = false; if (location.hash === '#realread') AL.render(); else { X.coming = true; location.hash = 'realread'; } window.scrollTo(0, 0); };

const home = () => {
  const card = p => { const b = best(p.id); return `<button class="card scene rrcard" data-rr="open" data-p="${p.id}"><b>${esc(p.t)}</b><span class="mut">${b === undefined ? `${p.qs.length} things to find` : b === 100 ? 'Everything found' : `Best so far: ${b}%`}</span>${AL.parts.tags(p.tag)}</button>`; };
  const ready = D.REAL.filter(open), shut = D.REAL.filter(p => !open(p));
  return `${AL.parts.libHead('realread', 'Things you have to read when you’re out: a menu, a form, a ticket, a message. You don’t need every word, only the part you came for.')}
  ${ready.length ? `<div class="scenes">${ready.map(card).join('')}</div>` : ''}
  ${shut.length ? `<div class="sec"><h2>${ready.length ? 'Opening later' : 'These open as you pass units'}</h2><div class="card"><ul class="wlist sided">${shut.map(p => `<li class="wr"><div class="w-en"><b>${esc(p.t)}</b></div><div class="w-side">${AL.parts.tags(p.tag)}</div><small class="mut">After Unit ${esc(E.unit(p.req).n)}</small></li>`).join('')}</ul></div></div>` : ''}
  <p class="mut">Made up for this app, and not yet checked by a teacher.</p>`;
};
const tasks = p => p.qs.map((q, i) => ({ q: q[0], line: typeof q[1] === 'number' ? q[1] : null, opts: Array.isArray(q[1]) ? q[1] : null, i }));
const next = p => tasks(p).find(q => ans[q.i] === undefined);
const lineHtml = (p, l, i) => {
  const [k, ar, tr, en, ar2, tr2, en2] = l, cls = `rr-${k}${tap === i ? ' on' : ''}`;
  const word = (a, t, e) => `<span class="ar" lang="ar" data-line-en="${esc(e)}" data-line-tr="${esc(t)}">${show(a)}</span>`;
  return `<div class="${cls}" role="button" tabindex="0" data-rr="line" data-i="${i}">${word(ar, tr, en)}${ar2 ? word(ar2, tr2, en2) : k === 'f' ? '<i aria-hidden="true"></i>' : ''}</div>${tap === i && help ? `<div class="rrwhat"><b>${esc(en)}${en2 ? ` · ${esc(en2)}` : ''}</b> <span class="tr">${esc(tr)}${tr2 ? ` · ${esc(tr2)}` : ''}</span><button class="play sm" data-a="say" data-t="${esc(ar + (ar2 ? '، ' + ar2 : ''))}" aria-label="Play">${I('play')}</button></div>` : ''}`;
};
const order = q => { let h = 0; for (const c of at + q.i) h = (h * 31 + c.charCodeAt(0)) >>> 0; const o = [0, 1, 2]; return h % 3 ? h % 3 === 1 ? [1, 0, 2] : [2, 1, 0] : o; };
X.page = () => {
  const p = piece(); if (!p) return home();
  const q = next(p), all = tasks(p), right = all.filter(x => ans[x.i] === true).length;
  const task = q ? `<div class="card rrtask"><p class="over">${q.i + 1} of ${all.length}</p><h2>${esc(q.q)}</h2>${q.opts ? `<div class="chips">${order(q).map(o => `<button class="btn" data-rr="pick" data-o="${o}">${esc(q.opts[o])}</button>`).join('')}</div>` : '<p class="mut">Tap it on the page.</p>'}</div>`
    : `<div class="card pxend sage"><b class="num">${right} of ${all.length}</b><p>${right === all.length ? 'You found everything.' : 'Now tap the lines to see what they mean, then try again.'}</p><div class="row"><button class="btn${right === all.length ? '' : ' p'}" data-rr="open" data-p="${p.id}">Again</button><button class="btn${right === all.length ? ' p' : ''}" data-rr="back">Another one</button>${AL.steps.back()}</div></div>`;
  const last = X.said ? `<p class="rrsaid ${X.said.ok ? 'ok' : 'no'}" role="status">${X.said.ok ? '✓ Right.' : `✗ Not that one. ${esc(X.said.why)}`}</p>${AL.why.box(X.said.ask)}` : '';
  return `<header class="phead"><div class="ptop"><button class="crumb" data-rr="back">Real-world reading</button></div><div class="chead"><div>${AL.parts.tags(p.tag)}<h1>${esc(p.t)}</h1></div></div></header>
  <div class="px">${last}${task}
  <div class="ctls"><button class="btn sm${marks ? ' b' : ''}" data-rr="marks" aria-pressed="${marks}">Vowel marks</button>${q ? `<button class="btn sm${help ? ' b' : ''}" data-rr="help" aria-pressed="${help}">${help ? 'Tapping shows meanings' : 'Tap for meanings'}</button>` : ''}</div>
  <div class="rr rr-${p.look}${q && !help ? ' run-off' : ''}" dir="rtl">${p.lines.map((l, i) => lineHtml(p, l, i)).join('')}</div></div>`;
};
const answer = (p, q, ok, why, mine) => {
  ans[q.i] = ok; X.said = { ok, why, ask: ok ? null : { q: `They looked at a ${p.t.toLowerCase()} and had to find: ${q.q}`, right: why, mine, about: `What is on it: ${p.lines.map(l => `${l[1]} (${l[3]})${l[4] ? ` ${l[4]} (${l[6]})` : ''}`).join('; ')}`, tag: p.tag } }; E.skill('reading', ok); E.studied();
  if (!next(p)) { const pct = Math.round(100 * tasks(p).filter(x => ans[x.i]).length / p.qs.length), all = E.S().real = E.S().real || {}, was = all[p.id] || 0; all[p.id] = Math.max(was, pct); if (pct > was) E.award(Math.round((pct - was) / 10), 'Read: ' + p.t); E.stepDone('read'); help = true; tap = null; }
  E.save();
};
document.addEventListener('click', e => {
  const b = e.target.closest('[data-rr]'); if (!b) return; const a = b.dataset.rr, p = piece(), q = p && next(p);
  if (a !== 'marks' && a !== 'help') X.said = null;
  if (a === 'open') { at = b.dataset.p; tap = null; ans = {}; help = false; window.scrollTo(0, 0); }
  else if (a === 'back') { at = null; window.scrollTo(0, 0); }
  else if (a === 'marks') marks = !marks;
  else if (a === 'help') { help = !help; tap = null; }
  else if (a === 'pick') answer(p, q, +b.dataset.o === 0, `It was “${q.opts[0]}”.`, q.opts[+b.dataset.o]);
  else if (a === 'line') { const i = +b.dataset.i; if (help || !q) tap = tap === i ? null : i; else if (q.line !== null) answer(p, q, i === q.line, `It was “${p.lines[q.line][3]}”: ${E.bare(p.lines[q.line][1])}`, `${p.lines[i][1]} “${p.lines[i][3]}”`); else return; }
  const y = window.scrollY; AL.render(); if (a !== 'open' && a !== 'back') window.scrollTo(0, y);
  if (a === 'marks' || a === 'help') document.querySelector(`[data-rr=${a}]`).focus({ preventScroll: true });
});
document.addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && e.target.matches && e.target.matches('[data-rr=line]')) { e.preventDefault(); e.target.click(); } });
window.addEventListener('hashchange', () => { if (X.coming) { X.coming = false; return; } at = null; X.said = null; }, true);
})(window.AL = window.AL || {});
