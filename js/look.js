/* Arabic lab: how the app looks. Themes, your own colours, light or dark, and fonts, all kept in settings.look, and the Appearance page.
   This runs in the page's head, before anything is drawn, so a chosen look never flashes past the original one.
   The original look (cream) is the CSS in index.html. Anything else is worked out here from five colours for each theme, and set as CSS
   variables on the page, so a new page only has to use the variables in index.html to fit every theme. */
(function (AL) {

/* ---------- colour sums ---------- */
const HEX = /^#[0-9a-f]{6}$/;
const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const mix = (a, b, t) => { const x = rgb(a), y = rgb(b); return '#' + x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, '0')).join(''); };
const lum = h => { const [r, g, b] = rgb(h).map(v => (v /= 255) <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4); return .2126 * r + .7152 * g + .0722 * b; };
const contrast = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + .05) / (y + .05); };
const isDark = h => lum(h) < .179;   /* white reads better on it than black does */
/* A colour moved only as far as it takes to be read on its background: towards white if up is true, otherwise black. */
const readable = (c, on, least, up = isDark(on)) => { const to = up ? '#ffffff' : '#000000'; for (let t = 0; t < 1; t += .04) { const x = mix(c, to, t); if (contrast(x, on) >= least) return x; } return to; };

/* ---------- themes ----------
   paper and ink are [light, dark]. accent is buttons and highlights, second is the banner, links and progress, gold is points and where you are. */
const THEMES = {
  cream: { name: 'Cream', about: 'The original', paper: ['#faf7f0', '#161917'], ink: ['#24332f', '#ebe7de'], accent: '#e76642', second: '#315b71', gold: '#e3a82b' },
  olive: { name: 'Olive grove', about: 'Soft greens', paper: ['#f5f6ea', '#14180f'], ink: ['#26301f', '#e8ebdc'], accent: '#677a28', second: '#3b5a3a', gold: '#d9a92f' },
  sea: { name: 'Red Sea', about: 'Cool blue and teal', paper: ['#f0f7f9', '#0d171c'], ink: ['#12303a', '#e3eff2'], accent: '#0b8085', second: '#14537a', gold: '#f0b03f' },
  rose: { name: 'Damascus rose', about: 'Pink and plum', paper: ['#fdf4f4', '#1b1114'], ink: ['#3b2027', '#f4e4e6'], accent: '#c43d62', second: '#74324f', gold: '#dda23a' },
  night: { name: 'Night sky', about: 'Violet and indigo', paper: ['#f4f4fc', '#0f1020'], ink: ['#21214a', '#e6e6fa'], accent: '#6a55d6', second: '#343a8c', gold: '#efb93c' },
  henna: { name: 'Saffron and henna', about: 'Warm browns', paper: ['#fff8e6', '#1c140c'], ink: ['#3a2413', '#f5e9d6'], accent: '#b8501c', second: '#7a3b1d', gold: '#e8a90f' },
  indigo: { name: 'Indigo and paper', about: 'Ink on pale paper', paper: ['#d9e0ef', '#141b41'], ink: ['#1b2453', '#e9ecf8'], accent: '#e8532f', second: '#3a4a9c', gold: '#f2c46a' },
  plain: { name: 'Plain', about: 'White, grey and blue', paper: ['#ffffff', '#141517'], ink: ['#1d1f22', '#ececee'], accent: '#2563c9', second: '#3f4753', gold: '#d9a53a' },
  contrast: { name: 'High contrast', about: 'Easiest to see', paper: ['#ffffff', '#000000'], ink: ['#000000', '#ffffff'], accent: ['#a82c08', '#ff9166'], second: '#0b3d91', gold: '#ffc21a',
    fixed: [{ line: '#6a6a6a', mut: '#333333', 'btn-line': '#6a6a6a', edge: '#6a6a6a' }, { line: '#9a9a9a', mut: '#dcdcdc', 'btn-line': '#9a9a9a', edge: '#9a9a9a' }] },
};
const PARTS = {
  accent: ['Main colour', 'Buttons and highlights'], second: ['Second colour', 'The banner, links and progress'], gold: ['Third colour', 'Points and where you are'],
  paper: ['Background', ''], ink: ['Text', ''],
};
const SWATCHES = {
  accent: ['#e76642', '#c43d62', '#6a55d6', '#2563c9', '#0b8085', '#677a28'], second: ['#315b71', '#14537a', '#343a8c', '#74324f', '#7a3b1d', '#3b5a3a'], gold: ['#e3a82b', '#f2c94c', '#f29e6d', '#8fc6a4', '#8fbfe0', '#c9a7e8'],
  paper: [['#faf7f0', '#ffffff', '#f5f6ea', '#f0f7f9', '#fdf4f4', '#f4f4fc'], ['#161917', '#000000', '#14180f', '#0d171c', '#1b1114', '#0f1020']],
  ink: [['#24332f', '#000000', '#26301f', '#12303a', '#3b2027', '#21214a'], ['#ebe7de', '#ffffff', '#e8ebdc', '#e3eff2', '#f4e4e6', '#e6e6fa']],
};

