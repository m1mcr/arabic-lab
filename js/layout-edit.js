/* Arabic lab: Edit layout. While it is on, the blocks of the main pages (js/layout.js) can be dragged, moved, resized, renamed and hidden, blocks from other
   pages and shortcuts can be added, and the menu can be put in order. Nothing on the page itself can be pressed until Done.
   Loaded by js/load.js when it is first opened. */
(function (AL) {
const E = AL.E, esc = E.esc, X = AL.layout, Y = X.edit = {}, $ = s => document.querySelector(s);
const route = () => { const r = location.hash.slice(1).split('/')[0] || 'path'; return Object.prototype.hasOwnProperty.call(X.PAGES, r) ? r : 'path'; };
const copy = v => JSON.parse(JSON.stringify(v));

/* ---------- changing it ---------- */
let past = [], next = [];
const put = v => { E.S().layout = v; E.save(); AL.render(); bar(); };
/* fn changes the layout of one page, or of the menu. */
const change = (k, fn) => {
  const all = copy(E.S().layout || {}), m = X.saved(k), tools = copy(E.S().settings.tools || {}); past.push([copy(all), tools]); if (past.length > 50) past.shift(); next = [];
  fn(m); const out = { t: Date.now() }; for (const [f, v] of Object.entries(m)) if (Object.keys(v).length) out[f] = v;
  all[k] = out; put(all);
};
/* Going back is a new change to the pages that differ, so that it also wins on the other devices. */
const step = (a, b) => {
  if (!a.length) return; const now = copy(E.S().layout || {}); b.push([now, copy(E.S().settings.tools || {})]); const [to, tools] = a.pop();
  for (const k of new Set([...Object.keys(now), ...Object.keys(to)])) if (JSON.stringify(now[k]) !== JSON.stringify(to[k])) to[k] = Object.assign({}, to[k], { t: Date.now() });
  E.S().settings.tools = tools; put(to);
};
const swap = (list, k, by) => { const i = list.indexOf(k), j = i + by; if (i < 0 || j < 0 || j >= list.length) return list; const out = [...list]; out[i] = list[j]; out[j] = k; return out; };
/* The order of all the blocks after the ones on the page were put in the order shown: the others keep their places. */
const placed = (all, shown) => { let i = 0; return all.map(k => shown.includes(k) ? shown[i++] : k); };
const onPage = () => [...document.querySelectorAll('.lay>.bk')].map(x => x.dataset.bk);
const cardsIn = b => { const el = document.querySelector(`.bk[data-bk="${b}"]`); return el ? [...el.querySelectorAll('[data-bi]')].map(x => x.dataset.bi) : []; };

/* ---------- the tools on each block ---------- */
const btn = (act, k, label, text, c, off) => `<button type="button" data-lay="${act}" data-k="${esc(k)}"${c ? ` data-c="${esc(c)}"` : ''} aria-label="${esc(label)}" title="${esc(label)}"${off ? ' disabled' : ''}>${text}</button>`;
const GRIP = '<span class="bk-g" aria-hidden="true"><svg viewBox="0 0 10 16"><circle cx="2" cy="2" r="1.5"/><circle cx="8" cy="2" r="1.5"/><circle cx="2" cy="8" r="1.5"/><circle cx="8" cy="8" r="1.5"/><circle cx="2" cy="14" r="1.5"/><circle cx="8" cy="14" r="1.5"/></svg></span>';
/* What js/layout.js has put in a block, with its tools. */
Y.dress = (r, k, out) => {
  const m = X.saved(r), name = m.n[k] || X.info(r, k)[0], w = X.width(r, k), el = out.firstElementChild, inside = k.includes('/') && el ? el.firstElementChild : el;
  out.querySelectorAll('a,button,input,select,textarea,summary,[tabindex]').forEach(x => x.setAttribute('tabindex', '-1'));
  const cards = [...out.querySelectorAll('[data-bi]')], many = cards.length > 1;
  cards.forEach((c, i) => {
    const id = c.dataset.bi, off = X.cardOff(r, k, id), title = (c.querySelector('b,h3,.mut') || c).textContent.trim(); c.classList.add('bi'); if (off) c.classList.add('off');
    c.insertAdjacentHTML('beforeend', `<span class="bi-t">${GRIP}${many ? btn('cup', k, `Move ${title} back`, '←', id, !i) + btn('cdown', k, `Move ${title} forward`, '→', id, i === cards.length - 1) : ''}${btn('chide', k, `${off ? 'Show' : 'Hide'} ${title}`, off ? 'Show' : 'Hide', id)}</span>`);
  });
  if (!el) out.innerHTML = '<div class="card"><p class="mut">Nothing to show here yet. It fills in as you study.</p></div>';
  out.insertAdjacentHTML('afterbegin', `<div class="bk-t">${GRIP}<b>${esc(name)}</b><span class="bk-b">${btn('up', k, `Move ${name} up`, '↑')}${btn('down', k, `Move ${name} down`, '↓')}<select data-lay="width" data-k="${esc(k)}" aria-label="Width of ${esc(name)}">${X.WIDTHS.map(([v, l]) => `<option value="${v}"${v === w ? ' selected' : ''}>${l}</option>`).join('')}</select>${inside && X.heading(inside) ? btn('name', k, `Rename ${name}`, 'Rename') : ''}${btn('hide', k, `${k.includes('/') ? 'Remove' : 'Hide'} ${name}`, k.includes('/') ? 'Remove' : 'Hide')}</span></div>`);
  out.insertAdjacentHTML('beforeend', '<span class="bk-e" aria-hidden="true"></span>');
};
const bar = () => {
  let el = $('#laybar'); if (!X.on()) { if (el) el.remove(); document.documentElement.removeAttribute('data-editing'); return; }
  if (!el) { el = document.createElement('div'); el.id = 'laybar'; el.setAttribute('role', 'region'); el.setAttribute('aria-label', 'Edit layout'); document.body.append(el); document.documentElement.setAttribute('data-editing', ''); }
  const r = route(), own = Object.keys((E.S().layout || {})[r] || {}).length > 1;
  AL.draw(el, `<b>Editing ${esc(X.PAGES[r][0])}</b><span class="row"><button class="btn sm" data-lay="undo"${past.length ? '' : ' disabled'} aria-label="Undo">↶</button><button class="btn sm" data-lay="redo"${next.length ? '' : ' disabled'} aria-label="Redo">↷</button><button class="btn sm" data-lay="add">Add</button><button class="btn sm" data-lay="menu">Menu</button><button class="btn sm" data-lay="reset"${own ? '' : ' disabled'}>Reset</button><button class="btn sm p" data-lay="done">Done</button></span>`);
};
Y.start = () => {
  if (AL.L.active()) return; const go = !Object.prototype.hasOwnProperty.call(X.PAGES, location.hash.slice(1).split('/')[0] || 'path');
  X.set(true); past = []; next = []; if (go) location.hash = 'path'; else { AL.render(); window.scrollTo(0, 0); } bar(); const b = $('#laybar [data-lay=done]'); if (b) b.focus({ preventScroll: true });
};
/* A page with no blocks was opened, or Done was pressed. */
Y.stop = () => { X.set(false); bar(); };
window.addEventListener('hashchange', () => setTimeout(bar));

/* ---------- adding, and the menu ---------- */
const sheet = (title, html) => { const old = $('.veil.laysheet'); if (old) { old.querySelector('[role=dialog]').querySelector('.laybody').innerHTML = html; return; } AL.modal(title, `<div class="laybody">${html}</div>`, [{ l: 'Done', c: 'p' }]).classList.add('laysheet'); };
const addHtml = r => {
  const m = X.saved(r), o = X.order(r), chip = (k, name, from) => `<button class="btn sm" data-lay="put" data-k="${esc(k)}">+ ${esc(name)}${from ? ` <span class="mut">${esc(from)}</span>` : ''}</button>`;
  const back = o.filter(k => m.h.includes(k)), lent = Object.entries(X.PAGES).filter(([p]) => p !== r).flatMap(([p, [name, bs]]) => Object.entries(bs).filter(([b, x]) => x[2] === 'lend' && !o.includes(`${p}/${b}`)).map(([b, x]) => chip(`${p}/${b}`, x[0], name)));
  const go = AL.parts.pages().filter(([k], i, a) => k !== r && !o.includes('go/' + k) && a.findIndex(x => x[0] === k) === i);
  return `${back.length ? `<h3>Hidden on this page</h3><div class="row">${back.map(k => chip(k, m.n[k] || X.info(r, k)[0])).join('')}</div>` : ''}
    <h3>From other pages</h3><div class="row">${lent.join('') || '<p class="mut">They are all here already.</p>'}</div>
    <h3>A shortcut to a page</h3><div class="row"><select id="laygo" aria-label="Page">${go.map(([k, l]) => `<option value="${k}">${esc(l)}</option>`).join('')}</select><button class="btn" data-lay="go">Add shortcut</button></div>`;
};
const menuHtml = () => {
  const o = X.menuOrder(), h = X.menuOff(), name = k => $(`#tabs [data-r=${k}]`).textContent.trim();
  return `<p class="mut">Hidden pages still open from search and from links.${E.app() === 'mac' ? ' ⌘1 to ⌘7 keep their first order.' : ''}</p><ol class="laymenu">${o.map((k, i) => `<li class="${h.includes(k) ? 'off' : ''}"><b>${esc(name(k))}</b>${btn('mup', k, `Move ${name(k)} up`, '↑', '', !i)}${btn('mdown', k, `Move ${name(k)} down`, '↓', '', i === o.length - 1)}${X.FIXED.includes(k) ? '<span class="mut">Always shown</span>' : btn('mhide', k, `${h.includes(k) ? 'Show' : 'Hide'} ${name(k)}`, h.includes(k) ? 'Show' : 'Hide')}</li>`).join('')}</ol>`;
};
const rename = (r, k) => {
  const was = X.saved(r).n[k] || '', usual = X.info(r, k)[0], v = AL.modal('Rename this block', `<label class="mut" for="layname">Heading. Leave it empty for the usual one, “${esc(usual)}”.</label><input type="text" id="layname" maxlength="60" value="${esc(was || usual)}">`, [{ l: 'Cancel' }, { l: 'Save', c: 'p', fn: () => { const t = inp.value.trim(); change(r, m => { if (t && t !== usual) m.n[k] = t; else delete m.n[k]; }); } }]);
  const inp = v.querySelector('#layname'); inp.focus(); inp.select(); inp.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); v.querySelector('.btn.p').click(); } });
};

