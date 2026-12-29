/* Arabic lab: the look and movement of the main pages (AL.front). The Library as shelves or groups, every surah and verse of the Qur'an as one picture,
   how much ink a word has left, and the small movements: the line under the menu, blocks that rise, and a block that opens into its page.
   settings.libView is 'groups' or not set (shelves), settings.quranMap is 'verses' or not set (surahs).
   Nothing here runs once a movement has ended, and with less movement asked for (settings.motion, or the device) everything simply changes. */
(function (AL) {
const E = AL.E, D = AL.D, esc = E.esc, $ = s => document.querySelector(s), st = () => E.S().settings, X = AL.front = {}, EASE = 'cubic-bezier(.2,.8,.2,1)';
const still = X.still = () => st().motion === 'off' || matchMedia('(prefers-reduced-motion:reduce)').matches;
/* A choice of two views. */
const two = X.two = (label, act, [a, b], second) => `<div class="vsw${second ? ' b2' : ''}" role="group" aria-label="${label}">${[a, b].map(([v, l], i) => `<button data-front="${act}" data-v="${v}" aria-pressed="${!!i === second}">${l}</button>`).join('')}</div>`;

/* ---------- the Library ----------
   groups: [name, its tools, key]. A tool is [address, name, sign, what it's for]. Both views name the same blocks, so Edit layout works in both. */
const groupsOn = () => st().libView === 'groups';
X.libSwitch = () => two('How the Library looks', 'lib', [['shelves', 'Shelves'], ['groups', 'Groups']], groupsOn());
/* Covers: the background, and the lettering where white can't be read on it. */
const COVERS = { practise: ['#c94c23', '#f0b592:#5a2410', '#a83c1a', '#b9502b'], speak: ['#315b71', '#bcd6e2:#1d3b4b', '#23465c'], script: ['#426b4f', '#c9dec6:#24452f', '#2f5a41'], grammar: ['#e0a62e:#3d2903', '#f0cd84:#4d3405', '#8a5a0c'], texts: ['#3d6f86', '#23465c', '#a9cad9:#1d3b4b'] }, TALL = [150, 138, 156, 144, 152, 134, 148];
const book = ([k, l, sign, about], i, t, now) => { const [c, f] = COVERS[t][i % COVERS[t].length].split(':'); return `<a class="book libcard" data-bi="${k}" href="#${k}" title="${esc(now[k] || about)}"><span class="cv" style="--c:${c};--f:${f || '#fff'};--h:${TALL[i % 7]}px;--s:${sign.length > 4 ? 26 : 34}px" aria-hidden="true"><span class="ar">${sign}</span></span><b>${esc(l)}</b></a>`; };
const line = ([k, l, sign, about], now) => `<a class="lrow libcard" data-bi="${k}" href="#${k}"><b>${esc(l)}</b><span class="ar" aria-hidden="true">${sign}</span><span class="mut">${now[k] || esc(about)}</span></a>`;
/* The first tool of a group, with a picture of what is inside. */
const WAVE = [...Array(48)].map((_, i) => { const h = 8 + 62 * Math.abs(Math.sin(i * .55) * Math.cos(i * .17 + .4)); return `<rect x="${i * 6.25}" y="${(40 - h / 2).toFixed(1)}" width="3.4" height="${h.toFixed(1)}" rx="1.7" fill="${i > 30 ? 'var(--orange)' : 'color-mix(in srgb,var(--ink) 26%,var(--card))'}"/>`; }).join('');
const PICS = {
  mywords: () => { const ws = E.met().map(E.item).filter(x => x.kind === 'word' && x.unit && !quran(x) && x.ar.length < 10 && !/[ \/…]/.test(x.ar)); if (ws.length < 6) return ''; const n = Math.min(10, ws.length); return `<span class="pic w">${[...Array(n)].map((_, i) => ws[Math.floor(i * ws.length / n)]).map(x => `<span class="ar inkw" style="--k:${X.ink(x.id).k}">${esc(x.ar)}</span>`).join(' ')}</span>`; },
  letters: () => `<span class="pic l">${Object.keys(D.LETTERS).map(c => `<span class="ar inkw" style="--k:${E.seen('L' + c) ? 1 : .35}">${c}</span>`).join('')}</span>`,
  shadow: () => `<span class="pic"><svg viewBox="0 0 300 80">${WAVE}</svg></span>`,
  roots: () => `<span class="pic"><svg viewBox="0 0 420 104" style="font-family:var(--arf)" text-anchor="middle" fill="var(--ink)"><path d="M210 40C210 62 60 48 60 70M210 40C210 62 160 52 160 70M210 40C210 62 260 52 260 70M210 40C210 62 360 48 360 70" stroke="var(--gold)" stroke-width="2" fill="none"/><text x="210" y="32" font-size="34" fill="var(--orange)">ك ت ب</text>${['مَكْتَبَة', 'مَكْتَب', 'كَاتِب', 'كِتَاب'].map((w, i) => `<text x="${60 + i * 100}" y="96" font-size="27">${w}</text>`).join('')}</svg></span>`,
  phrases: () => '<span class="pic p"><span class="ar">مَرْحَبًا</span><span class="ar">أَهْلًا وَسَهْلًا</span></span>',
};
const lead = (x, now, pic) => `<a class="lead lrow libcard" data-bi="${x[0]}" href="#${x[0]}"><span aria-hidden="true">${pic}</span><b>${esc(x[1])}</b><span class="mut">${now[x[0]] || esc(x[3])}</span></a>`;
const lines = (items, now) => { const l = items.find(x => PICS[x[0]]), pic = l && PICS[l[0]](); return items.map(x => x === l && pic ? lead(x, now, pic) : line(x, now)).join(''); };
/* What was left halfway: a lesson or a practice, or else the next story. */
const carry = () => {
  const u = AL.L.unfinished()[0], s = !u && D.STORIES.find(x => E.storyOpen(x) && !((E.S().stories || {})[x.id] || {}).read); if (!u && !s) return '';
  return u ? `<section class="carry" data-b="carry"><div><p class="k">Carry on</p><h2>${esc(u.title)}</h2><p>${u.left} question${u.left === 1 ? '' : 's'} to go</p><button class="btn p" data-day="resume" data-key="${esc(u.key)}">Pick it up</button></div></section>`
    : `<section class="carry" data-b="carry"><div><p class="k">Your next story</p><h2>${esc(s.t)}</h2><p>${s.lines.length} short lines</p><button class="btn p" data-a="story" data-s="${s.id}" data-m="read">Read it</button></div><span class="ar" aria-hidden="true">${esc(s.ar)}</span></section>`;
};
X.library = (groups, now, last) => {
  const by = Object.fromEntries(groups.map(g => [g[2], g])), pick = ks => ks.map(k => by[k]).filter(Boolean);
  if (!groupsOn()) {
    /* A pinned book keeps the cover of its own group. */
    const home = AL.tools.groupOf();
    const shelf = ([g, xs, t]) => `<section class="sec shelf2 g-${t}" data-b="${t}"><h2>${g}</h2><div class="bks">${xs.map(x => { const [h, i] = home[x[0]]; return book(x, i, h, now); }).join('')}</div></section>`;
    const row = html => html ? `<div class="two2">${html}</div>` : '';
    return `${last ? `<nav class="lately" data-b="lately" aria-label="Recently used"><span class="mut">Recently used</span>${last.map(x => `<a class="pill" href="#${x[0]}">${esc(x[1])}</a>`).join('')}</nav>` : ''}${pick(['pin', 'practise', 'script']).map(shelf).join('')}${row(pick(['speak', 'grammar']).map(shelf).join(''))}${row(pick(['texts']).map(shelf).join('') + carry())}`;
  }
  const panel = (g, wide) => `<section class="card lpan g-${g[2]}${wide ? ' wide' : ''}" data-b="${g[2]}"><h2>${g[0]}</h2><div class="lrows${g[2] === 'pin' ? ' cols' : ''}">${g[2] === 'pin' ? g[1].map(x => line(x, now)).join('') : lines(g[1], now)}</div></section>`;
  const c = carry(), l = last ? `<nav class="card lpan lately" data-b="lately" aria-label="Recently used"><h2>Used lately</h2><div class="lrows">${last.slice(0, 3).map(x => line(x, now).replace(/ data-bi="\w+"/, '')).join('')}</div></nav>` : '';
  return `${c || l ? `<div class="ltop">${c}${l}</div>` : ''}<div class="lgroups">${pick(['pin', 'practise', 'script']).map(g => panel(g, true)).join('')}${pick(['speak', 'grammar', 'texts']).map(g => panel(g)).join('')}</div>`;
};
/* The Qur'an section's tools: two panels of lines. */
X.panels = (groups, keys, now) => `<div class="lgroups pair">${groups.map(([g, xs], i) => `<section class="card lpan g-${keys[i]}" data-b="${keys[i]}"><h2>${g}</h2><div class="lrows${i ? ' cols' : ''}">${xs.map(x => line(x, now)).join('')}</div></section>`).join('')}</div>`;

/* ---------- ink ----------
   A word is as dark as it is remembered: full on the day it was reviewed, and fading until the day it is due. k: 0.2 to 1. The Qur'an's own words never fade. */
const quran = X.quran = it => it.tag === 'quran' || it.kind === 'qword' || it.ext === 'quran' || (it.unit && (E.unit(it.unit) || {}).branch === 'A');
X.ink = id => { const r = E.rec(id); if (!r) return { k: .16, met: false, due: false }; const due = E.isDue(id), gap = E.gap(r.lvl || 0, r) || 1, gone = Math.max(0, (Date.now() - (r.last || r.first || Date.now())) / 864e5); return { k: +(r.lvl ? Math.max(.3, 1 - .7 * Math.min(1, gone / gap)) : .5).toFixed(2), met: true, due }; };
X.inked = () => Object.keys(E.S().items).filter(id => { const x = E.item(id); return x && x.ar && x.kind !== 'pair' && !quran(x); });
X.inkCard = () => {
  const ids = X.inked().filter(id => { const x = E.item(id); return x.ar.length < 14 && x.kind !== 'letter' && x.kind !== 'mark'; }); if (ids.length < 5) return '';
  const all = ids.map(id => [id, X.ink(id)]).sort((a, b) => (b[1].due - a[1].due) || a[1].k - b[1].k), due = X.inked().filter(E.isDue).length, some = [...Array(12)].map((_, i) => all[Math.floor(i * all.length / 12)]).filter((x, i, a) => x && a.indexOf(x) === i);
  return `<div class="card inkb" data-b="ink"><div><h3>Ink</h3><p class="mut over">${due ? `${due} word${due === 1 ? ' is' : 's are'} fading` : 'Nothing is fading today'}</p></div><div class="ws" aria-hidden="true">${some.map(([id, i]) => `<span class="ar inkw${i.due ? ' due' : ''}" style="--k:${i.k}">${esc(E.item(id).ar)}</span>`).join('')}</div><a class="btn" href="#ink">See your ink</a></div>`;
};

/* ---------- the whole Qur'an, as surahs or as verses ----------
   Each verse is one small mark. As surahs the marks stand on each other as bars; as verses they are dots, 1:1 at the top right. t is how far the picture has gone
   from one to the other, so a press halfway turns it round from where it is. */
const Q = () => window.AL_QURAN, verses = () => st().quranMap === 'verses'; let t = null, map = null, run = 0;
const ease = x => x < .5 ? 4 * x * x * x : 1 - (-2 * x + 2) ** 3 / 2, mix = (a, b, k) => a + (b - a) * k;
X.map = () => {
  const s = E.qreadStats(), X1 = Q().surahs, all = X1.reduce((n, x) => n + x.n, 0), whole = X1.filter(x => s.by[x.id] === x.n).length, v = verses(), num = v ? s.n : whole;
  const what = v ? `of ${all.toLocaleString()} verses read` : 'of 114 surahs read', also = v ? `${whole} whole surah${whole === 1 ? '' : 's'}` : `${s.n.toLocaleString()} of ${all.toLocaleString()} verses`;
  return `<section class="card qmap"><div class="qmap-h"><div data-view="${v ? 'v' : 's'}" class="swap"><b class="num">${num.toLocaleString()}</b> <b>${what}</b><p class="mut">${also}</p></div>${two('Show the Qur’an as', 'map', [['surahs', 'Surahs'], ['verses', 'Verses']], v)}</div>
    <canvas id="qmap" role="img" aria-label="${num.toLocaleString()} ${what}, ${also}"></canvas><div class="qmap-f"><a href="#surah">All surahs</a><span class="cap" id="qcap"></span></div></section>`;
};
const plan = c => {
  const W = c.clientWidth, phone = W < 640, step = phone ? 4 : 6, cols = Math.max(1, Math.floor(W / step)), xs = Q().surahs, all = xs.reduce((n, x) => n + x.n, 0), HH = Math.max(150, Math.ceil(all / cols) * step + 4), H = HH + 34, bw = W / 114, gap = phone ? .8 : Math.min(3, bw * .3);
  const at = E.S().quran, cells = []; let q = 0;
  for (const x of xs) { const bh = HH * (.1 + .9 * Math.sqrt(x.n / 286)), left = W - x.id * bw + gap / 2; for (let v = 0; v < x.n; v++, q++) cells.push({ s: x.id, a: v + 1, x: left, y: H - bh * (v + 1) / x.n, w: bw - gap, h: bh / x.n, X: W - (q % cols + 1) * step, Y: 34 + Math.floor(q / cols) * step, r: !!E.qread(x.id, v + 1), at: !!at && at.s === x.id && at.a === v + 1 }); }
  const css = v => { const e = document.createElement('i'); e.style.color = v; c.parentElement.append(e); const x = getComputedStyle(e).color; e.remove(); return x; };
  return { c, g: c.getContext('2d'), W, H, HH, bw, gap, step, cols, phone, cells, at: at && xs[at.s - 1] ? at : null, off: css('color-mix(in srgb,var(--ink) 15%,var(--card))'), on: css('var(--lapis2)'), or: css('var(--orange)'), ink: css('var(--on-p)'), font: `600 13px ${getComputedStyle(document.body).fontFamily}` };
};
const paint = () => {
  const { g, W, H, HH, bw, gap, step, phone, cells, at, off, on, or, ink, font } = map, dp = Math.min(2, devicePixelRatio || 1), d = step - (phone ? 1 : 1.8); g.setTransform(dp, 0, 0, dp, 0, 0); g.clearRect(0, 0, W, H); let here = null;
  for (const pass of [0, 1]) {   /* one colour at a time, which is much quicker */
    g.fillStyle = pass ? on : off; g.beginPath();
    for (const o of cells) { if (o.at) here = o; if (+o.r !== pass) continue; const k = t <= 0 ? 0 : t >= 1 ? 1 : ease(Math.min(1, Math.max(0, t * 1.5 - (o.s - 1) / 113 * .5))), x = mix(o.x, o.X, k), y = mix(o.y, o.Y, k), w = mix(o.w, d, k), h = mix(o.h + .25, d, k); if (k > .9 && !phone) g.roundRect(x, y, w, h, d / 2); else g.rect(x, y, w, h); }
    g.fill();
  }
  if (!at) return; const x = Q().surahs[at.s - 1], bh = HH * (.1 + .9 * Math.sqrt(x.n / 286)), left = W - x.id * bw + gap / 2;
  g.font = font; g.textAlign = 'center'; const clamp = (c, w) => Math.min(W - w / 2 - 2, Math.max(w / 2 + 2, c)); g.fillStyle = g.strokeStyle = or;
  if (t < .2) { g.globalAlpha = 1 - t * 5; g.lineWidth = phone ? 1 : 2; g.strokeRect(left - 1.5, H - bh - 1.5, bw - gap + 3, bh + 2); g.fillText(x.tr, clamp(left + bw / 2, g.measureText(x.tr).width), H - bh - 9); }
  if (t > .8 && here) { g.globalAlpha = t * 5 - 4; const T = `${x.tr}, verse ${at.a}`, w = g.measureText(T).width + 20, cx = clamp(here.X, w), z = phone ? 2 : 2.4; g.fillRect(here.X - z, here.Y - z, d + 2 * z, d + 2 * z); g.beginPath(); g.roundRect(cx - w / 2, here.Y - 34, w, 25, 12.5); g.fill(); g.fillStyle = ink; g.fillText(T, cx, here.Y - 17); }
  g.globalAlpha = 1;
};
const hint = () => { const c = $('#qcap'); if (c) c.textContent = verses() ? 'Each dot is a verse, from the top right. Press one to read it.' : 'Each bar is a surah, from the right. Press one to read it.'; };
const move = () => {
  cancelAnimationFrame(run); run = 0; const to = verses() ? 1 : 0; if (t === null || still()) t = to; if (map) paint(); if (t === to) return; let was = performance.now();
  const go = now => { if (!map || !map.c.isConnected) { run = 0; t = verses() ? 1 : 0; return; } const by = Math.min(.05, (now - was) / 1100); was = now; t = to ? Math.min(1, t + by) : Math.max(0, t - by); paint(); run = t === to ? 0 : requestAnimationFrame(go); }; run = requestAnimationFrame(go);
};
const setMap = () => { const c = $('#qmap'); if (!c) { map = null; return; } map = plan(c); const dp = Math.min(2, devicePixelRatio || 1); c.style.height = map.H + 'px'; c.width = map.W * dp; c.height = map.H * dp; hint(); move(); };
/* The surah or verse under the pointer. */
const under = e => {
  if (!map || e.target !== map.c) return null; const r = map.c.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
  if (!verses()) return { s: Math.min(114, Math.max(1, Math.ceil((map.W - x) / map.bw))) };
  const o = map.cells[Math.floor((y - 34) / map.step) * map.cols + Math.floor((map.W - x) / map.step)]; return y >= 34 && o ? { s: o.s, a: o.a } : null;
};
document.addEventListener('pointermove', e => { if (!map || e.pointerType === 'touch') return; const o = under(e); if (!o) { if (map.told) { map.told = 0; hint(); } return; } map.told = 1; const x = Q().surahs[o.s - 1], n = o.a ? 0 : E.qreadStats().by[o.s] || 0; $('#qcap').textContent = `${o.s}. ${x.tr}${o.a ? `, verse ${o.a}` : `, ${n ? `${n} of ` : ''}${x.n} verses${n ? ' read' : ''}`}`; }, { passive: true });
document.addEventListener('click', e => { const o = under(e); if (o) location.hash = `surah/${o.s}${o.a ? '/' + o.a : ''}`; });

/* ---------- movement ---------- */
const glide = () => {
  const nav = $('#tabs'), a = nav && nav.querySelector('a[aria-current]'); if (!nav) return; let g = nav.querySelector('.glide'); if (!g) { g = document.createElement('span'); g.className = 'glide'; g.setAttribute('aria-hidden', 'true'); nav.append(g); }
  if (!a || !a.offsetWidth) { g.style.opacity = 0; return; } const pad = parseFloat(getComputedStyle(a).paddingLeft) || 0; g.style.opacity = 1; g.style.transform = `translateX(${a.offsetLeft + pad}px) scaleX(${(a.offsetWidth - 2 * pad) / 100})`;
  if (!g.classList.contains('on') && !still()) requestAnimationFrame(() => requestAnimationFrame(() => g.classList.add('on'))); else if (still()) g.classList.remove('on');
};
let from = null;   /* the block that was pressed, for the page it opens */
document.addEventListener('click', e => { const a = e.target.closest('#main a:is(.card,.libcard)[href^="#"]'); from = a && !e.metaKey && !e.ctrlKey && !e.shiftKey ? { r: (a.querySelector('.cv') || a).getBoundingClientRect(), c: getComputedStyle(a.querySelector('.cv') || a.closest('.card') || a).backgroundColor, at: Date.now() } : null; }, true);
const opens = () => {
  const m = $('#main'), f = from; from = null; if (!f || Date.now() - f.at > 1200) return; const b = m.getBoundingClientRect(), g = document.createElement('div'), top = Math.max(b.top, 62), h = Math.max(200, innerHeight - top);
  g.className = 'opens'; g.setAttribute('aria-hidden', 'true'); g.style.cssText = `position:fixed;z-index:20;pointer-events:none;border-radius:20px;background:${/, 0\)|transparent/.test(f.c) ? 'var(--card)' : f.c};left:${b.left}px;top:${top}px;width:${b.width}px;height:${h}px;transform-origin:0 0`; document.body.append(g);
  g.animate([{ transform: `translate(${f.r.left - b.left}px,${f.r.top - top}px) scale(${f.r.width / b.width},${f.r.height / h})`, opacity: .95 }, { transform: 'none', opacity: 0 }], { duration: 420, easing: EASE }).onfinish = () => g.remove();
};
const rise = () => {
  const els = [...document.querySelectorAll('#main :is(.card,.track,.book,.carry)')].slice(0, 40).filter(x => !x.parentElement.closest('.card,.track')).map(el => [el, el.getBoundingClientRect()]).filter(([, r]) => r.height && r.top < innerHeight && r.bottom > 0).slice(0, 14);
  els.forEach(([el], i) => el.animate([{ opacity: 0, transform: 'translateY(14px)' }, { opacity: 1, transform: 'none' }], { duration: 380, delay: i * 28, easing: EASE, fill: 'backwards' }));
};
/* After a page is drawn. fresh: it is another page than the one before. */
X.drawn = fresh => { glide(); setMap(); if (!fresh || still()) { from = null; return; } if (AL.place.returning()) { from = null; return; } opens(); rise(); };
let late = 0; addEventListener('resize', () => { clearTimeout(late); late = setTimeout(() => { glide(); if (map && map.c.isConnected && map.c.clientWidth !== map.W) setMap(); }, 80); });
if (document.fonts) document.fonts.ready.then(glide);
matchMedia('(prefers-color-scheme:dark)').addEventListener('change', () => setTimeout(setMap));
document.addEventListener('click', e => {
  const b = e.target.closest('[data-front]'); if (!b || b.getAttribute('aria-pressed') === 'true') return; const { front, v } = b.dataset;
  if (front === 'lib') { if (v === 'groups') st().libView = v; else delete st().libView; } else if (front === 'map') { if (v === 'verses') st().quranMap = v; else delete st().quranMap; } else return;
  E.save(); AL.render(); if (front === 'lib' && !still()) rise(); const to = $(`[data-front=${front}][data-v=${v}]`); if (to) to.focus({ preventScroll: true });
});
})(window.AL = window.AL || {});