/* ---------- from five colours to every colour on the page. d is 0 for light, 1 for dark ---------- */
const palette = (s, d, fixed) => {
  const { paper } = s, w = '#ffffff', card = mix(paper, w, d ? .045 : .7), tint = (c, l, k) => mix(card, c, d ? k : l);
  const pan = mix(paper, s.ink, d ? .08 : .045), pan2 = mix(paper, s.ink, d ? .12 : .1);
  const orange = readable(s.accent, card, d ? 4 : 3), gold = readable(s.gold, '#1d1503', 4.5);
  const lapis = readable(s.second, w, 4.5), lapis2 = readable(s.second, card, 4.5), band = readable(mix(lapis, w, .14), w, 4.5);
  const sage = tint('#3c8a5a', .18, .2), badS = tint('#e0532c', .2, .18), yel = tint(gold, .16, .18);
  const peach = tint(orange, .22, .18), hon = tint(gold, .32, .27), sky = tint(d ? lapis : s.second, .18, .4), all = (c, on) => on.reduce((x, y) => readable(x, y, 4.5, !!d), c);
  const ink = all(s.ink, [paper, pan2, card, peach, yel, hon, sage, sky, badS]);
  return Object.assign({
    bg: paper, card, ink, mut: all(mix(ink, paper, .35), [pan, paper, card]), pan, pan2, line: mix(paper, s.ink, d ? .15 : .1),
    lapis, 'lapis-d': mix(lapis, '#000000', .3), lapis2, band, 'band-t': readable(mix(lapis, w, .76), band, 4.5), 'on-2': contrast(w, lapis2) >= 4.5 ? w : '#000000',
    orange, 'orange-d': mix(orange, '#000000', .1), 'on-p': contrast(w, orange) >= 3 ? w : '#1b1206', peach,
    gold, 'gold-s': tint(gold, .22, .22), yel, hon, 'gold-t': readable(gold, yel, 4.5),
    sky, 's-mid': mix(card, lapis2, .5), sage, 'sage-s': mix(card, sage, .5), 'ok-s': sage, ok: readable(d ? '#86d3a6' : '#2f7a4f', sage, 4.5),
    'bad-s': badS, bad: readable(d ? '#ff8f70' : '#c24a2c', badS, 4.5),
  }, fixed && fixed[d]);
};

/* ---------- what is chosen ----------
   settings.look is { theme, mode, own, ui, ar, qf }, and every part may be missing. own keeps your colours for each theme: accent, second and gold
   once, paper and ink as { 0: light, 1: dark }. It can come from another device or pasted text, so only real colours are used. */