/* ---------- pressing ---------- */
const act = b => {
  const a = b.dataset.lay, k = b.dataset.k, c = b.dataset.c, r = route();
  if (a === 'done') { Y.stop(); AL.render(); const f = $('.layfoot button'); if (f) f.focus({ preventScroll: true }); return; }
  if (a === 'undo') return step(past, next); if (a === 'redo') return step(next, past);
  if (a === 'add') return sheet('Add to this page', addHtml(r)); if (a === 'menu') return sheet('Menu', menuHtml());
  if (a === 'name') return rename(r, k);
  if (a === 'reset') { change(r, m => { for (const f of Object.keys(m)) m[f] = Array.isArray(m[f]) ? [] : {}; }); return AL.toast('This page is back to its usual layout. Undo brings yours back.'); }
  if (a === 'up' || a === 'down') change(r, m => { m.o = placed(X.order(r), swap(onPage(), k, a === 'up' ? -1 : 1)); });
  else if (a === 'hide') { change(r, m => { if (k.includes('/')) { m.o = X.order(r).filter(x => x !== k); delete m.w[k]; delete m.n[k]; delete m.i[k]; } else m.h.push(k); }); AL.toast(k.includes('/') ? 'Removed. Add brings it back.' : 'Hidden. Add brings it back.'); }
  else if (a === 'cup' || a === 'cdown') change(r, m => { m.i[k] = swap(cardsIn(k), c, a === 'cup' ? -1 : 1); });
  else if (a === 'chide') change(r, m => { if (r === 'library') AL.tools.hide(c); else { const x = `${k}:${c}`; m.x = m.x.includes(x) ? m.x.filter(y => y !== x) : [...m.x, x]; } });
  else if (a === 'put' || a === 'go') {
    const add = a === 'go' ? 'go/' + $('#laygo').value : k; change(r, m => { if (m.h.includes(add)) m.h = m.h.filter(x => x !== add); else m.o = [...X.order(r), add]; }); sheet('', addHtml(r)); AL.toast(a === 'go' || k.includes('/') ? 'Added at the foot of the page. Drag it where you want it.' : 'Back on the page.'); return;
  } else if (a === 'mup' || a === 'mdown' || a === 'mhide') {
    change('menu', m => { if (a === 'mhide') m.h = m.h.includes(k) ? m.h.filter(x => x !== k) : [...m.h, k]; else m.o = swap(X.menuOrder(), k, a === 'mup' ? -1 : 1); }); sheet('', menuHtml());
  }
  /* The page was drawn again: keep the keyboard on the same button, or the one beside it if this one can't go further. */
  const same = [...document.querySelectorAll('[data-lay]')].filter(x => x.dataset.k === k && x.dataset.c === c && !x.disabled), to = same.find(x => x.dataset.lay === a) || same[0]; if (to) { to.focus({ preventScroll: true }); if (/up$|down$/.test(a)) to.closest('.bi,.bk,li').scrollIntoView({ block: 'nearest' }); }
};
/* First of all the listeners, so that nothing on the page answers while it is being edited. Its heading still does, because the links there lead to other pages. */
let dragged = false;
window.addEventListener('click', e => {
  const b = e.target.closest && e.target.closest('[data-lay]'), stop = () => { e.preventDefault(); e.stopImmediatePropagation(); };
  if (b) { if (!X.on()) return; if (b.nodeName === 'SELECT') return e.stopImmediatePropagation(); stop(); if (!b.disabled) act(b); return; }
  if (X.on() && e.target.closest && e.target.closest('#main') && (dragged || !e.target.closest('.phead'))) stop();
}, true);
window.addEventListener('change', e => { const b = e.target.closest && e.target.closest('select[data-lay=width]'); if (!b || !X.on()) return; e.stopImmediatePropagation(); const k = b.dataset.k; change(route(), m => { m.w[k] = +b.value; }); const to = [...document.querySelectorAll('select[data-lay=width]')].find(x => x.dataset.k === k); if (to) to.focus({ preventScroll: true }); }, true);
window.addEventListener('dragstart', e => { if (X.on()) e.preventDefault(); }, true);

