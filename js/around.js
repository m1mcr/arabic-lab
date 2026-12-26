/* Arabic lab: finding your way around. AL.place keeps the place on each page, AL.tools holds the Library's pinned, hidden and recent tools, and AL.keys the
   keyboard shortcuts. Loaded before the pages, so that its hashchange listener runs before theirs. */
(function (AL) {
const E = AL.E, esc = E.esc, $ = s => document.querySelector(s), S = () => E.S();
const route = h => (h === undefined ? location.hash : h).slice(1).split('/')[0] || 'path';

/* ---------- where you were ----------
   A place is an address and the heading on the page, so a story opened inside #stories has its own place and the list keeps its. Back, Forward and the
   “‹ Library” links return to the place. So does any link or menu entry to a page in LISTS, the long ones people work through. Every other way in starts at the top. */
const P = AL.place = {}, KEY = 'arabic-lab-places', at = new Map();
const LISTS = new Set(['library', 'quranhome', 'course', 'mywords', 'stories', 'mystery', 'retell', 'timed', 'realread', 'roots', 'grammar', 'verbs', 'forms', 'phrases', 'partners', 'top', 'books', 'labels', 'topics', 'similar', 'qwords', 'badges', 'teacher']);
let page = location.hash, via = '', back = false, returning = false, stop = null, leaving = false;
const key = () => { const h = $('#main h1'); return page + '|' + (h ? h.textContent : ''); };
const keep = () => { if (!stop && !leaving && !AL.L.active()) at.set(key(), { y: window.scrollY }); };
/* On the way out. A long surah is measured as it is shown, so its length changes and the verse at the top is kept too. */
const leave = () => {
  if (leaving) return; keep(); const v = !stop && [...document.querySelectorAll('#main .vs[id]')].find(x => x.getBoundingClientRect().bottom > 0);
  if (v && window.scrollY && at.has(key())) Object.assign(at.get(key()), { id: v.id, top: v.getBoundingClientRect().top });
};
/* Goes to y, and waits for a page that is still loading to be long enough. Anything the learner does ends the wait. */
const reach = ({ y, id, top } = { y: 0 }) => {
  if (stop) stop();
  const there = () => { if (id) { const v = document.getElementById(id); if (v) AL.quran.hold(id, () => top); return !!v; } window.scrollTo(0, y); return window.scrollY >= y - 1; };
  if (there()) return; const go = () => { if (there()) end(); }, see = new ResizeObserver(go), late = setTimeout(() => end(), 5000), acts = ['wheel', 'touchstart', 'pointerdown', 'keydown'];
  const end = stop = () => { stop = null; see.disconnect(); clearTimeout(late); acts.forEach(t => window.removeEventListener(t, end, true)); };
  acts.forEach(t => window.addEventListener(t, end, true)); see.observe($('#main'));
};
/* True while the page on screen was opened to go back to a place, so a page doesn't start itself again (js/quran.js, js/similar.js, js/surah-words.js). */
P.returning = () => returning;
/* Call after the new page is drawn. */
P.show = () => { page = location.hash; if (!AL.L.active()) reach(returning && at.get(key()) || undefined); };
/* The search changes its address as you type, without opening a page. */
P.renamed = () => { page = location.hash; };
try { history.scrollRestoration = 'manual'; } catch (e) { }
/* The browser itself goes to the top for the address #top, before the next page is drawn, so the place is kept at the press. */
const hold = () => { leave(); leaving = true; setTimeout(() => { leaving = false; }, 300); };
/* A new entry in the history has no mark yet; one that is gone back to has. */
const marked = () => { try { return !!(history.state && history.state.place); } catch (e) { return false; } };
const mark = () => { try { history.replaceState(Object.assign({}, history.state, { place: 1 }), ''); } catch (e) { } };
window.addEventListener('scroll', keep, { passive: true });
window.addEventListener('popstate', () => { back = marked(); });
window.addEventListener('hashchange', () => {
  leave(); leaving = false; if (stop) stop(); const list = via && LISTS.has(route()); returning = back || via === 'up' || list; via = ''; back = false; mark(); AL.tools.used(route());
}, true);
document.addEventListener('click', e => {
  const a = e.target.closest('a[href^="#"]'), up = e.target.closest('.crumb'); via = '';
  if (a) {
    if (e.metaKey || e.ctrlKey || e.shiftKey) return;
    if (a.getAttribute('href') !== location.hash) { via = up ? 'up' : 'link'; hold(); } else if (a.closest('#tabs')) window.scrollTo({ top: 0, behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' });
  } else if (up) { leave(); leaving = true; const was = location.hash; setTimeout(() => { leaving = false; if (location.hash === was) reach(at.get(key())); }); }   /* back to a list inside the same page */
}, true);
/* Reloading the app keeps the place too. P.first comes before the first page is drawn. */
const store = () => { try { sessionStorage.setItem(KEY, JSON.stringify([...at].slice(-60))); } catch (e) { } };
window.addEventListener('pagehide', () => { leave(); store(); });
/* A crash gives no warning, so the place is also stored once scrolling stops. The apps then open the same address again. */
let settle = 0; window.addEventListener('scroll', () => { clearTimeout(settle); settle = setTimeout(store, 1000); }, { passive: true });
P.first = () => {
  try { JSON.parse(sessionStorage.getItem(KEY) || '[]').forEach(([k, y]) => at.set(k, y)); } catch (e) { }
  const n = performance.getEntriesByType('navigation')[0]; returning = !!n && n.type !== 'navigate' && at.size > 0; mark(); AL.tools.used(route());
};
/* Opens a page as the menu does. */
P.go = r => { if (route() === r && location.hash.length === r.length + 1) return; via = 'link'; hold(); location.hash = r; };

/* ---------- the Library, arranged ----------
   settings.tools is { pin: [], hide: [] }, by address. The tools used last stay on this device: opening a page must never save the progress. */
const T = AL.tools = {}, RECENT = 'arabic-lab-tools'; let groups = [], arranging = false;
const all = () => groups.flatMap(([, xs]) => xs), known = list => (Array.isArray(list) ? list : []).filter((k, i, a) => a.indexOf(k) === i && all().some(x => x[0] === k));
const mine = () => { const t = S().settings.tools || {}, pin = known(t.pin); return { pin, hide: known(t.hide).filter(k => !pin.includes(k)) }; };
const recent = () => { try { return known(JSON.parse(localStorage.getItem(RECENT) || '[]')); } catch (e) { return []; } };
T.setup = g => { groups = g; };
/* For Edit layout, which hides tools too. */
T.hidden = () => mine().hide;
T.hide = k => { const { pin, hide } = mine(); S().settings.tools = { pin: pin.filter(x => x !== k), hide: hide.includes(k) ? hide.filter(x => x !== k) : [...hide, k] }; };
T.used = k => { if (k !== 'library') arranging = false; if (!all().some(x => x[0] === k)) return; try { localStorage.setItem(RECENT, JSON.stringify([k, ...recent().filter(x => x !== k)])); } catch (e) { } };
/* The neighbours in a page's menu, without the hidden ones. */
T.near = (items, r) => { const { hide } = mine(); return items.filter(([k]) => k === r || !hide.includes(k)); };
const TINT = ['practise', 'speak', 'script', 'grammar', 'texts'];
const editCard = ([k, l, ar], m) => { const p = m.pin.includes(k), h = m.hide.includes(k); return `<div class="card libcard toolc${h ? ' off' : ''}"><b>${esc(l)}</b><span class="ar" aria-hidden="true">${ar}</span><span class="toolc-b"><button class="btn sm" data-tool="pin" data-k="${k}" aria-pressed="${p}" aria-label="Pin ${esc(l)}">${p ? 'Pinned' : 'Pin'}</button><button class="btn sm" data-tool="hide" data-k="${k}" aria-pressed="${h}" aria-label="Hide ${esc(l)}">${h ? 'Hidden' : 'Hide'}</button></span></div>`; };
/* cards(groups, tints, now) is the grid in js/app.js. */
T.page = (cards, now) => {
  const m = mine(), head = (lead, btns) => `<header class="phead ph"><h1>Library</h1><div class="row">${btns}</div><p class="lead">${lead}</p></header>`;
  if (arranging) return `${head('Pin what you use most to the top, and hide what you never use. Search still finds hidden tools.', `${m.pin.length || m.hide.length ? '<button class="btn sm" data-tool="reset">Put everything back</button>' : ''}<button class="btn sm p" data-tool="done">Done</button>`)}
    ${groups.map(([g, xs], i) => `<section class="sec g-${TINT[i]}"><h2>${g}</h2><div class="lib" style="--n:3">${xs.map(x => editCard(x, m)).join('')}</div></section>`).join('')}`;
  const out = new Set(AL.layout.on() ? m.pin : [...m.pin, ...m.hide]), name = k => all().find(x => x[0] === k), last = recent().filter(k => !out.has(k)).slice(0, 4);
  const shown = [['Pinned', m.pin.map(name), 'pin'], ...groups.map(([g, xs], i) => [g, xs.filter(x => !out.has(x[0])), TINT[i]])].filter(([, xs]) => xs.length);
  return `${head('Look things up, read and practise in your own time.', '<button class="btn sm" data-tool="arrange">Arrange</button>')}
  ${last.length ? `<nav class="lately" data-b="lately" aria-label="Recently used"><span class="mut">Recently used</span>${last.map(k => `<a class="pill" href="#${k}">${esc(name(k)[1])}</a>`).join('')}</nav>` : ''}
  ${cards(shown, shown.map(x => x[2]), now)}${m.hide.length ? `<p class="mut hidn">${m.hide.length} hidden tool${m.hide.length === 1 ? '' : 's'} · <button class="lnk" data-tool="arrange">Show</button></p>` : ''}`;
};
document.addEventListener('click', e => {
  const b = e.target.closest('[data-tool]'); if (!b) return; const a = b.dataset.tool, k = b.dataset.k;
  if (a === 'arrange' || a === 'done') { arranging = a === 'arrange'; AL.render(); window.scrollTo(0, 0); const to = $(`[data-tool=${arranging ? 'done' : 'arrange'}]`); if (to) to.focus({ preventScroll: true }); return; }
  const m = mine(), flip = (list, x) => list.includes(x) ? list.filter(y => y !== x) : [...list, x];
  if (a === 'reset') m.pin = m.hide = []; else { m[a] = flip(m[a], k); const o = a === 'pin' ? 'hide' : 'pin'; m[o] = m[o].filter(x => x !== k); }
  S().settings.tools = { pin: m.pin, hide: m.hide }; E.save(); AL.render(); const to = $(k ? `[data-tool=${a}][data-k=${k}]` : '[data-tool=done]'); if (to) to.focus({ preventScroll: true });
});

/* ---------- keyboard ----------
   The number is the page's place in the menu. The Mac app has the same keys in its own Go menu (macapp/main.swift), so they are left to it there. In a
   browser ⌘ or Ctrl and a number change the tab, so there it is Option or Alt. */
const K = AL.keys = {}, mac = () => E.app() === 'mac' || (!E.app() && /Mac/.test(navigator.platform)), web = () => !E.app();
/* In the order shown; the Mac app's own Go menu keeps the first order, so its numbers do too. */
const tabs = () => { const as = [...document.querySelectorAll('#tabs a:not([hidden])')]; return E.app() === 'mac' ? as.sort((a, b) => num(a) - num(b)) : as; }, num = a => AL.layout.MENU.indexOf(a.dataset.r) + 1, at1 = (a, i) => chord(E.app() === 'mac' ? num(a) : i + 1), typing = t => t && t.matches && t.matches('input,textarea,select,[contenteditable=true]');
const chord = n => mac() ? `${web() ? '⌥' : '⌘'}${n}` : `${web() ? 'Alt' : 'Ctrl'} ${n}`;
K.any = () => matchMedia('(hover:hover) and (pointer:fine)').matches;
K.label = () => { if (K.any()) tabs().forEach((a, i) => { a.title = at1(a, i); }); };
K.show = () => {
  const row = (what, ...ks) => `<tr><td>${what}</td><td>${ks.map(k => `<kbd>${k}</kbd>`).join(' ')}</td></tr>`, sec = (h, rows) => `<h3>${h}</h3><table class="kbds"><tbody>${rows.join('')}</tbody></table>`;
  AL.modal('Keyboard shortcuts', sec('Go to', [...tabs().map((a, i) => row(esc(a.textContent.trim()), at1(a, i))), row('Search', mac() ? '⌘K' : 'Ctrl K'), row('Back', mac() ? '⌘[' : 'Alt ←')]) + sec('In a lesson', [row('Choose an answer', '1', '2', '3', '4'), row('Check, then carry on', mac() ? '↩' : 'Enter'), row('Undo the last answer', mac() ? '⌘Z' : 'Ctrl Z'), row('Focus mode on or off', 'F')]) + sec('Anywhere', [row('This list', '?')]));
};
document.addEventListener('keydown', e => {
  if (e.defaultPrevented || e.isComposing || AL.L.active() || $('.veil')) return;
  if (e.key === '?' && !e.metaKey && !e.ctrlKey && !typing(e.target)) { e.preventDefault(); return K.show(); }
  if (E.app() === 'mac' || e.shiftKey) return; const n = /^Digit[1-9]$/.test(e.code) && tabs()[e.code.slice(5) - 1]; if (!n) return;
  const held = web() ? e.altKey && !e.ctrlKey && !e.metaKey && !typing(e.target) : e.ctrlKey && !e.altKey && !e.metaKey; if (held) { e.preventDefault(); P.go(n.dataset.r); }
});
document.addEventListener('click', e => { if (e.target.closest('[data-keys]')) K.show(); });
})(window.AL = window.AL || {});
