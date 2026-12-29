/* Arabic lab: Ink (#ink, a tab of Review). The learner's words, written on pages from right to left. A word fades as its review comes closer (AL.front.ink), and
   reviewing it writes it again. #ink/u13 is one unit, closer; a word pressed there opens with its letters. #ink/choose is the practice line: the most faded words
   come down to it, and any word can be pressed or dragged on or off. The Qur'an's own words are left out: verses don't fade and aren't moved about. */
(function (AL) {
const E = AL.E, D = AL.D, L = AL.L, F = AL.front, esc = E.esc, $ = s => document.querySelector(s), all = s => [...document.querySelectorAll(s)], X = AL.ink = {};
const MOST = 30, plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
let sel = null, how = 30, kind = '', swap = {}, before = null, wrote = null, crumb = '';   /* swap: words the learner moved: true on the line, false off it */
const at = () => location.hash.slice(1).split('/')[1] || '';
const word = (id, tag, more = '') => { const x = E.item(id) || E.ITEMS[id], i = F.ink(id), wet = wrote && wrote.has(id) && ((E.rec(id) || {}).last || 0) >= wrote.at; return `<${tag} class="ar inkw${i.due ? ' due' : ''}${i.met ? '' : ' un'}${wet ? ' wet' : ''}" data-w="${esc(id)}" style="--k:${i.k}"${more}>${esc(x.ar)}</${tag}>`; };

/* ---------- every page ---------- */
const STAGE = [['Script and sounds', 0, 5], ['Foundations', 5, 18], ['Towards independence', 18, 99]];
const paper = (title, note, body) => `<section class="ipage"><div class="card isheet" dir="rtl">${body}</div><h2>${esc(title)}</h2><p class="mut">${note}</p></section>`;
const writes = x => x.ar && x.kind !== 'pair' && !x.extra && !F.quran(x);
const unit = u => { const xs = (E.unitItems[u.id] || []).filter(writes), met = xs.filter(x => E.seen(x.id)), due = met.filter(x => E.isDue(x.id)).length; if (!xs.length || !E.unlocked(u.id) && !met.length) return null;
  return { met: met.length, html: `<a class="iunit" href="#ink/${u.id}" aria-label="${esc(u.title)}: ${met.length} of ${xs.length} met${due ? `, ${due} fading` : ''}"><span aria-hidden="true">${xs.map(x => word(x.id, 'span')).join(' ')}</span></a>` }; };
const pages = () => {
  const trunk = D.UNITS.filter(u => !u.branch), sets = [...STAGE.map(([t, a, b]) => [t, trunk.slice(a, b)]), ['Egyptian', D.UNITS.filter(u => u.branch === 'B')], ['Levantine', D.UNITS.filter(u => u.branch === 'C')], ['The body and the clinic', D.UNITS.filter(u => u.branch === 'D')]];
  const out = sets.map(([t, us]) => { const xs = us.map(unit).filter(Boolean), met = xs.reduce((n, x) => n + x.met, 0); return met ? paper(t, `${plural(met, 'word')} in ink`, xs.map(x => x.html).join('')) : ''; });
  const rest = F.inked().filter(id => { const x = E.item(id); return !x.unit || x.extra || !(E.unitItems[x.unit] || []).includes(x); });
  if (rest.length) out.push(paper('From everywhere else', `${plural(rest.length, 'word')} from the news, stories and your own lists`, `<div class="iunit" aria-hidden="true">${rest.slice(0, 400).map(id => word(id, 'span')).join(' ')}</div>`));
  return out.join('');
};
const home = head => {
  const ids = F.inked(), due = ids.filter(E.isDue).length;
  if (!ids.length) return `${head('ink', 'Ink', 'Your Arabic, written in ink.')}<div class="card"><p>Every word you learn is written here. It fades as you start to forget it, and reviewing it brings the ink back.</p><a class="btn p" href="#path">Start your first lesson</a></div>`;
  return `${head('ink', due ? `${plural(due, 'word')} ${due === 1 ? 'is' : 'are'} fading` : 'Your ink is dark', 'Every word you know is in ink. It fades until the day it is due, and reviewing it brings the ink back. Words in the strong colour are ready now, and the faintest are ones you haven’t met.')}
  <div class="row igo"><a class="btn p" href="#ink/choose">Choose what to practise</a>${due ? '<button class="btn" data-a="daily">Daily 5</button>' : ''}<span class="mut">Press a page to look closer.</span></div>
  <div class="ipages" dir="rtl" tabindex="0" role="group" aria-label="Your pages, from right to left">${pages().replace(/<h2>/g, '<h2 dir="ltr">').replace(/<p class="mut">/g, '<p class="mut" dir="ltr">')}</div>`;
};

/* ---------- one unit, and one word ---------- */
const bits = ar => { const cs = ar.match(/\p{L}\p{M}*/gu) || [], joins = c => !D.NONJOIN.has(c[0]) && !'ةءأإآىؤ'.includes(c[0]); return cs.map((c, i) => `<span class="ar">${i && joins(cs[i - 1]) && c[0] !== 'ء' ? 'ـ' : ''}${esc(c)}${i < cs.length - 1 && joins(c) && cs[i + 1][0] !== 'ء' ? 'ـ' : ''}</span>`).join(''); };
const when = id => { const r = E.rec(id); if (!r) return 'You haven’t met this word yet.'; if (E.isDue(id)) return 'Ready to review now.'; const n = Math.max(1, Math.round((new Date(r.due) - new Date(E.today())) / 864e5)); return `Comes back in ${plural(n, 'day')}.`; };
const open = id => { const x = E.item(id) || E.ITEMS[id], one = !/ /.test(x.ar) && x.ar.length > 1; return `<section class="card iword" aria-live="polite"><button class="btn sm" data-ink="shut">Close</button><div class="ar ibig" data-big="${esc(id)}">${esc(x.ar)}</div><p class="ien">${esc(x.en)}</p><p class="row"><span class="tr">${esc(x.tr)}</span>${AL.parts.say(x.ar)}</p>${one ? `<div class="ibits" dir="rtl" aria-hidden="true">${bits(x.ar)}</div>` : ''}<p class="mut">${when(id)}</p></section>`; };
const near = (u, head) => {
  const xs = (E.unitItems[u.id] || []).filter(writes), met = xs.filter(x => E.seen(x.id)).length; if (!xs.some(x => x.id === sel)) sel = null;
  return `<header class="phead ph"><a class="crumb" href="#ink">Ink</a><h1>${esc(u.title)}</h1><p class="lead">${met} of ${plural(xs.length, 'word')} in ink. Press one to see its letters.</p></header>
  ${sel ? open(sel) : ''}<div class="card isheet iclose" dir="rtl">${xs.map(x => word(x.id, 'button', ` data-ink="word" aria-label="${esc(x.en)}" aria-pressed="${sel === x.id}"`)).join('')}</div>`;
};

/* ---------- the practice line ---------- */
const KINDS = { '': 'Every kind', course: 'Course', news: 'News', verb: 'Verbs', many: 'Several meanings', story: 'Stories', saved: 'Saved', partner: 'Partners', twin: 'Opposites' };
/* The words that can go on the line, most faded first, and which are on it. how: 0 takes only the most faded, 100 every word. */
const chosen = () => {
  const list = F.inked().filter(id => (!kind || E.kindOf(id) === kind) && !['letter', 'mark'].includes(E.item(id).kind)).map(id => ({ id, i: F.ink(id) })).sort((a, b) => (b.i.due - a.i.due) || a.i.k - b.i.k), got = new Set();
  const pool = list.filter(x => { const k = E.norm(E.item(x.id).ar); if (got.has(k)) return false; got.add(k); return true; }).slice(0, 90), limit = .3 + .7 * how / 100, on = [];
  for (const x of pool) if (swap[x.id] === true) on.push(x); for (const x of pool) if (on.length < MOST && swap[x.id] === undefined && (x.i.due ? how > 0 : x.i.k <= limit - .15)) on.push(x);
  return { pool: pool.filter(x => !on.includes(x)), on };
};
const say = () => how < 25 ? 'Almost gone' : how < 60 ? 'Half faded' : how < 90 ? 'A little faded' : 'Any word';
const choose = () => {
  const { pool, on } = chosen(), kinds = Object.keys(KINDS).filter(k => !k || F.inked().some(id => E.kindOf(id) === k)), mins = Math.max(1, Math.round(on.length / 4)), w = x => word(x.id, 'button', ` data-ink="flip" aria-label="${esc(E.item(x.id).ar)}, ${esc(E.item(x.id).en)}"`);
  return `<header class="phead ph"><a class="crumb" href="#ink">Ink</a><h1>${on.length ? `${plural(on.length, 'word')}, ${plural(mins, 'minute')}` : 'Choose your words'}</h1><p class="lead">Slide to say how faded, and matching words come down to the line. Press or drag any word to move it yourself.</p></header>
  <div class="ichoose"><div class="card isheet ipool" dir="rtl" data-drop="off">${pool.map(w).join('') || '<p class="mut" dir="ltr">Every word is on the line.</p>'}</div>
  <div class="iline" dir="rtl" data-drop="on" role="group" aria-label="Your practice line">${on.map(w).join('') || '<p class="mut" dir="ltr">Nothing here yet.</p>'}</div>
  <div class="card iset"><label for="ihow"><b>How faded</b><span class="mut">${say()}</span></label><input type="range" id="ihow" min="0" max="100" step="5" value="${how}" aria-valuetext="${say()}">
    ${kinds.length > 2 ? `<b>Kind of word</b><div class="chips">${kinds.map(k => `<button class="pill" data-ink="kind" data-k="${k}" aria-pressed="${k === kind}">${KINDS[k]}</button>`).join('')}</div>` : ''}
    <button class="btn p" data-ink="go"${on.length ? '' : ' disabled'}>Practise ${plural(on.length, 'word')}</button>${Object.keys(swap).length ? '<button class="lnk" data-ink="reset">Undo my changes</button>' : ''}</div></div>`;
};
X.page = head => { const a = at(), u = a && E.unit(a); if (a !== crumb) { crumb = a; sel = null; } return a === 'choose' && F.inked().length ? choose() : u && !F.quran({ unit: a, ar: '' }) ? near(u) : home(head); };

/* ---------- movement ----------
   A word that is somewhere else after a change goes there from where it was, also when it was still on its way. */
const EASE = 'cubic-bezier(.2,.8,.2,1)';
const mark = () => { before = new Map(all('.iclose .inkw,.ichoose .inkw,.ibig').map(x => [x.dataset.w || x.dataset.big, x.getBoundingClientRect()])); };
const change = fn => { mark(); fn(); AL.render(); };
X.drawn = () => {
  const old = before; before = null;
  if (old && !F.still()) { const go = []; for (const x of all('.iclose .inkw,.ichoose .inkw,.ibig')) { const a = old.get(x.dataset.w || x.dataset.big), b = a && x.getBoundingClientRect(); if (a && b.height && Math.abs(a.left - b.left) + Math.abs(a.top - b.top) > 2) go.push([x, a, b]); }
    go.forEach(([x, a, b]) => { x.getAnimations().forEach(n => n.cancel()); x.animate([{ transformOrigin: '0 0', transform: `translate(${a.left - b.left}px,${a.top - b.top}px) scale(${a.height / b.height})` }, { transformOrigin: '0 0', transform: 'none' }], { duration: 520, easing: EASE }); }); }
  if (wrote && document.querySelector('.wet')) { const w = wrote; setTimeout(() => { if (wrote === w) wrote = null; }, 1500); }
};
/* Dragging. A press that hardly moves is a press. A finger that goes up or down first scrolls the page (touch-action in the style below). */
let drag = null, dragged = false;   /* the press that ends a drag isn't a press */
document.addEventListener('pointerdown', e => { const x = e.target.closest('.ichoose .inkw'); if (x && e.button === 0) drag = { x, id: x.dataset.w, X: e.clientX, Y: e.clientY, on: false }; });
document.addEventListener('pointermove', e => {
  if (!drag) return; const dx = e.clientX - drag.X, dy = e.clientY - drag.Y; if (!drag.on) { if (Math.hypot(dx, dy) < 7) return; drag.on = true; drag.x.classList.add('held'); try { drag.x.setPointerCapture(e.pointerId); } catch (err) { } }
  drag.x.style.transform = `translate(${dx}px,${dy}px) scale(1.12)`; const l = $('.iline'), r = l && l.getBoundingClientRect(); if (l) l.classList.toggle('over', e.clientY > r.top - 20 && e.clientY < r.bottom + 20);
});
const drop = e => {
  const d = drag; drag = null; if (!d || !d.on) return; dragged = true; setTimeout(() => { dragged = false; }); const l = $('.iline'), r = l && l.getBoundingClientRect(), over = r && e.type === 'pointerup' && e.clientY > r.top - 20 && e.clientY < r.bottom + 20, was = !!d.x.closest('.iline');
  mark(); d.x.classList.remove('held'); d.x.style.transform = ''; if (l) l.classList.remove('over'); if (e.type === 'pointerup' && over !== was) swap[d.id] = !!over; AL.render();
};
document.addEventListener('pointerup', drop); document.addEventListener('pointercancel', drop);
document.addEventListener('input', e => { if (e.target.id !== 'ihow') return; const v = +e.target.value; change(() => { how = v; }); });
document.addEventListener('click', e => {
  const b = e.target.closest('[data-ink]'); if (!b || L.active() || dragged) return; const a = b.dataset.ink, id = b.dataset.w;
  if (a === 'word') { change(() => { sel = sel === id ? null : id; }); const c = $('.iword'); if (c) c.scrollIntoView({ block: 'nearest', behavior: F.still() ? 'auto' : 'smooth' }); }
  else if (a === 'shut') { const was = sel; change(() => { sel = null; }); const to = all('.iclose .inkw').find(x => x.dataset.w === was); if (to) to.focus({ preventScroll: true }); }
  else if (a === 'flip') { const on = !b.closest('.iline'); change(() => { swap[id] = on; }); const to = all('.ichoose .inkw').find(x => x.dataset.w === id); if (to) to.focus({ preventScroll: true }); }
  else if (a === 'kind') change(() => { kind = b.dataset.k; });
  else if (a === 'reset') change(() => { swap = {}; });
  else if (a === 'go') { const ids = chosen().on.map(x => x.id); if (!ids.length) return; wrote = new Set(ids); wrote.at = Date.now(); swap = {}; history.replaceState(history.state, '', '#ink'); AL.place.renamed();
    L.start({ title: 'Ink', mode: 'review', easy: true, limit: ids.length, kind: null, steps: E.shuffle(ids).map(x => ({ kind: 'q', it: E.item(x), type: null, mode: 'review' })) }); }
});

const css = document.createElement('style'); css.textContent = `
.igo{align-items:center;margin-bottom:18px}.ipages{display:flex;gap:22px;overflow-x:auto;padding:6px var(--gut,4px) 14px;margin:0 calc(-1*var(--gut,4px));scrollbar-width:thin;scroll-snap-type:x proximity}.ipage{flex:1 0 clamp(270px,30vw,420px);max-width:640px;scroll-snap-align:start}.ipage h2{margin:14px 4px 0;font-size:18px;text-align:right}.ipage p{margin:2px 4px 0;font-size:14px;text-align:right}
#main .card.isheet.isheet.isheet{--t:var(--card);padding:20px 22px;border-radius:14px}.ipage .isheet{height:min(56vh,520px);overflow:hidden auto;scrollbar-width:none}
.iunit{display:block;padding:7px 10px;margin:0 -10px;border-radius:12px;color:inherit;text-decoration:none;font-size:21px;line-height:1.75}.iunit .ar{font-size:inherit;line-height:inherit;margin-left:.35em}a.iunit:hover{background:var(--pan)}
button.inkw{border:0;background:none;padding:2px 9px;border-radius:12px;font-family:var(--arf);font-size:var(--w,34px);line-height:1.6;cursor:pointer}button.inkw:hover{background:var(--pan)}
#main .card.isheet.isheet.isheet.iclose{display:flex;flex-wrap:wrap;gap:6px 14px;padding:28px 30px;--w:clamp(30px,3.6vw,46px)}.iclose .inkw[aria-pressed=true]{background:var(--pan2)}.iclose .inkw.un{color:color-mix(in oklab,var(--ink) 34%,var(--card))}
#main .card.iword.iword.iword{--t:var(--hon);position:relative;margin-bottom:14px;padding:18px 24px 22px;text-align:center}.iword .btn{position:absolute;right:16px;top:16px}.ibig{display:inline-block;font-size:clamp(64px,11vw,132px);line-height:1.8}.ien{margin:0;font:700 26px var(--hf)}.iword .row{justify-content:center;align-items:center;margin:4px 0 0}.ibits{display:flex;justify-content:center;gap:26px;margin:12px 0 4px}.ibits .ar{font-size:40px;line-height:1.7}
.ichoose{display:grid;grid-template-columns:minmax(0,1fr) 300px;gap:14px 24px;align-items:start}#main .card.isheet.isheet.isheet.ipool{display:flex;flex-wrap:wrap;align-content:flex-start;gap:0 6px;height:min(38vh,340px);overflow:hidden auto;--w:27px}.ichoose .inkw{touch-action:pan-y;user-select:none;-webkit-user-select:none}
.iline{display:flex;flex-wrap:wrap;gap:0 8px;grid-column:1;min-height:92px;align-content:flex-end;border-bottom:2.5px solid var(--orange);border-radius:12px 12px 0 0;--w:32px;transition:background .2s}.iline.over{background:var(--pan2)}.iline p,.ipool p{margin:auto}.held{position:relative;z-index:30;transition:none;cursor:grabbing}
#main .card.iset.iset.iset{--t:var(--peach);grid-area:1/2/3/3;display:grid;gap:14px}.iset label{display:flex;justify-content:space-between}.iset input{width:100%;accent-color:var(--orange)}.iset .chips{margin:0}
@media(max-width:860px){.ipage{flex:0 0 78vw}.ipage .isheet{height:46vh}.ichoose{grid-template-columns:minmax(0,1fr)}#main .card.iset.iset.iset{grid-area:auto}#main .card.isheet.isheet.isheet.ipool{height:26vh;padding:12px 14px;--w:25px}.iline{--w:28px}#main .card.isheet.isheet.isheet.iclose{padding:18px;gap:2px 6px}.ibits{gap:14px}.iword .btn{position:static;float:right}}
html:not([data-motion=off]) .wet{animation:ink-write 1.1s ${EASE} .25s backwards}@keyframes ink-write{from{clip-path:inset(-20% 0 -20% 100%)}to{clip-path:inset(-20% 0 -20% 0)}}@media(prefers-reduced-motion:reduce){html .wet{animation:none!important}}`;
document.head.append(css);
})(window.AL = window.AL || {});