const root = typeof document === 'undefined' ? null : document.documentElement;
const hex = v => { const s = String(v).trim().toLowerCase().replace(/^#?/, '#'), l = /^#[0-9a-f]{3}$/.test(s) ? '#' + [...s.slice(1)].map(c => c + c).join('') : s; return HEX.test(l) ? l : null; };
const themeOf = k => Object.hasOwn(THEMES, k || '') ? k : 'cream';
const ownOf = l => ((l.own || {})[themeOf(l.theme)]) || {};
const seeds = (theme, own, d) => {
  const t = THEMES[theme], one = v => Array.isArray(v) ? v[d] : v, s = {};
  for (const k in PARTS) s[k] = hex(k === 'paper' || k === 'ink' ? (own[k] || {})[d] : own[k]) || one(t[k]);
  return s;
};
const colours = (theme, own = {}) => {
  const both = o => [0, 1].map(d => palette(seeds(theme, o, d), d, THEMES[theme].fixed)), [l, k] = both(own), out = {};
  /* The original's own colours stay as index.html has them: only what your changes touch is worked out. */
  const base = theme === 'cream' ? both({}) : null;
  for (const n in l) if (!base || l[n] !== base[0][n] || k[n] !== base[1][n]) out[n] = `light-dark(${l[n]},${k[n]})`;
  return out;
};

/* ---------- fonts ----------
   The three first ones are what index.html already loads. The others are in js/font-*.js, so they work with no internet; loaded when first needed. */
const FONTS = {
  ui: { dm: ['DM Sans', 'The original', "'DM Sans',system-ui,sans-serif"], nunito: ['Nunito', 'Round and friendly', "Nunito,system-ui,sans-serif"], literata: ['Literata', 'Like a book', "Literata,Georgia,serif"],
    andika: ['Andika', 'Clear letters for learners', "Andika,system-ui,sans-serif"], system: ['Your device’s font', 'The one your other apps use', "system-ui,-apple-system,sans-serif"] },
  ar: { scheherazade: ['Scheherazade', 'The app’s own, with clear marks', "'Scheherazade New','Noto Naskh Arabic','Geeza Pro',serif"], naskh: ['Noto Naskh', 'Sturdy and even', "'Noto Naskh Arabic','Geeza Pro','Arabic Typesetting',serif"],
    amiri: ['Amiri', 'Like a printed book', "Amiri,'Noto Naskh Arabic','Geeza Pro',serif"], kufi: ['Noto Kufi', 'Modern, like signs and screens', "'Noto Kufi Arabic','Geeza Pro',sans-serif"] },
  qf: { quran: ['Amiri Quran', 'The original', "'Amiri Quran','Noto Naskh Arabic',serif"], amiri: ['Amiri', 'Lighter, with closer lines', "Amiri,'Amiri Quran',serif"],
    scheherazade: ['Scheherazade', 'Open, with clear marks', "'Scheherazade New','Amiri Quran',serif"], naskh: ['Noto Naskh', 'Plain and even', "'Noto Naskh Arabic','Amiri Quran',serif"] },
};
const FILES = { nunito: 'Nunito', literata: 'Literata', andika: 'Andika', amiri: 'Amiri', scheherazade: 'Scheherazade New', kufi: 'Noto Kufi Arabic',
  ruqaa: 'Aref Ruqaa', nastaliq: 'Noto Nastaliq Urdu', rakkas: 'Rakkas', playpen: 'Playpen Sans Arabic' };   /* these four only for the Lettering page */
const FIRST = { ui: 'dm', ar: 'scheherazade', qf: 'quran' };
const VARS = { ui: '--uif', ar: '--arf', qf: '--qf' };
const fontOf = (l, k) => Object.hasOwn(FONTS[k], l[k] || '') ? l[k] : FIRST[k];
const asked = {};
const loadFont = id => {
  if (!FILES[id] || asked[id]) return; asked[id] = true;
  const el = document.createElement('script'); el.src = `js/font-${id}.js`;
  el.onload = () => window.AL_FONTS[id].forEach(([weight, unicodeRange, data]) => document.fonts.add(new FontFace(FILES[id], Uint8Array.from(atob(data), c => c.charCodeAt(0)).buffer, { weight, unicodeRange })));
  el.onerror = () => { asked[id] = false; }; document.head.appendChild(el);
};

/* ---------- putting it on the page ---------- */
const look = () => (AL.E ? AL.E.S().settings.look : saved()) || {};
/* Before engine.js is there: from the head of the saved progress (js/store.js), or the one entry it was in before. */
const saved = () => { for (const k of ['arabic-lab-v2', 'arabic-lab-v1']) try { return JSON.parse(localStorage.getItem(k)).settings.look; } catch (e) { } return null; };
/* Is dark showing now? The Android app says which the phone uses in data-theme. */
const dark = () => { const m = look().mode; return +(m === 'dark' || (m !== 'light' && (root.dataset.theme ? root.dataset.theme === 'dark' : matchMedia('(prefers-color-scheme:dark)').matches))); };
let set = [], was = '';
const apply = () => {
  const l = look(), vars = {}, now = JSON.stringify(l);
  if (now !== was) {
    was = now;
    for (const [k, v] of Object.entries(colours(themeOf(l.theme), ownOf(l)))) vars['--' + k] = v;
    for (const k in FONTS) { const f = fontOf(l, k); if (f !== FIRST[k]) { vars[VARS[k]] = FONTS[k][f][2]; if (k === 'ui') vars['--hf'] = FONTS.ui[f][2]; loadFont(f); } }   /* titles follow a font you choose for English */
    set.filter(k => !(k in vars)).forEach(k => root.style.removeProperty(k));
    set = Object.keys(vars); set.forEach(k => root.style.setProperty(k, vars[k]));
    if (['light', 'dark'].includes(l.mode)) root.dataset.mode = l.mode; else delete root.dataset.mode;
  }
  const bar = document.querySelector('meta[name=theme-color]'), d = dark();
  if (bar) bar.content = palette(seeds(themeOf(l.theme), ownOf(l), d), d).bg;
};

/* ---------- the Appearance page ---------- */
const NAMES = { ui: ['English', 'Menus, meanings and transliteration'], ar: ['Arabic', 'Words, sentences and stories'], qf: ['Qur’an', 'Verses only. The words and marks stay the same in every font'] };
const themeVars = (k, l) => { const paint = [0, 1].map(d => palette(seeds(k, (l.own || {})[k] || {}, d), d, THEMES[k].fixed)); return ['bg', 'card', 'pan', 'line', 'lapis', 'orange', 'on-p', 'gold', 'peach', 'sky', 'sage'].map(n => `--${n}:light-dark(${paint[0][n]},${paint[1][n]})`).join(';'); };
const themeNote = (k, l) => (l.own || {})[k] ? 'Changed by you' : THEMES[k].about;
const themeCard = (k, l) => `<button class="theme" data-look="theme" data-v="${k}" aria-pressed="${themeOf(l.theme) === k}"><span class="th" style="${themeVars(k, l)}" aria-hidden="true"><i class="th-side"><b>ض</b></i><i class="th-main"><i class="th-band"><i></i></i><i class="th-row"><i></i><i></i><i></i></i></i></span>
    <b>${THEMES[k].name}</b><small>${themeNote(k, l)}</small></button>`;
const colourRow = (k, l, d) => {
  const v = seeds(themeOf(l.theme), ownOf(l), d)[k], [name, about] = PARTS[k], per = Array.isArray(SWATCHES[k][0]);
  return `<div class="crow" role="group" aria-label="${name}"><span class="c-n"><b>${name}</b><small>${per ? `For the ${d ? 'dark' : 'light'} look` : about}</small></span>
    <span class="c-sw">${(per ? SWATCHES[k][d] : SWATCHES[k]).map(c => `<button data-look="swatch" data-col="${k}" data-v="${c}" style="background:${c}" aria-label="${name} ${c}" aria-pressed="${c === v}"></button>`).join('')}</span>
    <span class="c-pick"><input type="color" data-col="${k}" value="${v}" aria-label="${name}: choose any colour" title="Choose any colour"><input type="text" data-col="${k}" value="${v}" maxlength="7" spellcheck="false" autocapitalize="off" aria-label="${name}: colour code"></span></div>`;
};
const colourRows = () => { const l = look(), d = dark(); return Object.keys(PARTS).map(k => colourRow(k, l, d)).join(''); };
const sample = k => {
  const { D, E } = AL, hi = E.ITEMS['p-sabah'];
  return k === 'ui' ? `Good morning <span class="tr">${hi.tr}</span>` : k === 'ar' ? hi.ar : D.SURAS.fatiha.ayat[0].map(w => w[0]).join(' ');
};
const fontSet = (k, l) => `<div class="fontset"><h3>${NAMES[k][0]}</h3><p class="mut">${NAMES[k][1]}.</p><div class="fonts">${Object.entries(FONTS[k]).map(([id, [name, about, stack]]) =>
  `<button class="pick" data-look="font" data-k="${k}" data-v="${id}" aria-pressed="${fontOf(l, k) === id}"><span class="f-s f-${k}" style="${VARS[k]}:${stack.replace(/"/g, '')}"${k === 'ui' ? '' : ' lang="ar" dir="rtl"'}>${sample(k)}</span><span class="f-n"><b>${name}</b><small>${about}</small></span></button>`).join('')}</div></div>`;
