/* Arabic lab: the monthly level check, the part every page can see: when one is due, what the past ones say, and the cards that lead to it.
   The check itself (#level) is js/level-run.js with js/level-data.js, and waits in js/load.js until it is opened.
   levels[day it was begun] in the progress is { r, l, w, s, v, x }, each part with t (when it was done):
   r and l (reading, listening): { t, l: level 0 to 6, q: [[text, right answers of five]] }
   w (writing): { t, id: the task, text, l, why, good }, and s (speaking): the same with secs. l is missing until Claude has marked it.
   v: { t, secs } if the question that is always the same was recorded. The recording itself stays on the device (js/level-run.js).
   x: every text shown, also in a part that was left, so that none comes back while there are new ones. */
(function (AL) {
const E = AL.E, esc = E.esc, X = AL.level = {}, S = () => E.S();
const FIRST = X.FIRST = 'u8', GAP = 27, OPEN = 14;   /* days between two checks, and how long one stays open */
X.PARTS = [['r', 'Reading'], ['l', 'Listening'], ['w', 'Writing'], ['s', 'Speaking']];
const done = c => X.PARTS.filter(([k]) => c[k]).length;
/* Every check with at least one part done, oldest first. */
X.all = () => Object.entries(S().levels || {}).map(([id, c]) => Object.assign({ id }, c)).filter(done).sort((a, b) => a.id < b.id ? -1 : 1);
/* The check that is under way: one part or more is done, and there is still time for the rest. */
X.open = () => { const c = X.all().pop(); return c && done(c) < 4 && E.today() <= E.addDays(c.id, OPEN) ? c : null; };
X.next = () => { const c = X.all().pop(); return c ? E.addDays(c.id, GAP + 1) : ''; };
X.due = () => E.passed(FIRST) && !X.open() && (!X.next() || E.today() >= X.next());
X.day = (id, year) => { const [y, m, d] = id.split('-').map(Number); return new Date(y, m - 1, d).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', ...(year || y !== new Date().getFullYear() ? { year: 'numeric' } : {}) }); };
/* The first and the latest mark for a part: { from, to, since }, or null. */
X.moved = k => { const all = X.all().filter(c => c[k] && c[k].l !== undefined); if (!all.length) return null; const a = all[0], b = all[all.length - 1]; return { from: a[k].l, to: b[k].l, since: a.id, n: all.length }; };

/* On Path, in the place of the weekly check. */
X.nudge = () => {
  const c = X.open(); if (!c && !X.due()) return ''; const n = c ? done(c) : 0, first = !X.all().length;
  return `<div class="card nudge retain"><div><p class="over">Monthly check</p><h3>${n ? `${n} of 4 parts done` : first ? 'Where are you now?' : 'How far have you come?'}</h3><p class="mut">${n ? 'Do the rest whenever you like in the next few days.' : 'Reading, listening, writing and speaking, on things you haven’t seen.'}</p></div><a class="btn" href="#level">${n ? 'Carry on' : 'Open the check'}</a></div>`;
};
/* On Me, Skills. */
X.card = () => {
  const all = X.all(), said = X.PARTS.map(([k, l]) => [l, X.moved(k)]).filter(x => x[1]);
  return `<div class="card learnbar"><div><b>Monthly level check</b><span class="mut">${!E.passed(FIRST) ? `Opens after Unit ${esc(E.unit(FIRST).n)}.` : said.length ? said.map(([l, m]) => `${l} ${m.to}${m.n > 1 && m.to !== m.from ? ` (was ${m.from})` : ''}`).join(' · ') + ', out of 6.' : 'Four short tests on things you haven’t seen, once a month.'}</span></div><a class="btn${X.due() || X.open() ? ' p' : ''}" href="#level">${X.open() ? 'Carry on' : X.due() ? 'Take it' : all.length ? 'See your results' : 'Have a look'}</a></div>`;
};
})(window.AL = window.AL || {});
