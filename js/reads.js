/* Arabic lab: how easy a story is for this learner: the share of its words they have met. app.js and steps.js use it to put the easiest first. */
(function (AL) {
const D = AL.D, E = AL.E, X = AL.reads = {};
const strip = k => [k, k.replace(/^و/, ''), k.replace(/^و?ال/, '')];
/* Words met outside the units: known on a news card, or new in a story already read. */
const extra = () => {
  const s = E.S(), out = new Set();
  Object.entries(s.cards || {}).forEach(([w, c]) => { if (c.k) out.add(E.norm(w)); });
  Object.keys(s.items).forEach(id => { if (id.startsWith('news:')) out.add(E.norm(id.slice(5))); });
  D.STORIES.forEach(st => { const r = (s.stories || {})[st.id]; if (r && (r.read || r.listen)) E.pieces(st).flat().forEach(p => { if (['new', 'common'].includes(p.src)) out.add(E.norm(p.text)); }); });
  return out;
};
let memo = {}, stamp = '';
const now = () => { const s = E.S(), k = [Object.keys(s.items).length, Object.keys(s.stories || {}).length, Object.values(s.cards || {}).filter(c => c.k).length].join(); if (k !== stamp) { stamp = k; memo = { met: extra() }; } return memo; };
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
})(window.AL = window.AL || {});
