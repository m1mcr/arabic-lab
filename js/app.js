/* Arabic lab: the screens. Path, Review, Library, Talk, Me. */
(function (AL) {
const D = AL.D, E = AL.E, L = AL.L, esc = E.esc, I = L.I;
const $ = s => document.querySelector(s);
const main = () => $('#main');
const S = () => E.S();
const RESEARCH = 'https://claude.ai/artifact/6MSLu8Aaw1tVr1PFgGEXc5';

D.UNITS.forEach(u => E.buildUnit(u, S().settings));
E.personalize();

/* ---------- shell ---------- */
let toastT = null;
AL.toast = msg => { const t = $('#toast'); t.textContent = msg; t.hidden = false; clearTimeout(toastT); toastT = setTimeout(() => t.hidden = true, 3600); };
AL.modal = (title, html, btns = [{ l: 'Close' }]) => {
  const v = document.createElement('div'); v.className = 'veil';
  v.innerHTML = `<div class="sheet" role="dialog" aria-modal="true" aria-label="${esc(title)}"><button class="btn sm x" data-m="x" aria-label="Close">${I('x')}</button><h2>${esc(title)}</h2>${html}<div class="row" style="justify-content:flex-end;margin-top:18px">${btns.map((b, i) => `<button class="btn ${b.c || ''}" data-m="${i}">${esc(b.l)}</button>`).join('')}</div></div>`;
  const close = () => { v.remove(); document.removeEventListener('keydown', key); };
  const key = e => { if (e.key === 'Escape') close(); };
  v.addEventListener('click', e => { const b = e.target.closest('[data-m]'); if (e.target === v || (b && b.dataset.m === 'x')) return close(); if (b) { const f = btns[+b.dataset.m]; close(); f && f.fn && f.fn(); } });
  document.addEventListener('keydown', key);
  document.body.appendChild(v); const f = v.querySelector('.btn.p,.btn.b'); if (f) f.focus();
  return v;
};
const hud = () => { $('#h-streak').textContent = E.streak(); $('#h-pts').textContent = S().points.toLocaleString(); const r = E.rank(); $('#h-rank').innerHTML = `<span class="ar" style="font-size:17px;line-height:1">${esc(r.ar)}</span>&nbsp;${esc(r.en)}`; };
document.addEventListener('al-points', e => { hud(); const n = e.detail.n; if (!n) return; const p = document.createElement('div'); p.className = 'pop' + (n < 0 ? ' neg' : ''); p.textContent = (n > 0 ? '+' : '') + n; document.body.appendChild(p); setTimeout(() => p.remove(), 1100); });

const ROUTES = ['path', 'review', 'library', 'mywords', 'stories', 'letters', 'build', 'sounds', 'roots', 'verbs', 'forms', 'grammar', 'top', 'quran', 'phrases', 'books', 'teacher', 'talk', 'me'];
const route = () => { const h = location.hash.slice(1); return ROUTES.includes(h) ? h : 'path'; };
AL.render = () => {
  if (L.active()) return;
  const r = route(); const top = ['mywords', 'stories', 'letters', 'build', 'sounds', 'roots', 'verbs', 'forms', 'grammar', 'top', 'quran', 'phrases', 'books', 'teacher'].includes(r) ? 'library' : r;
  document.querySelectorAll('#tabs a').forEach(a => a.toggleAttribute('aria-current', a.dataset.r === top));
  hud();
  const v = { path, review, library: letters, mywords, stories, letters, build, sounds, roots, verbs, forms, grammar, top: topWords, quran, phrases, books, teacher, talk, me }[r];
  main().innerHTML = v();
  if (r === 'letters' || r === 'library') setupPad();
  if (r === 'me') drawHist();
  if (r === 'path') document.querySelectorAll('.rail').forEach(rl => { const n = rl.querySelector('.node.cur') || [...rl.querySelectorAll('.node.done')].pop(); if (n) rl.scrollLeft = Math.max(0, n.parentElement.offsetLeft - 24); });
};
window.addEventListener('hashchange', () => { AL.render(); window.scrollTo(0, 0); });

/* ---------- Path ---------- */
const ring = (p, c) => `<svg class="rg" viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="30" stroke="${c}" stroke-dasharray="${(188.5 * p).toFixed(1)} 200"/></svg>`;
const LOCK = '<svg class="ic" viewBox="0 0 24 24"><rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>';
const node = u => {
  const open = E.unlocked(u.id), done = E.passed(u.id), nu = E.nextUnit(); const cur = nu && nu.id === u.id;
  const pr = E.unitProgress(u.id);
  const cls = done ? 'done' : cur ? 'cur' : open ? 'open' : 'lock';
  const tip = u.req && !open ? `Pass “${E.unit(u.req).title}” to unlock` : u.goal;
  const status = done && (S().units[u.id] || {}).refresh ? 'Needs a refresh' : done ? 'Passed' : cur ? 'Up next' : open ? `${pr.seen} of ${pr.total} met` : 'Locked';
  return `<li><button class="node ${cls}" data-a="unit" data-u="${u.id}" title="${esc(tip)}" aria-label="${esc(u.title)}: ${esc(status)}"><span class="dot">${!done && open && pr.seen ? ring(pr.seen / pr.total, 'var(--gold)') : ''}${done ? I('ok') : open ? esc(u.n) : LOCK}</span>
    <span class="nt"><b>${esc(u.title)}</b><small>${esc(status)}</small></span></button></li>`;
};
/* One horizontal track: a heading, how far along it is, and its units left to right. */
const track = (title, tag, units, note) => {
  const done = units.filter(u => E.passed(u.id)).length, open = units.some(u => E.unlocked(u.id));
  const first = units[0], gate = !open && first.req ? `Opens after “${E.unit(first.req).title}”` : '';
  return `<section class="track${open ? '' : ' shut'}"><header><div><h3>${esc(title)}</h3>${tag ? `<span class="tag">${esc(tag)}</span>` : ''}</div><span class="mut">${gate || `${done} of ${units.length} passed`}</span></header>
    ${note ? `<p class="mut tnote">${esc(note)}</p>` : ''}<div class="rail"><ol class="nodes">${units.map(node).join('')}</ol></div></section>`;
};
function welcome() {
  return `<section class="hero" style="text-align:center"><div class="ar" style="font-size:clamp(54px,9vw,88px);line-height:1.4">أَهْلًا وَسَهْلًا</div><p class="over" style="margin-top:6px">Your daily journey</p><h1 style="margin:0 0 8px">Make Arabic part of your <em>everyday.</em></h1>
    <p class="lead" style="max-width:56ch;margin:0 auto 20px">Some people start with no Arabic at all; others can already read, or know the prayer, or did a year at school. Take a five-minute test and start at the right unit, or begin from the alphabet.</p>
    <div class="row" style="justify-content:center"><button class="btn p" data-a="place">Find my level (5 min)</button><button class="btn ghost" data-a="zero">I’m new: start from zero</button></div></section>`;
}
function path() {
  if (!Object.keys(S().items).length && !S().placement && !S().skipPlace) return welcome();
  const nu = E.nextUnit(); const due = E.dueItems().length; const goal = S().settings.goal || 60; const tp = E.todayPts();
  const r = E.rank(); const pct = r.next ? Math.min(100, Math.round(100 * (S().points - r.from) / (r.next[0] - r.from))) : 100;
  const learned = Object.keys(S().items).length;
  const hero = nu ? (nu.letters ? D.VOCAB[nu.words][0].ar : nu.id === 'u5' ? 'بَ بِ بُ' : nu.id === 'u7' ? 'ك ت ب' : nu.id === 'u6' ? 'مَرْحَبًا' : nu.id === 'a1' ? 'اللّٰهُ أَكْبَر' : nu.id === 'a2' ? 'ٱلْحَمْدُ' : nu.id === 'u8' ? 'أَنَا' : nu.id === 'u9' ? 'كَتَبَ' : nu.id === 'u10' ? 'مَا هٰذَا؟' : nu.id === 'u11' ? 'كَبِيرٌ' : nu.id === 'u12' ? 'أَيْنَ؟' : nu.id === 'u13' ? 'عَائِلَةٌ' : nu.id === 'u14' ? '١ ٢ ٣' : nu.id === 'u15' ? 'كُتُبٌ' : nu.id === 'u16' ? 'عِنْدِي' : nu.id === 'u17' ? 'أَذْهَبُ' : nu.id === 'u18' ? 'أَكْبَرُ' : nu.branch === 'D' ? 'ظَهْرٌ' : nu.branch === 'B' ? 'إِزَّيَّك' : nu.branch === 'C' ? 'كِيفَك' : 'عَرَبِي') : 'أَحْسَنْتَ';
  const pr = nu ? E.unitProgress(nu.id) : null;
  const cta = !nu ? '' : E.allLearned(nu.id) ? `<button class="btn p" data-a="go" data-k="check" data-u="${nu.id}">Take the checkpoint</button><button class="btn ghost" data-a="go" data-k="practice" data-u="${nu.id}">Practise first</button>` : `<button class="btn p" data-a="go" data-k="lesson" data-u="${nu.id}">${pr.seen ? 'Continue' : 'Start'} lesson</button>`;
  const trunk = D.UNITS.filter(u => !u.branch), A = D.UNITS.filter(u => u.branch === 'A'), B = D.UNITS.filter(u => u.branch === 'B'), C = D.UNITS.filter(u => u.branch === 'C'), Dd = D.UNITS.filter(u => u.branch === 'D');
  return `<section class="band"><div class="deco" aria-hidden="true">ع</div><div class="band-in"><div>
      <p class="kick">${learned ? `Day ${E.streak() || 1} · ${learned} items learned` : 'Welcome. Your first word is ten minutes away.'}</p>
      <h1>${nu ? `Unit ${esc(nu.n)}: ${esc(nu.title)}` : 'Every unit passed'}</h1>
      <p style="max-width:52ch;color:#dce6f5">${nu ? esc(nu.goal) + '. ' + (pr && pr.total ? `${pr.seen} of ${pr.total} items met.` : '') : 'Keep your reviews going and talk with Claude to stay sharp.'}</p>
      <div class="row" style="margin-top:18px">${cta}${due ? `<button class="btn ghost" data-a="daily">Daily 5 · ${due} due</button>` : ''}</div>
      <div class="stats"><div class="stat"><b>${tp}<small style="font-size:14px;font-weight:600;color:#c9d7ee"> / ${goal}</small></b><span>points today</span></div><div class="stat"><b>${E.streak()}</b><span>day streak${S().freezes ? ` · ${S().freezes} rest day${S().freezes > 1 ? 's' : ''}` : ''}</span></div><div class="stat"><b>${due}</b><span>reviews due</span></div></div>
      <div class="lvl"><b class="ar" style="font-size:20px">${esc(r.ar)}</b> ${esc(r.en)} · ${S().points.toLocaleString()} points${r.next ? ` · ${(r.next[0] - S().points).toLocaleString()} to ${esc(r.next[2])}` : ''}<div class="bar"><i style="width:${pct}%"></i></div></div>
    </div><div class="big-ar" aria-hidden="true">${esc(hero)}<small>${nu ? esc(nu.title) : 'Well done'}</small></div></div></section>
    <div class="today">${E.retainDue() ? `<div class="card nudge retain"><div><p class="over">Weekly retention check</p><h3 style="margin:2px 0">Is it still there?</h3><p class="mut" style="margin:0">14 questions from units you passed a week or more ago. No hints. Anything that has faded gets marked for a refresh.</p></div><button class="btn p" data-a="retain">Start the check</button></div>` : ''}${wordOfDay(nu)}${storyNudge()}</div>
    <div class="paths"><div class="paths-h"><div><h2>Your path</h2><p class="mut">The trunk is Fuṣḥā, for everyone. Branches open as you go: take them in any order.</p></div><button class="btn sm" data-a="place">Retake the level test</button></div>
      ${track('Stage 1 · Script and sounds', 'Fuṣḥā', trunk.slice(0, 5))}
      ${track('Stage 2 · Foundations', 'Fuṣḥā · A1', trunk.slice(5, 18))}
      ${track('Stage 3 · Towards independence', 'Fuṣḥā · A2–B1', trunk.slice(18))}
      ${track('Branch A · Prayer and Qur’an', 'Qur’anic', A)}
      ${track('Branch B · Speaking Egyptian', 'Main dialect', B)}
      ${track('Branch C · Speaking Levantine', 'Second dialect', C)}
      ${track('Branch D · The body and the clinic', 'Health', Dd)}
      <div class="card how"><h3>How this works</h3><p class="mut">Each unit: meet the items, hear them, read and spell them, say them aloud, then pass a checkpoint at 80% to unlock the next. Right answers earn points; wrong ones cost 5 and come back later. Answers given too fast to have read the question score nothing.</p><a href="${RESEARCH}" target="_blank" rel="noopener">The research behind the design</a></div>
    </div>`;
}
/* Word of the day: one item a day from what you have learned (or are about to), with how it's used and the reply. */
function wordOfDay(nu) {
  const pool = Object.values(E.ITEMS).filter(x => x.kind === 'word' && (E.seen(x.id) || (nu && x.unit === nu.id)));
  if (!pool.length) return '';
  const key = E.today(); let h = 0; for (const c of key) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  const it = pool.sort((a, b) => a.id < b.id ? -1 : 1)[h % pool.length];
  const reply = it.reply && E.ITEMS[it.reply];
  return `<div class="card wod"><div><p class="over">Word of the day</p>
    <span class="ar" style="font-size:clamp(34px,5vw,46px)">${esc(it.ar)}</span><div class="tr">${esc(it.tr)}</div><p style="margin:6px 0 0"><b>${esc(it.en)}</b></p>
    ${it.when || it.note ? `<p class="mut" style="margin:6px 0 0">${esc(it.when || it.note)}</p>` : ''}
    ${reply ? `<p style="margin:8px 0 0">Reply: <button class="btn sm" data-a="say" data-t="${esc(reply.ar)}"><span class="ar" style="font-size:20px">${esc(reply.ar)}</span> ${esc(reply.tr)}</button></p>` : ''}</div>
    <div class="row" style="flex-direction:column;align-items:flex-end;gap:8px"><button class="play" data-a="say" data-t="${esc(it.ar)}" aria-label="Play">${L.I('play')}</button>${E.seen(it.id) ? '' : `<button class="btn sm" data-a="learnword" data-id="${esc(it.id)}">Add to review</button>`}</div></div>`;
}
function unitSheet(id) {
  const u = E.unit(id); const open = E.unlocked(id); const pr = E.unitProgress(id); const st = S().units[id] || {};
  const list = E.unitItems[id] || [];
  const prev = list.slice(0, 40).map(x => `<span class="pill${E.seen(x.id) ? ' s' : ''}"><span class="ar" style="font-size:19px">${esc(x.kind === 'pair' ? x.a.ar + ' / ' + x.b.ar : x.ar)}</span>${x.kind === 'letter' ? '' : ' ' + esc(x.en.length > 26 ? x.en.slice(0, 24) + '…' : x.en)}</span>`).join('');
  const btns = [];
  if (open) {
    if (!E.allLearned(id)) btns.push({ l: pr.seen ? 'Next lesson' : 'Start lesson', c: 'p', fn: () => L.start(L.lesson(id)) });
    if (pr.seen) btns.push({ l: 'Practise', c: E.allLearned(id) ? '' : '', fn: () => L.start(L.practice(id)) });
    if (E.allLearned(id)) { const w = E.checkWait(id); btns.push(w ? { l: `Checkpoint in ${Math.ceil(w / 60000)} min, or practise first`, fn: () => L.start(L.practice(id)) } : { l: st.passed ? 'Retake checkpoint' : 'Take the checkpoint', c: 'p', fn: () => L.start(L.checkpoint(id)) }); }
  }
  AL.modal(`Unit ${u.n}: ${u.title}`, `<p>${esc(u.intro)}</p>
    <div class="note gold"><b>Goal:</b> ${esc(u.goal)}${open ? '' : `<br><b>Locked:</b> pass “${esc(E.unit(u.req).title)}” first.`}</div>
    <p class="mut" style="margin-top:12px">${pr.seen} of ${pr.total} met · ${pr.strong} strong${st.best ? ` · best checkpoint ${st.best}%` : ''}${st.passed ? ' · passed' : ''}</p>
    ${!E.allLearned(id) && open ? `<div class="bar"><i style="width:${Math.round(100 * pr.seen / Math.max(1, pr.total))}%"></i></div><p class="mut" style="margin-top:6px">The checkpoint opens once you have met every item.</p>` : ''}
    <div class="chips">${prev}${list.length > 40 ? `<span class="pill">+${list.length - 40} more</span>` : ''}</div>`, btns.length ? btns.concat([{ l: 'Close' }]) : [{ l: 'Close' }]);
}

/* ---------- Review ---------- */
function review() {
  const due = E.dueItems(); const all = Object.keys(S().items);
  const lv = [0, 0, 0, 0]; all.forEach(id => { const s = E.strength(id); lv[s >= .8 ? 3 : s >= .4 ? 2 : s > 0 ? 1 : 0]++; });
  const weak = all.filter(id => E.ITEMS[id]).sort((a, b) => (S().items[b].lapses || 0) - (S().items[a].lapses || 0)).slice(0, 12).filter(id => S().items[id].lapses);
  return `<h1>Review</h1><p class="lead" style="max-width:62ch">Everything you have met comes back just before you would forget it: after 1 day, then 3, 7, 16, 35 and 90. A miss sends it back to the start.</p>
  <div class="grid g4"><div class="card tint-peach"><h3>Daily 5</h3><p class="mut">Five due items, under three minutes. Enough to keep your streak.</p><button class="btn p" data-a="daily" ${due.length ? '' : 'disabled'}>Start Daily 5</button></div>
  <div class="card tint-sage"><h3>Full review</h3><p class="mut">${due.length} item${due.length === 1 ? '' : 's'} due today.</p><button class="btn b" data-a="fullrev" ${due.length ? '' : 'disabled'}>Review ${Math.min(15, due.length)}</button></div>
  <div class="card tint-sage"><h3>Dictation</h3><p class="mut">Hear a word or short phrase you know and type it. Trains spelling, listening and the keyboard together.</p><button class="btn" data-a="dict" ${E.passed('u4') ? '' : 'disabled'}>${E.passed('u4') ? 'Start dictation' : 'Opens after Unit 4'}</button></div>
  <div class="card tint-peach"><h3>Speaking practice</h3><p class="mut">Say ten phrases you know out loud, weakest first.</p><button class="btn" data-a="speaking" ${E.unlocked('u6') ? '' : 'disabled'}>${E.unlocked('u6') ? 'Start speaking' : 'Opens in Unit 6'}</button></div>
  <div class="card tint-yel"><h3>Ear training</h3><p class="mut">Hear one of two near-identical words and pick it. Unlocks pairs as you go.</p><button class="btn" data-a="ear" ${E.unlocked('u3') ? '' : 'disabled'}>${E.unlocked('u3') ? 'Train my ear' : 'Opens in Unit 3'}</button></div></div>
  <div class="sec"><h2>Memory strength</h2><div class="card">${all.length ? [['New', lv[0] + lv[1]], ['Learning', lv[2]], ['Strong', lv[3]]].map(([l, n]) => `<div class="row" style="margin:6px 0"><b style="width:90px">${l}</b><div class="bar" style="flex:1"><i style="width:${Math.round(100 * n / all.length)}%"></i></div><span class="mut" style="width:44px;text-align:right">${n}</span></div>`).join('') : '<p class="mut">Nothing learned yet. Start Unit 1 on the Path.</p>'}</div></div>
  ${weak.length ? `<div class="sec"><h2>Your trickiest items</h2><div class="chips">${weak.map(id => { const x = E.ITEMS[id]; return `<span class="pill"><span class="ar" style="font-size:20px">${esc(x.kind === 'pair' ? x.a.ar : x.ar)}</span> ${esc(x.en)} · missed ${S().items[id].lapses}×</span>`; }).join('')}</div></div>` : ''}`;
}

/* ---------- Library ---------- */
const vowBar = () => { const m = S().settings.vowels || 'auto'; return `<div class="row vowbar" role="group" aria-label="Vowel marks"><span class="mut">Vowel marks</span>${[['auto', 'Auto'], ['full', 'Full'], ['light', 'Light'], ['none', 'None']].map(([k, l]) => `<button class="btn sm ${m === k ? 'b' : ''}" data-a="vow" data-v="${k}" aria-pressed="${m === k}">${l}</button>`).join('')}<span class="mut" style="font-size:13px">${m === 'auto' ? (E.vowMode() === 'full' ? 'Full until Unit 13, then light' : 'Light since Unit 13') : m === 'light' ? 'Only the marks a reader needs' : m === 'none' ? 'Like a newspaper' : 'Every mark shown'}</span></div>`; };
const LIBG = [['Practise', [['mywords', 'My words'], ['stories', 'Stories']]], ['Script and sounds', [['letters', 'Letters'], ['build', 'Word builder'], ['sounds', 'Sounds']]], ['Grammar', [['roots', 'Roots'], ['grammar', 'Grammar'], ['verbs', 'Verb table'], ['forms', 'Verb forms I–X']]], ['Words and texts', [['top', 'Top 10,000'], ['phrases', 'Phrasebook'], ['quran', 'Prayer and Qur’an'], ['books', 'Textbooks'], ['teacher', 'Teacher review']]]];
const libNav = r => `<nav class="sub">${LIBG.map(([g, items]) => `<div class="sg"><span>${g}</span><div>${items.map(([k, l]) => `<a href="#${k}"${r === k ? ' aria-current="page"' : ''}>${l}</a>`).join('')}</div></div>`).join('')}</nav>`;
let curLetter = 'ب';
function letters() {
  const learned = ch => E.seen('L' + ch);
  const all = Object.keys(D.LETTERS).concat(Object.keys(D.EXTRAS));
  const L0 = D.LETTERS[curLetter] || D.EXTRAS[curLetter]; const f = D.forms(curLetter);
  const ex = Object.values(E.ITEMS).filter(x => x.kind === 'word' && E.bare(x.ar).includes(curLetter)).slice(0, 6);
  return `<h1>Library</h1>${libNav('letters')}
  <div class="grid g2"><div><p class="mut">In Arabic alphabet order, right to left. Outlined letters are ones you have learned.</p><div class="lgrid">${all.map(ch => { const x = D.LETTERS[ch] || D.EXTRAS[ch]; return `<button class="lcell${learned(ch) ? ' k' : ''}" data-a="letter" data-c="${ch}"${ch === curLetter ? ' style="border-color:var(--gold)"' : ''}><span class="ar">${esc(ch)}</span><small>${esc(x.name)}</small></button>`; }).join('')}</div></div>
  <div class="card"><div class="row" style="justify-content:space-between"><h2 style="margin:0">${esc(L0.name)} <span class="tr" style="font-size:18px">${esc(L0.tr)}</span></h2><button class="play" data-a="say" data-t="${esc(curLetter)}" aria-label="Play">${I('play')}</button></div>
    <div class="forms">${[['iso', 'alone'], ['ini', 'start'], ['med', 'middle'], ['fin', 'end']].map(([k, l]) => `<div><span class="ar">${esc(f[k])}</span><small>${l}</small></div>`).join('')}</div>
    <p><b>Sound.</b> ${esc(L0.sound)}</p><p><b>Spot it.</b> ${esc(L0.tip)}</p>${D.LETTER_EX[curLetter] ? `<p><b>Example.</b> <button class="btn sm" data-a="say" data-t="${esc(D.LETTER_EX[curLetter][0])}"><span class="ar" style="font-size:22px">${esc(D.LETTER_EX[curLetter][0])}</span> ${esc(D.LETTER_EX[curLetter][1])}, ${esc(D.LETTER_EX[curLetter][2])}</button></p>` : ''}${D.LETTER_DIA[curLetter] ? `<div class="note gold"><b>In the dialects.</b> ${esc(D.LETTER_DIA[curLetter])}</div>` : ''}
    ${ex.length ? `<p><b>In words:</b> ${ex.map(x => `<button class="btn sm" data-a="say" data-t="${esc(x.ar)}"><span class="ar" style="font-size:20px">${esc(x.ar)}</span> ${esc(x.en)}</button>`).join(' ')}</p>` : ''}
    <h3 style="margin-top:16px">Write it</h3><p class="mut">Trace over the grey letter with your finger or mouse. Arabic is written right to left, top stroke first, dots last.</p>
    <canvas class="pad" id="pad" width="600" height="600" data-c="${esc(curLetter)}" aria-label="Writing pad"></canvas><div class="row" style="justify-content:center"><button class="btn sm" data-a="clearpad">Clear</button></div></div></div>`;
}
let bw = [];
const KEYS = Object.keys(D.LETTERS).concat(['ة', 'ى', 'ء', 'أ', 'إ']);
const BMARKS = [['َ', 'fatḥa', 'a'], ['ِ', 'kasra', 'i'], ['ُ', 'ḍamma', 'u'], ['ْ', 'sukūn', 'no vowel'], ['ّ', 'shadda', 'double'], ['ً', 'tanwīn', '-an'], ['', 'clear', 'no mark']];
const fwd = ch => !D.NONJOIN.has(ch) && !'ةءأإآى'.includes(ch);
function build() {
  const word = bw.map(x => x.c + x.m).join('');
  const known = word && Object.values(E.ITEMS).find(x => (x.kind === 'word' || x.kind === 'root') && E.norm(x.ar) === E.norm(word));
  const pos = bw.map((x, i) => { const p = i > 0 && fwd(bw[i - 1].c) && x.c !== 'ء', n = i < bw.length - 1 && fwd(x.c) && bw[i + 1].c !== 'ء'; return { shape: (p ? 'ـ' : '') + x.c + x.m + (n ? 'ـ' : ''), where: p && n ? 'middle' : p ? 'end' : n ? 'start' : 'alone' }; });
  const name = ch => (D.LETTERS[ch] || D.EXTRAS[ch] || { name: { 'أ': 'alif + hamza', 'إ': 'alif + hamza below', 'ى': 'alif maqṣūra' }[ch] || ch }).name;
  const tries = [['كِتَاب', 'book'], ['مَدْرَسَة', 'school'], ['شَمْس', 'sun'], ['قَلَم', 'pen'], ['مُدَرِّس', 'teacher']].concat(S().settings.nameAr ? [[S().settings.nameAr, 'your name']] : []);
  return `<h1>Library</h1>${libNav('build')}<p class="lead" style="max-width:64ch">Tap letters to build a word, right to left, and add a vowel mark to the last letter. Watch each letter change shape as it joins its neighbours, then press play to hear it.</p>
  <div class="grid g2"><div class="card"><div class="built" style="min-height:120px"><div class="slot" style="flex:1;min-height:96px;font-size:clamp(44px,8vw,72px)" aria-live="polite">${esc(word) || '<span class="mut" style="font-size:18px;font-family:inherit">Your word appears here</span>'}</div>${word ? `<button class="play" data-a="say" data-t="${esc(word)}" aria-label="Play">${I('play')}</button>` : ''}</div>
    ${known ? `<p class="note gold" style="margin:10px 0 0">You know this one: <b>${esc(known.en)}</b> (${esc(known.tr)}).</p>` : ''}
    <div class="row" style="margin:12px 0"><button class="btn sm" data-a="bdel" ${bw.length ? '' : 'disabled'}>Delete last</button><button class="btn sm" data-a="bclr" ${bw.length ? '' : 'disabled'}>Clear</button><span class="mut" style="margin-inline-start:auto">Try:</span>${tries.map(([t, l]) => `<button class="btn sm" data-a="bload" data-t="${esc(t)}"><span class="ar" style="font-size:18px">${esc(t)}</span> ${esc(l)}</button>`).join('')}</div>
    <h3>Vowel mark on the last letter</h3><div class="chips">${BMARKS.map(([m, n, h]) => `<button class="btn sm" data-a="bm" data-m="${m}" ${bw.length ? '' : 'disabled'}><span class="ar" style="font-size:22px">${m ? 'ب' + m : 'ب'}</span> ${n} <span class="mut">${h}</span></button>`).join('')}</div>
    ${bw.length ? `<h3 style="margin-top:16px">Letter by letter</h3><div class="chips" dir="rtl">${pos.map((p, i) => `<span class="pill" style="flex-direction:column;align-items:center;gap:2px;padding:8px 12px"><span class="ar" style="font-size:30px;line-height:1.3">${esc(p.shape)}</span><small dir="ltr">${esc(name(bw[i].c))} · ${p.where}</small></span>`).join('')}</div><p class="mut" style="margin-bottom:0">${bw.some(x => D.NONJOIN.has(x.c)) ? 'ا د ذ ر ز و never join to the letter after them, so the next letter starts fresh.' : 'Most letters join on both sides. Try adding ا, د or و to see one that doesn’t.'}</p>` : ''}</div>
  <div class="card"><h3 style="margin-top:0">Letters</h3><div class="keys" dir="rtl">${KEYS.map(c => `<button class="key" data-a="bk" data-c="${esc(c)}" aria-label="${esc(name(c))}"><span class="ar">${esc(c)}</span></button>`).join('')}</div></div></div>`;
}
function setupPad() {
  const c = $('#pad'); if (!c) return; const x = c.getContext('2d'); const ch = c.dataset.c;
  const css = getComputedStyle(document.body); const ink = css.color;
  const bg = () => { x.clearRect(0, 0, 600, 600); x.fillStyle = 'rgba(128,140,160,.28)'; x.font = '360px "Noto Naskh Arabic", serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.direction = 'rtl'; x.fillText(ch, 300, 280); };
  bg(); c._clear = bg;
  let down = false; const pt = e => { const r = c.getBoundingClientRect(); return [(e.clientX - r.left) * 600 / r.width, (e.clientY - r.top) * 600 / r.height]; };
  c.onpointerdown = e => { down = true; c.setPointerCapture(e.pointerId); x.strokeStyle = ink; x.lineWidth = 22; x.lineCap = 'round'; x.lineJoin = 'round'; x.beginPath(); x.moveTo(...pt(e)); };
  c.onpointermove = e => { if (!down) return; x.lineTo(...pt(e)); x.stroke(); };
  c.onpointerup = () => { down = false; };
  if (document.fonts) document.fonts.ready.then(() => { if (c.isConnected) bg(); });
}
function sounds() {
  return `<h1>Library</h1>${libNav('sounds')}<p class="lead" style="max-width:62ch">The sounds English doesn’t have, each against the letter it gets confused with. Play both, then say them in turn until your mouth feels the difference.</p>
  <div class="sec" style="margin-top:0"><h2>How to make each sound</h2><div class="grid g3">${D.ARTIC.map(a => `<div class="card"><div class="row" style="justify-content:space-between"><h3 style="margin:0">${esc(a.name)}</h3><span class="ar" style="font-size:34px">${esc(a.l)}</span></div><p style="margin:8px 0">${esc(a.how)}</p><div class="row" style="gap:8px"><button class="play sm" data-a="say" data-t="${esc(a.ex[0].replace(/ · /g, '، '))}" aria-label="Play">${I('play')}</button><span class="ar" style="font-size:22px">${esc(a.ex[0])}</span><span class="tr">${esc(a.ex[1])}</span></div></div>`).join('')}</div></div>
  <h2>Sound pairs</h2><div class="row" style="margin-bottom:16px"><button class="btn p" data-a="ear" ${E.unlocked('u3') ? '' : 'disabled'}>${E.unlocked('u3') ? 'Ear-training drill' : 'The drill opens in Unit 3'}</button></div>
  <div class="grid g2">${D.PAIRS.map(p => `<div class="card"><h3>${esc(p.what)}</h3><div class="row" style="justify-content:space-around;text-align:center">${[p.a, p.b].map(x => `<div><span class="ar" style="font-size:48px;display:block">${esc(x.ar)}</span><div class="tr">${esc(x.tr)}</div><div class="mut">${esc(x.en)}</div><button class="play sm" data-a="say" data-t="${esc(x.ar)}" aria-label="Play ${esc(x.tr)}">${I('play')}</button></div>`).join('')}</div></div>`).join('')}</div>
  <div class="sec"><h2>Where the heavy letters live</h2><div class="card"><p>ص ض ط ظ are said with the back of the tongue pulled up and back, as if a small ball sits at the back of your mouth. The vowels next to them sound darker: <b>ṣ</b>abr sounds closer to “sobr” than “sabr”. Compare سَيْف sayf and صَيْف ṣayf: same shape of word, different weight.</p><p class="mut" style="margin:0">The voices here are your device’s Arabic voice or Claude’s. For a native model, ask your tutor to record these pairs.</p></div></div>`;
}
let bRoot = 'ktb', bPat = 'mafal';
function rootBuilder() {
  const r = D.BUILD_ROOTS.find(x => x.id === bRoot), p = D.BUILD_PATTERNS.find(x => x.id === bPat);
  const [ar, tr] = p.make(r, r.l, r.t); const mean = p.id === 'mafal' && r.mafalA ? r.mafalA : r.real[p.id];
  let k = 0; const marked = (ar.match(/.[\u064B-\u0652\u0670]*/gu) || []).map(c => { if (k < 3 && c[0] === r.l[k]) { k++; return `<span class="rl">${esc(c)}</span>`; } return esc(c); }).join('');
  return `<div class="card builder"><h2 style="margin-top:0">Build a word</h2><p class="mut" style="margin-top:0">Pick a root, then a pattern. The root letters are in gold.</p>
  <div class="chips" role="group" aria-label="Root">${D.BUILD_ROOTS.map(x => `<button class="btn sm ${x.id === bRoot ? 'b' : ''}" data-a="broot" data-r="${x.id}" aria-pressed="${x.id === bRoot}"><span class="ar" style="font-size:19px">${esc(x.l.join(' '))}</span> ${esc(x.core)}</button>`).join('')}</div>
  <div class="chips" role="group" aria-label="Pattern" style="margin-top:10px">${D.BUILD_PATTERNS.map(x => `<button class="btn sm ${x.id === bPat ? 'b' : ''}" data-a="bpat" data-p="${x.id}" aria-pressed="${x.id === bPat}"><span class="ar" style="font-size:19px">${esc(x.p)}</span> ${esc(x.name)}</button>`).join('')}</div>
  <div class="built"><div><span class="ar" style="font-size:clamp(48px,8vw,76px)">${marked}</span><div class="tr" style="font-size:18px">${esc(tr)}</div></div><button class="play" data-a="say" data-t="${esc(ar)}" aria-label="Play">${I('play')}</button></div>
  ${mean ? `<p style="margin-bottom:0"><b>A real word:</b> ${esc(mean)}. <span class="mut">${esc(p.name)}: ${esc(p.says)}.</span></p>` : `<p style="margin-bottom:0"><b>Fits the pattern, but Arabic doesn’t use this word.</b> <span class="mut">Patterns tell you the shape and roughly what a word would mean; usage decides which ones exist.</span></p>`}</div>`;
}
function roots() {
  return `<h1>Library</h1>${libNav('roots')}<p class="lead" style="max-width:62ch">Three letters carry the meaning; the pattern around them says what kind of word it is. Learn the five patterns below and new words start explaining themselves.</p>${rootBuilder()}<div class="sec"></div>
  <div class="card scroll"><table><thead><tr><th>Pattern</th><th>Says</th><th>Examples</th></tr></thead><tbody>${D.PATTERNS.map(p => `<tr><td class="ar">${esc(p.p)}<div class="tr" style="font-size:14px;direction:ltr;text-align:right">${esc(p.tr)}</div></td><td>${esc(p.m)}</td><td><span class="ar" style="font-size:20px">${esc(p.ex)}</span></td></tr>`).join('')}</tbody></table></div>
  <div class="sec grid g2">${D.ROOTS.map(r => { const open = E.unlocked('u7'); return `<div class="card"><div class="row" style="justify-content:space-between"><h3 style="margin:0"><span class="ar" style="font-size:30px">${esc(r.root)}</span> <span class="tr">${esc(r.tr)}</span></h3><span class="mut">${esc(r.core)}</span></div>
    <table><tbody>${r.words.map(x => `<tr><td class="ar">${esc(E.vow(x.ar, x))}</td><td><b>${esc(x.en)}</b><div class="tr">${esc(x.tr)}</div></td><td class="mut">${esc(x.pat || '')}</td><td><button class="play sm" data-a="say" data-t="${esc(x.ar)}" aria-label="Play">${I('play')}</button></td></tr>`).join('')}</tbody></table>${D.UNITS.some(u => (u.roots || []).includes(r.id)) ? (open ? '' : '<p class="mut" style="margin:8px 0 0">Quizzed in Unit 7.</p>') : '<p class="mut" style="margin:8px 0 0">Extra root for reading: not quizzed.</p>'}</div>`; }).join('')}</div>`;
}
let verbSel = 0, all13 = false;
const extraRows = c => { const he = c.rows[3]; const st = he[2].replace(/َ$/, ''), sT = he[3].replace(/a$/, ''); const core = he[4].replace(/^يَ/, '').replace(/ُ$/, ''), cT = he[5].replace(/^ya/, '').replace(/u$/, ''); return D.PRON_EXTRA.map(p => [p[0], p[1], st + p[2], sT + p[3], p[4] + core + p[6], p[5] + cT + p[7], '—', 'uses the plural']); };
function verbs() {
  const c = D.CONJS[verbSel]; const open = E.unlocked('u17'); const stem = c.rows[0][2].slice(0, -2);
  return `<h1>Library</h1>${libNav('verbs')}<p class="lead" style="max-width:64ch">The table the video tells you to copy into a notebook: a regular verb in every common person. The endings and prefixes are the same on almost every regular verb, so one table unlocks thousands. Copy دَرَسَ first, then check yourself on the others.</p>
  <div class="chips" role="group" aria-label="Verb" style="margin-bottom:14px">${D.CONJS.map((x, i) => `<button class="btn sm ${i === verbSel ? 'b' : ''}" data-a="verb" data-i="${i}" aria-pressed="${i === verbSel}"><span class="ar" style="font-size:20px">${esc(x.verb)}</span> ${esc(x.en)}</button>`).join('')}</div>
  ${c.note ? `<div class="note gold" style="margin-bottom:14px">${esc(c.note)}</div>` : ''}
  <div class="row" style="gap:8px;margin-bottom:10px"><button class="btn sm ${all13 ? 'b' : ''}" data-a="all13" aria-pressed="${all13}">${all13 ? 'Show the 8 common persons' : 'Show all 13 persons'}</button>${all13 ? '<span class="mut">The extra five are the duals and feminine plurals. Formal writing and the Qur’an use them; the dialects use the plural instead.</span>' : ''}</div>
  ${open ? '' : `<div class="note gold" style="margin-bottom:14px">Unit ${esc(E.unit('u9').n)} drills the past tense and Unit ${esc(E.unit('u17').n)} the present. The table is here now so you can start copying it.</div>`}
  <div class="card scroll"><table><thead><tr><th>Who</th><th style="text-align:right">Past (Fuṣḥā)</th><th style="text-align:right">Present (Fuṣḥā)</th><th style="text-align:right">Present (Egyptian)</th></tr></thead><tbody>${c.rows.concat(all13 ? extraRows(c) : []).map(r => `<tr><td><span class="ar" style="font-size:22px">${esc(r[0])}</span> <span class="mut">${esc(r[1])}</span></td>${[[2, 3], [4, 5], [6, 7]].map(([a, b]) => `<td class="ar"><button class="btn sm" data-a="say" data-t="${esc(r[a])}" style="font-family:inherit;font-size:22px;min-height:44px">${esc(r[a])}</button><div class="tr" style="font-size:13px;direction:ltr;text-align:right">${esc(r[b])}</div></td>`).join('')}</tr>`).join('')}</tbody></table></div>
  <div class="sec grid g3"><div class="card"><h3>Past: endings</h3><p>Add to the stem <span class="ar" style="font-size:20px">${esc(stem)}</span>: -tu I, -ta you (m), -ti you (f), -a he, -at she, -nā we, -tum you (pl), -ū they.</p></div>
  <div class="card"><h3>Present: prefixes</h3><p>a- I, ta- you and she, ya- he, na- we, with -īna for you (f) and -ūna for plurals. The middle vowel (here ${esc((c.rows[3][5].match(/^ya[^aiuā]+([aiu])[^aiuā]+u$/) || [0, 'u'])[1])}) belongs to each verb and has to be learned with it.</p></div>
  <div class="card"><h3>Egyptian: add b-</h3><p>Egyptian keeps the Fuṣḥā prefixes, drops the final vowels and adds b- in front: <span class="ar" style="font-size:20px">${esc(c.rows[0][6])}</span> ${esc(c.rows[0][7])}, I ${esc(c.en.replace(/^to /, ''))}. Without b- it means “should” or “to”.</p></div></div>`;
}
function books() {
  const imm = D.IMMERSE.map(x => { const open = E.passed(x.req); return `<div class="card"${open ? '' : ' style="opacity:.6"'}><h3>${esc(x.t)}</h3><p class="mut">${esc(x.why)}</p>${open ? `<a class="btn sm" href="https://www.youtube.com/results?search_query=${encodeURIComponent(x.q)}" target="_blank" rel="noopener">Search YouTube: ${esc(x.q)}</a>` : `<span class="mut">Opens after “${esc(E.unit(x.req).title)}”</span>`}</div>`; }).join('');
  return `<h1>Library</h1>${libNav('books')}
  <h2>Textbooks</h2><p class="lead" style="max-width:64ch">The video’s first step is to pick a textbook. These are the established ones, matched to the units here: work through the app’s unit, then read the matching chapters to see the same material explained another way. Buy them or borrow them from a library; your tutor may also send PDFs.</p>
  <div class="grid g2">${D.BOOKS.map(b => `<div class="card"><h3>${esc(b.t)}${b.best ? ' <span class="tag-quran">Start here</span>' : ''}</h3><p>${esc(b.what)}</p><p class="mut" style="margin:0">Goes with: ${esc(b.units)}</p></div>`).join('')}</div>
  <div class="sec"><h2>Immersion</h2><p class="lead" style="max-width:64ch">The video’s last step. Native-speed content is noise until you know a few hundred words, so each idea opens when you’re ready for it.</p><div class="grid g3">${imm}</div></div>`;
}
/* The review sheet for a teacher or native speaker: filled in here, or in a downloaded PDF or Excel file that can be loaded back. */
let revTab = 'egy', revShow = 'all', revT = null;
const revDone = t => { const a = E.review().rows; return t.rows.filter(r => a[r[0]] && a[r[0]].v).length; };
const revCount = t => `${revDone(t)} of ${t.rows.length}`;
function teacher() {
  const R = window.AL_REVIEW, F = AL.reviewFiles;
  if (!R || !F) return `<h1>Library</h1>${libNav('teacher')}<p class="mut">The review sheet didn’t load.</p>`;
  const t = R.tabs.find(x => x.id === revTab), A = E.review();
  const made = new Date(R.made + 'T12:00').toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
  const br = s => esc(s).replace(/\n/g, '<br>');
  const rows = t.rows.filter(r => revShow === 'todo' ? !(A.rows[r[0]] || {}).v : revShow === 'ask' ? r[4] : true);
  const row = ([ref, ar, tr, en, q, where, form]) => {
    const a = A.rows[ref] || {};
    return `<tr><td class="mut">${ref}</td><td class="ar">${form && form !== ar ? `<b>${esc(form)}</b><br>` : ''}${esc(ar)}${tr ? `<div class="tr" style="font-size:14px;direction:ltr;text-align:right">${esc(tr)}</div>` : ''}</td><td>${br(en)}${q ? `<div class="ask"><b>Please check:</b> ${esc(q)}</div>` : ''}<div class="mut" style="font-size:13px">${esc(where)}</div></td>
    <td class="ans"><div class="row" role="group" aria-label="Verdict for ${ref}">${Object.entries(F.VERDICTS).map(([k, l]) => `<button class="btn sm ${a.v === k ? 'b' : ''}" data-a="revpick" data-ref="${ref}" data-v="${k}" aria-pressed="${a.v === k}">${l}</button>`).join('')}</div><textarea data-rev="${ref}" rows="2" dir="auto" aria-label="Better version or comment for ${ref}" placeholder="Better version or comment">${esc(a.n || '')}</textarea></td></tr>`;
  };
  return `<h1>Library</h1>${libNav('teacher')}
  <h2>Teacher review</h2><p class="lead" style="max-width:64ch">The Arabic in this app that a native speaker still needs to check. Fill it in here, and your answers are saved in the app as you go. Or download the sheet: it includes the answers so far.</p>
  <div class="row"><button class="btn p" data-a="revpdf">Download as PDF</button><button class="btn" data-a="revsave">Download as Excel</button><button class="btn" data-a="revload">Load a filled-in file</button><input type="file" id="revfile" accept=".pdf,.xlsx,application/pdf,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" hidden></div>
  ${revLink ? `<div class="row" style="margin-top:12px"><button class="btn" data-a="revupdate">Update the loaded file</button><span class="mut">Puts the app’s answers into <b>${esc(revLink)}</b>. Close it in other apps first.</span></div>` : ''}
  <p class="mut" style="margin:10px 0 24px;max-width:72ch">Filled in the downloaded PDF or Excel file? Save it, then load it here to put its answers in the app. The sheet was made on ${esc(made)}, so later changes to the course aren’t in it.</p>
  <div class="card grid g3" style="margin-bottom:24px">${Object.entries(F.WHO).map(([k, l]) => `<label>${l}<input type="text" data-revwho="${k}" value="${esc((A.who[k] || {}).v || '')}" dir="auto"></label>`).join('')}</div>
  <div class="chips" role="group" aria-label="Part of the sheet" style="margin-bottom:12px">${R.tabs.map(x => `<button class="btn sm ${x === t ? 'b' : ''}" data-a="revtab" data-t="${x.id}" aria-pressed="${x === t}">${esc(x.name)} <span data-revn="${x.id}" style="font-weight:500">${revCount(x)}</span></button>`).join('')}</div>
  <div class="chips" role="group" aria-label="Rows to show" style="margin-bottom:12px">${[['all', 'All rows'], ['todo', 'Not answered yet'], ['ask', 'With a question']].map(([k, l]) => `<button class="btn sm ${revShow === k ? 'b' : ''}" data-a="revshow" data-k="${k}" aria-pressed="${revShow === k}">${l}</button>`).join('')}</div>
  <p class="mut">Best checked by: ${esc(t.who)}.</p>
  ${rows.length ? `<div class="card scroll"><table class="stack rev"><thead><tr><th>Ref</th><th style="text-align:right">Arabic</th><th>Meaning</th><th>Your answer</th></tr></thead><tbody>${rows.map(row).join('')}</tbody></table></div>` : `<div class="card"><p class="mut" style="margin:0">${revShow === 'todo' ? 'Every row here is answered.' : 'No rows here have a question.'}</p></div>`}`;
}
/* Typing is stored at once and written to disk after a short pause, or straight away when the box or page is left. */
const revLater = () => { clearTimeout(revT); revT = setTimeout(revNow, 500); };
const revNow = () => { if (!revT) return; clearTimeout(revT); revT = null; E.save(); };
/* The answers as the files need them. */
const revAnswers = () => { const A = E.review(); return { rows: A.rows, who: Object.fromEntries(Object.entries(A.who).map(([k, x]) => [k, x.v])) }; };
async function revDownload(kind) {
  revNow(); AL.toast('Making the file…');
  await new Promise(r => setTimeout(r, 30));
  try { const f = await AL.reviewFiles[kind](revAnswers()); await saveFile(f.name, f.data, f.type); }
  catch (e) { AL.toast(e.forUser ? e.message : 'The file couldn’t be made. Try again.'); }
}
/* Reads a file someone chose and adds its answers. */
async function revLoad(file) {
  revNow();
  try { const f = await AL.reviewFiles.read(file); await revMerge(f); return f; }
  catch (e) { AL.toast(e.forUser ? e.message : 'That file couldn’t be read.'); return null; }
}
/* Adds a file's answers to the app's. Blank rows in the file never clear anything; where both have a different answer, ask.
   Gives true once they are in and nothing is left to sort out. */
const revMerge = f => new Promise(done => {
  const A = E.review(), known = new Set(window.AL_REVIEW.tabs.flatMap(t => t.rows.map(r => r[0])));
  const add = [], clash = [];
  const look = (have, got, put) => { if (got && got !== have) (have ? clash : add).push(put); };
  for (const [ref, r] of Object.entries(f.rows)) if (known.has(ref)) for (const k of ['v', 'n']) look((A.rows[ref] || {})[k], r[k], { ref, k, x: r[k] });
  for (const [k, x] of Object.entries(f.who)) look((A.who[k] || {}).v, x, { who: k, x });
  const twice = f.twice.filter(r => known.has(r));
  const finish = list => {
    list.forEach(c => c.who ? E.reviewWho(c.who, c.x) : E.reviewSet(c.ref, { [c.k]: c.x })); E.save(); AL.render();
    const n = new Set(list.map(c => c.ref || c.who)).size;
    const msg = n ? `Loaded ${n} answer${n === 1 ? '' : 's'} into the app.` : 'Nothing new in that file.';
    if (twice.length) AL.modal(msg, `<p>${twice.length === 1 ? 'This row has' : 'These rows have'} more than one box ticked in the file, so the verdict was left out: <b>${esc(twice.join(', '))}</b>. Please choose one here.</p>`);
    else AL.toast(msg);
    done(!twice.length);
  };
  if (!clash.length) return finish(add);
  const say = (k, x) => k === 'v' ? AL.reviewFiles.VERDICTS[x] : `“${x.length > 60 ? x.slice(0, 60) + '…' : x}”`;
  const lines = clash.map(c => `<tr><td><b>${esc(c.ref || AL.reviewFiles.WHO[c.who])}</b></td><td dir="auto">${esc(say(c.k, c.who ? A.who[c.who].v : A.rows[c.ref][c.k]))}</td><td dir="auto">${esc(say(c.k, c.x))}</td></tr>`);
  AL.modal('Some answers are different', `<p>The app already has a different answer here. Which should it keep? Everything else in the file is added either way.</p>
    <table class="stack"><thead><tr><th></th><th>In the app</th><th>In the file</th></tr></thead><tbody>${lines.slice(0, 8).join('')}</tbody></table>${lines.length > 8 ? `<p class="mut">And ${lines.length - 8} more.</p>` : ''}`,
    [{ l: 'Cancel' }, { l: 'Keep the app’s', fn: () => finish(add) }, { l: 'Use the file’s', c: 'b', fn: () => finish(add.concat(clash)) }]);
});
/* In the Mac app a loaded file stays linked, so the app's answers can be written back into it. A web page can't do that.
   REVSEEN holds the answers the file had when the app last read or wrote it, to notice changes made in it since. */
const REVSEEN = 'arabic-lab-review-file'; let revLink = null;
const revFiles = async () => window.claude && window.claude.native ? window.claude.use('files') : null;
const revSaw = f => { try { localStorage.setItem(REVSEEN, AL.reviewFiles.key(f)); } catch (e) { } };
async function revPick() {
  const files = await revFiles(); if (!files) return $('#revfile').click();
  const got = await files.open(); if (!got) return;
  const f = await revLoad(new Blob([got.data])); if (!f) return;
  await files.link(); revLink = got.name; revSaw(f); AL.render();
}
async function revUpdate() {
  revNow(); AL.toast('Updating the file…');
  try {
    const files = await revFiles(), data = await files.read();
    if (!data) { AL.toast('The app can’t open that file any more. Load it again from where it is now.'); return; }
    const f = await AL.reviewFiles.read(new Blob([data]));
    if (AL.reviewFiles.key(f) !== localStorage.getItem(REVSEEN)) { const ok = await revMerge(f); revSaw(f); if (!ok) return; }
    const answers = revAnswers(), out = await AL.reviewFiles.update(data, answers);
    if (!await files.write(out)) throw new Error('write failed');
    revSaw(answers); AL.toast(`Updated ${revLink}.`);
  } catch (e) { AL.toast(e.forUser ? e.message : 'The file couldn’t be updated, so it wasn’t changed.'); }
}
/* Saves a file: through the Mac app or claude.ai when the page runs there, otherwise as a normal browser download. */
async function saveFile(filename, bytes, type) {
  const data = new Blob([bytes], { type });
  if (window.claude && window.claude.use) {
    const downloads = await window.claude.use('downloads');
    if (!downloads) { AL.toast('This version of the app can’t save files.'); return; }
    try { await downloads.save({ filename, data }); } catch (e) { AL.toast('The file wasn’t saved.'); }
    return;
  }
  const a = document.createElement('a'); a.href = URL.createObjectURL(data); a.download = filename;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 60000);
}
let wordQ = '', wordF = 'all';
function mywords() {
  const S0 = S(); const order = D.UNITS.map(u => u.id);
  let list = Object.keys(S0.items).map(id => E.ITEMS[id]).filter(x => x && x.kind !== 'pair');
  const q = wordQ.toLowerCase();
  if (q) list = list.filter(x => (x.en || '').toLowerCase().includes(q) || (x.tr || '').toLowerCase().includes(q) || (E.norm(q) && E.norm(x.ar).includes(E.norm(q))));
  if (wordF === 'weak') list = list.filter(x => E.strength(x.id) < 0.4); if (wordF === 'due') list = list.filter(x => E.isDue(x.id));
  list.sort((a, b) => order.indexOf(a.unit) - order.indexOf(b.unit));
  const total = Object.keys(S0.items).length;
  return `<h1>Library</h1>${libNav('mywords')}<p class="lead" style="max-width:64ch">Every letter, word and phrase you have met: ${total} so far. The bar is how well you know it; it grows each day you get it right.</p>${vowBar()}
  <div class="row" style="margin-bottom:14px"><input type="search" id="mq" placeholder="Search in English, transliteration or Arabic" value="${esc(wordQ)}" aria-label="Search my words" style="max-width:380px">
  ${[['all', 'All'], ['weak', 'Weakest'], ['due', 'Due today']].map(([k, l]) => `<button class="btn sm ${wordF === k ? 'b' : ''}" data-a="wf" data-f="${k}">${l}</button>`).join('')}</div>
  ${list.length ? `<div class="card scroll"><table class="stack"><thead><tr><th style="text-align:right">Arabic</th><th>Meaning</th><th>Unit</th><th>Strength</th><th></th></tr></thead><tbody>${list.map(x => { const u = E.unit(x.unit); const r = S0.items[x.id]; return `<tr><td class="ar" style="font-size:24px;text-align:right">${esc(E.vow(x.ar, x))}</td><td><b>${esc(x.en)}</b><div class="tr" style="font-size:13px">${esc(x.tr || '')}</div></td><td class="mut">${u ? esc(u.n) : ''}</td><td style="min-width:110px"><div class="bar"><i style="width:${Math.round(100 * E.strength(x.id))}%"></i></div><small class="mut">${r.due <= E.today() ? 'due now' : (d => d === 1 ? 'back tomorrow' : 'back in ' + d + ' days')(Math.round((new Date(r.due) - new Date(E.today())) / 864e5))}</small></td><td><button class="play sm" data-a="say" data-t="${esc(x.ar)}" aria-label="Play">${L.I('play')}</button></td></tr>`; }).join('')}</tbody></table></div>`
    : `<div class="card"><p class="mut" style="margin:0">${total ? 'Nothing matches.' : 'Nothing yet: the words you meet in lessons collect here.'}</p></div>`}`;
}
let suraSel = 'fatiha', wordSel = null;
function quran() {
  const open = E.unlocked('a2');
  const prayer = `<div class="sec"><h2>The words of the prayer</h2><div class="card scroll"><table><thead><tr><th>When</th><th style="text-align:right">Arabic</th><th>Meaning</th><th></th></tr></thead><tbody>${D.PRAYER.map(x => `<tr><td class="mut">${esc(x.when)}</td><td class="ar">${esc(x.ar)}<div class="tr" style="font-size:14px;direction:ltr;text-align:right">${esc(x.tr)}</div></td><td>${esc(x.en)}</td><td><button class="play sm" data-a="say" data-t="${esc(x.ar)}" aria-label="Play">${I('play')}</button></td></tr>`).join('')}</tbody></table></div></div>`;
  if (!open) return `<h1>Library</h1>${libNav('quran')}<div class="card"><h3>Opens with Branch A</h3><p>The word-by-word reader for al-Fātiḥa and al-Ikhlāṣ opens when you reach Unit A2 (after Unit 5 and A1). You need to read vowelled text first, or the words are just shapes.</p><button class="btn b" data-a="unit" data-u="${E.unlocked('a1') ? 'a1' : 'u5'}">Go to ${E.unlocked('a1') ? 'A1' : 'Unit 5'}</button></div>${prayer}`;
  const s = D.SURAS[suraSel];
  const w0 = wordSel ? s.ayat[wordSel[0]][wordSel[1]] : null;
  return `<h1>Library</h1>${libNav('quran')}
  <div class="row" style="margin-bottom:14px">${Object.entries(D.SURAS).map(([k, v]) => `<button class="btn sm ${k === suraSel ? 'b' : ''}" data-a="sura" data-s="${k}">${esc(v.name)} · ${esc(v.en)}</button>`).join('')}</div>
  <div class="card"><p class="mut">Tap any word for its meaning and root. Check the text against a printed muṣḥaf: this copy was typed for study and has not been checked by a scholar.</p>
  ${s.ayat.map((ay, ai) => `<div class="ayah">${ay.map((wd, wi) => `<button class="w${wordSel && wordSel[0] === ai && wordSel[1] === wi ? ' on' : ''}" data-a="qw" data-ai="${ai}" data-wi="${wi}">${esc(wd[0])}</button>`).join(' ')} <span class="ayn">﴿${(ai + 1).toLocaleString('ar-EG')}﴾</span></div>`).join('')}
  ${w0 ? `<div class="note gold" style="margin-top:12px"><span class="ar" style="font-size:30px">${esc(w0[0])}</span> <span class="tr">${esc(w0[1])}</span> · <b>${esc(w0[2])}</b>${w0[3] ? ` · root <span class="ar" style="font-size:20px">${esc(w0[3])}</span>` : ''}</div>` : ''}
  <div class="row" style="margin-top:12px"><button class="btn sm" data-a="say" data-t="${esc(s.ayat.map(a => a.map(w => w[0]).join(' ')).join('. '))}">${I('play')} Play (device voice, not a recitation)</button></div></div>${prayer}`;
}
let phraseQ = '';
function registerSec() {
  return `<div class="sec" style="margin-top:20px"><h3>From formal to the street</h3><p class="mut" style="margin-top:0">The same thing said at different levels. You’ll read the first line, hear the last, and want to recognise all of them.</p><div class="grid g2">${D.REGISTER.map(r => `<div class="card"><h3 style="margin-top:0">${esc(r.t)}</h3><p class="mut" style="margin-top:-6px">${esc(r.en)}</p>${r.rows.map(([lab, ar, tr]) => `<div class="regrow"><span class="pill">${esc(lab)}</span><div style="flex:1;min-width:0;text-align:right"><span class="ar" style="font-size:22px">${esc(ar)}</span><div class="tr" style="font-size:13px;direction:ltr;text-align:right">${esc(tr)}</div></div><button class="play sm" data-a="say" data-t="${esc(ar)}" aria-label="Play">${I('play')}</button></div>`).join('')}<p style="font-size:14px;margin:10px 0 0">${esc(r.why)}</p></div>`).join('')}</div></div>`;
}
function three(q) {
  const rows = D.THREE.filter(t => !q || t.some(x => String(x).toLowerCase().includes(q)) || (E.norm(q) && t.some(x => E.norm(x).includes(E.norm(q)))));
  if (!rows.length) return '';
  const cell = (ar, tr, tag) => `<td class="ar"><div class="row" style="justify-content:flex-end;gap:6px;flex-wrap:nowrap"><span>${esc(tag === 'fusha' ? E.vow(ar, { tag }) : ar)}</span><button class="play sm" data-a="say" data-t="${esc(ar)}" aria-label="Play">${I('play')}</button></div><div class="tr" style="font-size:13px;direction:ltr;text-align:right">${esc(tr)}</div></td>`;
  return `<div class="sec" style="margin-top:8px"><h3>Say it three ways</h3><p class="mut" style="margin-top:0">The same everyday phrase in Fuṣḥā, Egyptian and Levantine. Where all three match, you only need to learn it once.</p><div class="card scroll"><table class="three"><thead><tr><th>Meaning</th><th style="text-align:right">Fuṣḥā</th><th style="text-align:right">Egyptian</th><th style="text-align:right">Levantine</th></tr></thead><tbody>${rows.map(t => `<tr><td><b>${esc(t[0])}</b></td>${cell(t[1], t[2], 'fusha')}${cell(t[3], t[4], 'egy')}${cell(t[5], t[6], 'lev')}</tr>`).join('')}</tbody></table></div></div>`;
}
function phrases() {
  const sets = [['Everyday Fuṣḥā (Unit 6)', D.VOCAB.u6], ['Egyptian (Branch B)', [].concat(D.VOCAB.egy1, D.VOCAB.egy2, D.VOCAB.egy3, D.VOCAB.egy4, D.VOCAB.egy5)], [D.DIALECT_NAMES.lev + ' (Branch C)', [].concat(D.VOCAB.lev1, D.VOCAB.lev2)], ['Prayer', D.PRAYER]];
  const q = phraseQ.toLowerCase();
  const m = x => !q || x.en.toLowerCase().includes(q) || x.tr.toLowerCase().includes(q) || (E.norm(q) && E.norm(x.ar).includes(E.norm(q)));
  return `<h1>Library</h1>${libNav('phrases')}<input type="search" id="pq" placeholder="Search in English, transliteration or Arabic" value="${esc(phraseQ)}" aria-label="Search phrases" style="max-width:460px;margin-bottom:16px">
  ${vowBar()}<div id="plist">${three(q)}${q ? '' : registerSec()}${sets.map(([t, list]) => { const f = list.filter(m); return f.length ? `<div class="sec" style="margin-top:20px"><h3>${esc(t)}</h3><div class="card scroll"><table class="stack"><thead><tr><th style="text-align:right">Arabic</th><th>Meaning</th><th>Type</th><th></th></tr></thead><tbody>${f.map(x => `<tr><td class="ar">${esc(E.vow(x.ar, x))}<div class="tr" style="font-size:14px;direction:ltr;text-align:right">${esc(x.tr)}</div></td><td>${esc(x.en)}</td><td><span class="tag-${x.tag}">${{ fusha: 'Fuṣḥā', quran: 'Qur’anic', lev: 'Levantine', egy: 'Egyptian' }[x.tag]}</span></td><td><button class="play sm" data-a="say" data-t="${esc(x.ar)}" aria-label="Play">${I('play')}</button></td></tr>`).join('')}</tbody></table></div></div>` : ''; }).join('') || '<p class="mut">Nothing matches.</p>'}</div>`;
}



/* ---------- Grammar reference ---------- */
let gAns = {};
const gcheck = id => { const c = D.GCHECK[id]; if (!c) return ''; const got = gAns[id];
  return `<div class="gchk"><div style="font-size:14px;margin-bottom:6px"><b>Check:</b> <span class="${/[\u0600-\u06FF]/.test(c[0]) ? 'ar' : ''}" style="font-size:${/[\u0600-\u06FF]/.test(c[0]) ? 20 : 14}px">${esc(c[0])}</span></div><div class="chips">${c[1].map((o, i) => `<button class="btn sm${got == null ? '' : i === c[2] ? ' right' : i === got ? ' wrong' : ''}" data-a="gchk" data-g="${id}" data-i="${i}" ${got == null ? '' : 'disabled'}><span class="${/[\u0600-\u06FF]/.test(o) ? 'ar' : ''}" style="font-size:${/[\u0600-\u06FF]/.test(o) ? 20 : 14}px">${esc(o)}</span></button>`).join('')}</div>${got == null ? '' : `<p style="font-size:14px;margin:6px 0 0">${got === c[2] ? '✓ ' : '✗ '}${esc(c[3])}</p>`}</div>`; };
const unitTag = id => { const u = E.unit(id); if (!u) return ''; const ok = E.passed(id); return `<span class="${ok ? 'tag-done' : 'tag-unit'}">${ok ? '✓ ' : ''}Unit ${esc(u.n)}</span>`; };
function grammar() {
  const lv = ['Pre-A1', 'A1', 'A2', 'B1', 'B2'];
  return `<h1>Library</h1>${libNav('grammar')}<p class="lead" style="max-width:66ch">Every grammar point in the course on one page, in the order you meet it. Each one names the unit that drills it; tap an example to hear it.</p>
  ${lv.map(l => { const gs = D.GRAMMAR.filter(g => g.level === l); if (!gs.length) return ''; return `<div class="sec"><h2>${esc(l)}</h2><div class="grid g2">${gs.map(g => `<div class="card gram"><div class="row" style="justify-content:space-between;gap:8px"><h3 style="margin:0">${esc(g.title)}</h3><div class="row" style="gap:4px">${g.units.map(unitTag).join('')}</div></div>
    <p style="margin:8px 0 10px">${esc(g.sum)}</p>${gcheck(g.id)}${g.ex.map(e => `<div class="gex"><button class="play sm" data-a="say" data-t="${esc(e[0].replace(/[←/]/g, ' '))}" aria-label="Play">${I('play')}</button><span class="ar" style="font-size:24px">${esc(E.vow(e[0], { tag: 'fusha' }))}</span><span><span class="tr">${esc(e[1])}</span> · ${esc(e[2])}</span></div>`).join('')}</div>`).join('')}</div></div>`; }).join('')}
  ${E.passed('u18') ? '' : '<p class="mut">B1 and B2 topics are here for reference; their units open as you go.</p>'}`;
}

/* ---------- Verb forms I–X ---------- */
function forms() {
  return `<h1>Library</h1>${libNav('forms')}<p class="lead" style="max-width:66ch">The same root can go through about ten verb patterns, and each pattern shifts the meaning in a predictable way. Learn the shapes on the left and you can guess a verb you have never seen. Form I has no fixed verbal noun: each verb has its own.</p>
  ${E.unlocked('u23') ? '' : `<div class="note gold" style="margin-bottom:14px">Unit ${esc(E.unit('u23').n)} drills these. The table is here so you can start recognising them.</div>`}
  <div class="card scroll"><table class="vforms"><thead><tr><th>Form</th><th style="text-align:right">Pattern<br><small class="mut">past · present · noun · doer</small></th><th>What it adds</th><th style="text-align:right">Example</th></tr></thead><tbody>${D.VFORMS.map(f => `<tr>
    <td><b>${esc(f.n)}</b></td>
    <td style="text-align:right"><span class="ar" style="font-size:21px">${f.p.map(esc).join(' · ')}</span></td>
    <td>${esc(f.m)}</td>
    <td style="text-align:right"><button class="play sm" data-a="say" data-t="${esc(f.ex.filter(x => x[0] !== '(').join('، '))}" aria-label="Play ${esc(f.en)}">${I('play')}</button> <span class="ar" style="font-size:21px">${f.ex.map(esc).join(' · ')}</span><div class="mut" style="font-size:13px">${esc(f.tr)}: ${esc(f.en)}</div></td></tr>`).join('')}</tbody></table></div>
  <div class="sec grid g3"><div class="card"><h3>Spot the form</h3><p>Look at what is added to the three root letters: a doubled middle (II), ā after the first (III), a- in front (IV), ta- (V, VI), in- (VII), a t after the first letter (VIII), ista- (X).</p></div>
  <div class="card"><h3>The present gives it away</h3><p>Forms II, III and IV start the present with <b>yu-</b> (yuʿallimu, yusāʿidu, yursilu). All the others start with <b>ya-</b>.</p></div>
  <div class="card"><h3>The doer starts with mu-</h3><p>From Form II on, put mu- on the present stem to get the person who does it: muʿallim (teacher), mutaʿallim (learner), mustakhdim (user).</p></div></div>
  <div class="sec"><h2>Weak verbs</h2><p class="lead" style="max-width:66ch">When a root contains و, ي or a hamza, or ends in two identical letters, the vowels shift. Five families cover almost every case; each changes in the same places.</p><div class="grid g2">${D.WEAKV.map(v => `<div class="card"><div class="row" style="justify-content:space-between"><h3 style="margin:0">${esc(v.t)}</h3><span class="ar" style="font-size:22px">${esc(v.ar)}</span></div><p class="mut" style="margin:4px 0 8px">Example root <span class="ar" style="font-size:19px">${esc(v.root)}</span>, ${esc(v.en)}</p><p style="font-size:14px;margin:0 0 8px">${esc(v.rule)}</p>${v.f.map(f => `<div class="gex"><button class="play sm" data-a="say" data-t="${esc(f[1])}" aria-label="Play">${I('play')}</button><span class="ar" style="font-size:22px">${esc(f[1])}</span><span><span class="tr">${esc(f[2])}</span> · ${esc(f[0])}</span></div>`).join('')}</div>`).join('')}</div></div>`;
}

/* ---------- Top 10,000 news words ---------- */
let topBand = 0, topQ = '', topNew = false, topShow = 100, knownSet = null, knownAt = -1;
const BANDS = [[1, 100], [101, 500], [501, 1000], [1001, 2000], [2001, 5000], [5001, 10000]];
const freqKnown = () => {
  const n = Object.keys(S().items).length; if (knownSet && knownAt === n) return knownSet;
  knownSet = new Set(); knownAt = n;
  Object.keys(S().items).forEach(id => { const it = E.ITEMS[id]; if (!it || ['letter', 'mark', 'pair'].includes(it.kind) || it.tag === 'egy' || it.tag === 'lev') return; E.norm(it.ar).split(' ').forEach(w => { if (w.length > 1) { knownSet.add(w); knownSet.add(w.replace(/^ال/, '')); } }); });
  return knownSet;
};
const isKnown = (ar, K) => { const k = E.norm(ar); return K.has(k) || K.has(k.replace(/^ال/, '')) || K.has(k.replace(/^و/, '')) || K.has(k.replace(/^وال/, '')); };
E.topCoverage = top => { const F = window.AL_FREQ || []; const K = freqKnown(); let c = 0; for (let i = 0; i < Math.min(top, F.length); i++) if (isKnown(F[i][0], K)) c++; return c; };
function topWords() {
  const F = window.AL_FREQ || []; const K = freqKnown();
  if (!F.length) return `<h1>Library</h1>${libNav('top')}<p class="mut">The word list didn’t load.</p>`;
  const [a, b] = BANDS[topBand]; const q = topQ.trim(), qa = E.norm(q), ql = q.toLowerCase();
  let rows = []; F.forEach((r, i) => { const rank = i + 1; if (q ? !((qa && E.norm(r[0]).includes(qa)) || (!qa && r[1].toLowerCase().includes(ql))) : (rank < a || rank > b)) return; const kn = isKnown(r[0], K); if (topNew && kn) return; rows.push([rank, r, kn]); });
  const total = rows.length; rows = rows.slice(0, topShow);
  const cov = [100, 500, 1000, 2000].map(n => [n, E.topCoverage(n)]);
  return `<h1>Library</h1>${libNav('top')}<p class="lead" style="max-width:66ch">The 10,000 words that appear most often in Arabic news, ranked. It shows how much of real written Arabic your words already cover, and which common words to learn next.</p>
  <div class="grid g4 covgrid">${cov.map(([n, c]) => `<div class="card"><div class="mut">Top ${n.toLocaleString()}</div><b style="font-size:26px">${c}</b> <span class="mut">known</span><div class="bar" style="margin-top:6px"><i style="width:${Math.round(100 * c / n)}%"></i></div></div>`).join('')}</div>
  <div class="row" style="gap:8px;margin:16px 0 10px;flex-wrap:wrap"><input type="search" id="tq" placeholder="Search in Arabic or English" value="${esc(topQ)}" aria-label="Search the word list" style="flex:1;min-width:200px">
    <button class="btn sm ${topNew ? 'b' : ''}" data-a="topnew" aria-pressed="${topNew}">Only words I don’t know</button></div>
  ${q ? '' : `<div class="chips" role="group" aria-label="Rank band" style="margin-bottom:12px">${BANDS.map(([x, y], i) => `<button class="btn sm ${i === topBand ? 'b' : ''}" data-a="topband" data-i="${i}" aria-pressed="${i === topBand}">${x.toLocaleString()}–${y.toLocaleString()}</button>`).join('')}</div>`}
  <div class="card topl">${rows.map(([rank, r, kn]) => `<div class="toprow${kn ? ' kn' : ''}"><span class="rank">${rank}</span><button class="play sm" data-a="say" data-t="${esc(r[0])}" aria-label="Play">${I('play')}</button><span class="ar" style="font-size:24px">${esc(r[0])}</span><span class="gl">${r[1] ? esc(r[1]) : '<span class="mut">meaning not in the dictionary</span>'}</span>${kn ? '<span class="kn-tag">✓ known</span>' : ''}</div>`).join('') || '<p class="mut">No words match.</p>'}</div>
  ${total > topShow ? `<button class="btn" data-a="topmore" style="margin-top:10px">Show more (${(total - topShow).toLocaleString()} left)</button>` : ''}
  <div class="note" style="margin-top:16px"><b>About this list.</b> It counts word forms in news text (2020–2022), so it leans to politics and the economy, and the same word can appear with and without al-. The words are unvowelled, as in newspapers. Meanings were extracted by machine from English Wiktionary and no one has checked them: one can belong to a different word spelled the same way. Ranks: Leipzig Corpora Collection (CC BY 4.0). Meanings: Wiktionary contributors (CC BY-SA 4.0); this list is shared under the same licence. “Known” counts the Standard Arabic words in your lessons, so dialect words aren’t matched.</div>`;
}

/* ---------- Stories: graded reading and listening ---------- */
const TAGN = { fusha: 'Fuṣḥā', egy: 'Egyptian', lev: 'Levantine' };
let storySel = null, sMode = 'read', sTok = null, sEn = {}, sAllEn = false, sReveal = {}, sAns = {}, sDone = null;
const hash = t => { let h = 2166136261; for (const c of t) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } h ^= h >>> 13; h = Math.imul(h, 2654435761); return (h ^ (h >>> 16)) >>> 0; };
const qOrder = (st, qi) => st.qs[qi][1].map((o, i) => i).sort((a, b) => hash(st.id + qi + a) - hash(st.id + qi + b));
const storyRec = id => (S().stories || {})[id] || {};
const newCount = st => new Set([].concat(...E.pieces(st)).filter(p => p.src === 'new').map(p => E.norm(p.text))).size;
function storyNudge() {
  const st = D.STORIES.find(x => E.storyOpen(x) && !storyRec(x.id).read);
  if (!st) return '';
  return `<div class="card nudge"><div><p class="over">New story · ${esc(TAGN[st.tag])}</p><h3 style="margin:2px 0">${esc(st.t)}</h3><span class="ar" style="font-size:24px">${esc(st.ar)}</span></div><div class="row"><button class="btn p" data-a="story" data-s="${st.id}" data-m="read">Read it</button><button class="btn" data-a="story" data-s="${st.id}" data-m="listen">Listen first</button></div></div>`;
}
function stories() {
  if (storySel) return storyReader(D.STORIES.find(x => x.id === storySel));
  const open = D.STORIES.filter(E.storyOpen).length;
  return `<h1>Library</h1>${libNav('stories')}<p class="lead" style="max-width:66ch">Short stories and conversations written with the words you have learned, plus a few new ones. Tap any word to see what it means. Try <b>Listen first</b>: hear it without the text, answer the questions, then read along.</p>
  <p class="mut">${open} of ${D.STORIES.length} open. Each one opens when you pass the unit it builds on.</p>
  <div class="grid g2">${D.STORIES.map(st => { const ok = E.storyOpen(st), u = E.unit(st.req), r = storyRec(st.id); return `<div class="card story-card${ok ? '' : ' locked'}">
    <div class="row" style="justify-content:space-between"><span class="tag-${st.tag}">${esc(TAGN[st.tag])}</span><span class="mut">After Unit ${esc(u ? u.n : st.req)}</span></div>
    <h3 style="margin:10px 0 2px">${esc(st.t)}</h3><div class="ar" style="font-size:26px">${esc(st.ar)}</div>
    <p class="mut" style="margin:6px 0 10px">${st.lines.length} lines · ${newCount(st)} new word${newCount(st) === 1 ? '' : 's'}${newCount(st) > 12 ? ' · <b>challenge</b>' : ''}${r.read ? ` · read ${r.read}%` : ''}${r.listen ? ` · by ear ${r.listen}%` : ''}</p>
    ${ok ? `<div class="row"><button class="btn sm ${r.read ? '' : 'p'}" data-a="story" data-s="${st.id}" data-m="read">${r.read ? 'Read again' : 'Read'}</button><button class="btn sm" data-a="story" data-s="${st.id}" data-m="listen">Listen first</button></div>` : `<p class="mut" style="margin:0">Pass Unit ${esc(u ? u.n : st.req)} to open it.</p>`}</div>`; }).join('')}</div>`;
}
function storyReader(st) {
  const P = E.pieces(st), r = storyRec(st.id), listen = sMode === 'listen';
  const disp = t => st.tag === 'fusha' ? E.vow(t, { tag: 'fusha' }) : t;
  const lines = st.lines.map((l, li) => {
    const hidden = listen && !sReveal[li] && !sDone;
    const text = hidden ? `<span class="mut" style="font-size:15px">Line ${li + 1}: listen, then answer below</span>` : P[li].map((p, pi) => `<button class="tok ${p.src}${sTok && sTok[0] === li && sTok[1] === pi ? ' on' : ''}" data-a="tok" data-l="${li}" data-p="${pi}">${esc(disp(p.text))}</button>`).join(' ');
    return `<div class="sline">${l[0] ? `<div class="spk ar">${esc(l[0])}</div>` : ''}<div class="stext${hidden ? '' : ' ar'}">${text}</div>
      <div class="sctl"><button class="play sm" data-a="say" data-t="${esc(l[1])}" aria-label="Play line ${li + 1}">${I('play')}</button>${hidden ? `<button class="btn sm" data-a="sreveal" data-l="${li}">Show text</button>` : `<button class="btn sm${sEn[li] || sAllEn ? ' b' : ''}" data-a="lineen" data-l="${li}" aria-pressed="${!!(sEn[li] || sAllEn)}">English</button>`}</div>
      ${!hidden && (sEn[li] || sAllEn) ? `<div class="sen">${esc(l[3])}<div class="tr" style="font-size:14px">${esc(l[2])}</div></div>` : ''}</div>`;
  }).join('');
  let gl = '';
  if (sTok) { const p = P[sTok[0]] && P[sTok[0]][sTok[1]]; if (p) {
    const why = { known: p.phrase ? 'A phrase you know' : 'A word you know', form: p.base ? `A form of <span class="ar" style="font-size:20px">${esc(p.base.ar)}</span> (${esc(p.base.en)})` : 'A form of a word you know', phrase: 'From a phrase you know', common: 'A common word', new: 'New word', name: 'A name' }[p.src] || '';
    const canAdd = p.id && E.ITEMS[p.id] && !E.seen(p.id);
    gl = `<div class="glossbar card" role="status"><div style="flex:1;min-width:0"><div class="row" style="gap:10px;align-items:baseline"><span class="ar" style="font-size:30px">${esc(p.text.replace(/[؟،.!:]/g, ''))}</span>${p.tr ? `<span class="tr">${esc(p.tr)}</span>` : ''}</div><b>${esc(p.en || '')}</b><div class="mut" style="font-size:13px">${why}</div></div>
      <div class="row" style="gap:6px"><button class="play sm" data-a="say" data-t="${esc(p.ar || p.text)}" aria-label="Play">${I('play')}</button>${canAdd ? `<button class="btn sm" data-a="learnword" data-id="${esc(p.id)}">Add to review</button>` : ''}<button class="btn sm" data-a="tokx" aria-label="Close">${I('x')}</button></div></div>`;
  } }
  const qs = st.qs.map((q, qi) => `<div class="sq"><p style="margin:0 0 8px"><b>${qi + 1}. ${esc(q[0])}</b></p><div class="chips">${qOrder(st, qi).map(o => { const pick = sAns[qi] === o; const cls = sDone ? (o === 0 ? ' right' : pick ? ' wrong' : '') : pick ? ' b' : ''; return `<button class="btn sm${cls}" data-a="sq" data-q="${qi}" data-o="${o}" ${sDone ? 'disabled' : ''} aria-pressed="${pick}">${esc(q[1][o])}</button>`; }).join('')}</div></div>`).join('');
  const all = st.qs.every((q, qi) => sAns[qi] !== undefined);
  const next = D.STORIES.find(x => x.id !== st.id && E.storyOpen(x) && !storyRec(x.id).read);
  return `<h1>Library</h1>${libNav('stories')}
  <div class="row" style="justify-content:space-between;margin-bottom:12px"><button class="btn sm" data-a="storyback">${I('back') || '←'} All stories</button>
    <div class="row" role="group" aria-label="Mode" style="gap:6px"><button class="btn sm ${!listen ? 'b' : ''}" data-a="smode" data-m="read" aria-pressed="${!listen}">Read</button><button class="btn sm ${listen ? 'b' : ''}" data-a="smode" data-m="listen" aria-pressed="${listen}">Listen first</button></div></div>
  <p class="over" style="margin:0"><span class="tag-${st.tag}">${esc(TAGN[st.tag])}</span></p><h2 style="margin:6px 0 0">${esc(st.t)}</h2><div class="ar" style="font-size:30px;margin-bottom:8px">${esc(st.ar)}</div>
  <p class="mut" style="max-width:64ch">${listen ? 'Play each line and listen. Answer the questions without the text, then show it to check.' : 'Tap any word for its meaning. Words with an orange underline are new; gold ones are forms of words you know.'}</p>
  ${st.tag === 'fusha' && !listen ? vowBar() : ''}
  <div class="row" style="gap:8px;margin-bottom:10px">${!listen ? `<button class="btn sm${sAllEn ? ' b' : ''}" data-a="allen" aria-pressed="${sAllEn}">${sAllEn ? 'Hide' : 'Show'} all English</button>` : `<button class="btn sm" data-a="sreveal" data-l="all">Show all the text</button>`}</div>
  <div class="card story">${lines}</div>${gl}
  <div class="sec"><h2>Check your understanding</h2><div class="card">${qs}
    ${sDone ? `<div class="note gold" style="margin-top:12px"><b>${sDone.c} of ${st.qs.length} right.</b> ${sDone.pts > 0 ? `+${sDone.pts} points. ` : sDone.c < st.qs.length ? 'Read it again and try once more. ' : ''}${listen ? 'Now read it with the text to check what you missed.' : ''}</div>
      <div class="row" style="margin-top:12px">${listen ? `<button class="btn" data-a="smode" data-m="read">Read along</button>` : ''}<button class="btn" data-a="sretry">Try the questions again</button>${next ? `<button class="btn p" data-a="story" data-s="${next.id}" data-m="read">Next story: ${esc(next.t)}</button>` : ''}</div>`
      : `<button class="btn p" data-a="ssubmit" style="margin-top:12px" ${all ? '' : 'disabled'}>Check my answers</button>`}</div></div>
  ${r.read || r.listen ? `<p class="mut">Best so far: read ${r.read || 0}% · by ear ${r.listen || 0}%</p>` : ''}`;
}

/* ---------- Skills dashboard ---------- */
const CANDO = [['u5', 'Read any Arabic word with its vowel marks'], ['u6', 'Greet people and introduce yourself'], ['u11', 'Describe things: big, new, beautiful'], ['u12', 'Say where things are'], ['u13', 'Talk about your family and your studies'], ['u14', 'Count and ask the time'], ['u17', 'Talk about past, present and future'], ['u20', 'Make plans and invite someone'], ['u21', 'Tell a short story about the past'], ['u24', 'Read signs and notices'], ['u25', 'Write a formal email'], ['u27', 'Rescue a conversation when you get lost'], ['b2', 'Take a taxi in Cairo'], ['b3', 'Order breakfast in an Egyptian café'], ['d1', 'Explain where it hurts'], ['read3', 'Read a short story'], ['listen2', 'Follow a short conversation by ear']];
function skillsSec() {
  const s = S(), st = s.stories || {}, sk = s.skills || {};
  const trunk = D.UNITS.filter(u => !u.branch), tp = trunk.filter(u => E.passed(u.id)).length;
  const band = [['u5', 'Pre-A1', 'learning the script'], ['u13', 'A1, early', 'first conversations'], ['u18', 'A1', 'everyday basics'], ['u22', 'A2', 'plans, stories and reasons'], ['u28', 'B1, early', 'work, news and longer texts']].find(b => !E.passed(b[0])) || [null, 'B1', 'every unit passed'];
  const letters = Object.keys(D.LETTERS).filter(c => E.seen('L' + c)).length;
  const words = Object.keys(s.items).map(id => E.ITEMS[id]).filter(x => x && !['letter', 'mark', 'pair'].includes(x.kind));
  const strong = words.filter(x => E.strength(x.id) >= 0.6).length;
  const read = Object.values(st).filter(r => (r.read || 0) >= 75).length, heard = Object.values(st).filter(r => (r.listen || 0) >= 75).length;
  const open = D.STORIES.filter(E.storyOpen).length;
  const tiles = {
    script: [`${letters}<small> / 28 letters</small>`, 'Shapes, joining and vowel marks', '#letters', 'Letters'],
    vocab: [`${words.length}<small> words and phrases</small>`, `${strong} strong in memory · ${E.topCoverage(1000)} of the top 1,000 news words`, 'daily', 'Daily 5'],
    reading: [`${read}<small> / ${open} stories read</small>`, 'Answers about stories you read', '#stories', 'Stories'],
    listening: [`${heard}<small> stories by ear</small>`, `Ear drill ${s.pairStats.n ? Math.round(100 * s.pairStats.ok / s.pairStats.n) + '%' : 'not tried'}`, 'ear', 'Ear drill'],
    speaking: [`${s.speakPasses || 0}<small> phrases said aloud</small>`, 'Recognised by speech scoring', '#talk', 'Talk'],
    writing: [`${(sk.writing || {}).ok || 0}<small> words spelled</small>`, 'Spelling with letter tiles', '#build', 'Word builder'],
  };
  const accs = E.SKILLS.map(([k]) => [k, E.skillAcc(k), (sk[k] || {}).n || 0]);
  const unpractised = ['reading', 'listening', 'speaking', 'writing', 'vocab', 'script'].map(k => accs.find(a => a[0] === k)).filter(a => a[2] < 5 && (a[0] !== 'reading' || open) && (a[0] !== 'script' || !E.passed('u4')));
  const scored = accs.filter(a => a[1] !== null).sort((a, b) => a[1] - b[1]);
  const focus = scored.length && scored[0][1] < 0.75 ? scored[0][0] : unpractised.length ? unpractised[0][0] : null;
  const name = k => E.SKILLS.find(x => x[0] === k)[1];
  const can = CANDO.map(([k, t]) => [k === 'read3' ? read >= 3 : k === 'listen2' ? heard >= 2 : E.passed(k), t]);
  return `<div class="sec"><h2>Your skills</h2>
  <div class="card skillhead"><div><div class="mut">Level</div><b style="font-size:26px">${esc(band[1])}</b> <span class="mut">${esc(band[2])}</span><div class="bar" style="margin-top:8px;max-width:360px"><i style="width:${Math.round(100 * tp / trunk.length)}%"></i></div><small class="mut">${tp} of ${trunk.length} main units passed</small></div>
    ${focus ? `<div class="note gold" style="margin:0;max-width:420px"><b>Focus next: ${esc(name(focus))}.</b> ${scored.length && focus === scored[0][0] && scored[0][1] < 0.75 ? `Your last answers were ${Math.round(100 * scored[0][1])}% right, your lowest skill.` : 'You have barely practised it yet.'} <a href="${tiles[focus][2].startsWith('#') ? tiles[focus][2] : '#review'}"${tiles[focus][2].startsWith('#') ? '' : ` data-a="${tiles[focus][2]}"`}>${esc(tiles[focus][3])} →</a></div>` : ''}</div>
  <div class="grid g3 skills" style="margin-top:14px">${accs.map(([k, a, n]) => { const t = tiles[k]; const go = t[2].startsWith('#') ? `<a class="btn sm" href="${t[2]}">${esc(t[3])}</a>` : `<button class="btn sm" data-a="${t[2]}" ${t[2] === 'ear' && !E.unlocked('u3') ? 'disabled' : ''}>${esc(t[3])}</button>`;
    return `<div class="card skill${focus === k ? ' focus' : ''}"><div class="row" style="justify-content:space-between"><b>${esc(name(k))}</b>${go}</div><div class="big">${t[0]}</div><div class="mut" style="font-size:13px">${esc(t[1])}</div>
    ${a === null ? `<div class="mut" style="font-size:13px;margin-top:8px">${n ? 'A few more answers to score it' : 'Not practised yet'}</div>` : `<div class="row" style="margin-top:8px;gap:8px"><div class="bar" style="flex:1"><i style="width:${Math.round(100 * a)}%;background:${a >= 0.8 ? 'var(--sage-d,var(--lapis))' : a >= 0.6 ? 'var(--gold)' : 'var(--orange)'}"></i></div><small>${Math.round(100 * a)}%</small></div><div class="mut" style="font-size:12px">last ${Math.min(40, n)} answers · ${n} in all</div>`}</div>`; }).join('')}</div>
  <div class="card" style="margin-top:14px"><h3 style="margin-top:0">What you can do</h3><ul class="cando">${can.map(([ok, t]) => `<li class="${ok ? 'ok' : ''}"><span aria-hidden="true">${ok ? '✓' : '○'}</span> ${esc(t)}${ok ? '' : ' <span class="mut">(not yet)</span>'}</li>`).join('')}</ul></div></div>`;
}

/* ---------- Talk ---------- */
const SCEN = [
  { id: 'meet', g: 'day', t: 'Meeting someone', p: 'You meet the learner at a mosque open day. Greet them, ask their name and where they are from.' },
  { id: 'cafe', g: 'day', t: 'At a café', p: 'You run a café in Amman. The learner orders. Keep it to greetings, ordering coffee or tea, and the price.' },
  { id: 'lost', g: 'day', t: 'Asking the way', p: 'The learner is lost and asks you where the mosque, the station or the hotel is.' },
  { id: 'tutor', g: 'day', t: 'Tutor warm-up', p: 'You are an Arabic tutor starting a lesson. Ask simple questions about their day and what they studied.' },
  { id: 'taxi', g: 'day', t: 'Taking a taxi', p: 'You are a taxi driver. The learner gets in and tells you where to go. Talk about the route, traffic and the fare, and haggle a little.' },
  { id: 'restaurant', g: 'day', t: 'At a restaurant', p: 'You are a waiter. Welcome the learner, offer a table, take their order (a main dish, a drink, maybe dessert), check if they have any allergies, and bring the bill at the end.' },
  { id: 'market', g: 'day', t: 'Haggling at the market', p: 'You sell fruit and vegetables at a busy market. The learner asks for prices by the kilo and tries to bargain. Start high, come down a little, and be friendly about it.' },
  { id: 'clothes', g: 'day', t: 'Buying clothes', p: 'You work in a clothes shop. The learner is looking for a shirt or jacket. Ask the size and colour, offer to let them try it on, and tell them the price and any discount.' },
  { id: 'sim', g: 'day', t: 'Getting a SIM card', p: 'You work in a phone shop. The learner just arrived in the country and wants a SIM card with internet. Ask for their passport, explain two packages (data and price per month), and help set it up.' },
  { id: 'hotel', g: 'day', t: 'Checking into a hotel', p: 'You are the hotel receptionist. The learner has a booking. Ask their name and passport, how many nights, give the room number and floor, and say when breakfast is and the Wi-Fi password.' },
  { id: 'ticket', g: 'day', t: 'Buying a bus or train ticket', p: 'You sell tickets at a station. The learner wants to travel to another city. Ask one-way or return, the day and time, give the price and the platform, and say how long the journey takes.' },
  { id: 'neighbour', g: 'day', t: 'Small talk with a neighbour', p: 'You are the learner’s friendly neighbour, meeting them on the stairs. Chat about the weather, work or study, family, and invite them for tea some time.' },
  { id: 'dinner', g: 'day', t: 'Dinner at a friend’s family home', p: 'You are the host, and the learner is a guest at your family dinner. Welcome them warmly, offer food and insist they eat more (as hosts do), ask about their family and country, and respond to their compliments on the food.' },
  { id: 'plans', g: 'day', t: 'Making weekend plans', p: 'You are the learner’s friend. Text-style chat: suggest doing something at the weekend (cinema, football, a walk, food), agree a day, time and place, and change the plan once to make them adapt.' },
  { id: 'barber', g: 'day', t: 'At the barber or hairdresser', p: 'You are a barber. Ask the learner how they want their hair (shorter, just a trim, the sides), chat a little while you work, and tell them the price.' },
  { id: 'clinic', g: 'health', t: 'At the clinic', p: 'You are a physiotherapist and the learner is your patient. Ask where it hurts, since when, and what makes it worse, then give one simple exercise.' },
  { id: 'flat', g: 'story', t: 'Moving into a flat (4 scenes)', p: 'Play a short story in four scenes, two or three exchanges each, and say in English when you move to the next: 1) the landlord shows the flat and you agree the rent, 2) a neighbour helps set up the internet, 3) a shopkeeper sells a desk and a bookshelf, 4) the neighbour comes for coffee.' },
  { id: 'seminar', g: 'uni', t: 'A week at university (4 scenes)', p: 'Play four scenes, two or three exchanges each, and say in English when you move on: 1) registering for a seminar with the coordinator, 2) the tutor asks the learner’s opinion, 3) a room change for tomorrow’s workshop, 4) a short thank-you at the end of the week.' },
  { id: 'coast', g: 'story', t: 'A weekend on the coast (4 scenes)', p: 'Play four scenes, two or three exchanges each, and say in English when you move on: 1) buying train tickets, 2) checking into a hotel by the sea, 3) ordering grilled fish at a harbour restaurant, 4) saying goodbye to the hotel owner.' },
  { id: 'gp', g: 'health', t: 'Booking a doctor’s appointment', p: 'You are the receptionist at a doctor’s surgery and the learner phones to book. Ask their name, what the problem is, and offer two days and times. Confirm the booking at the end.' },
  { id: 'pharmacy', g: 'health', t: 'At the pharmacy', p: 'You are a pharmacist. The learner describes a symptom (a cold, a headache or a cough). Ask how long they have had it and whether they have allergies, then recommend something and explain the dose, such as twice a day after food.' },
  { id: 'er', g: 'health', t: 'Emergency department', p: 'You are a calm triage nurse in a hospital emergency department. The learner has hurt their ankle playing football. Ask what happened, when, where it hurts, the pain from 1 to 10, allergies and any medicines. This is a role-play for practice only.' },
  { id: 'physio', g: 'health', t: 'You are the physio', p: 'Swap roles: the learner is the physiotherapist and you are a patient with lower back pain after lifting a box. Answer their questions simply, and ask them to explain one exercise and how many times to do it. If they get stuck, offer the words they need.' },
  { id: 'hvisit', g: 'health', t: 'Visiting a friend in hospital', p: 'You are in hospital after a small operation and the learner visits. Talk about how you feel, the food, the nurses and when you can go home. Thank them for coming.' },
  { id: 'lecture', g: 'uni', t: 'A question after the lecture', p: 'You are a lecturer who has just finished a lecture on the human body. The learner comes up with a question. Answer simply, repeat the key word, and suggest one book or page to read.' },
  { id: 'office', g: 'uni', t: 'Office hours', p: 'You are a professor in office hours. The learner wants to talk about an assignment and may ask for a few more days. Ask about their progress and what is difficult, and agree a new deadline.' },
  { id: 'group', g: 'uni', t: 'Planning a group project', p: 'You are a classmate. Together with the learner, plan a group presentation: choose the topic, split the parts between you, and agree when and where to meet.' },
  { id: 'unilib', g: 'uni', t: 'At the university library', p: 'You work at the university library desk. The learner wants to borrow a book, renew another, or find a quiet room to study. Ask for their student card and give the return date.' },
  { id: 'exam', g: 'uni', t: 'Asking about the exam', p: 'You are a fellow student who already asked the department. The learner asks when and where the exam is, how long it lasts, and what it covers. Give clear days, times and a room number.' },
  { id: 'free', g: 'free', t: 'Free chat', p: 'Chat about anything simple the learner brings up.' },
];
const SCEN_GROUPS = [['day', 'Everyday'], ['health', 'Healthcare'], ['uni', 'University'], ['story', 'Longer stories (4 scenes)'], ['free', 'Open']];
let chat = { scen: null, msgs: [], busy: false }, variety = 'egy';
const VARIETY = { fusha: 'Fuṣḥā', egy: 'Egyptian', lev: 'Levantine' };
function talk() {
  const ai = E.canAI();
  const prep = E.knownWords().filter(x => x.speak || x.kind === 'word').slice(-24);
  return `<h1>Talk</h1><p class="lead" style="max-width:64ch">Speaking from day one is the habit that makes the biggest difference. Here Claude plays a partner who uses only the Arabic you have unlocked, corrects you gently and gives you the next thing to say.</p>
  ${ai ? `<div class="card"><h3>Which Arabic?</h3><div class="scen" style="margin-bottom:14px">${Object.entries(VARIETY).map(([k, l]) => `<button class="btn sm ${variety === k ? 'b' : ''}" data-a="variety" data-v="${k}">${l}</button>`).join('')}</div><h3>Pick a scene</h3>${SCEN_GROUPS.map(([g, label]) => `<div class="mut scen-g">${label}</div><div class="scen">${SCEN.filter(s => s.g === g).map(s => `<button class="btn sm ${chat.scen === s.id ? 'b' : ''}" data-a="scen" data-s="${s.id}">${esc(s.t)}</button>`).join('')}</div>`).join('')}
    ${chat.scen ? `<div class="chat" id="chat">${chat.msgs.map(msgHtml).join('')}${chat.busy ? '<div class="msg"><span class="mut">Typing…</span></div>' : ''}</div>
    <form id="talkf" class="row" autocomplete="off"><input type="text" id="talkin" lang="ar" dir="auto" placeholder="Reply in Arabic, transliteration or English" aria-label="Your reply" style="flex:1;min-width:200px">${E.canDictate() ? `<button type="button" class="btn" data-a="talkmic" id="talkmic" aria-label="Speak your reply">${I('mic')}</button>` : ''}<button class="btn p" ${chat.busy ? 'disabled' : ''}>Send</button></form>` : '<p class="mut" style="margin-top:10px">Choose a scene to start. Claude opens the conversation.</p>'}</div>`
    : `<div class="card"><h3>Conversation needs Claude</h3><p>The partner works when this page is open on claude.ai or in the Claude app and you allow it to ask Claude. ${E.S().settings.ai === false ? 'You turned it off in Me → Settings.' : 'It isn’t available in this view.'}</p></div>`}
  <div class="sec"><h2>Before your tutor call</h2><div class="card"><p>Bring these to your next lesson so the hour goes on speaking, not the alphabet. Ask the tutor to use them with you, and to tell you whether they teach Fuṣḥā or a dialect.</p>
  ${prep.length ? `<div class="chips">${prep.map(x => `<span class="pill"><span class="ar" style="font-size:19px">${esc(x.ar)}</span> ${esc(x.en)}</span>`).join('')}</div><button class="btn sm" data-a="copyprep">Copy as a list</button>` : '<p class="mut">Learn a few phrases first: Unit 6 has thirty.</p>'}</div></div>`;
}
const msgHtml = m => m.me ? `<div class="msg me">${esc(m.text)}</div>` : `<div class="msg"><span class="ar">${esc(m.ar || '')}</span>${m.tr ? `<div class="tr">${esc(m.tr)}</div>` : ''}${m.en ? `<div>${esc(m.en)}</div>` : ''}${m.ar ? `<button class="btn sm" data-a="say" data-t="${esc(m.ar)}" style="margin-top:6px">${I('play')} Play</button>` : ''}${m.fix ? `<div class="fix"><b>Tip:</b> ${esc(m.fix)}</div>` : ''}${m.next ? `<div class="fix">You could say: <span class="ar" style="font-size:20px">${esc(m.next.ar || '')}</span> <span class="tr">${esc(m.next.tr || '')}</span> · ${esc(m.next.en || '')}</div>` : ''}</div>`;
async function talkTurn(userText) {
  const sc = SCEN.find(s => s.id === chat.scen);
  if (userText) chat.msgs.push({ me: true, text: userText });
  chat.busy = true; AL.render();
  const sys = `You are a friendly Arabic conversation partner for a beginner${S().settings.nameTr ? ' called ' + S().settings.nameTr.replace(/[^\p{L} '-]/gu, '') : ''}. Speak ${variety === 'egy' ? 'Egyptian Colloquial Arabic (Cairo), as people really talk, written in Arabic script with vowel marks where they help; use g for ج and a glottal stop for ق in the transliteration' : variety === 'lev' ? 'Levantine Colloquial Arabic (Damascus/Amman), written in Arabic script with vowel marks where they help' : 'Modern Standard Arabic (Fuṣḥā), fully vowelled'}. Scene: ${sc.p.replace('Amman', variety === 'egy' ? 'Cairo' : 'Amman')}
The learner's level: ${E.levelSummary()}
Rules: reply with ONE short line (at most 10 words) of simple, fully vowelled Arabic that mostly uses words the learner knows, plus at most one new word. If the learner wrote something with a mistake, or wrote English or transliteration, give a one-sentence correction showing the Arabic they should have said. Always suggest one short thing they could say next.
Answer ONLY with JSON: {"ar": "...", "tr": "...", "en": "...", "fix": "... or empty", "next": {"ar": "...", "tr": "...", "en": "..."}}`;
  const convo = chat.msgs.map(m => m.me ? `Learner: ${m.text}` : `You: ${m.ar}`).join('\n') || '(Start the conversation.)';
  try {
    const r = await E.ask(`${sys}\n\nConversation so far:\n${convo}`, { modelTier: 'default' });
    const j = JSON.parse((r.text.match(/\{[\s\S]*\}/) || ['{}'])[0]);
    chat.msgs.push({ ar: j.ar, tr: j.tr, en: j.en, fix: j.fix, next: j.next });
    if (userText) E.award(3, 'Spoke with your partner');
    E.save();
    setTimeout(() => { if (j.ar) E.say(j.ar); }, 100);
  } catch (e) { chat.msgs.push({ en: e && e.code === 'rate_limited' ? 'Claude is busy. Wait a moment and send again.' : 'Couldn’t reach Claude. Try again.' }); }
  chat.busy = false; AL.render();
  const c = $('#chat'); if (c) c.lastElementChild && c.lastElementChild.scrollIntoView({ block: 'nearest' });
  const inp = $('#talkin'); if (inp) inp.focus();
}

/* ---------- Me ---------- */
function me() {
  const s = S(); const r = E.rank(); const learned = Object.keys(s.items).length;
  const passed = D.UNITS.filter(u => E.passed(u.id)).length;
  const st = s.settings;
  const sel = (id, v, opts) => `<select id="${id}" data-set="${id}">${opts.map(([k, l]) => `<option value="${k}"${String(v) === String(k) ? ' selected' : ''}>${esc(l)}</option>`).join('')}</select>`;
  return `<h1>Me</h1>
  <div class="grid g4"><div class="card"><div class="mut">Rank</div><b style="font-size:24px"><span class="ar">${esc(r.ar)}</span> ${esc(r.en)}</b></div><div class="card"><div class="mut">Points</div><b style="font-size:28px">${s.points.toLocaleString()}</b><div class="mut">+${(s.earned || 0).toLocaleString()} earned · −${(s.lost || 0).toLocaleString()} lost</div></div>
  <div class="card"><div class="mut">Streak</div><b style="font-size:28px">${E.streak()} day${E.streak() === 1 ? '' : 's'}</b><div class="mut">${s.freezes || 0} rest day${s.freezes === 1 ? '' : 's'} saved (earn one each 7 days)</div></div><div class="card"><div class="mut">Learned</div><b style="font-size:28px">${learned}</b><div class="mut">${passed} of ${D.UNITS.length} units passed · ${s.speakPasses || 0} spoken</div></div></div>
  ${skillsSec()}
  <div class="sec"><h2>Last 21 days</h2><div class="card"><div class="hist" id="hist"></div><p class="mut" style="margin:8px 0 0">Points per day. Daily goal: ${st.goal}.</p></div></div>
  <div class="sec"><h2>Badges</h2><div class="badges">${E.BADGES.map(b => `<div class="badge${s.badges[b.id] ? ' got' : ''}"><div class="bi">${s.badges[b.id] ? '✓' : 'ع'}</div><b>${esc(b.t)}</b><small>${esc(b.d)}</small></div>`).join('')}</div></div>
  <div class="sec"><h2>Settings</h2><div class="card grid g2">
    <label>Your name in Arabic letters <input type="text" data-set="nameAr" value="${esc(st.nameAr || '')}" placeholder="e.g. مُحَمَّد" dir="rtl" lang="ar"><span class="mut">Used in “my name is …” and by the conversation partner. Ask your tutor how to spell it.</span></label>
    <label>Your name in English letters <input type="text" data-set="nameTr" value="${esc(st.nameTr || '')}" placeholder="e.g. Muhammad"></label>
    <label>Vowel marks ${sel('vowels', st.vowels || 'auto', [['auto', 'Full, then light from Unit 13 (recommended)'], ['full', 'Always full'], ['light', 'Light: only the marks a reader needs'], ['none', 'None, like real-world text']])}<span class="mut">Qur’anic text always keeps every mark.</span></label>
    <label>Transliteration ${sel('translit', st.translit, [['auto', 'Fade out after Unit 4 (recommended)'], ['always', 'Always show'], ['never', 'Never show']])}</label>
    <label>Voice ${sel('voice', st.voice, [['auto', 'Device Arabic voice, else Claude'], ['device', 'Device voice only'], ['claude', 'Claude voice']])}<span class="mut">Using: ${esc(E.audio.name())}</span></label>
    <label>Speaking speed ${sel('rate', st.rate, [[0.7, 'Slow'], [0.85, 'Steady'], [1, 'Natural']])}</label>
    <label>Daily goal ${sel('goal', st.goal, [[30, '30 points: casual'], [60, '60 points: regular'], [120, '120 points: serious'], [200, '200 points: intense']])}</label>
    <label>Claude features ${sel('ai', st.ai === false ? 'off' : 'on', [['on', 'On: explanations and conversation'], ['off', 'Off']])}</label>
  </div></div>
  <div class="sec"><h2>Your progress on other devices</h2><div class="card">${E.sync.mode === 'folder' ? `<p><b>Syncing through your sync folder.</b> Your other Macs pick it up when they open Arabic lab, as long as they use the same folder (Sync → Choose Sync Folder…).${E.sync.err ? ' ' + esc(E.sync.err) : ''}</p>` : E.sync.mode === 'account' ? `<p><b>Saved to your Claude account.</b> Open this page anywhere you’re signed in and your progress is there.${E.sync.err ? ' ' + esc(E.sync.err) : ''}</p>` : `<p>Saved on this device. To move it, copy your progress here and paste it on the other device.${window.claude && window.claude.native ? ' In the Mac app you can also sync automatically: Sync → Choose Sync Folder… and pick a folder in iCloud Drive.' : ''}</p>`}
    <div class="row"><button class="btn sm" data-a="copyprog">Copy my progress</button><button class="btn sm" data-a="pasteprog">Paste progress from another device</button></div>
    <textarea id="progin" hidden placeholder="Paste the copied progress here, then press Merge" aria-label="Progress to merge"></textarea><button class="btn sm b" data-a="mergeprog" id="mergebtn" hidden style="margin-top:8px">Merge</button></div></div>
  <div class="sec"><h2>Is it sticking?</h2><div class="grid g2">
    <div class="card"><h3>Retention checks</h3>${(s.retention || []).length ? `<div class="chips" style="margin-bottom:10px">${s.retention.slice(-8).map(x => `<span class="pill${x.pct >= 80 ? ' s' : ''}">${new Date(x.at).toLocaleDateString(undefined, { day: 'numeric', month: 'short' })}: ${x.pct}%</span>`).join('')}</div>` : '<p class="mut">No check yet. The first one appears on the Path a week after you pass two units.</p>'}
      ${D.UNITS.filter(u => (s.units[u.id] || {}).refresh).length ? `<p><b>Needs a refresh:</b> ${D.UNITS.filter(u => (s.units[u.id] || {}).refresh).map(u => esc(u.title)).join(', ')}. Pass that checkpoint again to clear it.</p>` : ''}
      <p class="mut" style="margin:0">Placed units from the level test are checked too, so a lucky placement shows up here.</p>${E.retainPool().length >= 2 ? '<button class="btn sm" data-a="retain" style="margin-top:12px">Take a check now</button>' : ''}</div>
    <div class="card"><h3>Honesty</h3><ul class="plain" style="margin:0;padding-left:18px;line-height:1.7">
      <li>Answers too fast to have read the question: <b>${s.fast || 0}</b> (no points)</li>
      <li>Speaking marked “I said it right” by you: <b>${s.selfSpeak || 0}</b>${s.selfSpeak ? ' (on trust: checkpoints give these no points)' : ''}</li>
      <li>Checkpoints failed then locked: <b>${Object.values(s.units).filter(x => x.failAt).length}</b> currently waiting for practice</li>
      <li>Checkpoints passed: <b>${D.UNITS.filter(u => (s.units[u.id] || {}).passed && !(s.units[u.id] || {}).placed).length}</b> by test, <b>${D.UNITS.filter(u => (s.units[u.id] || {}).placed).length}</b> by placement</li></ul></div></div></div>
  <div class="sec"><h2>Points history</h2><div class="card scroll" style="max-height:340px;overflow-y:auto">${(s.log || []).length ? `<table class="plog"><tbody>${s.log.slice(-60).reverse().map(([t, n, why]) => `<tr><td class="mut">${new Date(t).toLocaleString(undefined, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}</td><td>${esc(why || '')}</td><td style="text-align:right;font-weight:700;color:${n >= 0 ? 'var(--ok)' : 'var(--bad)'}">${n >= 0 ? '+' : ''}${n}</td></tr>`).join('')}</tbody></table>` : '<p class="mut">Nothing yet.</p>'}</div></div>
  <div class="sec"><h2>Your level</h2><div class="card row" style="justify-content:space-between;gap:16px;flex-wrap:wrap"><p style="margin:0;max-width:56ch">${S().placement ? `Last level test: ${new Date(S().placement.at).toLocaleDateString()}, ${esc(S().placement.score)} right.` : 'You haven’t taken the level test.'} Retaking it can skip units you already know; it never takes progress away.</p><button class="btn p" data-a="place">Take the level test</button></div></div>
  <div class="sec"><h2>About this course</h2><div class="card"><p>Built from a review of Duolingo, Busuu, Pimsleur, Rosetta Stone, Memrise, Kaleela, Qur’an-word apps and dialect apps. <a href="${RESEARCH}" target="_blank" rel="noopener">Read the research</a>.</p><p class="mut">Audio comes from your device’s Arabic voice or Claude’s, not a native recording. Qur’anic text was typed for study: check it against a printed muṣḥaf.</p><button class="btn sm" data-a="place">${S().placement ? 'Retake the placement test' : 'Take the placement test'}</button> <button class="btn sm" data-a="reset">Start again from zero</button>${S().placement ? `<p class="mut" style="margin-top:8px">Last placement: ${S().placement.level ? esc((D.PLACEMENT.find(x => x.id === S().placement.level) || {}).label || '') : 'start from zero'} (${esc(S().placement.score)} right).</p>` : ''}</div></div>`;
}
function drawHist() {
  const h = $('#hist'); if (!h) return; const days = []; for (let i = 20; i >= 0; i--) days.push(E.addDays(E.today(), -i));
  const mx = Math.max(S().settings.goal, ...days.map(d => S().days[d] || 0));
  h.innerHTML = days.map(d => { const v = S().days[d] || 0; return `<i class="${v ? '' : 'z'}" style="height:${Math.max(2, Math.round(100 * v / mx))}%" title="${d}: ${v}"></i>`; }).join('');
}

/* ---------- events ---------- */
document.addEventListener('click', async e => {
  if (await L.onClick(e)) return;
  const b = e.target.closest('[data-a]'); if (!b) return;
  const a = b.dataset.a;
  if (a === 'say') { E.initTTS(); const ok = await E.say(b.dataset.t); if (!ok) AL.toast('No Arabic voice found. Try another voice in Me → Settings.'); }
  else if (a === 'unit') unitSheet(b.dataset.u);
  else if (a === 'go') { const k = b.dataset.k, u = b.dataset.u; if (k === 'check' && E.checkWait(u)) { AL.toast(`Practise this unit first, or wait ${Math.ceil(E.checkWait(u) / 60000)} min.`); return; } L.start(k === 'check' ? L.checkpoint(u) : k === 'practice' ? L.practice(u) : L.lesson(u)); }
  else if (a === 'place') L.start(L.placement());
  else if (a === 'learnword') { E.learn(b.dataset.id); E.save(); AL.toast('Added: it comes back in your next review.'); AL.render(); }
  else if (a === 'revtab') { revTab = b.dataset.t; AL.render(); }
  else if (a === 'revshow') { revShow = b.dataset.k; AL.render(); }
  else if (a === 'revpdf') revDownload('pdf');
  else if (a === 'revsave') revDownload('xlsx');
  else if (a === 'revload') revPick();
  else if (a === 'revupdate') revUpdate();
  else if (a === 'revpick') {
    const ref = b.dataset.ref, v = b.getAttribute('aria-pressed') === 'true' ? '' : b.dataset.v;
    E.reviewSet(ref, { v }); E.save();
    b.parentElement.querySelectorAll('button').forEach(x => { const on = x.dataset.v === v; x.classList.toggle('b', on); x.setAttribute('aria-pressed', on); });
    const t = window.AL_REVIEW.tabs.find(x => x.id === revTab); $(`[data-revn="${t.id}"]`).textContent = revCount(t);
  }
  else if (a === 'wf') { wordF = b.dataset.f; AL.render(); }
  else if (a === 'zero') { S().skipPlace = true; E.save(); AL.render(); }
  else if (a === 'daily') L.start(L.review(5));
  else if (a === 'fullrev') L.start(L.review(15));
  else if (a === 'ear') L.start(L.pairs());
  else if (a === 'retain') { const s = L.retention(); if (s.steps.length >= 5) L.start(s); else AL.toast('Pass a few units first: the check uses units passed a week or more ago.'); }
  else if (a === 'dict') { const s = L.dictation(); if (s.steps.length) L.start(s); else AL.toast('Learn a few words first, then come back.'); }
  else if (a === 'speaking') { const s = L.speaking(); if (s.steps.length) L.start(s); else AL.toast('Learn a few phrases in Unit 6 first, then come back.'); }
  else if (a === 'letter') { curLetter = b.dataset.c; AL.render(); E.say(curLetter); }
  else if (a === 'vow') { S().settings.vowels = b.dataset.v; E.save(); AL.render(); }
  else if (a === 'broot') { bRoot = b.dataset.r; AL.render(); }
  else if (a === 'bpat') { bPat = b.dataset.p; AL.render(); }
  else if (a === 'verb') { verbSel = +b.dataset.i; AL.render(); }
  else if (a === 'bk') { if (bw.length < 14) bw.push({ c: b.dataset.c, m: '' }); AL.render(); }
  else if (a === 'bm') { const x = bw[bw.length - 1]; if (x) { const m = b.dataset.m; if (!m) x.m = ''; else if (m === '\u0651') x.m = x.m.includes(m) ? x.m.replace(m, '') : m + x.m; else x.m = (x.m.includes('\u0651') ? '\u0651' : '') + m; } AL.render(); }
  else if (a === 'bdel') { bw.pop(); AL.render(); }
  else if (a === 'bclr') { bw = []; AL.render(); }
  else if (a === 'bload') { bw = []; for (const ch of b.dataset.t) { if (/[\u064B-\u0652]/.test(ch) && bw.length) bw[bw.length - 1].m += ch; else if (ch.trim()) bw.push({ c: ch, m: '' }); } AL.render(); E.say(b.dataset.t); }
  else if (a === 'story') { storySel = b.dataset.s; sMode = b.dataset.m || 'read'; sTok = null; sEn = {}; sAllEn = false; sReveal = {}; sAns = {}; sDone = null; if (location.hash !== '#stories') location.hash = 'stories'; else AL.render(); window.scrollTo(0, 0); }
  else if (a === 'storyback') { storySel = null; AL.render(); window.scrollTo(0, 0); }
  else if (a === 'smode') { sMode = b.dataset.m; sTok = null; AL.render(); }
  else if (a === 'tok') { sTok = [+b.dataset.l, +b.dataset.p]; AL.render(); const st = D.STORIES.find(x => x.id === storySel); const p = E.pieces(st)[sTok[0]][sTok[1]]; E.say(p.ar && p.src !== 'new' ? p.ar : p.text.replace(/[؟،.!:]/g, '')); }
  else if (a === 'tokx') { sTok = null; AL.render(); }
  else if (a === 'lineen') { const l = +b.dataset.l; sEn[l] = !sEn[l]; AL.render(); }
  else if (a === 'allen') { sAllEn = !sAllEn; sEn = {}; AL.render(); }
  else if (a === 'sreveal') { if (b.dataset.l === 'all') D.STORIES.find(x => x.id === storySel).lines.forEach((l, i) => { sReveal[i] = true; }); else sReveal[+b.dataset.l] = true; AL.render(); }
  else if (a === 'sq') { sAns[+b.dataset.q] = +b.dataset.o; AL.render(); }
  else if (a === 'sretry') { sAns = {}; sDone = null; AL.render(); }
  else if (a === 'ssubmit') {
    const st = D.STORIES.find(x => x.id === storySel); const skill = sMode === 'listen' ? 'listening' : 'reading';
    let c = 0; st.qs.forEach((q, qi) => { const ok = sAns[qi] === 0; if (ok) c++; E.skill(skill, ok); });
    const pct = Math.round(100 * c / st.qs.length); const prev = E.storyDone(st.id, sMode, pct);
    const per = sMode === 'listen' ? 6 : 4; const pts = pct > prev ? Math.round((pct - prev) / 100 * st.qs.length * per) : 0;
    if (pts) E.award(pts, (sMode === 'listen' ? 'Listened: ' : 'Read: ') + st.t);
    sDone = { c, pts }; E.checkBadges && E.checkBadges(); E.save(); AL.render();
  }
  else if (a === 'topband') { topBand = +b.dataset.i; topShow = 100; AL.render(); }
  else if (a === 'topnew') { topNew = !topNew; topShow = 100; AL.render(); }
  else if (a === 'topmore') { topShow += 200; AL.render(); }
  else if (a === 'all13') { all13 = !all13; AL.render(); }
  else if (a === 'gchk') { const id = b.dataset.g, i = +b.dataset.i; if (gAns[id] == null) { gAns[id] = i; E.skill('reading', i === D.GCHECK[id][2]); E.save(); } AL.render(); }
  else if (a === 'clearpad') { const c = $('#pad'); c && c._clear && c._clear(); }
  else if (a === 'sura') { suraSel = b.dataset.s; wordSel = null; AL.render(); }
  else if (a === 'qw') { wordSel = [+b.dataset.ai, +b.dataset.wi]; AL.render(); const w = D.SURAS[suraSel].ayat[wordSel[0]][wordSel[1]]; E.say(w[0]); }
  else if (a === 'variety') { variety = b.dataset.v; chat = { scen: null, msgs: [], busy: false }; AL.render(); }
  else if (a === 'scen') { E.initTTS(); chat = { scen: b.dataset.s, msgs: [], busy: false }; talkTurn(null); }
  else if (a === 'talkmic') {
    const inp = $('#talkin'); b.classList.add('b');
    try { const t = await E.listen(x => { inp.value = x; }); inp.value = t; } catch (err) { AL.toast('Speech recognition isn’t available. Type instead.'); }
    b.classList.remove('b');
  }
  else if (a === 'copyprep') { const t = E.knownWords().slice(-24).map(x => `${E.bare(x.ar)} (${x.tr}): ${x.en}`).join('\n'); try { await navigator.clipboard.writeText(t); AL.toast('Copied. Paste it into your chat with the tutor.'); } catch (err) { AL.toast('Couldn’t copy here.'); } }
  else if (a === 'copyprog') { try { await navigator.clipboard.writeText(JSON.stringify(E.snapshot())); AL.toast('Copied. Paste it into Me on the other device.'); } catch (err) { AL.toast('Couldn’t copy here.'); } }
  else if (a === 'pasteprog') { $('#progin').hidden = false; $('#mergebtn').hidden = false; $('#progin').focus(); }
  else if (a === 'mergeprog') { try { const n = E.merge(JSON.parse($('#progin').value)); E.save(); AL.toast(n ? 'Merged.' : 'Nothing new in that progress.'); AL.render(); } catch (err) { AL.toast('That isn’t Arabic lab progress.'); } }
  else if (a === 'reset') AL.modal('Start again from zero?', '<p>This clears every word learned, your points, streak and badges on this device and your account. It can’t be undone.</p>', [{ l: 'Cancel' }, { l: 'Erase my progress', c: 'b', fn: () => { E.reset(); AL.render(); AL.toast('Progress cleared.'); } }]);
});
document.addEventListener('change', e => {
  if (e.target.id === 'revfile') { const f = e.target.files[0]; e.target.value = ''; if (f) revLoad(f); return; }
  if (e.target.dataset && (e.target.dataset.rev || e.target.dataset.revwho)) return revNow();
  const k = e.target.dataset && e.target.dataset.set; if (!k) return;
  let v = e.target.value; if (k === 'rate' || k === 'goal') v = Number(v); if (k === 'ai') v = v === 'on';
  S().settings[k] = v;
  if (k === 'ai' && v) E.initAI();
  if (k === 'nameAr' || k === 'nameTr') { v = String(v).slice(0, 40); S().settings[k] = v; E.personalize(); }
  E.save(); AL.render(); AL.toast('Saved.');
});
document.addEventListener('input', e => {
  if (e.target.dataset.rev) { E.reviewSet(e.target.dataset.rev, { n: e.target.value }); return revLater(); }
  if (e.target.dataset.revwho) { E.reviewWho(e.target.dataset.revwho, e.target.value); return revLater(); }
  if (e.target.id === 'tq') { topQ = e.target.value; topShow = 100; const pos = e.target.selectionStart; AL.render(); const n = $('#tq'); n.focus(); n.setSelectionRange(pos, pos); return; }
  if (e.target.id === 'mq') { wordQ = e.target.value; const pos = e.target.selectionStart; AL.render(); const n = $('#mq'); n.focus(); n.setSelectionRange(pos, pos); return; }
  if (e.target.id === 'pq') { phraseQ = e.target.value; const pos = e.target.selectionStart; AL.render(); const n = $('#pq'); n.focus(); n.setSelectionRange(pos, pos); }
});
document.addEventListener('submit', e => {
  if (e.target.id !== 'talkf') return; e.preventDefault();
  const t = $('#talkin').value.trim(); if (!t || chat.busy) return; talkTurn(t);
});
document.addEventListener('keydown', e => {
  if (L.active() && e.target.id === 'dictin' && e.key === 'Enter') { const b = document.querySelector('.run [data-a=check]'); if (b) { b.click(); e.preventDefault(); } return; }
  if (L.active() && e.target.id !== 'dictin' && e.key === 'Enter' && document.querySelector('.run [data-a=next]')) { document.querySelector('.run [data-a=next]').click(); e.preventDefault(); return; }
  if (!L.active() || e.target.matches('input,textarea')) return;
  const n = Number(e.key); const opts = document.querySelectorAll('.run .opt');
  if (n >= 1 && n <= opts.length) { opts[n - 1].click(); e.preventDefault(); }
  else if (e.key === 'Enter') { const b = document.querySelector('.run [data-a=next], .run [data-a=check]:not(:disabled)'); if (b) { b.click(); e.preventDefault(); } }
});
/* Progress from another device redraws the page, but not under someone who is typing in the review sheet. */
document.addEventListener('al-remote', () => { const f = document.activeElement; if (f && f.dataset && (f.dataset.rev || f.dataset.revwho)) return; AL.render(); });
window.addEventListener('pagehide', revNow);
document.addEventListener('al-audio', () => { if (['me', 'talk'].includes(route()) && !L.active()) AL.render(); });

if (E.checkBadges().length) E.save();
AL.render();
revFiles().then(f => f && f.name()).then(n => { if (n) { revLink = n; if (route() === 'teacher') AL.render(); } }).catch(() => { });
setTimeout(() => { E.initSync(); E.initAI(); E.initDictation(); E.initTTS(); }, 50);
})(window.AL = window.AL || {});
