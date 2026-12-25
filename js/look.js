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
  plain: { name: 'Plain', about: 'White, grey and blue', paper: ['#ffffff', '#141517'], ink: ['#1d1f22', '#ececee'], accent: '#2563c9', second: '#3f4753', gold: '#d9a53a' },
  contrast: { name: 'High contrast', about: 'Easiest to see', paper: ['#ffffff', '#000000'], ink: ['#000000', '#ffffff'], accent: ['#a82c08', '#ff9166'], second: '#0b3d91', gold: '#ffc21a',
    fixed: [{ line: '#6a6a6a', mut: '#333333' }, { line: '#9a9a9a', mut: '#dcdcdc' }] },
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
  ar: { naskh: ['Noto Naskh', 'The original', "'Noto Naskh Arabic','Geeza Pro','Arabic Typesetting',serif"], amiri: ['Amiri', 'Like a printed book', "Amiri,'Noto Naskh Arabic','Geeza Pro',serif"],
    scheherazade: ['Scheherazade', 'Open, with clear marks', "'Scheherazade New','Noto Naskh Arabic','Geeza Pro',serif"], kufi: ['Noto Kufi', 'Modern, like signs and screens', "'Noto Kufi Arabic','Geeza Pro',sans-serif"] },
  qf: { quran: ['Amiri Quran', 'The original', "'Amiri Quran','Noto Naskh Arabic',serif"], amiri: ['Amiri', 'Lighter, with closer lines', "Amiri,'Amiri Quran',serif"],
    scheherazade: ['Scheherazade', 'Open, with clear marks', "'Scheherazade New','Amiri Quran',serif"], naskh: ['Noto Naskh', 'Plain and even', "'Noto Naskh Arabic','Amiri Quran',serif"] },
};
const FILES = { nunito: 'Nunito', literata: 'Literata', andika: 'Andika', amiri: 'Amiri', scheherazade: 'Scheherazade New', kufi: 'Noto Kufi Arabic',
  ruqaa: 'Aref Ruqaa', nastaliq: 'Noto Nastaliq Urdu', rakkas: 'Rakkas', playpen: 'Playpen Sans Arabic' };   /* these four only for the Lettering page */
const FIRST = { ui: 'dm', ar: 'naskh', qf: 'quran' };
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
const saved = () => { try { return JSON.parse(localStorage.getItem('arabic-lab-v1')).settings.look; } catch (e) { return null; } };   /* before engine.js is there */
/* Is dark showing now? The Android app says which the phone uses in data-theme. */
const dark = () => { const m = look().mode; return +(m === 'dark' || (m !== 'light' && (root.dataset.theme ? root.dataset.theme === 'dark' : matchMedia('(prefers-color-scheme:dark)').matches))); };
let set = [], was = '';
const apply = () => {
  const l = look(), vars = {}, now = JSON.stringify(l);
  if (now !== was) {
    was = now;
    for (const [k, v] of Object.entries(colours(themeOf(l.theme), ownOf(l)))) vars['--' + k] = v;
    for (const k in FONTS) { const f = fontOf(l, k); if (f !== FIRST[k]) { vars[VARS[k]] = FONTS[k][f][2]; loadFont(f); } }
    set.filter(k => !(k in vars)).forEach(k => root.style.removeProperty(k));
    set = Object.keys(vars); set.forEach(k => root.style.setProperty(k, vars[k]));
    if (['light', 'dark'].includes(l.mode)) root.dataset.mode = l.mode; else delete root.dataset.mode;
  }
  const bar = document.querySelector('meta[name=theme-color]'), d = dark();
  if (bar) bar.content = palette(seeds(themeOf(l.theme), ownOf(l), d), d).bg;
};