/* One part at a time on the left; a small copy of the app on the right, which stays in view and changes with every press. */
const TABS = [['theme', 'Theme'], ['colours', 'Colours'], ['fonts', 'Fonts']];
let tab = 'theme';
const PANES = {
  theme: l => `<div class="themes">${Object.keys(THEMES).map(k => themeCard(k, l)).join('')}</div>`,
  colours: () => `<div id="crows">${colourRows()}</div><p class="mut hint">A colour that would be hard to read is made a little lighter or darker where it’s used. Each theme keeps its own changes.</p><button class="btn sm" data-look="undo">Put this theme’s colours back</button>`,
  fonts: l => Object.keys(FONTS).map(k => fontSet(k, l)).join(''),
};
const mini = () => `<div class="card mini" role="img" aria-label="A small copy of the app in the look you have chosen"><div class="mini-side"><b class="ar">ض</b><i class="on"></i><i></i><i></i><i></i></div><div class="mini-main">
  <div class="mini-band"><span class="ar" lang="ar" dir="rtl">${sample('ar')}</span><span>Good morning <span class="tr">${AL.E.ITEMS['p-sabah'].tr}</span></span><span class="bar"><i style="width:62%"></i></span><span class="btn p sm">Start lesson</span></div>
  <div class="mini-t"><span class="t1">New</span><span class="t2">Due</span><span class="t3">Known</span><span class="t4">Read</span></div>
  <p class="q" lang="ar" dir="rtl">${sample('qf')}</p><p>Your text, <a>a link</a> and <span class="mut">a quieter note</span>.</p></div></div>`;
