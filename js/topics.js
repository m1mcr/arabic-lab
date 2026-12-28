/* Arabic lab: the Qur'an by topic. #topics shows the themes, #topics/prophets the topics of one theme, #topics/12 the verses of one topic.
   Which verses belong to a topic comes from Quranpedia.net (js/quran/topics.js, made by tools/quran/topics.py). The English names of the topics
   are ours. Verses are grouped by the passage they stand in (js/intros.js), because a ruling is easily misread from one verse alone. */
(function (AL) {
const E = AL.E, esc = E.esc, Q = window.AL_QURAN, T = () => Q.topics, X = AL.topics = {}, STEP = 5;
const slug = g => g.toLowerCase().replace(/[^a-z]+/g, '-'), byTheme = s => T().groups.find(g => slug(g) === s), of = g => T().list.filter(x => x.g === g), theme = g => `#topics/${slug(g)}`;
const byId = id => T().list.find(x => x.id === +id), link = x => `#topics/${x.id}`;
const vs = n => `${n.toLocaleString()} ${n === 1 ? 'verse' : 'verses'}`;
/* "2:45,2:155-157" as [surah, verse] pairs, in the order of the Qur'an. */
const verses = x => x.at = x.at || x.v.split(',').flatMap(r => { const [s, a] = r.split(':'), [from, to = from] = a.split('-').map(Number); return Array.from({ length: to - from + 1 }, (_, i) => [+s, from + i]); });
const passage = (s, a) => { const p = AL.intros.all[s].parts, i = p.findLastIndex(x => x[0] <= a); return { s, from: p[i][0], to: p[i + 1] ? p[i + 1][0] - 1 : Q.surahs[s - 1].n, about: p[i][1] }; };
const passages = x => { const out = []; verses(x).forEach(([s, a]) => { const l = out[out.length - 1]; if (l && l.s === s && a <= l.to) l.has.push(a); else out.push({ ...passage(s, a), has: [a] }); }); return out; };
X.passages = passages;

let find = '', shown = STEP, at = 0, from = 0;
const CARE = 'One verse rarely says everything about a subject. Read the whole passage and the tafsir, and ask a scholar before acting on a ruling.';
/* ---------- the picture ----------
   Every verse of the Qur'an is a dot, 1:1 at the top right, as on the Qur'an's own page (js/front.js). The verses of a theme or a subject are lit in the theme's
   colour, so you see where the Qur'an speaks about it. Pointing at a theme or a subject lights only that one. The colours are made from the look's own. */
const HUES = ['var(--orange)', 'var(--leaf)', 'var(--gold)', 'var(--lapis2)', 'color-mix(in oklab,var(--orange) 55%,var(--gold))', 'color-mix(in oklab,var(--leaf) 50%,var(--lapis2))', 'color-mix(in oklab,var(--leaf) 60%,var(--gold))', 'color-mix(in oklab,var(--orange) 48%,var(--lapis2))', 'color-mix(in oklab,var(--lapis2) 60%,var(--card))'];
const hue = g => HUES[T().groups.indexOf(g) % HUES.length], tint = g => `--c:${hue(g)};--t:color-mix(in oklab,${hue(g)} 26%,var(--card))`;
let first = null; const place = (s, a) => { if (!first) { let n = 0; first = Q.surahs.map(x => (n += x.n) - x.n); } return first[s - 1] + a - 1; }, ALL = 6236;
const spots = {}, spot = (k, xs) => spots[k] = spots[k] || new Set(xs.flatMap(x => verses(x).map(([s, a]) => place(s, a))));
const lit = k => !k ? spot('', T().list) : byTheme(k) ? spot(k, of(byTheme(k))) : spot(k, [byId(k)]);
const surahsOf = xs => new Set(xs.flatMap(x => verses(x).map(v => v[0]))).size;
/* The same in one line: how many of the verses fall in each part, from right to left. */
const BARS = 48, spark = k => { const n = Array(BARS).fill(0); lit(k).forEach(p => { n[Math.floor(p / ALL * BARS)]++; }); const top = Math.max(...n); return `<svg class="spark" viewBox="0 0 ${BARS * 5} 26" preserveAspectRatio="none" aria-hidden="true">${n.map((v, i) => { const h = v ? 5 + 21 * v / top : 2; return `<rect x="${(BARS - 1 - i) * 5}" y="${(26 - h).toFixed(1)}" width="3.4" height="${h.toFixed(1)}" rx="1"${v ? '' : ' class="no"'}/>`; }).join('')}</svg>`; };
/* What the words beside the picture say: about all the themes, one theme, or one subject. */
const told = k => { const g = byTheme(k), x = g ? null : byId(k), xs = g ? of(g) : x ? [x] : T().list; return `<div class="ttold swap" data-k="${k || 'all'}"${k ? ` style="--c:${hue(g || x.g)}"` : ''}>${g || x ? `<span class="ar" lang="ar" aria-hidden="true">${esc(x ? x.ar : WORD[g] || '')}</span><b class="tname">${esc(g || x.en)}</b>` : `<b class="num">${T().list.length}</b><b class="tname">subjects in ${T().groups.length} themes</b>`}<p class="mut">${vs(lit(k).size)} in ${surahsOf(xs)} of the 114 surahs</p></div>`; };
const picture = k => `<section class="card tmap" style="${k ? tint(byTheme(k) || byId(k).g) : ''}"><div id="ttold">${told(k)}</div><div class="tpic"><canvas id="tmap" data-k="${k}" role="img" aria-label="Where these verses are in the Qur’an: ${esc(vs(lit(k).size))} in ${surahsOf(byTheme(k) ? of(byTheme(k)) : byId(k) ? [byId(k)] : T().list)} surahs"></canvas><p class="mut" id="tcap"></p></div></section>`;
const CAP = 'Each dot is a verse, from the top right. Press one to read it.'; let pic = null, fade = 0;
const colours = c => HUES.map(v => { const e = document.createElement('i'); e.style.color = v; c.parentElement.append(e); const x = getComputedStyle(e).color; e.remove(); return x; });
const paint = () => {
  const { g, W, H, step, cols, off, hues, k, old, p } = pic, dp = Math.min(2, devicePixelRatio || 1), d = step - (step > 4 ? 1.8 : 1), at = i => [W - (i % cols + 1) * step, Math.floor(i / cols) * step];
  g.setTransform(dp, 0, 0, dp, 0, 0); g.clearRect(0, 0, W, H); g.globalAlpha = 1; g.fillStyle = off; g.beginPath(); for (let i = 0; i < ALL; i++) { const [x, y] = at(i); g.rect(x, y, d, d); } g.fill();
  const show = (key, alpha) => { if (alpha <= 0) return; g.globalAlpha = alpha; T().groups.forEach((t, n) => { if (key && (byTheme(key) || byId(key).g) !== t) return; g.fillStyle = hues[n]; g.beginPath(); const z = key ? .5 : 0; lit(key || slug(t)).forEach(i => { const [x, y] = at(i); g.roundRect(x - z, y - z, d + 2 * z, d + 2 * z, d / 3); }); g.fill(); }); };
  if (p < 1) show(old, 1 - p); show(k, p); g.globalAlpha = 1;
};
const light = k => {
  if (!pic || pic.k === k) return; cancelAnimationFrame(fade); pic.old = pic.k; pic.k = k; pic.p = AL.front.still() ? 1 : 0; document.querySelector('#ttold').innerHTML = told(k); if (pic.p) return paint();
  let was = performance.now(); const go = now => { if (!pic || !pic.c.isConnected) return; pic.p = Math.min(1, pic.p + (now - was) / 260); was = now; paint(); if (pic.p < 1) fade = requestAnimationFrame(go); }; fade = requestAnimationFrame(go);
};
/* After the page is drawn (AL.render). */
X.drawn = () => {
  const c = document.querySelector('#tmap'); if (!c) { pic = null; return; } const W = c.clientWidth, step = W < 420 ? 3 : W < 700 ? 4 : 6, cols = Math.floor(W / step), H = Math.ceil(ALL / cols) * step, dp = Math.min(2, devicePixelRatio || 1);
  c.style.height = H + 'px'; c.width = W * dp; c.height = H * dp; const e = document.createElement('i'); e.style.color = 'color-mix(in srgb,var(--ink) 13%,var(--card))'; c.parentElement.append(e); const off = getComputedStyle(e).color; e.remove();
  pic = { c, g: c.getContext('2d'), W, H, step, cols, off, hues: colours(c), k: c.dataset.k, old: '', p: 1 }; paint(); document.querySelector('#tcap').textContent = CAP;
};
let wide = 0; addEventListener('resize', () => { clearTimeout(wide); wide = setTimeout(() => { if (pic && pic.c.isConnected && pic.c.clientWidth !== pic.W) X.drawn(); }, 90); });
matchMedia('(prefers-color-scheme:dark)').addEventListener('change', () => setTimeout(() => pic && X.drawn()));
const under = e => { if (!pic || e.target !== pic.c) return null; const r = pic.c.getBoundingClientRect(), i = Math.floor((e.clientY - r.top) / pic.step) * pic.cols + Math.floor((pic.W - e.clientX + r.left) / pic.step); if (i < 0 || i >= ALL) return null; place(1, 1); const s = first.findLastIndex(n => n <= i) + 1; return { i, s, a: i - first[s - 1] + 1 }; };
document.addEventListener('pointerover', e => { if (!pic || e.pointerType === 'touch') return; const a = e.target.closest && e.target.closest('.themel a,.topicl a'); light(a ? a.getAttribute('href').slice(8) : pic.c.dataset.k); });
document.addEventListener('focusin', e => { const a = pic && e.target.closest('.themel a,.topicl a'); if (a) light(a.getAttribute('href').slice(8)); });
document.addEventListener('pointermove', e => { const o = under(e), c = pic && document.querySelector('#tcap'); if (!c || e.pointerType === 'touch') return; const xs = o ? T().list.filter(x => spot(String(x.id), [x]).has(o.i)).map(x => x.en) : []; c.textContent = o ? `${Q.surahs[o.s - 1].tr}, verse ${o.a}${xs.length ? `: ${xs.slice(0, 3).join(', ')}${xs.length > 3 ? ` and ${xs.length - 3} more` : ''}` : ''}` : CAP; }, { passive: true });
document.addEventListener('click', e => { const o = under(e); if (o) location.hash = `surah/${o.s}/${o.a}`; });

const card = x => `<a class="card tsub" style="${tint(x.g)}" href="${link(x)}"><b>${esc(x.en)}</b><span class="mut">${vs(verses(x).length)}</span><span class="ar" lang="ar" aria-hidden="true">${esc(x.ar)}</span>${spark(String(x.id))}</a>`;
const list = () => {
  const q = find.trim().toLowerCase(), ar = E.norm(q), hit = x => !q || x.en.toLowerCase().includes(q) || (x.also || '').includes(q) || (ar && E.norm(x.ar).includes(ar));
  return T().groups.map(g => [g, T().list.filter(x => x.g === g && (hit(x) || g.toLowerCase().includes(q)))]).filter(([, l]) => l.length).map(([g, l]) => `<section class="topicg"><h2>${esc(g)}</h2><div class="topicl">${l.map(card).join('')}</div></section>`).join('')
    || '<p class="mut">No topic matches. Try another word, such as family, money or patience.</p>';
};
const source = () => `<details class="card fold about"><summary><b>Where the topics come from</b></summary><p>The verses under each topic were chosen by <a href="https://quranpedia.net/" target="_blank" rel="noopener">Quranpedia.net</a>, version ${esc(T().version)}, under the Arabic name shown. It has thousands of topics; this page joins some of them into ${T().list.length}, and leaves out a few verses that didn’t match their topic. The surrounding verses are marked “Around it”.</p>
  <p>The choice of topics, their English names and groups, and the headings of the passages were made for this app with AI, and nobody with knowledge of the Qur’an has checked them yet. A list may miss a verse that matters.</p></details>`;
/* A theme's card has one Arabic word of ours for it (unchecked, like the names) and names a few of the topics inside. */
const WORD = { 'Marriage and family': 'الأسرة', Worship: 'العبادة', Character: 'الأخلاق', 'Money and daily life': 'المال', 'Hope and hardship': 'الأمل', Belief: 'الإيمان', 'Life and creation': 'الخلق', Prophets: 'الأنبياء', 'Other people and stories': 'قصص' };
const themes = () => `<div class="themel">${T().groups.map(g => { const l = of(g), some = l.slice(0, 3).map(x => x.en.replace(/ \(.*/, '')); return `<a class="card tcard" style="${tint(g)}" href="${theme(g)}"><span class="ar" lang="ar" aria-hidden="true">${WORD[g] || ''}</span><b>${esc(g)}</b><span class="mut">${esc(some.join(', '))}${l.length > 3 ? ` and ${l.length - 3} more` : ''}</span>${spark(slug(g))}</a>`; }).join('')}</div>`;
/* The subject opened last on this device. Opening a page must never save the progress. */
const LAST = 'arabic-lab-topic', last = () => { try { return byId(localStorage.getItem(LAST)); } catch (e) { return null; } };
const all = () => { const l = last(); return `${AL.parts.libHead('topics', 'Where the Qur’an speaks about a subject, from the prophets to marriage and money. Pick a theme, then a subject.')}
  ${picture('')}
  <div class="ctls tfind"><input type="search" id="tfind" placeholder="Find a subject, such as marriage" value="${esc(find)}" aria-label="Find a topic">${l ? `<a class="pill" href="${link(l)}">Back to ${esc(l.en)}</a>` : ''}</div>
  <div id="tlist">${find.trim() ? list() : themes()}</div>${source()}`; };
const group = g => { const l = of(g); return `<header class="phead ph"><a class="crumb" href="#topics">All themes</a><h1>${esc(g)}</h1><p class="lead">${l.length} subjects. Pick one to see its verses, each in the passage it belongs to.</p></header>${picture(slug(g))}<div class="topicl">${l.map(card).join('')}</div>${source()}`; };

/* ---------- one topic ---------- */
const failed = new Set();
const fetchAll = ps => { const need = [...new Set(ps.map(p => p.s))].filter(s => !Q.text[s] && !failed.has(s)); if (need.length) Promise.all(need.map(s => AL.quran.load(s).then(() => { if (!Q.text[s]) failed.add(s); }))).then(() => { if (/^#topics\/\d/.test(location.hash) && !AL.L.active()) AL.render(); }); return !need.length; };
/* The index often gives only the first verse of a longer point: 107:4 is "woe to those who pray", and 107:5 says which of them. So a listed verse never
   stands alone: a short passage is shown whole, and in a longer one the verse before and the two after are there too, marked as not on the list. */
const around = p => { const n = p.to - p.from + 1, set = new Set(); if (n <= 8 || whole.has(key(p))) for (let a = p.from; a <= p.to; a++) set.add(a); else p.has.forEach(a => { for (let b = a - 1; b <= a + 2; b++) if (b >= p.from && b <= p.to) set.add(b); }); return [...set].sort((a, b) => a - b); };
const whole = new Set(), key = p => `${p.s}:${p.from}`;
X.around = around;
const verse = (s, a, on) => `<article class="vs${on ? ' on' : ''}"><div class="vtop"><a class="snum" href="${AL.quran.url(s, a)}" aria-label="Open verse ${s}:${a} in its surah">${s}:${a}</a>${on ? '' : '<small class="mut">Around it</small>'}</div>${AL.quran.texts(s, a)}<details class="ttaf"><summary>Tafsir</summary>${AL.quran.tafsir(s, a)}</details></article>`;
const gap = n => `<p class="tgap mut">${n === 1 ? 'One verse' : `${n} verses`} not shown</p>`;
const block = p => { const x = Q.surahs[p.s - 1], one = p.from === p.to, seen = around(p), all = seen.length === p.to - p.from + 1;
  return `<section class="card tpass" id="p-${key(p)}"><div class="chead"><div><h2>${esc(p.about)}</h2><p class="mut">${esc(x.tr)}, ${one ? `verse ${p.from}` : `verses ${p.from} to ${p.to}`}${p.has.length === p.to - p.from + 1 ? '' : ` · on this topic: ${p.has.join(', ')}`}</p></div><div class="row">${all || !Q.text[p.s] ? '' : `<button class="btn sm" data-topic-a="whole" data-p="${key(p)}">Show the whole passage</button>`}<a class="btn sm" href="${AL.quran.url(p.s, p.has[0])}">Open in the surah</a></div></div>
    ${Q.text[p.s] ? `<div class="quran tverses z-${AL.quran.size()} u-none">${seen.map((a, i) => `${i && a > seen[i - 1] + 1 ? gap(a - seen[i - 1] - 1) : ''}${verse(p.s, a, p.has.includes(a))}`).join('')}</div>` : failed.has(p.s) ? '<p>These verses didn’t load. <button class="btn sm" data-topic-a="retry">Try again</button></p>' : '<p class="mut">Opening the verses…</p>'}</section>`; };
const one = x => {
  if (at !== x.id) { at = x.id; shown = STEP; try { localStorage.setItem(LAST, x.id); } catch (e) { } } from = x.id;
  const ps = passages(x), now = ps.slice(0, shown), left = ps.length - now.length; fetchAll(now);
  return `<header class="phead ph"><a class="crumb" href="${theme(x.g)}">${esc(x.g)}</a><h1>${esc(x.en)}</h1><p class="lead">${vs(verses(x).length)} in ${ps.length} ${ps.length === 1 ? 'passage' : 'passages'}, in the order of the Qur’an.</p></header>
  ${picture(String(x.id))}
  <p class="note topicnote">${CARE}</p>${now.map(block).join('')}
  ${left ? `<p><button class="btn b" data-topic-a="more">Show ${left > STEP ? `${STEP} more passages` : left === 1 ? 'the last passage' : `the last ${left} passages`}</button> <span class="mut">${now.length} of ${ps.length} shown</span></p>` : ''}
  ${source()}`;
};
X.page = () => { const k = location.hash.split('/')[1], x = byId(k), g = byTheme(k); return x ? one(x) : g ? group(g) : all(); };

/* On the list of surahs, and the way back from a surah opened from a topic. */
X.teaser = () => { from = 0; return `<a class="card goon teaser" href="#topics"><span><b>Browse by topic</b><small>Subjects from the prophets to marriage and money</small></span></a>`; };
X.back = () => { const x = from && byId(from); return x ? `<a class="crumb" href="${link(x)}">Back to ${esc(x.en)}</a>` : ''; };
addEventListener('hashchange', () => { if (!/^#(topics|surah)\//.test(location.hash)) from = 0; });
document.addEventListener('input', e => { if (e.target.id === 'tfind') { find = e.target.value; document.querySelector('#tlist').innerHTML = find.trim() ? list() : themes(); } });
document.addEventListener('click', e => {
  const b = e.target.closest('[data-topic-a]'); if (!b) return; const n = shown;
  const a = b.dataset.topicA; if (a === 'retry') failed.clear(); else if (a === 'whole') whole.add(b.dataset.p); else shown += STEP;
  const y = scrollY; AL.render(); scrollTo(0, y);
  const to = a === 'whole' ? document.getElementById(`p-${b.dataset.p}`) : document.querySelectorAll('.tpass')[a === 'more' ? n : 0], f = to && to.querySelector('a'); if (f) f.focus({ preventScroll: true });
});
})(window.AL = window.AL || {});
