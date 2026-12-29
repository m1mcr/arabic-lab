/* Arabic lab: the learner's own layout. The main pages are made of named blocks (data-b in their HTML), and some blocks of cards inside them (data-bi).
   AL.layout.apply puts them in the order, size and choice the learner made with Edit layout (js/layout-edit.js, loaded when it is opened).
   A page nobody has rearranged is left exactly as it was written.
   Kept in the progress, not in the code, so an update never undoes it: layout[page] = {
     t: when it was last changed (the later of two devices wins, page by page: E.merge), o: the blocks in order, h: the hidden ones, w: { block: width in twelfths },
     n: { block: the learner's own heading }, i: { block: its cards in order }, x: the hidden cards, as 'block:card' }
   and layout.menu = { t, o, h } for the menu. A name with a slash is a block from another page ('me/hours'), and 'go/stories' is a shortcut to a page.
   A block added by a later update isn't in o, so it goes after the block it follows in PAGES. Never rename a block's key: that is what a saved layout points at. */
(function (AL) {
const E = AL.E, esc = E.esc, X = AL.layout = {}, has = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
/* Each page's blocks, in the order they are written: name, usual width, and 'lend' if other pages can show it too.
   The rest of a page (its heading, notices, a choice at the top) stays where it is. */
const PAGES = X.PAGES = {
  path: ['Home', { plan: ['Today’s plan', 6], next: ['Next lesson', 6], track: ['Your path', 12], check: ['Progress check', 4], word: ['Word of the day', 4, 'lend'], story: ['Story or mystery', 4, 'lend'] }],
  steps: ['Three steps', { week: ['This week', 12], round: ['Today’s steps', 12] }],
  alongside: ['Alongside', { goal: ['What you’re learning for', 6], grammar: ['Just enough grammar', 6], watch: ['Watch or listen', 6], teach: ['Teach someone else', 6], about: ['Why three steps', 12] }],
  quransteps: ['Three steps with the Qur’an', { week: ['This week', 12], round: ['Today’s steps', 12], pace: ['Your plan', 12], about: ['How this round works', 12] }],
  review: ['Review', { due: ['Due today', 12, 'lend'], ink: ['Ink', 12, 'lend'], practice: ['Extra practice', 12, 'lend'], sticking: ['Is it sticking?', 12, 'lend'], weak: ['Your trickiest items', 12, 'lend'] }],
  library: ['Library', { lately: ['Recently used', 12, 'lend'], pin: ['Pinned', 12], practise: ['Practise', 12], script: ['Script and sounds', 12], speak: ['Listen and speak', 6], grammar: ['Grammar', 6], texts: ['Words and texts', 8], carry: ['Carry on', 4, 'lend'] }],
  quranhome: ['Qur’an', { now: ['Reading now', 12, 'lend'], texts: ['Read', 4], script: ['Learn', 8] }],
  talk: ['Talk', { missions: ['Missions', 12, 'lend'], tutor: ['Before your tutor call', 12] }],
  me: ['Me', { tiles: ['At a glance', 12, 'lend'], hours: ['Your hours', 12, 'lend'], level: ['Your level', 12, 'lend'], days: ['Last 21 days', 12, 'lend'] }],
  skills: ['Skills', { six: ['Your six skills', 12, 'lend'], can: ['What you can do', 12, 'lend'], far: ['Level check', 12, 'lend'], checks: ['Retention and honesty', 12, 'lend'] }],
  badges: ['Badges', { badges: ['Badges', 12, 'lend'], points: ['Points history', 12, 'lend'] }],
};
/* The menu, in its first order. Home (its key is path) and Me always show: one is where the app opens, the other holds the settings. */
const MENU = X.MENU = ['path', 'steps', 'review', 'library', 'quranhome', 'talk', 'me']; X.FIXED = ['path', 'me'];
const WIDTHS = X.WIDTHS = [[4, '⅓'], [6, '½'], [8, '⅔'], [12, 'Full']];

/* ---------- what is saved ----------
   It comes from a file other devices write, so anything that isn't what it should be is left out. */
const list = v => Array.isArray(v) ? v.filter((x, i) => typeof x === 'string' && v.indexOf(x) === i) : [], box = v => v && typeof v === 'object' && !Array.isArray(v) ? v : {};
X.saved = k => {
  const all = box(E.S().layout), v = has(all, k) ? box(all[k]) : {}, w = {}, n = {}, i = {};
  for (const [b, x] of Object.entries(box(v.w))) if (WIDTHS.some(y => y[0] === x)) w[b] = x;
  for (const [b, x] of Object.entries(box(v.n))) if (typeof x === 'string' && x.trim()) n[b] = x.slice(0, 60);
  for (const [b, x] of Object.entries(box(v.i))) i[b] = list(x);
  return { o: list(v.o), h: list(v.h), w, n, i, x: list(v.x) };
};
const changed = m => m.o.length || m.h.length || m.x.length || [m.w, m.n, m.i].some(o => Object.keys(o).length);
/* all in the order of o. What o doesn't know goes after the one it follows in all. */
const merge = X.merge = (all, o) => {
  const out = o.filter(k => all.includes(k));
  all.forEach((k, i) => { if (out.includes(k)) return; let j = i - 1; while (j >= 0 && !out.includes(all[j])) j--; out.splice(j < 0 ? 0 : out.indexOf(all[j]) + 1, 0, k); });
  return out;
};
const away = k => k.includes('/'), split = k => [k.slice(0, k.indexOf('/')), k.slice(k.indexOf('/') + 1)];
const known = k => { const [p, b] = split(k); return p === 'go' ? AL.parts.pages().some(x => x[0] === b) : has(PAGES, p) && has(PAGES[p][1], b) && PAGES[p][1][b][2] === 'lend'; };
/* A page's blocks in order: its own, hidden or not, and those brought in. */
X.order = r => { const o = X.saved(r).o.filter(k => !away(k) || known(k)); return merge([...Object.keys(PAGES[r][1]), ...o.filter(away)], o); };
const page = k => AL.parts.pages().find(x => x[0] === k);
X.info = (r, k) => { if (!away(k)) return PAGES[r][1][k]; const [p, b] = split(k); return p === 'go' ? [page(b)[1], 4] : PAGES[p][1][b]; };
X.width = (r, k) => X.saved(r).w[k] || X.info(r, k)[1];
/* A card can also be hidden by the Library's own Arrange, which uses the same list. */
X.cardOff = (r, b, c) => r === 'library' ? AL.tools.hidden().includes(c) : X.saved(r).x.includes(`${b}:${c}`);

/* ---------- laying a page out ---------- */
let editing = false;
X.on = () => editing; X.set = v => { editing = v; };
const parse = html => { const t = document.createElement('template'); t.innerHTML = html; return t.content; };
/* A page's blocks by name. A row of blocks is taken apart, and each keeps a copy of the row around it, because the row's style belongs to them. */
const blocks = html => {
  const at = new Map(), before = [], after = [];
  for (const el of [...parse(html).children]) {
    const mine = el.dataset.b ? [el] : [...el.children].filter(x => x.dataset.b);
    if (!mine.length) { (at.size ? after : before).push(el); continue; }
    if (after.length) before.push(...after.splice(0));   /* only what comes after the last block stays below */
    for (const x of mine) { let out = x; if (x !== el) { out = el.cloneNode(false); out.classList.add('bk-row'); out.append(x); } at.set(x.dataset.b, out); }
  }
  return { at, before, after };
};
const shortcut = k => { const [, name, about] = page(k), sign = AL.parts.sign(k); return parse(`<a class="card libcard" href="#${k}"><b>${esc(name)}</b>${sign ? `<span class="ar" aria-hidden="true">${sign}</span>` : ''}<span class="mut">${esc(about)}</span></a>`).firstElementChild; };
/* The heading a learner can change: the block's own h2. */
const heading = X.heading = el => el.querySelector(':scope>h2,:scope>.chead>h2,:scope>.paths-h>h2,:scope>*>.paths-h>h2');
const cardsOf = el => { const first = el.querySelector('[data-bi]'); return first ? [...first.parentElement.children].filter(x => x.dataset.bi) : []; };
/* r: the page. html: what it says. from(k): the HTML of another page. */
X.apply = (r, html, from) => {
  if (!has(PAGES, r) || !html.includes('data-b=')) { if (editing) AL.layout.edit.stop(); return html; }
  const m = X.saved(r), foot = editing ? '' : '<p class="layfoot"><button class="lnk" data-layout="edit">Edit layout</button></p>'; if (!editing && !changed(m)) return html + foot;
  const { at, before, after } = blocks(html), other = {}, grid = document.createElement('div'); grid.className = 'lay';
  for (const k of X.order(r)) {
    if (m.h.includes(k)) continue;
    let el = at.get(k); const [p, b] = away(k) ? split(k) : [];
    if (p === 'go') el = shortcut(b);
    else if (p) { const got = (other[p] = other[p] || blocks(from(p)).at).get(b); if (got) { el = document.createElement('div'); el.className = 'tidy'; el.append(got.cloneNode(true)); } }
    if (!el && !(editing && p)) continue;   /* nothing to show in it today */
    const w = X.width(r, k), out = document.createElement('div'); out.className = `bk w${w}${p === 'go' ? ' go' : ''}`; out.dataset.bk = k; grid.append(out);
    if (el) {
      out.append(el); const h = heading(p && p !== 'go' ? el.firstElementChild : el); if (h && has(m.n, k)) h.textContent = m.n[k];
      const cards = cardsOf(el), keys = cards.map(c => c.dataset.bi);
      if (cards.length) {
        const own = m.i[k]; if (own) merge(keys, own).forEach(c => { const x = cards[keys.indexOf(c)]; x.parentElement.append(x); });
        if (!editing) { const off = cards.filter(c => X.cardOff(r, k, c.dataset.bi)); off.forEach(c => c.remove()); if (off.length === cards.length) { out.remove(); continue; } }
      }
    }
    if (editing) AL.layout.edit.dress(r, k, out);
  }
  if (!grid.children.length) grid.innerHTML = '<p class="mut">Every block on this page is hidden. Edit the layout to bring one back.</p>';
  const all = document.createElement('div'); all.append(...before, grid, ...after); return all.innerHTML + foot;
};

/* ---------- the menu ---------- */
let menuNow = MENU.join();
X.menuOrder = () => merge(MENU, X.saved('menu').o); X.menuOff = () => X.saved('menu').h.filter(k => MENU.includes(k) && !X.FIXED.includes(k));
X.menu = () => {
  const o = X.menuOrder(), h = X.menuOff(), now = o.join() + (h.length ? '|' + h : ''); if (now === menuNow) return; menuNow = now;
  const nav = document.querySelector('#tabs'); for (const k of o) { const a = nav.querySelector(`[data-r=${k}]`); a.hidden = h.includes(k); nav.append(a); }
  AL.keys.label();
};
document.addEventListener('click', e => {
  const b = e.target.closest('[data-layout=edit]'); if (!b) return;
  AL.load.then('layout', () => X.edit.start());
});
})(window.AL = window.AL || {});