/* ---------- the Appearance page ---------- */
const NAMES = { ui: ['English', 'Menus, meanings and transliteration'], ar: ['Arabic', 'Words, sentences and stories'], qf: ['Qur’an', 'Verses only. The words and marks stay the same in every font'] };
const themeCard = (k, l) => {
  const t = THEMES[k], own = (l.own || {})[k], on = themeOf(l.theme) === k, paint = [0, 1].map(d => palette(seeds(k, own || {}, d), d, t.fixed));
  const style = ['bg', 'card', 'pan', 'line', 'lapis', 'orange', 'on-p', 'gold', 'peach', 'sky', 'sage'].map(n => `--${n}:light-dark(${paint[0][n]},${paint[1][n]})`).join(';');
  return `<button class="theme" data-look="theme" data-v="${k}" aria-pressed="${on}"><span class="th" style="${style}" aria-hidden="true"><i class="th-side"><b>ض</b></i><i class="th-main"><i class="th-band"><i></i></i><i class="th-row"><i></i><i></i><i></i></i></i></span>
    <b>${t.name}</b><small>${own ? 'Changed by you' : t.about}</small></button>`;
};
const colourRow = (k, l, d) => {
  const v = seeds(themeOf(l.theme), ownOf(l), d)[k], [name, about] = PARTS[k], per = Array.isArray(SWATCHES[k][0]);
  return `<div class="crow" role="group" aria-label="${name}"><span class="c-n"><b>${name}</b><small>${per ? `For the ${d ? 'dark' : 'light'} look` : about}</small></span>
    <span class="c-pick"><input type="color" data-col="${k}" value="${v}" aria-label="${name}: choose any colour"><input type="text" data-col="${k}" value="${v}" maxlength="7" spellcheck="false" autocapitalize="off" aria-label="${name}: colour code"></span>
    <span class="c-sw">${(per ? SWATCHES[k][d] : SWATCHES[k]).map(c => `<button data-look="swatch" data-col="${k}" data-v="${c}" style="background:${c}" aria-label="${name} ${c}" aria-pressed="${c === v}"></button>`).join('')}</span></div>`;
};
const colourRows = () => { const l = look(), d = dark(); return Object.keys(PARTS).map(k => colourRow(k, l, d)).join(''); };
const sample = k => {
  const { D, E } = AL, hi = E.ITEMS['p-sabah'];
  return k === 'ui' ? `Good morning <span class="tr">${hi.tr}</span>` : k === 'ar' ? hi.ar : D.SURAS.fatiha.ayat[0].map(w => w[0]).join(' ');
};
const fontSet = (k, l) => `<div class="card"><h3>${NAMES[k][0]}</h3><p class="mut">${NAMES[k][1]}.</p><div class="fonts">${Object.entries(FONTS[k]).map(([id, [name, about, stack]]) =>
  `<button class="pick" data-look="font" data-k="${k}" data-v="${id}" aria-pressed="${fontOf(l, k) === id}"><span class="f-s f-${k}" style="${VARS[k]}:${stack.replace(/"/g, '')}"${k === 'ui' ? '' : ' lang="ar" dir="rtl"'}>${sample(k)}</span><b>${name}</b><small>${about}</small></button>`).join('')}</div></div>`;
const page = head => {
  const l = look(); Object.keys(FILES).forEach(loadFont);
  return `${head('appearance', 'Appearance', 'Pick a theme, then change any colour or font. Changes save as you make them, and go with your progress to your other devices.')}
  <div class="ctl"><span class="mut">Light or dark</span>${AL.parts.seg('Light or dark', [['auto', 'Match my device'], ['light', 'Light'], ['dark', 'Dark']], ['light', 'dark'].includes(l.mode) ? l.mode : 'auto', 'look', 'v').replace(/data-a="look"/g, 'data-look="mode"')}</div>
  <div class="themes">${Object.keys(THEMES).map(k => themeCard(k, l)).join('')}</div>
  <div class="sec"><div class="chead"><h2>Your colours</h2><button class="btn sm" data-look="undo"${(l.own || {})[themeOf(l.theme)] ? '' : ' hidden'}>Undo my changes to this theme</button></div>
    <div class="grid mycol"><div class="card" id="crows">${colourRows()}</div>
    <div class="card seen"><h3>How it looks</h3><div class="seen-b"><span class="ar" lang="ar" dir="rtl">${sample('ar')}</span><span class="bar"><i style="width:62%"></i></span></div>
      <div class="row"><span class="btn p">Main button</span><span class="btn">Button</span></div>
      <div class="seen-t"><span class="t1">New</span><span class="t2">Due</span><span class="t3">Known</span><span class="t4">Read</span></div>
      <p>Your text, with <a href="#appearance">a link</a> and <span class="mut">a quieter note</span>.</p></div></div>
    <p class="mut hint">A colour that would be hard to read is made a little lighter or darker where it’s used. Each theme keeps its own changes.</p></div>
  <div class="sec"><h2>Fonts</h2><div class="grid">${Object.keys(FONTS).map(k => fontSet(k, l)).join('')}</div></div>
  <div class="sec"><div class="card row" style="justify-content:space-between"><p style="margin:0">Go back to how the app looked at first: the Cream theme, its colours and its fonts.</p><button class="btn" data-look="reset">Use the original look</button></div></div>`;
};

