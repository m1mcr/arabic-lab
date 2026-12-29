/* Arabic lab: hours spent in the app, like a game's hours played. Shown on Me.
   time[device] in the progress is { d: { day: seconds }, p: { part of the app: seconds } }. Each device writes only its own entry, so the devices add up
   and none is counted twice (E.merge keeps the larger number of each). The device's own count is also kept outside the progress, because counting must not
   save the progress: a copy left open would pass for the newest. It goes out with the next answer, or when the app next opens. */
(function (AL) {
const E = AL.E, L = AL.L;
const X = AL.hours = {};
const KEY = 'arabic-lab-time', EVERY = 15e3, IDLE = 3 * 60e3, GAP = 90;   /* a gap longer than GAP seconds means the device was asleep */
const PARTS = { learn: 'Lessons and reviews', read: 'Stories and listening', quran: 'Qur’an', talk: 'Talking with Claude', other: 'Everything else' };
const WHERE = { ink: 'learn', own: 'read', photo: 'read', handcheck: 'learn', video: 'read', diary: 'learn', level: 'learn', mistakes: 'learn', partners: 'learn', stories: 'read', mystery: 'read', timed: 'read', realread: 'read', retell: 'read', ears: 'read', listen: 'read', realears: 'read', talk: 'talk', shadow: 'learn', practice: 'learn', quranhome: 'quran', qwords: 'quran', quran: 'quran', surah: 'quran', topics: 'quran', surahwords: 'quran', byheart: 'quran', similar: 'quran', quransteps: 'quran' };
const whereNow = () => L.active() ? 'learn' : WHERE[location.hash.slice(1).split('/')[0]] || 'other';

let mine = null;   /* used as it is where nothing can be stored */
const read = () => { try { const x = JSON.parse(localStorage.getItem(KEY) || 'null'); if (x && x.id && x.d && x.p) mine = x; } catch (e) { } return mine = mine || { id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6), d: {}, p: {} }; };
const share = () => { const { id, d, p } = mine; if (Object.keys(d).length) (E.S().time = E.S().time || {})[id] = { d: Object.assign({}, d), p: Object.assign({}, p) }; };

/* ---------- counting ----------
   Time counts while the app is on screen and was touched in the last three minutes, or while it is playing something aloud. */
let last = Date.now(), touched = last, seen = !document.hidden, part = whereNow();
X.count = () => {
  const now = Date.now(), secs = Math.floor((now - last) / 1000);
  if (secs < 0) last = now;   /* the clock was put back */
  if (secs > 0) {
    last += secs * 1000;
    if (secs <= GAP && ((seen && now - touched < IDLE) || E.audible())) {
      const x = read(), t = E.today(); x.d[t] = (x.d[t] || 0) + secs; x.p[part] = (x.p[part] || 0) + secs;
      try { localStorage.setItem(KEY, JSON.stringify(x)); } catch (e) { }
      share();
    }
  }
  seen = !document.hidden; part = whereNow();
};
const touch = () => { const now = Date.now(); if (now - touched < 5000) return; X.count(); touched = now; };
for (const e of ['pointerdown', 'pointermove', 'keydown', 'wheel', 'scroll', 'touchmove']) document.addEventListener(e, touch, { passive: true, capture: true });
document.addEventListener('visibilitychange', () => { X.count(); if (!document.hidden) touched = Date.now(); });
window.addEventListener('hashchange', X.count);
window.addEventListener('pagehide', X.count);
setInterval(X.count, EVERY);
read(); share();

/* ---------- adding up ----------
   Before the hours were counted, the app kept only the seconds spent answering. Those stand in for a day with nothing better. */
const days = () => {
  const out = {}, s = E.S();
  for (const x of Object.values(s.time || {})) for (const [d, n] of Object.entries(x.d || {})) out[d] = (out[d] || 0) + n;
  for (const [d, x] of Object.entries(s.study || {})) if (x.s) out[d] = Math.max(out[d] || 0, x.s);
  return out;
};
X.days = days;
const sum = a => a.reduce((x, y) => x + y, 0);
X.sums = () => {
  const all = days(), keys = Object.keys(all).sort(), t = E.today(), [y, m, d] = t.split('-').map(Number), monday = E.addDays(t, -((new Date(y, m - 1, d).getDay() + 6) % 7)), total = sum(Object.values(all));
  const parts = Object.fromEntries(Object.keys(PARTS).map(k => [k, sum(Object.values(E.S().time || {}).map(x => (x.p || {})[k] || 0))]));
  parts.learn += Math.max(0, total - sum(Object.values(parts)));   /* the time spent answering, from before */
  return { total, today: all[t] || 0, week: sum(keys.filter(k => k >= monday && k <= t).map(k => all[k])), days: keys.length, from: keys[0] || t, parts };
};
/* 25 min, 3 h 5 min, 132 hours */
X.say = secs => { const m = Math.floor(secs / 60), h = Math.floor(m / 60); return h >= 100 ? `${h.toLocaleString()} hours` : h ? `${h} h${m % 60 ? ` ${m % 60} min` : ''}` : secs && !m ? 'Under a minute' : `${m} min`; };

const nice = key => { const [y, m, d] = key.split('-').map(Number); return new Date(y, m - 1, d).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }); };
X.card = () => {
  X.count();
  const x = X.sums(), most = Math.max(1, ...Object.values(x.parts)), earlier = Object.keys(E.S().days || {}).some(d => d < x.from);
  const fig = (l, v) => `<div><dt>${l}</dt><dd>${v}</dd></div>`, parts = Object.entries(x.parts).filter(([, n]) => n >= 60).sort((a, b) => b[1] - a[1]);
  return `<div class="card hours"><div class="hours-t"><p class="over">Time spent</p><b class="num">${X.say(x.total)}</b><p class="mut">since ${nice(x.from)}</p></div>
    <dl class="pace-f">${fig('Today', X.say(x.today))}${fig('This week', X.say(x.week))}${fig('Average day', X.say(x.days ? x.total / x.days : 0))}</dl>
    ${parts.length ? `<ul class="hours-p">${parts.map(([k, n]) => `<li><span>${PARTS[k]}</span><div class="bar" aria-hidden="true"><i style="width:${Math.max(2, Math.round(100 * n / most))}%"></i></div><b>${X.say(n)}</b></li>`).join('')}</ul>` : ''}
    <p class="mut hours-n">Counts while the app is in front of you or playing aloud, and pauses after three minutes without a touch. Your devices are added together when they share their progress.${earlier ? ' You started before this was counted, so your real total is higher.' : ''}</p></div>`;
};
})(window.AL = window.AL || {});
