/* Arabic lab: the Qur'an reader. #surah is the list of surahs, #surah/2 a surah, #surah/2/255 a verse in it.
   js/quran/index.js holds the surah names; each surah's text is in its own file (js/quran/s002.js), loaded when it is opened.
   Those files are made by tools/quran/build.py from published sources (see QURAN-SOURCES.md). Never edit their text by hand. */
(function (AL) {
const E = AL.E, esc = E.esc, I = AL.L.I;
const Q = window.AL_QURAN, S = () => E.S(), set = () => S().settings;
const main = () => document.querySelector('#main');
const url = (s, a) => `#surah/${s}${a ? '/' + a : ''}`;
const where = () => { const [r, ...at] = location.hash.slice(1).split('/'), [s, a] = at.map(Number), x = r === 'surah' && Q.surahs[s - 1]; return x ? { s, x, a: a >= 1 && a <= x.n ? a : 0 } : null; };

/* ---------- loading a surah ---------- */
const file = s => `js/quran/s${String(s).padStart(3, '0')}.js`, loading = {}, failed = {};
const load = s => loading[s] = loading[s] || new Promise((done, fail) => {
  const el = document.createElement('script'); el.src = file(s);
  el.onload = () => Q.text[s] ? done() : fail(); el.onerror = fail; document.head.appendChild(el);
}).catch(() => { delete loading[s]; failed[s] = true; });

/* ---------- listening ----------
   js/recite.js plays the whole surahs of the reciter the learner picks. Al-Fātiḥa and the short surahs from 99 also have a recitation
   inside the app (js/quran/r112.js, one MP3 for each verse), for when there is no connection or no reciter to offer. */
const R = AL.recite, INSIDE = s => s === 1 || s >= 99, recFile = s => `js/quran/r${String(s).padStart(3, '0')}.js`, recs = {};
const RECITED = s => INSIDE(s) || !!R.has(s);
/* The reciter to stream or play from this device, or null to use the one inside the app. */
const reciter = s => { const r = where() && R.has(s); return r && (R.kept(r, s) || navigator.onLine !== false || !INSIDE(s)) ? r : null; };
const loadRec = s => recs[s] = recs[s] || new Promise((done, fail) => {
  const el = document.createElement('script'); el.src = recFile(s);
  el.onload = () => Q.voice && Q.voice[s] ? done(Q.voice[s]) : fail(); el.onerror = fail; document.head.appendChild(el);
}).catch(() => { recs[s] = null; return null; });
/* When each word of the recitation inside the app is said. Without it the verse still plays. */
let inside = null; const loadInside = () => inside = inside || new Promise(done => { const el = document.createElement('script'); el.src = 'js/quran/t-inside.js'; el.onload = el.onerror = () => done(Q.insideTimes || {}); document.head.appendChild(el); });
/* What is playing: { s, v, one, on, held, rest }. v is 0 for the opening line, one plays a single verse, on says the sound has begun,
   held that it is paused, and rest that the single verse has ended and the player waits for the next choice. */
let run = null, times = 1;
const going1 = () => run && !run.rest;
const single = () => set().quranPlay === 'verse';
/* The English under each word while listening, unless it is already there, switched off, or the words are hidden to be recalled. */
const withMeaning = () => set().quranSay !== 'none' && (!learn || hide === 'none');
const still = () => matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth';
const lines = () => { const bar = document.querySelector('.qtop'), p = document.querySelector('#qplayer'); return [Math.max(bar ? bar.getBoundingClientRect().bottom : 0, innerWidth <= 860 ? 64 : 0), p && !p.hidden ? p.getBoundingClientRect().top : innerHeight]; };
const word = (v, i) => {
  const was = document.querySelector('.quran .w.now'), [top, end] = lines(), inView = x => { const b = x.getBoundingClientRect(); return b.top >= top - 1 && b.bottom <= end + 1; }, follow = was && inView(was);
  document.querySelectorAll('.quran .w.now').forEach(x => x.classList.remove('now')); const w = i >= 0 && document.querySelectorAll(`#v${v} .ayah .w`)[i]; if (!w) return said(null);
  w.classList.add('now'); said(w);
  /* A long verse: the page moves on with the reciter, but not when the learner has scrolled away. */
  if (follow && !inView(w)) { going++; window.scrollBy({ top: w.getBoundingClientRect().top - top - 60, behavior: still() }); }
};
const mark = () => {
  document.querySelectorAll('.vs.playing').forEach(x => x.classList.remove('playing')); if (!going1()) word(0, -1);
  const w = where(), here = going1() && w && w.s === run.s, text = document.querySelector('.quran');
  /* Meanings appear under every verse at once, so that nothing moves from one verse to the next. */
  if (text) { const want = !!(run && w && w.s === run.s && withMeaning()), cls = under() === 'none' ? 'u-en' : under() === 'tr' ? 'u-both' : ''; if (cls && want !== text.classList.contains('saying')) { const v = topVerse(), top = v && v.getBoundingClientRect().top; text.classList.toggle('saying', want); text.classList.toggle(cls, want); text.classList.toggle(`u-${under()}`, !want); if (v) hold(v.id, () => top); } }
  if (here && run.v) { const v = document.getElementById('v' + run.v); if (v) { v.classList.add('playing'); const b = v.getBoundingClientRect(), [top, end] = lines(); if ((!run.one || run.moved) && (b.top < top || b.bottom > end)) { going++; if (b.height > end - top) window.scrollBy({ top: b.top - top - 12, behavior: still() }); else v.scrollIntoView({ block: 'center', behavior: still() }); } } }
  const b = document.querySelector('[data-a=qlisten],[data-a=recite]'); if (b) { const on = going1() && (here || +b.dataset.s === run.s); b.setAttribute('aria-pressed', !!on); b.innerHTML = on ? 'Stop' : `${I('play')} Listen`; }
  player();
};
const stop = () => { if (run) { run = null; E.quiet(); mark(); } };
const ended = me => { if (me.one && where()) { me.rest = true; me.held = false; } else run = null; mark(); };
/* Plays from verse v to the end of the surah, or only verse v. Each verse is said as many times as asked. moved: chosen in the player, so the page goes to it. */
const listen = async (s, v, one, moved) => {
  const me = run = { s, v, one, moved }; mark(); const r = reciter(s);
  if (r) return R.play(r, s, v, one, { times: () => times, off: () => run !== me,
    at: (a, i) => { if (run !== me) return; me.on = true; if (a !== me.v) { me.v = a; mark(); } const w = where(); word(a, w && w.s === s ? i : -1); },
    end: why => { if (run !== me) return; if (why === 'done') return ended(me); run = null; mark(); if (why === 'fail') AL.toast('The recitation didn’t play. Check your connection and try again.'); } });
  const [say, open, T] = await Promise.all([loadRec(s), v ? null : loadRec(1), loadInside()]); if (run !== me) return;
  const fail = () => { if (run === me) stop(); AL.toast('The recitation didn’t play. Check your connection and try again.'); };
  if (!say || (!v && !open)) return fail();
  let left = v ? times : 1, seen = -1;
  const timer = setInterval(() => { if (run !== me || me.rest) return clearInterval(timer); const l = me.on && me.v && (T[s] || [])[me.v - 1], h = l && l.findLast(x => x[1] <= 100 * E.clock() + 3), i = h ? h[0] : -1; if (i !== seen) { seen = i; const w = where(); word(me.v, w && w.s === s ? i : -1); } }, 40);
  const next = async () => {
    me.on = false; seen = -1; mark(); word(0, -1);
    if (!await E.playClip(me.v ? say[me.v - 1] : open[0], 1, () => {
      if (--left > 0) return next();
      if (one || me.v >= say.length) return ended(me);
      me.v++; left = times; next();
    }, () => { if (run === me) { run = null; mark(); } })) return fail();
    me.on = true; player();
  };
  next();
};

/* ---------- the player ----------
   Shows at the foot of the page while a surah is open and playing, paused, or waiting between single verses. */
const bar = document.createElement('div'); bar.id = 'qplayer'; bar.hidden = true; bar.setAttribute('role', 'region'); bar.setAttribute('aria-label', 'Recitation player'); document.body.appendChild(bar);
let drawn = '';
const withWord = () => !learn || hide === 'none';
const said = w => { const x = bar.querySelector('.qp-word'); if (!x) return; const show = w && withWord(); x.innerHTML = show ? `<span class="ar" lang="ar">${esc(w.textContent)}</span><b>${esc(w.dataset.en)}</b>` : ''; };
const player = () => {
  const w = where(), on = !!(run && w && w.s === run.s && !AL.L.active()); bar.hidden = !on; document.body.classList.toggle('has-player', on); if (!on) { drawn = ''; return; }
  const { v, rest, held } = run, n = w.x.n, k = [w.s, v, rest, held, withWord()].join(); if (k === drawn) return; drawn = k;
  const at = bar.contains(document.activeElement) && document.activeElement.dataset, b = (a, name, icon, off) => `<button class="qp-b" data-qp="${a}" aria-label="${name}" title="${name}" ${off ? 'disabled' : ''}>${icon}</button>`, old = (bar.querySelector('.qp-word') || {}).innerHTML || '';
  bar.innerHTML = `<div class="qp-word" aria-hidden="true"${rest || !withWord() ? ' hidden' : ''}>${rest || !v ? '' : old}</div><div class="qp-row"><span class="qp-at"><b>${esc(w.x.tr)}</b><small>${v ? `Verse ${v} of ${n}${rest ? ' · finished' : held ? ' · paused' : ''}` : 'Opening line'}</small></span>
    <div class="qp-ctl">${b('prev', 'Previous verse', '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M18 5v14l-9-7zM6 5h2v14H6z"/></svg>', v <= 1)}${b('hold', rest ? 'Play this verse again' : held ? 'Carry on' : 'Pause', rest || held ? '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4.5v15l12-7.5z"/></svg>' : '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 5h4v14H7zM13 5h4v14h-4z"/></svg>')}${b('next', 'Next verse', '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 5v14l9-7zM16 5h2v14h-2z"/></svg>', v >= n)}</div>
    <button class="btn sm" data-qp="stop">Stop</button></div>`;
  if (at && at.qp) { const to = bar.querySelector(`[data-qp=${at.qp}]:not(:disabled)`) || bar.querySelector('[data-qp=hold]'); to.focus({ preventScroll: true }); }
};
bar.addEventListener('click', e => {
  const b = e.target.closest('[data-qp]'); if (!b || !run) return; const a = b.dataset.qp, { s, v, one } = run;
  if (a === 'stop') { stop(); const to = document.querySelector('[data-a=qlisten]'); if (to) to.focus({ preventScroll: true }); }
  else if (a === 'next') listen(s, v + 1, one, true);
  else if (a === 'prev') listen(s, v - 1, one, true);
  else if (run.rest) listen(s, v, one, true);
  else if (run.on) { run.held = !run.held; E.pause(run.held); player(); }
});
addEventListener('hashchange', () => { const w = where(); if (run && !(w && w.s === run.s)) stop(); else player(); });

/* ---------- the list of surahs ---------- */
let find = '';
const plain = s => String(s).toLowerCase().normalize('NFD').replace(/[^a-z0-9: ]/g, '').replace(/^al /, 'al').replace(/\s+/g, ' ').trim();
let done = {};   /* verses read in each surah, worked out when the page is drawn */
const card = x => { const n = done[x.id] || 0; return `<a class="card surah" href="${url(x.id)}"><span class="snum${n === x.n ? ' full' : ''}">${x.id}</span><span class="sname"><b>${esc(x.tr)}</b><small>${esc(x.en)} · ${n === x.n ? `✓ all ${n} verses read` : n ? `${n} of ${x.n} verses read` : `${x.n} verses`}</small></span><span class="ar" lang="ar" aria-hidden="true">${esc(x.ar)}</span></a>`; };
const list = () => {
  const q = find.trim(), ref = q.match(/^(\d{1,3})\s*[:.\s]\s*(\d{1,3})$/), to = ref && Q.surahs[ref[1] - 1];
  if (to && +ref[2] >= 1 && +ref[2] <= to.n) return `<a class="card surah" href="${url(to.id, +ref[2])}"><span class="snum">${to.id}</span><span class="sname"><b>${esc(to.tr)}, verse ${+ref[2]}</b><small>Go to this verse</small></span></a>`;
  const p = plain(q), squash = s => plain(s).replace(/ /g, ''), ar = E.norm(q);
  const hit = !q ? Q.surahs : Q.surahs.filter(x => String(x.id) === q || (p && !/^\d+$/.test(q) && (squash(x.tr).includes(p.replace(/ /g, '')) || plain(x.en).includes(p))) || (ar && E.norm(x.ar).includes(ar)));
  return hit.map(card).join('') || '<p class="mut">No surah matches. Try its name, its number, or a verse such as 2:255.</p>';
};
const home = () => {
  R.load();
  const at = S().quran, x = at && Q.surahs[at.s - 1], st = E.qreadStats(); done = st.by;
  return `${AL.parts.libHead('surah', 'All 114 surahs, with a translation, the meaning of each word, and tafsir to explain each verse.')}
  ${x ? `<a class="card yel goon" href="${url(at.s, at.a)}"><span><small>Carry on reading</small><b>${esc(x.tr)}, verse ${at.a}</b></span><span class="ar" lang="ar" aria-hidden="true">${esc(x.ar)}</span></a>` : ''}
  ${progress(st)}<div class="ctls"><input type="search" id="qfind" placeholder="Surah name or number, or a verse such as 2:255" value="${esc(find)}" aria-label="Find a surah or verse"></div>
  ${AL.topics.teaser()}${downloads()}<div class="surahs" id="qlist">${list()}</div>${credits()}`;
};

/* ---------- how much has been read ---------- */
const ALL = Q.surahs.reduce((n, x) => n + x.n, 0), GOALS = [1, 3, 5, 10, 15, 20, 30, 50, 100, 200];
const goal = () => GOALS.includes(set().quranGoal) ? set().quranGoal : 10;
const day = n => new Date(Date.now() + n * 864e5).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
const vs = n => `${n.toLocaleString()} ${n === 1 ? 'verse' : 'verses'}`;
/* The pace is the average of the last seven days, or of the days since the first verse if that is fewer. */
const pace = st => { const t = E.today(), week = Array.from({ length: 7 }, (_, i) => E.addDays(t, -i)), first = Object.keys(st.days).sort()[0]; const days = first ? Math.max(1, week.filter(d => d >= first).length) : 7; return week.reduce((n, d) => n + (st.days[d] || 0), 0) / days; };
const progress = st => {
  const g = goal(), i = GOALS.indexOf(g), left = ALL - st.n, p = pace(st), pc = 100 * st.n / ALL, whole = Q.surahs.filter(x => st.by[x.id] === x.n).length;
  return `<div class="card qprog" id="qprog"><div class="chead"><h2>Your reading</h2><span class="mut">${st.ends.length ? `Read through ${st.ends.length === 1 ? 'once' : `${st.ends.length} times`} already` : ''}</span></div>
    <p><b class="num">${pc && pc < 1 ? pc.toFixed(1) : Math.floor(pc)}%</b> of the Qur’an · ${st.n.toLocaleString()} of ${vs(ALL)}${whole ? `, ${whole} ${whole === 1 ? 'surah' : 'surahs'} finished` : ''}</p>
    <div class="bar" role="img" aria-label="${st.n} of ${ALL} verses read"><i style="width:${pc}%"></i></div>
    ${left ? `<div class="qgoal"><div><b>Today: ${st.today} of ${g}</b><small class="mut">${st.today >= g ? 'Today’s goal is done.' : 'Open a surah and press “Mark as read” under each verse.'}</small></div>
      <div class="row"><span class="mut">Verses a day</span><div class="stepper" role="group" aria-label="Verses a day"><button data-a="qgoal" data-v="${GOALS[i - 1]}" aria-label="Fewer verses" ${i ? '' : 'disabled'}>−</button><b aria-live="polite">${g}</b><button data-a="qgoal" data-v="${GOALS[i + 1]}" aria-label="More verses" ${i < GOALS.length - 1 ? '' : 'disabled'}>+</button></div></div></div>
      <p class="mut">At ${vs(g)} a day you would finish around <b>${day(Math.ceil(left / g))}</b>.${p ? ` At your pace this week, about ${vs(Math.max(1, Math.round(p)))} a day, around <b>${day(Math.ceil(left / p))}</b>.` : ''} A little every day matters more than the date.</p>`
    : `<div class="qgoal"><div><b>You have read the whole Qur’an.</b><small class="mut">Starting again clears the ticks and keeps a count of the times you have read it through.</small></div><button class="btn b" data-a="qagain">Start a new reading</button></div>`}</div>`;
};

/* ---------- learning surahs by heart ---------- */
/* Al-Fātiḥa, then the short surahs from the end of the Qur'an backwards. */
const SHORT = [1, ...Array.from({ length: 16 }, (_, i) => 114 - i)], REVISE = 7;
const since = t => { const n = Math.round((new Date().setHours(12, 0, 0, 0) - new Date(t).setHours(12, 0, 0, 0)) / 864e5); return n < 1 ? 'today' : n === 1 ? 'yesterday' : `${n} days ago`; };
const stale = s => { const r = E.hifz(s); return r && Date.now() - r.t >= REVISE * 864e5; };
/* What to recite next: one not recited for a week, then the next short surah not known yet. */
const byHeart = () => { const known = SHORT.filter(E.hifz), old = known.filter(stale).sort((a, b) => E.hifz(a).t - E.hifz(b).t)[0]; return { known, old, go: old || SHORT.find(s => !E.hifz(s)) }; };
const heart = () => {
  const { known, old, go } = byHeart(), x = go && Q.surahs[go - 1];
  return `${AL.parts.libHead('byheart', 'Listen to a reciter, read along, then hide the words and say them from memory. One short surah at a time is plenty.')}
  <div class="card hifz"><div class="chead"><h2>Short surahs</h2><span class="mut">${known.length} of ${SHORT.length} known by heart</span></div>
    ${x ? `<p><a class="btn b" href="${url(go)}" data-hifz>${old ? `Go back over ${esc(x.tr)}` : `Learn ${esc(x.tr)}`}</a>${old ? ` <span class="mut">Last recited ${since(E.hifz(old).t)}</span>` : ''}</p>` : '<p><b>You know all of these.</b> Keep reciting them so they stay with you.</p>'}
    <div class="chips">${SHORT.map(s => { const y = Q.surahs[s - 1], r = E.hifz(s); return `<a class="pill${r ? ' s' : ''}" href="${url(s)}" data-hifz>${r ? '✓ ' : ''}${esc(y.tr)}${r ? `<span class="sr">, known by heart, last recited ${since(r.t)}</span>` : ''}</a>`; }).join('')}</div></div>`;
};

/* ---------- the front page of the Qur'an section ---------- */
const goalPill = () => {
  const n = E.qreadStats().today, g = goal(), left = g - n;
  return `<a class="qgoalp" href="#surah"><svg viewBox="0 0 50 50" aria-hidden="true"><circle cx="25" cy="25" r="20" fill="none" stroke="var(--pan2)" stroke-width="5"/>${n ? `<circle cx="25" cy="25" r="20" fill="none" stroke="var(--orange)" stroke-width="5" stroke-linecap="round" stroke-dasharray="${(125.7 * Math.min(1, n / g)).toFixed(1)} 126" transform="rotate(-90 25 25)"/>` : ''}<text x="25" y="30" text-anchor="middle" fill="currentColor" font-size="15" font-weight="700">${n > 99 ? '✓' : n}</text></svg><span><b>${n} of ${g} verses today</b><small>${left > 0 ? `${left} more to reach your daily goal` : 'Daily goal reached'}</small></span></a>`;
};
/* The whole Qur'an as a picture (js/front.js), and the verse to go on from with its translation. Its surah is fetched after the page is drawn. */
const now = () => {
  const at = S().quran, s = at && Q.surahs[at.s - 1] ? at.s : 1, x = Q.surahs[s - 1], a = at && at.a >= 1 && at.a <= x.n ? at.a : 1, T = Q.text[s], t = trans(), src = Q.sources[t];
  if (!T && !failed[s]) load(s).then(() => { if (/^#(quranhome|path)?$/.test(location.hash) && !AL.L.active()) AL.render(); });
  return `<div class="qnow">${AL.front.map()}<section class="card qnext"><div><p class="k">${at ? 'Carry on reading' : 'Start reading'}</p><b>${esc(x.tr)}, verse ${a}</b>${T && t !== 'none' ? `<p class="en">${esc(T[t][a - 1].replace(/\[\d+\]/g, ''))}</p><small>${esc(src.title)}</small>` : ''}</div>
    <div class="v" lang="ar">${T ? `${esc(T.ar[a - 1])} ﴿${num(a)}﴾` : ''}</div><a class="btn p" href="${url(s, at ? a : 0)}">Read</a></section></div>`;
};
const doneSoFar = () => { const n = AL.practice.quran().filter(AL.practice.known).length, h = SHORT.filter(E.hifz).length; const v = AL.similar.tally(); return { similar: v ? `${v} ${v === 1 ? 'set' : 'sets'} right` : '', qwords: n ? `${n} known` : '', byheart: h ? `${h} of ${SHORT.length} known` : '' }; };
/* Hiding only changes how the words look; the text on the page stays exactly as published. */
let learn = false, hide = 'none';
const learnPanel = s => { const r = E.hifz(s); return `<div class="card qpanel">
  <div class="qset"><span>Hide the Arabic</span>${AL.parts.seg('Hide the Arabic', [['none', 'Show it all'], ['rest', 'Leave the first word'], ['all', 'Hide it all']], hide, 'qhide', 'v')}</div>
  ${RECITED(s) ? `<div class="qset"><span>Say each verse</span>${AL.parts.seg('Say each verse', [[1, 'Once'], [3, '3 times'], [5, '5 times']], times, 'qtimes', 'v')}</div>` : ''}
  <p class="mut">${hide === 'none' ? 'Listen, then read it aloud with the reciter a few times.' : 'Say the verse aloud. Point at a word, or tap it, to check.'} ${RECITED(s) ? 'Recite' : `<a href="https://quran.com/${s}" target="_blank" rel="noopener">Listen on Quran.com</a>, and recite`} to a teacher when you can, so mistakes don’t settle in.</p>
  <div class="row">${r ? `<button class="btn b sm" data-a="qheart" data-v="1">I recited it again</button><button class="btn sm" data-a="qheart" data-v="0">I don’t know it yet</button><span class="mut">Last recited ${since(r.t)}</span>` : '<button class="btn b sm" data-a="qheart" data-v="1">I can recite this surah</button>'}</div></div>`; };

/* ---------- settings ---------- */
const trans = () => { const t = set().quranTrans; return t === 'none' || Q.sources[t] ? t : Object.keys(Q.trans)[0]; };
const under = () => ['en', 'tr', 'both'].includes(set().quranUnder) ? set().quranUnder : 'none';
const size = () => ['s', 'l'].includes(set().quranSize) ? set().quranSize : 'm';
let panel = false, voice = false, context = false;
const mb = n => n >= 1e9 ? `${(n / 1e9).toFixed(1)} GB` : n >= 1e7 ? `${Math.round(n / 1e6)} MB` : `${Math.max(0.1, n / 1e6).toFixed(1)} MB`;
const FROM = { qf: ['Quran Foundation', 'https://quran.foundation'], kfc: ['King Fahd Glorious Qur’an Printing Complex', 'https://qurancomplex.gov.sa/en/'] };
const pickWho = () => `<select id="qwho" aria-label="Reciter">${['qf', 'kfc'].map(f => [f, R.people().filter(r => r.from === f)]).filter(([, l]) => l.length).map(([f, l]) => `<optgroup label="${esc(FROM[f][0])}">${l.map(r => `<option value="${r.id}"${r === R.who() ? ' selected' : ''}>${esc(r.name)}</option>`).join('')}</optgroup>`).join('')}</select>`;
const thanks = r => `Recited by ${esc(r.name)}. The recording is from <a href="${FROM[r.from][1]}" target="_blank" rel="noopener">${esc(FROM[r.from][0])}</a>.`;
const part = d => `${Math.min(99, Math.floor(100 * d.got / d.size))}%`;
const offline = s => {
  const r = R.has(s); if (!r) return '<span class="mut">This surah isn’t offered from this reciter at the moment. Pick another to listen.</span>'; const x = R.kept(r, s), { now, queue } = R.busy();
  return x ? `<span>✓ On this device, ${mb(x.bytes)}</span><button class="btn sm" data-a="qdrop">Remove</button>`
    : now && now.r === r && now.s === s ? `<span role="status">Downloading, <b data-part="${r.id}/${s}">${part(now)}</b></span><button class="btn sm" data-a="qcancel">Cancel</button>`
    : queue.some(q => q.r === r && q.s === s) ? '<span>Waiting to download</span><button class="btn sm" data-a="qcancel">Cancel</button>'
    : `<button class="btn b sm" data-a="qkeep">Download, ${mb(r.bytes[s - 1])}</button>`;
};
const voicePanel = s => { const r = R.who(); return `<div class="card qpanel" id="qvoice">
    <div class="qset"><span>Reciter</span>${pickWho()}</div>
    <div class="qset"><span>Listen offline</span><div class="row">${offline(s)}</div></div>
    <p class="mut">${thanks(r)} Each word lights up as it is recited. A computer worked out the times, so a word may be a little early or late.</p></div>`; };
/* On the list of surahs: every surah of a reciter at once, and what is on this device. */
let shelf = false;
const downloads = () => {
  const r = R.who(); if (!r) return ''; const all = R.all(), { now, queue } = R.busy(), mine = x => all.filter(k => k.k.startsWith(x.id + '/')), sum = l => l.reduce((n, x) => n + x.bytes, 0);
  const left = Q.surahs.filter(x => R.has(x.id) && !R.kept(r, x.id)), size = left.reduce((n, x) => n + r.bytes[x.id - 1], 0);
  return `<details class="card fold hifz" id="qshelf"${shelf ? ' open' : ''}><summary><b>Reciters and offline surahs</b> <span class="mut">${all.length ? `${all.length} on this device, ${mb(sum(all))}` : esc(r.name)}</span></summary><div class="hifz-in">
    <div class="qset"><span>Reciter</span>${pickWho()}</div>
    ${now ? `<div class="qset"><span role="status">Downloading ${esc(Q.surahs[now.s - 1].tr)}, <b data-part="${now.r.id}/${now.s}">${part(now)}</b>${queue.length ? `<small class="mut"> · ${queue.length} more to go</small>` : ''}</span><button class="btn sm" data-a="qhalt">Stop</button></div>`
      : left.length ? `<div class="qset"><span>${left.length === Q.surahs.length ? 'The whole Qur’an' : `The other ${left.length === 1 ? 'surah' : `${left.length} surahs`}`}</span><button class="btn b sm" data-a="qkeepall">Download, ${mb(size)}</button></div>` : ''}
    ${(Q.reciters || []).map(x => [x, mine(x)]).filter(([, l]) => l.length).map(([x, l]) => `<div class="qset"><span>${esc(x.name)}<small class="mut"> · ${l.length === 114 ? 'all 114 surahs' : l.length === 1 ? '1 surah' : `${l.length} surahs`}, ${mb(sum(l))}</small></span><button class="btn sm" data-a="qdropall" data-who="${x.id}">Remove</button></div>`).join('')}
    <p class="mut">To keep one surah, open it and press the reciter’s name. Downloads stay inside this app on this device, and keep going while the app is open. ${thanks(r)}</p></div></details>`;
};
const display = () => {
  const seg = AL.parts.seg, row = (l, h) => `<div class="qset"><span>${l}</span>${h}</div>`;
  return `<div class="card qpanel" id="qpanel">
    ${row('Translation', seg('Translation', [...Object.entries(Q.trans), ['none', 'None']], trans(), 'qtrans', 'v'))}
    ${row('Headings between verses', seg('Headings between verses', [['show', 'Show'], ['none', 'Hide']], set().quranHeads === 'none' ? 'none' : 'show', 'qheads', 'v'))}
    ${row('Under each word', seg('Under each word', [['none', 'Nothing'], ['en', 'Meaning'], ['tr', 'Transliteration'], ['both', 'Both']], under(), 'qunder', 'v'))}
    ${row('While you listen', seg('While you listen', [['en', 'Meaning under each word'], ['none', 'Arabic only']], set().quranSay === 'none' ? 'none' : 'en', 'qsayen', 'v'))}
    ${row('When you point at a word', seg('When you point at a word', [['tr', 'Meaning and transliteration'], ['en', 'Meaning only']], set().hoverTr === false ? 'en' : 'tr', 'qhover', 'v'))}
    ${AL.tajweed.panel()}
    ${row('Arabic size', seg('Arabic size', [['s', 'Small'], ['m', 'Medium'], ['l', 'Large']], size(), 'qsize', 'v'))}
  </div>`;
};
const SETS = { qform: 'quranIntro', qheads: 'quranHeads', qsayen: 'quranSay', qtrans: 'quranTrans', qunder: 'quranUnder', qtaj: 'quranTaj', qsize: 'quranSize' };

/* ---------- a surah ---------- */
const LETTER = /[ء-يٱ]/;
/* The verse exactly as published. Each word knows its meaning; signs that stand alone (pauses, sections) stay beside their word.
   pair: the place of a word written in two parts, such as بَعْدَ مَا, if the verse has one. */
const verse = (text, en, tr, pair) => {
  const out = []; let i = 0, before = '';
  for (const t of text.split(' ')) {
    if (LETTER.test(t) && i - 1 === pair && !out[pair].two) Object.assign(out[pair], { t: `${out[pair].t} ${t}`, two: true });
    else if (LETTER.test(t)) { out.push({ t: before + t, en: en[i] || '', tr: tr[i] || '' }); i++; before = ''; }
    else if (out.length) out[out.length - 1].t += ' ' + t;
    else before += t + ' ';
  }
  return out.map(w => `<span class="w" data-en="${esc(w.en)}" data-tr="${esc(w.tr)}">${esc(w.t)}</span>`).join(' ');
};
const nums = [], num = n => nums[n] || (nums[n] = n.toLocaleString('ar-EG', { useGrouping: false }));
/* The numbers that point to a translator's notes are drawn small. */
const marks = s => esc(s).replace(/\[(\d+)\]/g, '<sup>$1</sup>'), notes = s => marks(s.trim()).replace(/\s*\r?\n\s*/g, '<br>');
const opened = new Set();
const tafsir = (s, a) => {
  const src = Q.sources.tafsir;
  return `<div class="taf" id="taf-${s}-${a}"><h3>Tafsir</h3>${Q.text[s].tafsir[a - 1].split(/\n+/).map(p => `<p>${esc(p)}</p>`).join('')}
    <p class="mut">${esc(src.title)}, ${esc(src.by)}. On Quran.com: <a href="https://quran.com/${s}:${a}/tafsirs/en-tafisr-ibn-kathir" target="_blank" rel="noopener">Ibn Kathir’s longer tafsir</a>, <a href="https://quran.com/${s}:${a}" target="_blank" rel="noopener">other translations</a></p></div>`;
};
/* Marking a verse as read. After one far down the page, it offers to mark the ones above it as well. */
let last = 0;
const above = (s, a) => Array.from({ length: a - 1 }, (_, i) => i + 1).filter(v => !E.qread(s, v));
const readBtn = (s, a) => { const on = !!E.qread(s, a), n = on && last === a ? above(s, a).length : 0;
  return `<button class="btn sm qr${on ? ' on' : ''}" data-a="qread" data-v="${a}" aria-pressed="${on}">${on ? '✓ Read' : 'Mark as read'}</button>${n ? `<button class="btn sm" data-a="qabove" data-v="${a}">Mark the ${n === 1 ? 'one' : n} above too</button>` : ''}`; };
const readBox = (s, a) => `<span class="qrbox">${readBtn(s, a)}</span>`;
const counted = (s, x) => { const n = Array.from({ length: x.n }, (_, i) => i + 1).filter(a => E.qread(s, a)).length; return n === x.n ? `✓ All ${vs(n)} read` : `${n} of ${vs(x.n)} read`; };
const endBox = (s, x) => above(s, x.n + 1).length ? `<span>${counted(s, x)}</span><button class="btn b sm" data-a="qall">Mark the whole surah as read</button>` : `<b>${counted(s, x)}</b><a class="btn sm" href="#surah">See your progress</a>`;
/* Only the buttons change, so the page stays where it is. */
const marked = (s, x, was) => {
  document.querySelectorAll('.vs').forEach(v => { v.querySelector('.qrbox').innerHTML = readBtn(s, +v.dataset.v); }); document.querySelector('#qend').innerHTML = endBox(s, x);
  const n = E.qreadStats().today, g = goal(); if (was < g && n >= g) { AL.toast(`That’s today’s ${vs(g)}.`); E.stepDone('read', true); E.save(); }
};
/* The verse and its translation. */
const texts = (s, a) => {
  const T = Q.text[s], i = a - 1, t = trans();
  const line = T[t === 'none' ? Object.keys(Q.trans)[0] : t][i], src = Q.sources[t === 'none' ? Object.keys(Q.trans)[0] : t], fn = t !== 'none' && T[t + 'Notes'][i];
  return `<div class="ayah" lang="ar" data-line-en="${esc(line.replace(/\[\d+\]/g, ''))}" data-line-tr="${esc(T.wtr[i].join(' '))}" data-source="${esc(`${src.title}, version ${src.version}, QuranEnc.com`)}">${verse(T.ar[i], T.wen[i], T.wtr[i], T.pairs[a])} <span class="ayn">﴿${num(a)}﴾</span></div>
    ${t === 'none' ? '' : `<p class="ven">${marks(line)}</p>${fn ? `<details class="vfn"><summary>Translator’s notes</summary><p>${notes(fn)}</p></details>` : ''}`}`;
};
const block = (s, a) => {
  const open = opened.has(`${s}:${a}`);
  return `<article class="vs" id="v${a}" data-v="${a}"><div class="vtop"><span class="snum">${s}:${a}</span>${RECITED(s) ? `<button class="play sm" data-a="qsay" data-v="${a}" aria-label="${single() ? `Play verse ${a}` : `Play from verse ${a}`}">${I('play')}</button>` : ''}</div>
    ${texts(s, a)}
    <button class="btn sm" data-a="qtaf" data-v="${a}" aria-expanded="${open}">Tafsir</button> ${readBox(s, a)}${learn ? AL.similar.link(s, a) : ''}${open ? tafsir(s, a) : ''}</article>`;
};
const credits = () => { const s = Q.sources, link = x => `<a href="${x.url}" target="_blank" rel="noopener">${esc(x.site)}</a>`;
  return `<details class="card fold about qsrc"><summary><b>Where the text comes from</b></summary>
  <p><b>Arabic:</b> ${esc(s.arabic.title)}, ${link(s.arabic)}. ${esc(s.arabic.licence)}</p>
  ${Object.keys(Q.trans).map(k => `<p><b>${esc(s[k].title)}</b>, version ${esc(s[k].version)}, ${link(s[k])}. ${esc(s[k].by)}</p>`).join('')}
  <p><b>Word meanings and transliteration:</b> ${esc(s.words.title)}, ${link(s.words)}. ${esc(s.words.licence)}</p>
  <p><b>Recitation</b> of al-Fātiḥa and surahs 99 to 114: Shaikh Muhammad Ayyub, King Fahd Glorious Qur’an Printing Complex, <a href="https://qurancomplex.gov.sa/en/" target="_blank" rel="noopener">qurancomplex.gov.sa</a>. Offered free for general use.</p>
  ${R.people().length ? `<p><b>Reciters of the whole Qur’an:</b> ${['qf', 'kfc'].map(f => [f, R.people().filter(r => r.from === f)]).filter(([, l]) => l.length).map(([f, l]) => `${l.map(r => esc(r.name)).join(', ')}, from <a href="${FROM[f][1]}" target="_blank" rel="noopener">${esc(FROM[f][0])}</a>`).join('; ')}. When each word is said: <a href="https://huggingface.co/datasets/kkamranxyz/tawqit-quran-timings" target="_blank" rel="noopener">Tawqit Quran Timings</a> (CC0) and <a href="https://huggingface.co/datasets/voltarostudio/quran-word-timings-mp3quran" target="_blank" rel="noopener">Quran word timings by Voltaro Studio</a> (<a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener">CC BY 4.0</a>), fitted to these recordings. <a href="https://m1mcr.github.io/arabic-lab/privacy.html" target="_blank" rel="noopener">Privacy</a> · <a href="https://m1mcr.github.io/arabic-lab/terms.html" target="_blank" rel="noopener">Terms of use</a></p>` : ''}
  <p><b>Tafsir:</b> ${esc(s.tafsir.title)}, ${esc(s.tafsir.by)}, ${link(s.tafsir)}. ${esc(s.tafsir.licence)}</p>
  <p><b>Introductions to the surahs and headings between verses:</b> written for this app and not checked yet, except the Arabic line in each introduction, which is from the Tafsir Center’s data (CC BY 4.0).</p>
  <p class="mut">The Arabic, translations and tafsir are shown word for word as published. A translation gives the meaning, not the Qur’an itself.</p></details>`; };
/* The introduction from js/intros.js, to read straight through or in sections. It stands above the first verse, open for a surah not begun
   yet unless the learner came for a verse; after that, as they left it. The Context button shows it over any verse, without losing the place. */
const introOpen = {};
const nth = n => `${n}${n % 100 > 10 && n % 100 < 14 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] || 'th'}`;
const about = ({ s, x }) => {
  const I = AL.intros.all[s], form = set().quranIntro === 'sections' ? 'sections' : 'read', p = t => `<p>${esc(t)}</p>`;
  const upTo = i => (I.parts[i + 1] ? I.parts[i + 1][0] - 1 : x.n), span = (v, i) => upTo(i) === v ? `${v}` : `${v}–${upTo(i)}`;
  const when = `${AL.intros.when(s, x.place)} It is ${nth(Q.order[s - 1])} of 114 in the traditional order of revelation.`, ar = `<p class="ar" lang="ar" dir="rtl">${esc(Q.goals[s - 1])}</p>`;
  return `<div class="qform">${AL.parts.seg('How to show the introduction', [['read', 'Read through'], ['sections', 'In sections']], form, 'qform', 'v')}<span class="mut">Not checked yet</span></div>
    ${form === 'read' ? `<p>${esc(`${when} ${I.link} ${I.name}`)}</p><p><b>Its main idea:</b> ${esc(`${I.idea} ${I.look}`)}</p>${ar}`
    : `<h3>Name</h3>${p(I.name)}<h3>Period of revelation</h3>${p(when)}<h3>Background and links</h3>${p(I.link)}<h3>Main idea</h3>${p(I.idea)}${ar}
    <h3>Subjects</h3><ol class="qparts">${I.parts.map(([v, t], i) => `<li><a href="${url(s, v)}" data-part-at="${v}" aria-label="Go to verse ${v}">${span(v, i)}</a><span>${esc(t)}</span></li>`).join('')}</ol><h3>As you read</h3>${p(I.look)}`}
    <p class="mut">The line in Arabic is the main idea as published by the <a href="https://tafsir.net/" target="_blank" rel="noopener">Tafsir Center for Quranic Studies</a>. Its translation, the rest of this introduction and the headings between the verses were written for this app with AI, and nobody with knowledge of the Qur’an has checked them yet. For a longer introduction from published tafsirs, read <a href="https://quran.com/surah/${s}/info" target="_blank" rel="noopener">${esc(x.tr)} on Quran.com</a>.</p>
    <h3>The Qur’an Project’s introduction</h3><p>Locked for now. Its publisher has been asked whether it can be shown here, and it will be added if they agree.</p>`;
};
const intro = ({ s, x, a }) => {
  if (introOpen[s] === undefined) introOpen[s] = !a && !learn && above(s, x.n + 1).length === x.n;
  return `<details class="card fold qintro" id="qintro"${introOpen[s] ? ' open' : ''}><summary><b>About this surah</b></summary><div class="hifz-in">${about({ s, x })}</div></details>`;
};
/* A short heading above the first verse of each passage. Ours, not part of the text, so it can be switched off and is hidden while learning by heart. */
const heads = () => set().quranHeads !== 'none' && !learn;
const headAt = (s, v) => { const p = heads() && AL.intros.all[s].parts.find(p => p[0] === v); return p ? `<h2 class="qpart">${esc(p[1])}</h2>` : ''; };
const paint = () => { const w = where(); AL.tajweed.paint(w && Q.text[w.s] && w.s, learn && hide !== 'none'); };
document.addEventListener('al-tajweed', paint);
const surah = ({ s, x, a }) => {
  const T = Q.text[s], near = (n, l) => Q.surahs[n - 1] ? `<a href="${url(n)}">${l === 'prev' ? '‹ ' : ''}${esc(Q.surahs[n - 1].tr)}${l === 'next' ? ' ›' : ''}</a>` : '<span></span>';
  const head = `<header class="phead"><div class="ptop"><div class="qback"><a class="crumb" href="#surah">All surahs</a>${AL.topics.back()}</div><nav class="sub qnear" aria-label="Next to this surah">${near(s - 1, 'prev')}${near(s + 1, 'next')}</nav></div>
    <div class="qhead"><div><h1>${esc(x.tr)}</h1><p class="lead">${esc(x.en)} · ${x.n} verses · Revealed in ${x.place}</p></div><span class="ar" lang="ar" aria-hidden="true">${esc(x.ar)}</span></div></header>`;
  if (failed[s]) return `${head}<div class="card"><p>This surah didn’t load. Check your connection and try again.</p><button class="btn b" data-a="qretry">Try again</button></div>`;
  if (!T) { load(s).then(() => { const w = where(); if (w && w.s === s) AL.render(); }); return `${head}<div class="card"><p class="mut">Opening the surah…</p></div>`; }
  R.load(); jump(a); setTimeout(mark); setTimeout(paint); const r = R.who();
  return `${head}<div class="qtop"><div class="ctls qbar"><label>Verse <select id="qverse" aria-label="Go to verse">${T.ar.map((_, i) => `<option${i + 1 === (a || 1) ? ' selected' : ''}>${i + 1}</option>`).join('')}</select></label>${RECITED(s) ? `<button class="btn b sm" data-a="qlisten" aria-pressed="false">${I('play')} Listen</button>${AL.parts.seg('What to play', [['surah', 'Whole surah'], ['verse', 'Verse by verse']], single() ? 'verse' : 'surah', 'qplay', 'v')}` : ''}${r ? `<button class="btn sm" data-a="qvoice" aria-expanded="${voice}" aria-controls="qvoice"><span class="sr">Reciter: </span>${esc(r.name)}</button>` : ''}<button class="btn sm" data-a="qpanel" aria-expanded="${panel}" aria-controls="qpanel">Display</button><button class="btn sm" data-a="qcontext" aria-expanded="${context}" aria-controls="qintro">Context</button><a class="btn sm" href="#surahwords/${s}">Key words</a><button class="btn sm" data-a="qlearn" aria-expanded="${learn}">Learn by heart</button><span class="mut hint">Point at a word, or tap it, for its meaning.</span></div>${panel ? display() : ''}${voice && r ? voicePanel(s) : ''}${learn ? learnPanel(s) : ''}${context ? `<div class="card qpanel qintro" id="qintro" tabindex="0" role="region" aria-label="About this surah"><div class="hifz-in">${about({ s, x })}</div></div>` : ''}</div>
    ${AL.steps.reading(learn)}${context ? '' : intro({ s, x, a })}
    <div class="card quran z-${size()} u-${under()}${learn ? ` h-${hide}` : ''}">${T.basmala ? `<div class="ayah basmala" lang="ar">${verse(T.basmala, Q.basmala.en, Q.basmala.tr)}</div>` : ''}${T.ar.map((_, i) => headAt(s, i + 1) + block(s, i + 1)).join('')}</div>
    <div class="note qendbox" id="qend">${endBox(s, x)}</div>
    <nav class="sub qnear qend" aria-label="Next to this surah">${near(s - 1, 'prev')}${near(s + 1, 'next')}</nav>${credits()}`;
};

/* ---------- where you are ---------- */
let going = 0, idle = 0;
/* Holds a verse at a place on the screen. Verses off the screen are only laid out as they come near, which moves things, so it looks again for a few frames. */
let held = 0;   /* the move under way, if held === going */
const hold = (id, want) => {
  const n = ++going; let still = 0, tries = 40; held = n;
  const look = () => {
    const el = document.getElementById(id); if (!el || n !== going) return; const off = el.getBoundingClientRect().top - want();
    if (Math.abs(off) > 1) { window.scrollBy(0, off); still = 0; } else still++;
    if (still < 5 && --tries) requestAnimationFrame(look); else held = 0;
  };
  look();
};
const barEnd = () => document.querySelector('.qtop').getBoundingClientRect().height + parseFloat(getComputedStyle(document.querySelector('.qtop')).top);
/* To the verse in the address, once: drawing the same page again leaves you where you are. */
let arrived = false; window.addEventListener('hashchange', () => { arrived = false; });
const jump = (a, asked) => { if (arrived) return; arrived = true; going++; if (a && (asked || !AL.place.returning())) setTimeout(() => hold('v' + a, () => barEnd() + 4)); };
['wheel', 'touchstart', 'pointerdown', 'keydown'].forEach(t => window.addEventListener(t, () => going++, { passive: true }));
/* None while a surah is still loading. */
const topVerse = () => { if (!document.querySelector('.qtop')) return; const line = barEnd() + 20; return [...document.querySelectorAll('.vs')].find(v => v.getBoundingClientRect().bottom > line); };
window.addEventListener('scroll', () => {
  clearTimeout(idle); idle = setTimeout(() => {
    const w = AL.L.active() ? null : where(), v = w && topVerse(); if (!v) return; const a = +v.dataset.v, was = S().quran, pick = document.querySelector('#qverse');
    if (pick) pick.value = a;
    if (!was || was.s !== w.s || was.a !== a) { S().quran = { s: w.s, a, at: Date.now() }; E.save(); }
  }, 600);
}, { passive: true });
/* Draws the page again with the same verse at the same place. */
const redraw = () => { const v = topVerse(), top = v && v.getBoundingClientRect().top; AL.render(); going++; if (v) hold(v.id, () => top); };

/* The bar changed height by itself: the verse keeps its place below the bar. */
const settle = () => {
  const bar = document.querySelector('.qtop'), stuck = bar.getBoundingClientRect().top <= parseFloat(getComputedStyle(bar).top) + 1, v = topVerse(); if (!stuck || !v) return redraw();
  const gap = v.getBoundingClientRect().top - barEnd(); AL.render(); going++; hold(v.id, () => barEnd() + gap);
};
/* The introduction covers the verse being read. Closing it brings that verse back, unless the learner has scrolled on. */
let covered = null;
const toggleContext = () => {
  const v = context ? topVerse() : covered && document.getElementById(covered.id), top = v && v.getBoundingClientRect().top, back = !context && v && Math.abs(top - covered.top) < 4;
  covered = context && v ? { id: v.id, top } : null; if (!back && !context) return settle();
  AL.render(); going++; if (v) hold(v.id, () => top);
};

document.addEventListener('click', e => {
  const b = e.target.closest('[data-a=qgoal],[data-a=qagain]'); if (!b || b.disabled) return;
  if (b.dataset.a === 'qgoal') { set().quranGoal = +b.dataset.v; E.save(); } else E.qreadAgain();
  AL.render(); const to = document.querySelector(`[data-a=qgoal][aria-label="${b.getAttribute('aria-label')}"]`); if (to && !to.disabled) to.focus({ preventScroll: true });
});
document.addEventListener('click', e => {
  const b = e.target.closest('[data-a]'), w = b && where(); if (!w) return; const a = b.dataset.a, v = b.dataset.v;
  if (['qread', 'qabove', 'qall'].includes(a)) {
    const was = E.qreadStats().today, on = a !== 'qread' || !E.qread(w.s, +v); last = a === 'qread' ? +v : 0;
    E.qreadSet(w.s, a === 'qread' ? [+v] : above(w.s, a === 'qall' ? w.x.n + 1 : +v), on); marked(w.s, w.x, was);
    const to = document.querySelector(a === 'qall' ? '#qend a' : `#v${v} .qr`); if (to) to.focus({ preventScroll: true }); return;
  }
  if (a === 'qlearn') { learn = !learn; if (learn) panel = voice = context = false; else hide = 'none'; redraw(); document.querySelector('[data-a=qlearn]').focus({ preventScroll: true }); }
  else if (a === 'qlisten') AL.quran.listen(w.s);
  else if (a === 'qsay') { if (going1() && run.v === +v) stop(); else listen(w.s, +v, single()); }
  else if (a === 'qplay') { set().quranPlay = v; E.save(); const now = going1() && run; if (now && now.v) listen(w.s, now.v, single()); else if (run) stop(); redraw(); }
  else if (a === 'qtimes') { times = +v; redraw(); }
  else if (a === 'qhide') { hide = v; redraw(); }
  else if (a === 'qheart') { E.hifzSet(w.s, v === '1'); if (v === '1' && AL.steps.on && AL.steps.q) { E.stepDone('say', true); E.save(); } redraw(); AL.toast(v === '1' ? `${w.x.tr}: recited today.` : `${w.x.tr} is back on your list to learn.`); }
  else if (a === 'qvoice') { voice = !voice; if (voice) { learn = panel = context = false; hide = 'none'; } redraw(); document.querySelector('[data-a=qvoice]').focus({ preventScroll: true }); }
  else if (a === 'qkeep') R.download(R.who(), [w.s]);
  else if (a === 'qcancel') R.cancel(R.who(), w.s);
  else if (a === 'qdrop') R.remove([`${R.who().id}/${w.s}`]);
  else if (a === 'qcontext') { context = !context; if (context) { learn = panel = voice = false; hide = 'none'; } else introOpen[w.s] = false; toggleContext(); document.querySelector('[data-a=qcontext]').focus({ preventScroll: true }); }
  else if (a === 'qpanel') { panel = !panel; if (panel) { learn = voice = context = false; hide = 'none'; } redraw(); document.querySelector('[data-a=qpanel]').focus({ preventScroll: true }); }
  else if (SETS[a]) { set()[SETS[a]] = v; E.save(); redraw(); }
  else if (a === 'qhover') { set().hoverTr = v === 'tr'; E.save(); redraw(); }
  else if (a === 'qretry') { delete failed[w.s]; AL.render(); }
  else if (a === 'qtaf') {
    const k = `${w.s}:${v}`, open = !opened.has(k); if (open) opened.add(k); else opened.delete(k);
    b.setAttribute('aria-expanded', open); const was = document.getElementById(`taf-${w.s}-${v}`); if (was) was.remove(); if (open) b.insertAdjacentHTML('afterend', tafsir(w.s, v));
  }
});
document.addEventListener('click', e => {
  const b = e.target.closest('[data-a=qkeepall],[data-a=qhalt],[data-a=qdropall]'); if (!b) return; const a = b.dataset.a;
  if (a === 'qkeepall') R.download(R.who(), Q.surahs.map(x => x.id)); else if (a === 'qhalt') R.cancel(); else R.remove(R.all().map(x => x.k).filter(k => k.startsWith(b.dataset.who + '/')));
});
document.addEventListener('toggle', e => { const w = where(); if (e.target.id === 'qshelf') shelf = e.target.open; else if (e.target.id === 'qintro' && w) introOpen[w.s] = e.target.open; }, true);
document.addEventListener('change', e => { if (e.target.id !== 'qwho') return; set().reciter = e.target.value; E.save(); stop(); AL.render(); const to = document.querySelector('#qwho'); if (to) to.focus({ preventScroll: true }); });
/* A passage chosen in the introduction: the panel closes, and the page goes to its first verse even if the address already names it. */
document.addEventListener('click', e => { const l = e.target.closest('[data-part-at]'); if (!l) return; const here = location.hash === l.getAttribute('href'); if (context) { context = false; introOpen[where().s] = false; if (here) AL.render(); } if (here) { arrived = false; jump(+l.dataset.partAt, true); } });
/* Reciters became known, or a download began, ended or was removed. Only the reader's pages show them. */
const onReader = () => !AL.L.active() && /^#surah(\/|$)/.test(location.hash) && document.querySelector('.qbar,#qlist');
document.addEventListener('al-reciters', () => { if (!onReader()) return; const f = document.activeElement && document.activeElement.dataset.a; if (!where() || held === going) AL.render(); else settle(); const to = f && !(document.activeElement || {}).dataset?.a && document.querySelector(`#main [data-a=${f}]`); if (to) to.focus({ preventScroll: true }); });
document.addEventListener('al-download', e => { const d = e.detail, x = document.querySelector(`[data-part="${d.r.id}/${d.s}"]`); if (x) x.textContent = part(d); });
/* Before the page opens: a surah picked from the list to learn starts with the learning tools showing. */
document.addEventListener('click', e => { if (e.target.closest('[data-hifz]')) { learn = true; panel = voice = context = false; hide = 'none'; } const h = e.target.closest('.h-rest .w,.h-all .w'); if (h) h.classList.toggle('seen'); }, true);
document.addEventListener('input', e => { if (e.target.id === 'qfind') { find = e.target.value; document.querySelector('#qlist').innerHTML = list(); } });
document.addEventListener('change', e => { if (e.target.id !== 'qverse') return; const w = where(), h = url(w.s, e.target.value); if (location.hash === h) { arrived = false; jump(+e.target.value, true); } else location.hash = h; });

/* One verse with its translation, for a flashcard or a search: word i of verse a stands out (or each word in a list of them), and so does what re finds in the translation. */
const example = (s, a, i, re) => {
  const T = Q.text[s], x = Q.surahs[s - 1], t = trans() === 'none' ? Object.keys(Q.trans)[0] : trans(), box = document.createElement('div');
  box.innerHTML = verse(T.ar[a - 1], T.wen[a - 1], T.wtr[a - 1], T.pairs[a]); const ws = box.querySelectorAll('.w'); [].concat(i).forEach(n => ws[n] && ws[n].classList.add('hit'));
  const said = T[t][a - 1].replace(/\[\d+\]/g, ''), m = re && re.exec(said), from = m ? m.index + (m[1] || '').length : 0, to = m ? m.index + m[0].length : 0;
  return `<div class="ayah" lang="ar">${box.innerHTML}</div><p>${m ? `${marks(said.slice(0, from))}<mark>${marks(said.slice(from, to))}</mark>${marks(said.slice(to))}` : marks(said)}</p><small class="mut"><a href="${url(s, a)}">${esc(x.tr)} ${s}:${a}</a> · ${esc(Q.sources[t].title)}</small>`;
};
AL.quran = { now, goalPill, ahead: s => load(s).then(() => { const w = where(); if (!(w && w.s === s)) delete failed[s]; }), one: (s, v) => going1() && run.s === s && run.v === v ? stop() : listen(s, v, true), done: doneSoFar, heart, example, texts, tafsir, size, url, byHeart, listen: s => { if (going1() && run.s === s) return stop(); const p = document.querySelector('#qverse'); return where() && single() ? listen(s, p ? +p.value : 1, true) : listen(s, s === 1 ? 1 : 0); }, view: () => { const w = where(); return w ? surah(w) : home(); }, file, load, hold };
})(window.AL = window.AL || {});
