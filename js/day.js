/* Arabic lab: one Start button for the day. It runs today's plan (AL.coach.today) from the first task to the last: each one opens what the app already has, and
   when it is finished the next is one press away. There is nothing here to keep between devices: the plan already knows what has been done. What was skipped, and
   how many times a task was run, is remembered on this device until tomorrow. */
(function (AL) {
const E = AL.E, L = AL.L, esc = E.esc, I = L.I;
const X = AL.day = {};
const KEY = 'arabic-lab-day', LESSONS = ['lesson', 'qlesson'];
let on = false, now = null;   /* now: the task under way, as it was when it was opened */

/* today's notes: { d, n: { task: times finished }, over: { task: 1 }, skip: { task: 1 } } */
const read = () => { let x = null; try { x = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { } return x && x.d === E.today() && x.n && x.over && x.skip ? x : { d: E.today(), n: {}, over: {}, skip: {} }; };
const write = x => { try { localStorage.setItem(KEY, JSON.stringify(x)); } catch (e) { } };
const change = f => { const x = read(); f(x); write(x); };
const tasks = () => { const x = read(); return AL.coach.today().list.filter(i => !i.extra).map(i => Object.assign({}, i, { over: i.done || !!x.over[i.k], skipped: !!x.skip[i.k] })); };
const nextOf = list => list.find(i => !i.over && !i.skipped);
X.on = () => on;

/* ---------- running it ---------- */
X.start = () => {
  /* Pressed again with only skipped tasks left, it goes back to those. */
  if (!nextOf(tasks())) change(x => { x.skip = {}; });
  on = true; X.go();
};
X.stop = () => { on = false; now = null; X.draw(); };
X.go = () => {
  const i = nextOf(tasks()); if (!i) return end();
  now = i; let go = i.go;
  /* A checkpoint that is still closed after a miss opens again once the unit is practised, so that comes first. */
  if (i.check && E.checkWait(i.u)) go = go.replace('data-k="check"', 'data-k="practice"');
  const box = document.createElement('div'); box.hidden = true; box.innerHTML = `<button ${go}></button>`;
  document.body.appendChild(box); box.firstChild.click(); box.remove();
  /* If there turned out to be nothing to ask, go on instead of stopping there. */
  if (/data-coach="review"|data-a="(go|speaking)"/.test(go)) setTimeout(() => { if (on && now === i && !L.active()) { change(x => { x.over[i.k] = 1; }); X.go(); } }, 80);
  X.draw();
};
const label = i => `Next: ${i.t}`, STOP = { l: 'Stop for now', fn: () => { X.stop(); AL.render(); } };
/* The buttons at the end of a lesson or review (lesson.js), while the day is running. */
X.after = btns => {
  if (!on || !now) return btns;
  const { k, n, check } = now; change(x => { x.n[k] = (x.n[k] || 0) + 1; if (!LESSONS.includes(k) || check || x.n[k] >= n) x.over[k] = 1; });
  const i = nextOf(tasks());
  return i ? [STOP, { l: label(i), c: 'p', fn: () => { AL.render(); X.go(); } }] : [{ l: 'See your day', c: 'p', fn: () => { AL.render(); X.go(); } }];
};
/* The same for tasks that run on a page of their own: practice, stories, gaps, the mystery. */
X.back = () => { if (!on) return ''; const i = nextOf(tasks().filter(x => !now || x.k !== now.k)); return `<button class="btn p" data-day="next">${i ? esc(label(i)) : 'See your day'}</button>`; };

const minutes = () => Math.round(Object.values(E.S().time || {}).reduce((a, x) => a + ((x.d || {})[E.today()] || 0), 0) / 60);
const end = () => {
  const list = tasks(), left = list.filter(i => !i.over), extra = AL.coach.today().list.find(i => i.extra), min = minutes();
  on = false; now = null; X.draw(); if (AL.feel) AL.feel.done();
  const home = () => { if (location.hash !== '#path') location.hash = 'path'; else AL.render(); };
  AL.modal(left.length ? 'That’s it for now' : 'That’s your day done', `<ol class="dayend-l">${list.map(i => `<li class="${i.over ? 'done' : ''}"><span class="pn" aria-hidden="true">${i.over ? I('ok') : ''}</span><b>${esc(i.t)}</b><span class="mut">${i.over ? 'Done' : 'Skipped'}</span></li>`).join('')}</ol>
    ${min ? `<p class="mut">${min} minute${min === 1 ? '' : 's'} in the app today.</p>` : ''}${AL.habit.end()}`,
  [...(left.length ? [{ l: 'Do what I skipped', fn: () => X.start() }] : extra ? [{ l: extra.t, fn: () => { const b = document.createElement('div'); b.hidden = true; b.innerHTML = `<button ${extra.go}></button>`; document.body.appendChild(b); b.firstChild.click(); b.remove(); } }] : []), { l: 'Done', c: 'p', fn: home }]);
};

/* ---------- what shows ---------- */
/* On today's plan: the button, and anything left halfway. */
X.button = () => {
  const list = tasks(), i = nextOf(list) || list.find(x => !x.over); if (!i) return '';
  const begun = list.some(x => x.over || x.skipped);
  return `<div class="daystart"><button class="btn p" data-day="start">${begun ? 'Carry on' : 'Start today'}</button><span class="mut">${begun ? `Next: ${esc(i.t)}` : 'One task after another. Stop whenever you like.'}</span></div>`;
};
X.left = () => L.unfinished().slice(0, 1).map(x => `<div class="leftoff"><span>Left halfway: <b>${esc(x.title)}</b>, ${x.left} question${x.left === 1 ? '' : 's'} to go</span><span class="row"><button class="btn sm" data-day="resume" data-key="${esc(x.key)}">Pick it up</button><button class="lnk" data-day="drop" data-key="${esc(x.key)}" aria-label="Drop ${esc(x.title)}">Drop it</button></span></div>`).join('');
/* Inside a lesson: which task this is. */
const place = () => { const list = tasks(), i = list.findIndex(x => now && x.k === now.k); return i < 0 ? '' : `${i + 1} of ${list.length}`; };
X.tag = () => { const p = on && place(); return p ? `<span class="daytag" title="Task ${p} in today’s plan">${p}</span>` : ''; };
/* On a page: a bar at the top with the task, and the way on. */
const onReader = () => /^#surah\//.test(location.hash);
X.draw = () => {
  const bar = document.getElementById('daybar'); if (!bar) return;
  if (!on || !now || L.active()) { if (!bar.hidden) { bar.hidden = true; bar.innerHTML = ''; } return; }
  const i = tasks().find(x => x.k === now.k) || Object.assign({}, now, { over: true }), over = i.over && !AL.practice.busy(), offered = document.querySelector('#main [data-day=next]');
  const main = offered ? '' : over ? X.back() : onReader() ? '<button class="btn p" data-day="did">I’ve done this</button>' : '';
  const html = `<div class="daybar-in"><span class="dayn">${place()}</span><b>${esc(now.t)}</b><span class="row">${main}${over || offered ? '' : '<button class="btn" data-day="skip">Skip</button>'}<button class="btn" data-day="stop">Stop</button></span></div>`;
  bar.hidden = false; if (bar.dataset.is !== html) { bar.dataset.is = html; bar.innerHTML = html; } else if (!bar.innerHTML) bar.innerHTML = html;
};

/* ---------- events ---------- */
document.addEventListener('click', e => {
  /* Going somewhere else from the menu ends the run; Path offers to carry on. */
  if (on && e.target.closest('#tabs a,.logo,.find')) X.stop();
  const b = e.target.closest('[data-day]');
  if (b) {
    const a = b.dataset.day, k = now && now.k;
    if (a === 'start') X.start();
    else if (a === 'next') { if (k) change(x => { x.over[k] = 1; }); X.go(); }
    else if (a === 'did') { E.stepDone(k === 'say' ? 'say' : 'read', true); E.save(); change(x => { x.over[k] = 1; }); X.go(); }
    else if (a === 'skip') { change(x => { x.skip[k] = 1; }); X.go(); }
    else if (a === 'stop') { X.stop(); location.hash = 'path'; }
    else if (a === 'resume') L.carryOn(b.dataset.key) || AL.render();
    else if (a === 'drop') { L.letGo(b.dataset.key); AL.render(); }
  }
  if (on) setTimeout(X.draw);
});
for (const t of ['al-save', 'al-step']) document.addEventListener(t, () => { if (on) setTimeout(X.draw); });
window.addEventListener('hashchange', () => { if (on) setTimeout(X.draw); });
/* A page that had to wait for its files (js/load.js) is on the screen now. */
document.addEventListener('al-page', () => { if (on) X.draw(); });
})(window.AL = window.AL || {});