/* ---------- changes ---------- */
const change = x => { const st = AL.E.S().settings; st.look = Object.assign({}, st.look, x); };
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
/* Redraws what a colour changes, but leaves alone the box in use: drawing it again would shut the colour chooser. */
const redraw = using => {
  const box = document.querySelector('#crows'); if (!box) return;
  const at = using || document.activeElement, l = look(), now = seeds(themeOf(l.theme), ownOf(l), dark());
  if (box.contains(at) && at.matches('input')) box.querySelectorAll('input').forEach(i => { if (i !== at || i.type === 'color') i.value = now[i.dataset.col]; });
  else { const f = at && at.dataset.look === 'swatch' && [at.dataset.col, at.dataset.v]; box.innerHTML = colourRows(); if (f) { const b = box.querySelector(`[data-look=swatch][data-col=${f[0]}][data-v="${f[1]}"]`); if (b) b.focus(); } }
  box.querySelectorAll('[data-look=swatch]').forEach(b => b.setAttribute('aria-pressed', b.dataset.v === now[b.dataset.col]));
  document.querySelector('.themes').innerHTML = Object.keys(THEMES).map(k => themeCard(k, l)).join('');
  document.querySelectorAll('[data-look=mode]').forEach(b => b.setAttribute('aria-pressed', b.dataset.v === (l.mode || 'auto')));
  document.querySelector('[data-look=undo]').hidden = !(l.own || {})[themeOf(l.theme)];
};
const pickColour = (k, v, done, using) => {
  if (colour(k, v)) AL.toast(`That goes with the ${dark() ? 'dark' : 'light'} look, so the app has switched to it.`);
  if (done) { before = null; keep(); } else apply();
  redraw(using);
};
/* After a button, draw the page again and put the keyboard back where it was. */
const again = b => { keep(); AL.render(); const n = document.querySelector(['look', 'k', 'v'].filter(x => b.dataset[x]).map(x => `[data-${x}="${b.dataset[x]}"]`).join('')); if (n) n.focus({ preventScroll: true }); };

if (root) {
  apply();
  matchMedia('(prefers-color-scheme:dark)').addEventListener('change', () => { apply(); redraw(); });
  new MutationObserver(() => { apply(); redraw(); }).observe(root, { attributes: true, attributeFilter: ['data-theme'] });
  document.addEventListener('al-save', apply); document.addEventListener('al-remote', apply);
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-look]'); if (!b) return; const { look: a, v, k } = b.dataset;
    if (a === 'theme') change({ theme: v });
    else if (a === 'mode') change({ mode: v });
    else if (a === 'font') change({ [k]: v });
    else if (a === 'swatch') return pickColour(b.dataset.col, v, true);
    else if (a === 'undo') { const l = look(), own = Object.assign({}, l.own); delete own[themeOf(l.theme)]; change({ own }); }
    else if (a === 'reset') {
      const go = () => { AL.E.S().settings.look = {}; again(b); window.scrollTo(0, 0); AL.toast('Back to the original look.'); };
      if (Object.keys(look().own || {}).length) AL.modal('Use the original look?', '<p>This also clears the colours you chose yourself, in every theme.</p>', [{ l: 'Cancel' }, { l: 'Use the original look', c: 'p', fn: go }]); else go();
      return;
    }
    again(b);
  });
  document.addEventListener('input', e => { const k = e.target.dataset.col, v = k && hex(e.target.value); if (v && (e.target.type === 'color' || e.target.value.length === 7)) pickColour(k, v, false, e.target); });
  document.addEventListener('change', e => {
    const k = e.target.dataset.col; if (!k) return; const v = hex(e.target.value);
    if (v) pickColour(k, v, true, e.target); else { before = null; AL.toast('A colour code is # and six letters or numbers, like #e76642.'); }
    e.target.value = seeds(themeOf(look().theme), ownOf(look()), dark())[k];
  });
}

AL.look = { THEMES, FONTS, FILES, PARTS, palette, seeds, colours, contrast, hex, page, apply, loadFont };
})(window.AL = window.AL || {});
