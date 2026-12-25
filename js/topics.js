/* Arabic lab: the Qur'an by topic. #topics is the list, #topics/12 the verses of one topic.
   Which verses belong to a topic comes from Quranpedia.net (js/quran/topics.js, made by tools/quran/topics.py). The English names of the topics
   are ours. Verses are grouped by the passage they stand in (js/intros.js), because a ruling is easily misread from one verse alone. */
(function (AL) {
const E = AL.E, esc = E.esc, Q = window.AL_QURAN, T = Q.topics, X = AL.topics = {}, STEP = 5;
const byId = id => T.list.find(x => x.id === +id), link = x => `#topics/${x.id}`;
const vs = n => `${n.toLocaleString()} ${n === 1 ? 'verse' : 'verses'}`;
/* "2:45,2:155-157" as [surah, verse] pairs, in the order of the Qur'an. */
const verses = x => x.at = x.at || x.v.split(',').flatMap(r => { const [s, a] = r.split(':'), [from, to = from] = a.split('-').map(Number); return Array.from({ length: to - from + 1 }, (_, i) => [+s, from + i]); });
const passage = (s, a) => { const p = AL.intros.all[s].parts, i = p.findLastIndex(x => x[0] <= a); return { s, from: p[i][0], to: p[i + 1] ? p[i + 1][0] - 1 : Q.surahs[s - 1].n, about: p[i][1] }; };
const passages = x => { const out = []; verses(x).forEach(([s, a]) => { const l = out[out.length - 1]; if (l && l.s === s && a <= l.to) l.has.push(a); else out.push({ ...passage(s, a), has: [a] }); }); return out; };
X.passages = passages;

let find = '', shown = STEP, at = 0, from = 0;
const CARE = 'One verse rarely says everything about a subject. Read the whole passage and the tafsir, and ask a scholar before acting on a ruling.';
const card = x => `<a class="card surah" href="${link(x)}"><span class="sname"><b>${esc(x.en)}</b><small>${vs(verses(x).length)}</small></span><span class="ar" lang="ar" aria-hidden="true">${esc(x.ar)}</span></a>`;
const list = () => {
  const q = find.trim().toLowerCase(), ar = E.norm(q), hit = x => !q || x.en.toLowerCase().includes(q) || (x.also || '').includes(q) || (ar && E.norm(x.ar).includes(ar));
  return T.groups.map(g => [g, T.list.filter(x => x.g === g && (hit(x) || g.toLowerCase().includes(q)))]).filter(([, l]) => l.length).map(([g, l]) => `<section class="topicg"><h2>${esc(g)}</h2><div class="topicl">${l.map(card).join('')}</div></section>`).join('')
    || '<p class="mut">No topic matches. Try another word, such as family, money or patience.</p>';
};
const source = () => `<details class="card fold about"><summary><b>Where the topics come from</b></summary><p>The verses under each topic were chosen by <a href="https://quranpedia.net/" target="_blank" rel="noopener">Quranpedia.net</a>, version ${esc(T.version)}, under the Arabic name shown. It has thousands of topics; this page joins some of them into ${T.list.length}, and leaves out a few verses that didn’t match their topic. The surrounding verses are marked “Around it”.</p>
  <p>The choice of topics, their English names and groups, and the headings of the passages were made for this app with AI, and nobody with knowledge of the Qur’an has checked them yet. A list may miss a verse that matters.</p></details>`;
const all = () => `${AL.parts.libHead('topics', 'Pick a subject to see the verses about it, each in the passage it belongs to.')}
  <div class="ctls"><input type="search" id="tfind" placeholder="Find a topic, such as marriage" value="${esc(find)}" aria-label="Find a topic"></div>
  <div id="tlist">${list()}</div>${source()}`;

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
  if (at !== x.id) { at = x.id; shown = STEP; } from = x.id;
  const ps = passages(x), now = ps.slice(0, shown), left = ps.length - now.length, near = T.list.filter(y => y.g === x.g && y !== x); fetchAll(now);
  return `<header class="phead"><div class="ptop"><a class="crumb" href="#topics">All topics</a></div><div class="qhead"><div><h1>${esc(x.en)}</h1><p class="lead">${vs(verses(x).length)} in ${ps.length} ${ps.length === 1 ? 'passage' : 'passages'}, in the order of the Qur’an.</p></div><span class="ar" lang="ar">${esc(x.ar)}</span></div></header>
  <p class="note topicnote">${CARE}</p>${now.map(block).join('')}
  ${left ? `<p><button class="btn b" data-topic-a="more">Show ${left > STEP ? `${STEP} more passages` : left === 1 ? 'the last passage' : `the last ${left} passages`}</button> <span class="mut">${now.length} of ${ps.length} shown</span></p>` : ''}
  ${near.length ? `<div class="card teaser"><h2>${esc(x.g)}</h2><div class="chips">${near.map(y => `<a class="pill" href="${link(y)}">${esc(y.en)}</a>`).join('')}</div></div>` : ''}${source()}`;
};
X.page = () => { const x = byId(location.hash.split('/')[1]); return x ? one(x) : all(); };

/* On the list of surahs, and the way back from a surah opened from a topic. */
X.teaser = () => { from = 0; return `<div class="card teaser"><div class="chead"><div><h2>Browse by topic</h2><p class="mut">Pick a subject and read the verses about it.</p></div><a class="btn b sm" href="#topics">All ${T.list.length} topics</a></div><div class="chips">${T.first.map(byId).map(x => `<a class="pill" href="${link(x)}">${esc(x.en)}</a>`).join('')}</div></div>`; };
X.back = () => { const x = from && byId(from); return x ? `<a class="crumb" href="${link(x)}">Back to ${esc(x.en)}</a>` : ''; };
addEventListener('hashchange', () => { if (!/^#(topics|surah)\//.test(location.hash)) from = 0; });
document.addEventListener('input', e => { if (e.target.id === 'tfind') { find = e.target.value; document.querySelector('#tlist').innerHTML = list(); } });
document.addEventListener('click', e => {
  const b = e.target.closest('[data-topic-a]'); if (!b) return; const n = shown;
  const a = b.dataset.topicA; if (a === 'retry') failed.clear(); else if (a === 'whole') whole.add(b.dataset.p); else shown += STEP;
  const y = scrollY; AL.render(); scrollTo(0, y);
  const to = a === 'whole' ? document.getElementById(`p-${b.dataset.p}`) : document.querySelectorAll('.tpass')[a === 'more' ? n : 0], f = to && to.querySelector('a'); if (f) f.focus({ preventScroll: true });
});
})(window.AL = window.AL || {});