const page = head => {
  const l = look(); Object.keys(FILES).forEach(loadFont);
  return `${head('appearance', 'Appearance', '')}
  <div class="looks"><div class="looks-l"><div class="ctls">${AL.parts.seg('What to change', TABS, tab, 'look', 'v').replace(/data-a="look"/g, 'data-look="tab"')}<div class="row lookundo"><button class="btn sm" data-look="back" aria-label="Undo">↶ Undo</button><button class="btn sm" data-look="fwd" aria-label="Redo">↷ Redo</button></div></div>
    <div id="lookpane">${PANES[tab](l)}</div></div>
  <aside class="looks-r">${mini()}<div class="ctl">${AL.parts.seg('Light or dark', [['auto', 'Match my device'], ['light', 'Light'], ['dark', 'Dark']], modeOf(l), 'look', 'v').replace(/data-a="look"/g, 'data-look="mode"')}</div>
    <p class="mut hint">Changes save as you make them and go with your progress to your other devices. <button class="lnk" data-look="reset">Use the original look</button></p><p class="mut hint">To move, resize or hide what’s on your pages, <button class="lnk" data-layout="edit">edit the layout</button>.</p></aside></div>`;
};
const modeOf = l => ['light', 'dark'].includes(l.mode) ? l.mode : 'auto';

/* ---------- changes ---------- */
/* Undo goes back one change at a time, for as long as the app is open. */
const steps = { back: [], fwd: [] };
const mark = was => { if (was === JSON.stringify(look())) return; steps.back.push(was); if (steps.back.length > 50) steps.back.shift(); steps.fwd = []; };
const change = x => { const st = AL.E.S().settings, was = JSON.stringify(look()); st.look = Object.assign({}, st.look, x); mark(was); };
const step = (from, to) => { if (!steps[from].length) return; steps[to].push(JSON.stringify(look())); AL.E.S().settings.look = JSON.parse(steps[from].pop()); };
const keep = () => AL.E.save();   /* and al-save puts it on the page */
/* While a colour is being dragged, each step starts from the look before the drag, so a passing colour leaves nothing behind. */
let before = null;
const colour = (k, v) => {
  before = before || JSON.stringify(look());
  const l = JSON.parse(before), t = themeOf(l.theme), own = Object.assign({}, ownOf(l)), d = k === 'paper' ? +isDark(v) : dark();
  own[k] = k === 'paper' || k === 'ink' ? Object.assign({}, own[k], { [d]: v }) : v;
  l.own = Object.assign({}, l.own, { [t]: own });
  /* A dark background belongs to the dark look, and a light one to the light look. */
  AL.E.S().settings.look = l; const flip = k === 'paper' && d !== dark(); if (flip) l.mode = d ? 'dark' : 'light';
  return flip;
};
/* Shows the look on the page as it is, without drawing the page again: nothing jumps, and the keyboard stays where it is.
   The colour box in use is left alone, because drawing it again would shut the colour chooser. */
