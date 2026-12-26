/* Arabic lab: how easy a story is for this learner: the share of its words they have met. app.js and steps.js use it to put the easiest first. */
(function (AL) {
const D = AL.D, E = AL.E, X = AL.reads = {};
const strip = k => [k, k.replace(/^و/, ''), k.replace(/^و?ال/, '')];
/* Words met outside the units: known on a news card, or new in a story already read. */
const extra = () => {
  const s = E.S(), out = new Set();
  Object.entries(s.cards || {}).forEach(([w, c]) => { if (c.k) out.add(E.norm(w)); });
  Object.keys(s.items).forEach(id => { if (/^(news|story):/.test(id)) out.add(E.norm(id.slice(id.lastIndexOf(':') + 1))); });
  D.STORIES.forEach(st => { const r = (s.stories || {})[st.id]; if (r && (r.read || r.listen)) E.pieces(st).flat().forEach(p => { if (['new', 'common'].includes(p.src)) out.add(E.norm(p.text)); }); });
  return out;
};
let memo = {}, stamp = '';
const now = () => E.once('reads', () => { const s = E.S(), k = [Object.keys(s.items).length, Object.keys(s.stories || {}).length, Object.values(s.cards || {}).filter(c => c.k).length].join(); if (k !== stamp) { stamp = k; memo = { met: extra() }; } return memo; });
/* Out of 100. Names aren't counted, since nobody has to learn them. */
X.pct = st => {
  const m = now(); if (m[st.id] !== undefined) return m[st.id];
  let n = 0, ok = 0;
  E.pieces(st).flat().forEach(p => {
    const words = p.text.split(/\s+/).filter(w => E.norm(w)); if (p.src === 'name' || !words.length) return;
    const whole = p.id && E.seen(p.id) || p.base && E.seen(p.base.id);
    words.forEach(w => { n++; if (whole || E.knowsNews(w) || strip(E.norm(w)).some(k => m.met.has(k))) ok++; });
  });
  return m[st.id] = n ? Math.round(100 * ok / n) : 0;
};
X.badge = st => { const p = X.pct(st), k = p >= 95 ? 3 : p >= 85 ? 2 : 1; return `<span class="know k${k}">You know ${p}% of the words${['', ': hard for now', ': a stretch', ': easy'][k]}</span>`; };
const rec = st => (E.S().stories || {})[st.id] || {}, order = new Map(D.UNITS.map((u, i) => [u.id, i]));
/* Not read yet first, then the easiest, then the furthest along the course. */
X.byEase = list => list.slice().sort((a, b) => !!rec(a).read - !!rec(b).read || X.pct(b) - X.pct(a) || order.get(b.req) - order.get(a.req));
/* The common-word stories only count when the ones before them are read, because each builds on the last. */
X.easiest = n => {
  const left = D.STORIES.filter(st => E.storyOpen(st) && !rec(st).read), next = left.find(st => st.set === 'common');
  return X.byEase(left.filter(st => st.set !== 'common' || st === next)).slice(0, n);
};

/* Words looked up in a story join the review schedule: as the course word they are (or come from), as a news word, or else as a story word,
   whose key is the kind of Arabic and the bare word. */
const bare = p => p.text.replace(/[؟،.!:«»…]/g, '').trim();
let newsKey = null, words = null;
const newsOf = k => { if (!newsKey) { newsKey = {}; Object.entries(D.TOP).forEach(([r, x]) => { const n = E.norm(x.ar); if (!newsKey[n]) newsKey[n] = window.AL_FREQ[r - 1][0]; }); } return newsKey[k]; };
const storyWords = () => {
  if (words) return words; words = new Map();
  D.STORIES.forEach(st => E.pieces(st).flat().forEach(p => { const key = `${st.tag}:${E.norm(p.text)}`; if (p.en && !p.id && !p.base && p.src !== 'name' && !words.has(key)) words.set(key, { ar: bare(p), tr: p.tr || '', en: p.en, tag: st.tag }); }));
  if (AL.mystery) AL.mystery.storyWords().forEach(w => { const key = `${w.tag}:${E.norm(w.ar)}`; if (!words.has(key)) words.set(key, w); });   /* the mystery's words (js/mystery.js) */
  return words;
};
E.source('story', { get: key => {
  const x = storyWords().get(key); if (!x) return null;
  const all = [...storyWords()].filter(([k, y]) => k !== key && y.tag === x.tag), at = [...storyWords().keys()].indexOf(key);
  return Object.assign({ kind: 'story', rivals: () => all.slice(Math.max(0, at - 20), at + 20).map(([k, y]) => Object.assign({ id: 'story:' + k }, y)) }, x);
} });
X.wordId = (p, st) => {
  if (p.src === 'name') return null; if (p.id && E.ITEMS[p.id]) return p.id; if (p.base) return p.base.id;
  const k = E.norm(p.text), news = st.tag === 'fusha' && newsOf(k); if (news) return 'news:' + news;
  return storyWords().has(`${st.tag}:${k}`) ? `story:${st.tag}:${k}` : null;
};
/* The same for a word given by its spelling. */
const marks = s => s.normalize('NFC').replace(/[ـْ]/g, '').replace(/[ً-ِ]+$/, '');
X.keyId = (tag, ar) => { const k = E.norm(ar), news = tag === 'fusha' && newsOf(k); return news && Object.values(D.TOP).some(x => marks(x.ar) === marks(ar)) ? 'news:' + news : storyWords().has(`${tag}:${k}`) ? `story:${tag}:${k}` : null; };
/* At most eight from one story, so that reading never floods the reviews. Returns how many were new to the schedule. */
X.keep = ids => { const fresh = [...ids].filter(id => !E.S().items[id] && E.item(id)).slice(0, 8); fresh.forEach(E.learn); return fresh.length; };
})(window.AL = window.AL || {});
