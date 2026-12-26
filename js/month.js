/* Arabic lab: "Your month in Arabic" (#month, or #month/2026-12). One page about one month: the hours, the words that stuck, what was finished and what to work on next.
   Nothing is stored for it. It is worked out from what the progress already keeps, so a month from before something was recorded says less, and says so. */
(function (AL) {
const E = AL.E, D = AL.D, esc = E.esc, X = AL.month = {}, S = () => E.S();
const STUCK = 7;   /* a word stuck if it was right when it came back a week or more after the last time */
const two = n => String(n).padStart(2, '0'), key = (y, m) => { const d = new Date(y, m, 1); return `${d.getFullYear()}-${two(d.getMonth() + 1)}`; };
const now = () => E.today().slice(0, 7), split = k => { const [y, m] = k.split('-').map(Number); return [y, m - 1]; }, move = (k, by) => { const [y, m] = split(k); return key(y, m + by); };
const name = (k, year) => { const [y, m] = split(k); return new Date(y, m, 1).toLocaleDateString('en-GB', year ? { month: 'long', year: 'numeric' } : { month: 'long' }); };
const n1 = (n, one, many = one + 's') => `${n.toLocaleString()} ${n === 1 ? one : many}`, sum = a => a.reduce((x, y) => x + y, 0);
const word = id => { const x = E.item(id); return x && !['letter', 'mark', 'pair'].includes(x.kind) ? x : null; };

/* Everything about one month. Another part of the app that isn't there, or has nothing to say, is left out. */
X.sums = (k = now()) => {
  const [y, m] = split(k), from = new Date(y, m, 1).getTime(), to = new Date(y, m + 1, 1).getTime(), inside = t => t >= from && t < to, s = S();
  const time = Object.fromEntries(Object.entries(AL.hours.days()).filter(([d]) => d.startsWith(k))), study = Object.entries(s.study || {}).filter(([d]) => d.startsWith(k));
  const days = new Set([...study.filter(([, c]) => c.d).map(([d]) => d), ...Object.entries(s.days || {}).filter(([d, p]) => d.startsWith(k) && p > 0 && !(s.study || {})[d]).map(([d]) => d)]);
  /* Each word's answers in the month, oldest first: the last one says whether it held. */
  const by = {}; for (const a of s.answers || []) if (inside(a[0]) && word(a[1])) (by[a[1]] = by[a[1]] || []).push(a);
  const stuck = [], slipped = [];
  for (const [id, list] of Object.entries(by)) {
    const last = list[list.length - 1], best = Math.max(0, ...list.filter(a => a[2]).map(a => a[3])), miss = list.filter(a => !a[2]).length;
    if (last[2] && best >= STUCK) stuck.push({ id, days: best }); if (miss && (!last[2] || miss > 1)) slipped.push({ id, miss });
  }
  stuck.sort((a, b) => b.days - a.days); slipped.sort((a, b) => b.miss - a.miss);
  const list = f => { try { return f() || []; } catch (e) { return []; } };
  const since = f => { const later = list(() => f(to)).length; return Array(Math.max(0, list(() => f(from)).length - later)).fill(0); };
  const verses = sum(Object.entries(E.qreadStats().days).filter(([d]) => d.startsWith(k)).map(([, n]) => n));
  return { k, from, to, time, secs: sum(Object.values(time)), days, met: sum(study.map(([, c]) => c.w || 0)), answers: sum(study.map(([, c]) => c.n || 0)), stuck, slipped,
    units: D.UNITS.filter(u => { const r = (s.units || {})[u.id]; return r && r.passed && !r.placed && inside(r.passed); }), cases: AL.mystery.solvedIn(from, to), verses,
    told: Object.values(s.retold || {}).filter(r => inside(r.t)).length, hifz: Object.entries(s.hifz || {}).filter(([, r]) => r.on && inside(r.t)).map(([n]) => +n),
    missions: list(() => AL.missions.done(from, to)), timed: list(() => AL.timed.counted(from, to)), fixed: since(t => AL.mistakes.fixedSince(t)), diary: since(t => AL.diary.since(t)) };
};
/* The first month with anything in it. */
const first = () => [...Object.keys(AL.hours.days()), ...Object.keys(S().days || {}), ...Object.keys(S().study || {})].map(d => d.slice(0, 7)).sort()[0] || now();
const shown = () => { const k = location.hash.slice(1).split('/')[1] || ''; return /^\d{4}-(0[1-9]|1[0-2])$/.test(k) && k <= now() && k >= first() ? k : now(); };

const calendar = x => {
  const [y, m] = split(x.k), lead = (new Date(y, m, 1).getDay() + 6) % 7, n = new Date(y, m + 1, 0).getDate(), t = E.today();
  const cells = Array.from({ length: n }, (_, i) => { const d = `${x.k}-${two(i + 1)}`, secs = x.time[d] || 0, on = x.days.has(d) || secs >= 60, s = !on ? 0 : secs >= 2400 ? 3 : secs >= 900 ? 2 : 1; return `<i class="${s ? 's' + s : ''}${d > t ? ' off' : ''}"${on ? ` title="${secs ? AL.hours.say(secs) : 'Studied'}"` : ''}>${i + 1}</i>`; });
  return `<div class="mcal" role="img" aria-label="Studied on ${n1(x.days.size, 'day')} of ${name(x.k)}">${['M', 'T', 'W', 'T', 'F', 'S', 'S'].map(d => `<span>${d}</span>`).join('')}${'<b></b>'.repeat(lead)}${cells.join('')}</div>`;
};
const rows = (list, note) => AL.parts.wlist(list.map(x => { const w = word(x.id); return AL.parts.wrow({ ar: w.ar, tr: E.showTr() ? w.tr : '', en: w.en, note: note(x) }); }));
/* Two or three things to do next, the most useful first, each with somewhere to go. */
const next = x => {
  const out = [], due = E.dueItems().length, weak = E.SKILLS.map(([k, l]) => [k, l, E.skillAcc(k)]).filter(a => a[2] !== null && a[2] < .8).sort((a, b) => a[2] - b[2])[0];
  if (due >= 20) out.push([`Catch up on ${n1(due, 'word')}`, 'They are waiting for review, and the longer they wait the more of them you lose.', '#review', 'Review']);
  if (x.slipped.length) out.push([`Go back to ${n1(Math.min(x.slipped.length, 12), 'word')} that slipped`, `${x.slipped.slice(0, 3).map(s => AL.parts.mix(word(s.id).ar)).join(', ')}${x.slipped.length > 3 ? ' and others' : ''}. They come up in Review, and Practice drills them on their own.`, '#practice', 'Practise']);
  const GO = { script: ['#letters', 'Letters'], vocab: ['#mywords', 'My words'], reading: ['#stories', 'Stories'], listening: ['#ears', 'Ear training'], speaking: ['#talk', 'Talk'], writing: ['#write', 'Write'] };
  if (weak) out.push([`Give ${weak[1].toLowerCase()} some time`, `You got ${Math.round(weak[2] * 100)}% right lately, your lowest skill.`, ...GO[weak[0]]]);
  const u = D.UNITS.find(u => E.unlocked(u.id) && !E.passed(u.id)); if (u) out.push([`Finish “${u.title}”`, 'The next unit in your course.', '#path', 'Path']);
  if (out.length < 3 && x.days.size < 12 && x.k === now()) out.push(['Study a little on more days', 'Ten minutes on most days beats one long sitting a week.', '#plan', 'Your plan']);
  return out.slice(0, 3);
};
X.page = () => {
  const k = shown(), x = X.sums(k), was = k > first() ? X.sums(move(k, -1)) : null, cur = k === now(), early = !Object.keys(x.time).length && x.days.size;
  const more = was && was.secs && !cur ? (x.secs >= was.secs ? `${AL.hours.say(x.secs - was.secs)} more than in ${name(was.k)}` : `${AL.hours.say(was.secs - x.secs)} less than in ${name(was.k)}`) : was && was.secs ? `${name(was.k)} came to ${AL.hours.say(was.secs)}` : '';
  const head = AL.parts.pageHead('<a class="crumb" href="#me">Me</a>', null, 'month', cur ? 'Your month in Arabic' : name(k, true), ''), nav = [k > first() && `<a class="btn sm" href="#month/${move(k, -1)}">← ${name(move(k, -1))}</a>`, !cur && `<a class="btn sm" href="#month/${move(k, 1)}">${name(move(k, 1))} →</a>`].filter(Boolean).join('');
  const top = nav ? `<nav class="mnav" aria-label="Other months">${nav}</nav>` : '';
  if (!x.days.size && x.secs < 60) return `${head}${top}<div class="card"><p>Nothing to show for ${name(k)}${cur ? ' yet. Come back after your first few lessons' : ''}.</p>${cur ? '<div class="row"><a class="btn p" href="#path">Go to Path</a></div>' : ''}</div>`;
  const did = [...x.units.map(u => [`Passed “${esc(u.title)}”`, `Unit ${u.n}`]), ...x.cases.map(c => c.whole ? [`Solved “${esc(c.t)}”`, 'Mystery'] : [`${n1(c.parts, 'part')} of “${esc(c.t)}”`, 'Mystery, not solved yet']),
    ...x.hifz.map(n => { const q = window.AL_QURAN.surahs[n - 1]; return [`Recited ${esc(q.tr)} by heart`, 'Qur’an']; }),
    x.verses && [`Read ${n1(x.verses, 'verse')} of the Qur’an`], x.told && [`Told ${n1(x.told, 'story', 'stories')} back`], x.missions.length && [`Did ${n1(x.missions.length, 'mission')}`, 'Arabic used in real life'],
    x.timed.length && [`Timed ${n1(x.timed.length, 'reading')}`], x.fixed.length && [`Put ${n1(x.fixed.length, 'mistake')} right`], x.diary.length && [`Wrote ${n1(x.diary.length, 'diary entry', 'diary entries')}`]].filter(Boolean);
  const todo = cur ? next(x) : [], shownStuck = x.stuck.slice(0, 8);
  return `${head}${top}
  <div class="card mtop"><div><p class="say">${x.secs >= 60 ? `${cur ? `So far in ${name(k)} you` : 'You'} spent ${AL.hours.say(x.secs)} on Arabic, over ${n1(x.days.size, 'day')}.` : `You studied on ${n1(x.days.size, 'day')}.`} ${x.met ? `You met ${E.passed('u4') ? n1(x.met, 'new word') : n1(x.met, 'new word or letter', 'new words and letters')}${x.stuck.length ? `, and ${n1(x.stuck.length, 'word')} stuck` : ''}.` : x.stuck.length ? `${n1(x.stuck.length, 'word')} stuck.` : ''}</p>${more ? `<p class="mut">${more}.</p>` : ''}</div>${calendar(x)}</div>
  ${todo.length ? `<section class="sec"><h2>What to work on next</h2><ul class="mnext">${todo.map(([t, about, to, l]) => `<li class="card"><div><b>${esc(t)}</b><p class="mut">${about}</p></div><a class="btn sm" href="${to}">${l}</a></li>`).join('')}</ul></section>` : ''}
  ${did.length ? `<section class="sec"><h2>What you finished</h2><div class="card"><ul class="mdid">${did.map(([t, s]) => `<li>${t}${s ? `<small>${s}</small>` : ''}</li>`).join('')}</ul></div></section>` : ''}
  <section class="sec"><h2>Words that stuck</h2>${shownStuck.length ? `<div class="card">${rows(shownStuck, s => `remembered after ${n1(s.days, 'day')}`)}</div>${x.stuck.length > 8 ? `<p class="mut mafter">And ${x.stuck.length - 8} more. A word sticks when you get it right a week or more after you last saw it.</p>` : '<p class="mut mafter">A word sticks when you get it right a week or more after you last saw it.</p>'}` : `<div class="card"><p class="mut">None yet. A word sticks when you get it right a week or more after you last saw it, so the first ones take a week to show.</p></div>`}</section>
  ${x.slipped.length ? `<section class="sec"><h2>Words that slipped</h2><div class="card">${rows(x.slipped.slice(0, 5), s => `missed ${s.miss === 1 ? 'once' : s.miss === 2 ? 'twice' : s.miss + ' times'}`)}</div></section>` : ''}
  ${early ? '<p class="mut">Hours weren’t counted yet in this month, so only the days are shown.</p>' : ''}`;
};
/* The way in, under Your hours on Me. */
X.link = () => { const t = new Date(), k = t.getDate() <= 5 && first() < now() ? move(now(), -1) : now(); return `<a class="card mlink" href="#month${k === now() ? '' : '/' + k}"><span><b>Your month in Arabic</b><span class="mut">${name(k)}: words that stuck, what you finished and what to do next</span></span><span aria-hidden="true">→</span></a>`; };
})(window.AL = window.AL || {});