const redraw = using => {
  const pane = document.querySelector('#lookpane'); if (!pane) return;
  const at = using || document.activeElement, l = look(), t = themeOf(l.theme), box = pane.querySelector('#crows'), now = seeds(t, ownOf(l), dark()), press = (b, on) => b.setAttribute('aria-pressed', on);
  if (box && box.contains(at) && at.matches('input')) box.querySelectorAll('input').forEach(i => { if (i !== at || i.type === 'color') i.value = now[i.dataset.col]; });
  else if (box) { const f = at && at.dataset.look === 'swatch' && [at.dataset.col, at.dataset.v]; box.innerHTML = colourRows(); if (f) { const b = box.querySelector(`[data-look=swatch][data-col=${f[0]}][data-v="${f[1]}"]`); if (b) b.focus({ preventScroll: true }); } }
  pane.querySelectorAll('[data-look=swatch]').forEach(b => press(b, b.dataset.v === now[b.dataset.col]));
  pane.querySelectorAll('[data-look=theme]').forEach(b => { const k = b.dataset.v; press(b, k === t); b.querySelector('.th').style.cssText = themeVars(k, l); b.querySelector('small').textContent = themeNote(k, l); });
  pane.querySelectorAll('[data-look=font]').forEach(b => press(b, b.dataset.v === fontOf(l, b.dataset.k)));
  pane.querySelectorAll('[data-look=undo]').forEach(b => { b.hidden = !(l.own || {})[t]; });
  document.querySelectorAll('[data-look=mode]').forEach(b => press(b, b.dataset.v === modeOf(l)));
  document.querySelectorAll('[data-look=back],[data-look=fwd]').forEach(b => { b.disabled = !steps[b.dataset.look].length; });
};
const opened = () => redraw();
const pickColour = (k, v, done, using) => {
  if (colour(k, v)) AL.toast(`That goes with the ${dark() ? 'dark' : 'light'} look, so the app has switched to it.`);
  if (done) { const was = before; before = null; mark(was); keep(); } else apply();
  redraw(using);
};
/* A changed theme fades in, unless the device asks for less movement (index.html turns transitions off then). */
let fading = 0;
const again = () => { root.classList.add('recolour'); clearTimeout(fading); fading = setTimeout(() => root.classList.remove('recolour'), 450); keep(); redraw(); };

if (root) {
  apply();
  /* The web fonts, asked for from here so that a slow or missing connection never holds the page back. */
  const web = document.querySelector('#webfonts'); if (web) {
    /* With no connection, the two the app is drawn in come from its own files. */
    web.onerror = () => { loadFont('literata'); if (fontOf(look(), 'ar') === FIRST.ar) loadFont('scheherazade'); };
    web.rel = 'stylesheet';
  }
  matchMedia('(prefers-color-scheme:dark)').addEventListener('change', () => { apply(); redraw(); });
  new MutationObserver(() => { apply(); redraw(); }).observe(root, { attributes: true, attributeFilter: ['data-theme'] });
  document.addEventListener('al-save', apply); document.addEventListener('al-remote', apply);
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-look]'); if (!b) return; const { look: a, v, k } = b.dataset;
    if (a === 'tab') { tab = v; document.querySelector('#lookpane').innerHTML = PANES[v](look()); document.querySelectorAll('[data-look=tab]').forEach(x => x.setAttribute('aria-pressed', x === b)); return redraw(); }
    if (a === 'back') step('back', 'fwd'); else if (a === 'fwd') step('fwd', 'back');
    else if (a === 'theme') change({ theme: v });
    else if (a === 'mode') change({ mode: v });
    else if (a === 'font') change({ [k]: v });
    else if (a === 'swatch') return pickColour(b.dataset.col, v, true);
    else if (a === 'undo') { const l = look(), own = Object.assign({}, l.own); delete own[themeOf(l.theme)]; change({ own }); }
    else if (a === 'reset') {
      const go = () => { const was = JSON.stringify(look()); AL.E.S().settings.look = {}; mark(was); again(); AL.toast('Back to the original look.'); };
      if (Object.keys(look().own || {}).length) AL.modal('Use the original look?', '<p>This also clears the colours you chose yourself, in every theme.</p>', [{ l: 'Cancel' }, { l: 'Use the original look', c: 'p', fn: go }]); else go();
      return;
    }
    again();
  });
  document.addEventListener('input', e => { const k = e.target.dataset.col, v = k && hex(e.target.value); if (v && (e.target.type === 'color' || e.target.value.length === 7)) pickColour(k, v, false, e.target); });
  document.addEventListener('change', e => {
    const k = e.target.dataset.col; if (!k) return; const v = hex(e.target.value);
    if (v) pickColour(k, v, true, e.target); else { before = null; AL.toast('A colour code is # and six letters or numbers, like #e76642.'); }
    e.target.value = seeds(themeOf(look().theme), ownOf(look()), dark())[k];
  });
}

AL.look = { THEMES, FONTS, FILES, PARTS, palette, seeds, colours, contrast, hex, page, opened, apply, loadFont };
})(window.AL = window.AL || {});