/* ---------- dragging ----------
   With a mouse a block can be taken anywhere, with a finger by its dots, because a finger elsewhere scrolls. A card moves only among the cards of its block.
   The page itself is put in order while dragging; letting go saves what it shows, and Escape puts it back. */
let drag = null;
const siblings = () => [...drag.from.children].filter(x => x !== drag.el && x.matches(drag.card ? '[data-bi]' : '.bk'));
const move = () => {
  const { x, y, el, ghost } = drag; ghost.style.transform = `translate(${x - drag.dx}px,${y - drag.dy}px)`;
  const over = siblings().find(s => { const q = s.getBoundingClientRect(); return x >= q.left && x <= q.right && y >= q.top && y <= q.bottom; }); if (!over) return;
  const q = over.getBoundingClientRect(), p = el.getBoundingClientRect(), row = Math.min(p.bottom, q.bottom) - Math.max(p.top, q.top) > Math.min(p.height, q.height) / 2;
  const late = !!(el.compareDocumentPosition(over) & Node.DOCUMENT_POSITION_FOLLOWING), far = row ? x > q.left + q.width / 2 : y > q.top + Math.min(q.height, p.height) / 2;
  if (late && far) over.after(el); else if (!late && !far) over.before(el);
};
/* Near the top or the bottom of the window the page scrolls. */
const roll = () => { if (!drag) return; const h = innerHeight, d = drag.y < 90 ? drag.y - 90 : drag.y > h - 130 ? drag.y - h + 130 : 0; if (d && drag.ghost) { window.scrollBy(0, d / 5); move(); } drag.raf = requestAnimationFrame(roll); };
const lift = () => {
  const q = drag.el.getBoundingClientRect(), g = drag.ghost = drag.el.cloneNode(true); drag.dx = drag.x0 - q.left; drag.dy = drag.y0 - q.top; g.removeAttribute('data-bk'); g.removeAttribute('data-bi');
  g.classList.add('bk-ghost'); g.style.width = q.width + 'px'; g.style.height = Math.min(q.height, 420) + 'px'; g.inert = true; document.body.append(g); drag.el.classList.add('bk-held'); roll();
};
const end = keep => {
  const d = drag; if (!d) return; drag = null; cancelAnimationFrame(d.raf); if (d.ghost) d.ghost.remove(); d.el.classList.remove('bk-held'); document.documentElement.removeAttribute('data-sizing');
  if (!d.ghost && !d.size) return; dragged = true; setTimeout(() => { dragged = false; });
  if (!keep) return AL.render(); const r = route();
  if (d.size) { if (d.w !== X.width(r, d.k)) change(r, m => { m.w[d.k] = d.w; }); else AL.render(); }
  else if (d.card) { const now = cardsIn(d.k); if (now.join() !== d.was) change(r, m => { m.i[d.k] = now; }); }
  else { const now = onPage(); if (now.join() !== d.was) change(r, m => { m.o = placed(X.order(r), now); }); }
};
window.addEventListener('pointerdown', e => {
  if (!X.on() || drag || e.button || !e.target.closest || e.target.closest('[data-lay]')) return; const bk = e.target.closest('.lay>.bk'); if (!bk) return;
  const edge = e.target.closest('.bk-e'), grip = e.target.closest('.bk-g'); if (e.pointerType !== 'mouse' && !edge && !grip) return;
  const card = e.target.closest('.bi'), el = card || bk; e.preventDefault();
  drag = { id: e.pointerId, el, card: !!card, from: el.parentElement, k: bk.dataset.bk, size: !!edge, x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, was: card ? cardsIn(bk.dataset.bk).join() : onPage().join() };
  if (edge) { drag.w = X.width(route(), drag.k); drag.left = el.getBoundingClientRect().left;   /* a narrower block can jump up a row, so its left edge is remembered */
    document.documentElement.setAttribute('data-sizing', ''); }
}, true);
window.addEventListener('pointermove', e => {
  if (!drag || e.pointerId !== drag.id) return; drag.x = e.clientX; drag.y = e.clientY;
  if (drag.size) {
    const all = drag.from.getBoundingClientRect(), want = 12 * (e.clientX - drag.left) / all.width, w = X.WIDTHS.map(x => x[0]).sort((a, b) => Math.abs(a - want) - Math.abs(b - want))[0];
    if (w !== drag.w) { drag.el.classList.remove('w' + drag.w); drag.w = w; drag.el.classList.add('w' + w); } return;
  }
  if (!drag.ghost) { if (Math.hypot(e.clientX - drag.x0, e.clientY - drag.y0) < 6) return; lift(); } move();
}, true);
window.addEventListener('pointerup', e => { if (drag && e.pointerId === drag.id) end(true); }, true);
window.addEventListener('pointercancel', e => { if (drag && e.pointerId === drag.id) end(false); }, true);
window.addEventListener('keydown', e => {
  if (!X.on()) return; if (e.key === 'Escape' && drag) { e.stopImmediatePropagation(); return end(false); }
  if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z' && !$('.veil')) { e.preventDefault(); e.stopImmediatePropagation(); if (e.shiftKey) step(next, past); else step(past, next); }
}, true);
})(window.AL = window.AL || {});
