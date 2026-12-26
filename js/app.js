/* Arabic lab: the screens. Path, Review, Library, Qur’an, Talk, Me. */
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
const hud = () => { $('#h-streak').textContent = E.streak(); $('#h-pts').textContent = E.measures().learned.toLocaleString(); };
document.addEventListener('al-points', () => hud());

const ROUTES = ['path', 'course', 'steps', 'plan', 'alongside', 'review', 'mistakes', 'library', 'quranhome', 'quransteps', 'mywords', 'diary', 'partners', 'practice', 'stories', 'timed', 'mystery', 'retell', 'own', 'video', 'many', 'translate', 'letters', 'write', 'handcheck', 'build', 'sounds', 'ears', 'listen', 'realears', 'labels', 'hands', 'roots', 'verbs', 'forms', 'grammar', 'endings', 'top', 'qwords', 'quran', 'surah', 'topics', 'surahwords', 'byheart', 'similar', 'phrases', 'realread', 'books', 'shadow', 'teacher', 'talk', 'missions', 'me', 'skills', 'badges', 'appearance', 'settings', 'engine', 'start', 'search', 'photo', 'month', 'level', 'backups', 'check', 'new'];
const route = () => { const h = location.hash.slice(1).split('/')[0]; return ROUTES.includes(h) ? h : 'path'; };
const unread = () => '<header class="phead ph"><h1>This page didn’t load</h1></header><div class="card"><p>Check your connection and try again. Your progress is safe.</p><button class="btn b" data-a="reread">Try again</button></div>';
let noFile = null, drawn = null;   /* the address of the page on the screen */
AL.render = () => {
  if (L.active()) return;
  const r = route(); if (r !== 'steps' && r !== 'quransteps' && !AL.steps.links(r)) AL.steps.on = false;
  if (!AL.steps.links(r)) AL.steps.q = r === 'quransteps';
  const top = AL.steps.links(r) ? AL.steps.q ? 'quranhome' : 'steps' : ['plan', 'alongside'].includes(r) ? 'steps' : r === 'missions' ? 'talk' : r === 'timed' ? 'library' : r === 'teacher' || r === 'mistakes' ? 'review' : r === 'course' ? 'path' : ['start', 'month', 'level', 'backups', 'check', 'new'].includes(r) || ME.some(x => x[0] === r) ? 'me' : QUR.includes(r) || (r === 'practice' && AL.practice.ofQuran()) ? 'quranhome' : LIB.includes(r) || ['search', 'photo'].includes(r) ? 'library' : r;
  document.querySelectorAll('#tabs a').forEach(a => a.toggleAttribute('aria-current', a.dataset.r === top));
  hud(); AL.layout.menu(); AL.surahWords.need();
  /* A page that can't be drawn yet: the one before it stays until the file is here. If the file can't be read, the page says so. */
  const at = location.hash, need = AL.load.missing(at); if (need.length && noFile !== at) { AL.load.files(need).then(ok => { if (location.hash !== at) return; if (!ok) noFile = at; AL.render(); AL.place.show(); noFile = null; document.dispatchEvent(new Event('al-page')); }); return; }
  const pages = { path, course, steps: AL.steps.page, plan: AL.steps.planPage, alongside: AL.steps.alongside, quransteps: AL.steps.quranPage, diary: AL.diary.page, mistakes: () => AL.mistakes.page(reviewHead), partners: AL.partners.page, review, library, quranhome, mywords, practice: AL.practice.page, stories, timed: AL.timed.page, realread: AL.realread.page, missions: AL.missions.page, mystery: AL.mystery.page, labels: AL.labels.page, hands: AL.hands.page, retell: AL.retell.page, write: AL.write.page, handcheck: () => AL.handcheck.page(), ears: AL.ears.page, shadow: AL.shadow.page, listen: AL.listen.page, realears: () => AL.realears.page(), own: AL.own.page, video: () => AL.video.page(), many: AL.senses.page, translate: () => AL.translate.page(), qwords: AL.qwords.page, letters, build, sounds, roots, verbs, forms, grammar, endings: AL.endings.page, top: topWords, quran, surah: AL.quran.view, topics: AL.topics.page, surahwords: AL.surahWords.page, byheart: AL.quran.heart, similar: AL.similar.page, phrases, books, teacher, talk, me, skills, badges, appearance: () => AL.look.page(meHead), settings, engine: AL.coach.page, start: AL.setup.page, search: AL.search.page, photo: () => AL.photo.page(), month: AL.month.page, level: () => AL.level.page(), backups: AL.backups.page, check: AL.check.page, new: AL.news.page };
  main().className = r === 'path' ? '' : 'tidy';
  /* A new address gets a new page; the same one is changed where it differs. */
  const html = need.length ? unread() : E.hold(() => AL.layout.apply(r, pages[r](), k => pages[k]())), addr = location.hash; if (addr === drawn && main().firstElementChild) AL.draw(main(), html); else main().innerHTML = html;
  drawn = addr;
  if (r === 'letters') setupPad(); if (r === 'write') AL.write.setup();
  /* On a narrow screen a row of choices scrolls sideways: bring the chosen one into view. */
  document.querySelectorAll('nav.sub,.seg').forEach(x => { const on = x.querySelector('[aria-current],[aria-pressed=true]'); if (on && x.scrollWidth > x.clientWidth) x.scrollLeft = on.offsetLeft - x.offsetLeft - (x.clientWidth - on.offsetWidth) / 2; });
  drawHist(); if (r === 'appearance') AL.look.opened();
  if (top === 'path') document.querySelectorAll('.rail').forEach(rl => { const n = rl.querySelector('.node.cur') || [...rl.querySelectorAll('.node.done')].pop(); if (n) rl.scrollLeft = Math.max(0, n.parentElement.offsetLeft - 24); });
};
/* To the top, or back to where you were (js/around.js). */
window.addEventListener('hashchange', () => { AL.render(); if (!AL.load.missing(location.hash).length) AL.place.show(); });

/* Names a block for Edit layout (js/layout.js): html's first element gets the name. */
const block = (k, html) => html.replace(/^\s*<\w+/, m => `${m} data-b="${k}"`);

/* ---------- Path ---------- */
const ring = (p, c) => `<svg class="rg" viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="30" stroke="${c}" stroke-dasharray="${(188.5 * p).toFixed(1)} 200"/></svg>`;
const LOCK = '<svg class="ic" viewBox="0 0 24 24"><rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>';
const node = u => {
  const open = E.unlocked(u.id), done = E.passed(u.id), nu = E.nextUnit(); const cur = nu && nu.id === u.id;
  const pr = E.unitProgress(u.id);
  const cls = done ? 'done' : cur ? 'cur' : open ? 'open' : 'lock';
  const tip = open ? u.goal : E.heldBy(u.id) || `Pass “${E.unit(u.req).title}” to unlock`;
  const status = done && (S().units[u.id] || {}).refresh ? 'Needs a refresh' : done ? 'Passed' : cur ? 'Up next' : open ? `${pr.seen} of ${pr.total} met` : 'Locked';
  return `<li><button class="node ${cls}" data-a="unit" data-u="${u.id}" title="${esc(tip)}" aria-label="${esc(u.title)}: ${esc(status)}"><span class="dot">${!done && open && pr.seen ? ring(pr.seen / pr.total, 'var(--gold)') : ''}${done ? I('ok') : open ? esc(u.n) : LOCK}</span>
    <span class="nt"><b>${esc(u.title)}</b><small>${esc(status)}</small></span></button></li>`;
};
/* One horizontal track: a heading, how far along it is, and its units left to right. */
const track = (title, tag, units, note) => {
  const done = units.filter(u => E.passed(u.id)).length, open = units.some(u => E.unlocked(u.id));
  const first = units[0], gate = open || !first.req ? '' : E.heldBy(first.id) ? 'Waits for the Arabic you chose first' : `Opens after “${E.unit(first.req).title}”`;
  return `<section class="track${open ? '' : ' shut'}"><header><div><h3>${esc(title)}</h3>${tag ? `<span class="tag">${esc(tag)}</span>` : ''}</div><span class="mut">${gate || `${done} of ${units.length} passed`}</span></header>
    ${note ? `<p class="mut tnote">${esc(note)}</p>` : ''}<div class="rail"><ol class="nodes">${units.map(node).join('')}</ol></div></section>`;
};
/* The course in the order it is taught: three stages for everyone, then the branches. */
const TRACKS = (() => { const trunk = D.UNITS.filter(u => !u.branch), br = b => D.UNITS.filter(u => u.branch === b); return [
  ['Stage 1 · Script and sounds', 'Fuṣḥā', trunk.slice(0, 5)], ['Stage 2 · Foundations', 'Fuṣḥā · A1', trunk.slice(5, 18)], ['Stage 3 · Towards independence', 'Fuṣḥā · A2–B1', trunk.slice(18)],
  ['Branch A · Prayer and Qur’an', 'Qur’anic', br('A')], ['Branch B · Speaking Egyptian', 'Main dialect', br('B')], ['Branch C · Speaking Levantine', 'Second dialect', br('C')], ['Branch D · The body and the clinic', 'Health', br('D')]]; })();
const tracks = list => list.map(t => track(...t)).join('');
function course() {
  const done = D.UNITS.filter(u => E.passed(u.id)).length;
  return `${pageHead('<a class="crumb" href="#path">Path</a>', null, 'course', 'Your course', `${done} of ${D.UNITS.length} units passed. Pick any open unit to start it or go back over it.`)}
  <div class="sec"><h2>Main path</h2><p class="mut">Fuṣḥā, for everyone, in this order.</p>${tracks(TRACKS.slice(0, 3))}</div>
  <div class="sec"><h2>Branches</h2><p class="mut">These open as you go. Take them in any order.</p>${tracks(TRACKS.slice(3))}</div>
  <div class="card how"><h3>How this works</h3><p class="mut">Each unit: meet the items, hear them, read and spell them, say them aloud, then pass a checkpoint at 80% to unlock the next. A miss costs nothing and comes back a few questions later. Answers given too fast to have read the question don’t count.</p><div class="row"><button class="btn sm" data-a="place">Retake the level test</button><a href="${RESEARCH}" target="_blank" rel="noopener">The research behind the design</a></div></div>`;
}
const shortDay = key => { const [y, mo, d] = key.split('-').map(Number); return new Date(y, mo - 1, d).toLocaleDateString('en-GB', { day: 'numeric', month: 'long' }); };
function path() {
  if (AL.setup.fresh()) return AL.backups.notice() + AL.news.card() + AL.setup.page();
  const nu = E.nextUnit(), learned = E.measures().met;
  const hero = nu ? (nu.letters ? D.VOCAB[nu.words][0].ar : nu.id === 'u5' ? 'بَ بِ بُ' : nu.id === 'u7' ? 'ك ت ب' : nu.id === 'u6' ? 'مَرْحَبًا' : nu.id === 'a1' ? 'اللّٰهُ أَكْبَر' : nu.id === 'a2' ? 'ٱلْحَمْدُ' : nu.id === 'u8' ? 'أَنَا' : nu.id === 'u9' ? 'كَتَبَ' : nu.id === 'u10' ? 'مَا هٰذَا؟' : nu.id === 'u11' ? 'كَبِيرٌ' : nu.id === 'u12' ? 'أَيْنَ؟' : nu.id === 'u13' ? 'عَائِلَةٌ' : nu.id === 'u14' ? '١ ٢ ٣' : nu.id === 'u15' ? 'كُتُبٌ' : nu.id === 'u16' ? 'عِنْدِي' : nu.id === 'u17' ? 'أَذْهَبُ' : nu.id === 'u18' ? 'أَكْبَرُ' : nu.branch === 'D' ? 'ظَهْرٌ' : nu.branch === 'B' ? 'إِزَّيَّك' : nu.branch === 'C' ? 'كِيفَك' : 'عَرَبِي') : 'أَحْسَنْتَ';
  const pr = nu ? E.unitProgress(nu.id) : null;
  const cta = !nu ? '' : E.allLearned(nu.id) ? `<button class="btn p" data-a="go" data-k="check" data-u="${nu.id}">Take the checkpoint</button><button class="btn ghost" data-a="go" data-k="practice" data-u="${nu.id}">Practise first</button>` : `<button class="btn p" data-a="go" data-k="lesson" data-u="${nu.id}">${pr.seen ? 'Continue' : 'Start'} lesson</button>`;
  const now = TRACKS.find(t => nu && t[2].includes(nu)) || TRACKS[2], back = AL.habit.back(), planned = !!AL.steps.plan();
  /* The plan and the next lesson side by side, then where you are, then a few small extras. The day card is part of the plan, unless there is no plan or they have been away. */
  return `${AL.backups.notice()}${AL.news.card()}${back ? AL.habit.card() : ''}${AL.coach.news()}<div class="pnow">${planned ? `<div class="pnow-w" data-b="plan">${AL.coach.card()}</div>` : `<div class="pnow-l" data-b="plan">${back ? '' : AL.habit.card()}${AL.coach.card()}</div>`}
    <section class="band" data-b="next"><div class="deco" aria-hidden="true">ع</div><div class="big-ar" aria-hidden="true">${esc(hero)}</div><div>
      <p class="kick">${learned ? nu ? 'Next lesson' : `${learned} words met` : 'Welcome. Your first word is ten minutes away.'}</p>
      <h1>${nu ? `Unit ${esc(nu.n)}: ${esc(nu.title)}` : 'Every unit passed'}</h1>
      <p class="mut">${nu ? esc(nu.goal) : 'Keep your reviews going and talk with Claude to stay sharp'}.</p>
      ${nu && pr.seen ? `<div class="bar" role="img" aria-label="${pr.seen} of ${pr.total} items met"><i style="width:${Math.round(100 * pr.seen / Math.max(1, pr.total))}%"></i></div>` : ''}
      <div class="row">${cta}</div></div></section></div>
    <div class="paths" data-b="track"><div class="paths-h"><h2>Your path</h2><a class="more-a" href="#course">See the whole course</a></div>
      ${track(...now)}
    </div>
    <div class="extras">${block('check', AL.level.nudge() || (E.retainDue() ? `<div class="card nudge retain"><div><p class="over">Weekly check</p><h3>Is it still there?</h3><p class="mut">14 questions from units you passed a week or more ago.</p></div><button class="btn" data-a="retain">Start the check</button></div>` : ''))}${block('word', wordOfDay(nu))}${block('story', storyNudge())}</div>`;
}
/* Word of the day: one item a day from what you have learned (or are about to), with how it's used and the reply. */
function wordOfDay(nu) {
  const pool = Object.values(E.ITEMS).filter(x => x.kind === 'word' && (E.seen(x.id) || (nu && x.unit === nu.id)));
  if (!pool.length) return '';
  const key = E.today(); let h = 0; for (const c of key) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  const it = pool.sort((a, b) => a.id < b.id ? -1 : 1)[h % pool.length];
  const reply = it.reply && E.ITEMS[it.reply];
  return `<div class="card wod"><div class="wod-top"><p class="over">Word of the day</p><button class="play sm" data-a="say" data-t="${esc(it.ar)}" aria-label="Play">${L.I('play')}</button></div>
    <span class="ar">${esc(it.ar)}</span><p><b>${esc(it.en)}</b> <span class="tr">${esc(it.tr)}</span></p>${it.when || it.note ? `<p class="mut">${esc(it.when || it.note)}</p>` : ''}
    ${reply ? `<p class="mut">Reply: <button class="lnk" data-a="say" data-t="${esc(reply.ar)}"><span class="ar">${esc(reply.ar)}</span> ${esc(reply.tr)}</button></p>` : ''}${E.seen(it.id) ? '' : `<button class="btn sm" data-a="learnword" data-id="${esc(it.id)}">Add to review</button>`}</div>`;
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
    <div class="note gold"><b>Goal:</b> ${esc(u.goal)}${open ? '' : `<br><b>Locked:</b> ${esc(E.heldBy(id)) || `pass “${esc(E.unit(u.req).title)}” first.`}`}</div>
    <p class="mut" style="margin-top:12px">${pr.seen} of ${pr.total} met · ${pr.strong} strong${st.best ? ` · best checkpoint ${st.best}%` : ''}${st.passed ? ' · passed' : ''}</p>
    ${!E.allLearned(id) && open ? `<div class="bar"><i style="width:${Math.round(100 * pr.seen / Math.max(1, pr.total))}%"></i></div><p class="mut" style="margin-top:6px">The checkpoint opens once you have met every item.</p>` : ''}
    <div class="chips">${prev}${list.length > 40 ? `<span class="pill">+${list.length - 40} more</span>` : ''}</div>`, btns.length ? btns.concat([{ l: 'Close' }]) : [{ l: 'Close' }]);
}

/* ---------- Parts the pages share ---------- */
const say = (t, label = 'Play') => `<button class="play sm" data-a="say" data-t="${esc(t)}" aria-label="${esc(label)}">${I('play')}</button>`;
/* English with Arabic in it: only the Arabic runs right to left (with any ___ gap inside its sentence), so the English keeps its order. */
const mix = s => esc(s).replace(/(?:___\s+)?[\u0600-\u06FF]+(?:[\s_،]+[\u0600-\u06FF]+)*(?:\s+___)?/g, m => `<span class="ar">${m}</span>`);
/* A choice of one from a few. items: [value, label HTML]. */
const seg = (label, items, cur, act, key) => `<div class="seg" role="group" aria-label="${esc(label)}">${items.map(([k, l]) => `<button data-a="${act}" data-${key}="${esc(k)}" aria-pressed="${k === cur}">${l}</button>`).join('')}</div>`;
/* One word or phrase: English on the left, Arabic on the right, then its play button. lead, note, side and arHtml are HTML. */
const wrow = x => `<li class="wr">${x.lead ? `<span class="w-lead">${x.lead}</span>` : ''}<div class="w-en"><b>${esc(x.en)}</b>${x.note ? `<small>${x.note}</small>` : ''}</div>${x.side ? `<div class="w-side">${x.side}</div>` : ''}<div class="w-ar"><span class="ar">${x.arHtml || esc(x.ar)}</span>${x.tr ? `<span class="tr">${esc(x.tr)}</span>` : ''}</div>${say(x.say || x.ar)}</li>`;
const wlist = (rows, cls = '') => `<ul class="wlist ${cls}">${rows.join('')}</ul>`;
/* The top of a page: the way back, its title, its neighbours and a line about it. With menu, the neighbours are in a small menu of that name instead of a row. */
const pageHead = (back, links, r, title, lead, menu) => {
  const list = links ? links.map(([k, l]) => `<a href="#${k}"${r === k ? ' aria-current="page"' : ''}>${esc(l)}</a>`).join('') : '';
  const near = !links ? '' : menu ? `<details class="nearby"><summary>${esc(menu)}</summary><nav aria-label="Pages like this">${list}</nav></details>` : `<nav class="sub" aria-label="Pages like this">${list}</nav>`;
  return `<header class="phead ph">${back}${`<h1>${esc(title)}</h1>`}${near}${lead ? `<p class="lead">${lead}</p>` : ''}</header>`;
};
/* The menu of neighbouring pages shuts on Escape, or when something else is pressed. */
const shutNear = e => document.querySelectorAll('.nearby[open]').forEach(d => { if (e.key === 'Escape' || (e.type === 'click' && !d.contains(e.target))) { d.open = false; if (e.key) d.querySelector('summary').focus(); } });
document.addEventListener('click', shutNear); document.addEventListener('keydown', e => { if (e.key === 'Escape') shutNear(e); });

/* ---------- Review ---------- */
const reviewHead = (r, title, lead) => pageHead('', [['review', 'Your review'], ['mistakes', 'Mistakes'], ['teacher', 'Teacher review']], r, title, lead);
const KIND = { course: 'Course words', news: 'News words', quran: 'Qur’an words', verb: 'Verb forms', ending: 'Case endings', many: 'Several meanings', story: 'Words from stories', saved: 'Words you saved', mistake: 'Your mistakes', partner: 'Word partners', twin: 'Opposites and near-twins' };
/* How the gaps have been stretched for this learner, in words (E.timing). */
const GROUP = { short: ['New words', 'up to a week'], shortHard: ['New words you have missed before', 'up to a week'], long: ['Words you know well', 'over two weeks'], longHard: ['Known words you have missed before', 'over two weeks'] };
const timingCard = () => {
  const x = E.timing(), pct = x.n ? Math.round(100 * x.right / x.n) : 0, say = m => m > 1.05 ? `${Math.round(100 * (m - 1))}% longer than usual` : m < .95 ? `${Math.round(100 * (1 - m))}% shorter than usual` : 'the usual gaps';
  return `<div class="card"><h3>Timing that learns from you</h3>${x.on ? `<p>You remembered ${pct}% of the words that came back, over ${x.n.toLocaleString()} reviews. Your gaps are set to match:</p><ul class="plain timing">${Object.entries(GROUP).filter(([k]) => x.stretch[k]).map(([k, [l, g]]) => `<li><b>${l}</b> <span class="mut">(gaps of ${g})</span>: ${say(x.stretch[k])}</li>`).join('')}</ul>`
    : `<p class="mut">For now everyone’s words come back after the same gaps. After ${x.need} reviews on later days, the gaps start to follow your own memory.</p><div class="bar" role="img" aria-label="${x.n} of ${x.need} reviews"><i style="width:${Math.round(100 * x.n / x.need)}%"></i></div><p class="mut" style="margin:8px 0 0">${x.n} of ${x.need} so far${x.n >= 20 ? `, ${pct}% remembered` : ''}</p>`}</div>`;
};
const keptCard = () => { const m = E.measures(); return `<div class="card"><h3>Still there after 30 days</h3>${m.asked ? `<p><b class="num">${m.kept}</b> of the ${m.asked} words you were asked 30 days or more after first meeting them were right last time.</p>` : `<p class="mut">${m.from ? `The first words reach 30 days on ${shortDay(m.from)}. From then on, this shows how many you still know.` : 'This shows how many words you still know a month after meeting them.'}</p>`}<p class="mut" style="margin:8px 0 0">${m.learned} of ${m.met} words learned, which means right on three separate days.</p></div>`; };
function review() {
  const ids = E.dueItems(), due = ids.length, all = Object.keys(S().items).filter(E.item);
  const kinds = Object.keys(KIND).map(k => [k, ids.filter(id => E.kindOf(id) === k).length]).filter(([, n]) => n);
  const lv = [0, 0, 0]; all.filter(id => !['letter', 'mark', 'pair'].includes(E.item(id).kind)).forEach(id => { lv[E.learned(id) ? 2 : (E.rec(id).lvl || 0) ? 1 : 0]++; });
  const weak = all.sort((a, b) => (S().items[b].lapses || 0) - (S().items[a].lapses || 0)).slice(0, 12).filter(id => S().items[id].lapses);
  const drill = (tint, title, text, act, open, go, later) => `<div class="card opt-card ${tint}" data-bi="${act}"><h3>${title}</h3><p class="mut">${text}</p><button class="btn" data-a="${act}" ${open ? '' : 'disabled'}>${open ? go : later}</button></div>`;
  return `${reviewHead('review', 'Review', 'Every word you meet comes back just before you would forget it.')}
  <div class="card duecard${due ? ' peach' : ''}" data-b="due"><div><b class="num">${due}</b><span>${due === 1 ? 'item' : 'items'} due today</span></div>
    ${due ? `<div class="row"><button class="btn p" data-a="daily">Daily 5</button>${due > 5 ? `<button class="btn b" data-a="fullrev">Review ${Math.min(15, due)}</button>` : ''}<a class="lnk" href="#listen">Listen instead</a></div>` : `<p class="mut">${all.length ? 'You’re up to date. Come back tomorrow, or practise below.' : 'Nothing learned yet. Start Unit 1 on the Path.'}</p>`}
    ${kinds.length > 1 ? `<div class="row duekinds"><span class="mut">Or one kind:</span>${kinds.map(([k, n]) => `<button class="btn sm" data-a="kindrev" data-k="${k}">${KIND[k]} · ${n}</button>`).join('')}</div>` : ''}</div>
  <div class="sec" data-b="practice"><h2>Extra practice</h2><div class="grid g2">
    ${drill('sage', 'Dictation', 'Hear a word or short phrase you know and type it. Trains spelling, listening and the keyboard together.', 'dict', E.passed('u4'), 'Start dictation', 'Opens after Unit 4')}
    ${drill('peach', 'Speaking practice', 'Say ten phrases you know out loud, weakest first.', 'speaking', E.unlocked('u6'), 'Start speaking', 'Opens in Unit 6')}
    <div class="card opt-card yel" data-bi="ears"><h3>Ear training</h3><p class="mut">Hear a real person say a word, and pick the sound that was in it. The hardest sounds come first.</p><a class="btn" href="#ears">Train my ear</a></div>
    <div class="card opt-card peach" data-bi="write"><h3>Write from memory</h3><p class="mut">Hear a letter or a short word and write it by hand, with nothing to copy.</p><a class="btn" href="#write">Start writing</a></div></div></div>
  ${all.length ? `<div class="sec" data-b="sticking"><h2>Is it sticking?</h2><div class="card"><div class="stack-bar" aria-hidden="true">${lv.map((n, i) => n ? `<i class="s${i}" style="flex:${n}"></i>` : '').join('')}</div>
    <ul class="legend">${['New', 'Learning', 'Learned'].map((l, i) => `<li><i class="s${i}"></i><b>${lv[i]}</b> ${l}</li>`).join('')}</ul></div><div class="grid g2 below">${keptCard()}${timingCard()}</div></div>` : ''}
  ${weak.length ? `<div class="sec" data-b="weak"><h2>Your trickiest items</h2><div class="card">${wlist(weak.map(id => { const x = E.item(id), n = S().items[id].lapses; return wrow({ ar: x.kind === 'pair' ? x.a.ar : x.ar, say: x.say, tr: x.tr, en: x.en, note: `Missed ${n === 1 ? 'once' : n + ' times'}` }); }), 'two')}</div></div>` : ''}`;
}

/* ---------- Library ---------- */
const vowBar = () => { const m = S().settings.vowels || 'auto'; return `<div class="ctl"><span class="mut">Vowel marks</span>${seg('Vowel marks', [['auto', 'Auto'], ['full', 'Full'], ['light', 'Light'], ['none', 'None']], m, 'vow', 'v')}<span class="mut hint">${m === 'auto' ? (E.fades() ? 'Fading word by word, as you learn each one' : E.vowMode() === 'full' ? 'Full until Unit 13, then fewer' : 'Light since Unit 13') : m === 'light' ? 'Only the marks a reader needs' : m === 'none' ? 'Like a newspaper' : 'Every mark shown'}</span></div>`; };
/* Every Library page: address, name, sign on its card, and what it's for. */
const LIBG = [
  ['Practise', [['mywords', 'My words', 'كلمة', 'All you have met, and how well you know it'], ['practice', 'Practice', 'تمرين', 'Flashcards, pairs and gap fills'], ['stories', 'Stories', 'قصة', 'Short texts, easiest first'], ['mystery', 'Mysteries', '؟', 'Cases to solve from papers in Arabic'], ['diary', 'Diary', 'يوميات', 'A few sentences a day about your life'], ['retell', 'Tell it back', 'اِحْكِ', 'Retell a story in your own words'], ['own', 'Read your own', 'نص', 'Paste text or take a photo, and tap a word'], ['translate', 'Translate', 'ترجمة', 'Both ways, as you type'], ['many', 'Several meanings', 'عين', 'Words that depend on the sentence']]],
  ['Listen and speak', [['listen', 'Listen on the go', 'اِسْمَعْ', 'Hands free, for walking or driving'], ['realears', 'Real-life listening', '٣:١٥', 'Fast speech, numbers and noise'], ['shadow', 'Shadowing', 'صدى', 'Speak along, then hear both voices'], ['video', 'Learn from a video', 'فيديو', 'Its words first, then watch, then questions']]],
  ['Script and sounds', [['letters', 'Letters', 'أ ب', 'Shapes, sounds and tracing'], ['write', 'Write from memory', 'ـحـ', 'Hear it, then write it by hand'], ['handcheck', 'Check my handwriting', 'قلم', 'Photograph it and see what to fix'], ['build', 'Word builder', 'بـيـت', 'Join letters and see them change'], ['sounds', 'Sounds', 'ع', 'The ones English doesn’t have'], ['ears', 'Ear training', 'ح ه', 'Tell the hardest sounds apart'], ['labels', 'Words you already know', 'سينما', 'Names and borrowed words to read'], ['hands', 'Lettering', 'خط', 'Handwriting, posters and more']]],
  ['Grammar', [['roots', 'Roots', 'ك ت ب', 'Three letters, many words'], ['grammar', 'Grammar', 'نحو', 'Every point, with a quick check'], ['endings', 'Case endings', 'ـُ ـَ ـِ', 'Why the last vowel changes'], ['verbs', 'Verb table', 'كتب', 'Past and present, with a quiz'], ['forms', 'Verb forms I–X', 'فعل', 'Ten patterns that shift meaning']]],
  ['Words and texts', [['phrases', 'Phrasebook', 'مرحبا', 'Everyday phrases, three kinds of Arabic'], ['realread', 'Real-world reading', 'قائمة', 'Menus, forms, tickets and messages'], ['partners', 'Word partners', 'قرار', 'Words that go together, and opposites'], ['top', 'Top 10,000', '١٠٠٠', 'The commonest words in the news'], ['books', 'Books and courses', 'كتاب', 'Textbooks, courses and videos']]],
];
/* The Qur’an section, in the same form. #quran is the prayer page, from before the section had a page of its own (#quranhome). */
const QURG = [
  ['Read', [['surah', 'Read the Qur’an', 'قرآن', 'With translation, word meanings and tafsir'], ['topics', 'Qur’an by topic', 'موضوع', 'Themes such as prophets and marriage'], ['quran', 'Prayer', 'صلاة', 'The words of the prayer, one by one']]],
  ['Learn', [['quransteps', 'Three steps', '٣', 'A short daily round: learn, read, recite'], ['qwords', 'Qur’an words', '٪', 'The commonest words, and how many you know'], ['surahwords', 'Words of a surah', 'كلمات', 'Learn them before you read it'], ['byheart', 'Learn by heart', 'حفظ', 'Listen, read along, then hide the words'], ['similar', 'Similar verses', '≈', 'Tell apart verses that are nearly the same']]],
];
const LIB = LIBG.flatMap(([, items]) => items.map(x => x[0])), QUR = QURG.flatMap(([, items]) => items.map(x => x[0]));
AL.tools.setup(LIBG);
const libHead = (r, lead) => {
  if (QUR.includes(r)) { const all = QURG.flatMap(([, xs]) => xs); return pageHead('<a class="crumb" href="#quranhome">Qur’an</a>', all, r, all.find(x => x[0] === r)[1], lead, 'More of the Qur’an'); }
  const [g, items] = LIBG.find(([, xs]) => xs.some(x => x[0] === r)); return pageHead('<a class="crumb" href="#library">Library</a>', AL.tools.near(items, r), r, items.find(x => x[0] === r)[1], lead, `More in ${g}`);
};
/* A section’s pages as cards, group by group. tints: a colour for each group. now: a line about where you are on a page. */
const cards = (groups, tints, now) => groups.map(([g, items], i) => `<section class="sec g-${tints[i]}" data-b="${tints[i]}"><h2>${g}</h2><div class="lib" style="--n:${items.length % 3 && items.length !== 5 ? Math.min(4, items.length) : 3}">${items.map(([k, l, ar, about]) => `<a class="card libcard" data-bi="${k}" href="#${k}"><b>${esc(l)}</b><span class="ar" aria-hidden="true">${ar}</span><span class="mut">${now[k] || esc(about)}</span></a>`).join('')}</div></section>`).join('');
/* Lent to practice.js, steps.js and quran.js. */
/* Every page there is, for the search (js/search.js): [address, name, what it is for]. */
const pages = () => [['path', 'Path', 'Today’s plan and your next lesson'], ['course', 'Your course', 'Every unit'], ['steps', 'Three steps', 'A short daily round'], ['plan', 'Your plan', 'What you are learning for'], ['alongside', 'Alongside', 'What to do beside the course'], ['review', 'Review', 'What is due today'], ['teacher', 'Teacher review', 'For a tutor to check'], ['library', 'Library', ''], ['quranhome', 'Qur’an', ''], ['photo', 'Read a photo', 'Arabic in a picture'], ['timed', 'Timed reading', 'How fast you read, and whether you took it in'], ['missions', 'Missions', 'Arabic to use in real life'], ['month', 'Your month in Arabic', 'A recap'], ['level', 'Monthly level check', 'How far you have come, and your recordings'], ['backups', 'Copies of your progress', 'Go back to an earlier day'], ['check', 'Check this device', 'What works here'], ['new', 'What’s new', 'The latest updates'], ['talk', 'Talk', 'Talk with Claude'], ...[...LIBG, ...QURG].flatMap(([, xs]) => xs.map(([k, l, , about]) => [k, l, about])), ...ME.map(([k, l]) => [k, k === 'me' ? 'Me' : l, ''])];
AL.parts = { pages, block, sign: k => ([...LIBG, ...QURG].flatMap(([, xs]) => xs).find(x => x[0] === k) || [])[2] || '', pageHead, libHead, vowBar: () => vowBar(), newWords: st => newCount(st), seg, wrow, wlist, say, mix, tags: t => `<span class="tag-${t}">${esc(TAGN[t])}</span>` };
function library() {
  const met = E.met().length, open = D.STORIES.filter(E.storyOpen).length;
  const now = { mywords: `${met} met`, stories: `${open} of ${D.STORIES.length} open`, letters: `${Object.keys(D.LETTERS).filter(c => E.seen('L' + c)).length} of 28 learned` };
  return AL.tools.page(cards, now);
}
/* ---------- Qur’an ---------- */
function quranhome() {
  return `${pageHead('', null, 'quranhome', 'Qur’an', '')}
  ${block('now', AL.quran.now())}${cards(QURG, ['texts', 'script'], AL.quran.done())}`;
}
let curLetter = 'ب';
function letters() {
  const all = Object.keys(D.LETTERS).concat(Object.keys(D.EXTRAS));
  const L0 = D.LETTERS[curLetter] || D.EXTRAS[curLetter]; const f = D.forms(curLetter), eg = D.LETTER_EX[curLetter];
  const ex = Object.values(E.ITEMS).filter(x => x.kind === 'word' && E.bare(x.ar).includes(curLetter) && !(eg && E.norm(eg[0]) === E.norm(x.ar))).slice(0, eg ? 4 : 5).map(x => ({ ar: x.ar, tr: x.tr, en: x.en }));
  if (eg) ex.unshift({ ar: eg[0], tr: eg[1], en: eg[2] });
  return `${libHead('letters', 'In alphabet order, right to left. Pick a letter to hear it, see its shapes and trace it. Letters with a coloured outline are ones you have learned.')}
  <div class="grid split"><div class="lgrid">${all.map(ch => { const x = D.LETTERS[ch] || D.EXTRAS[ch]; return `<button class="lcell${E.seen('L' + ch) ? ' k' : ''}" data-a="letter" data-c="${ch}" aria-pressed="${ch === curLetter}"><span class="ar">${esc(ch)}</span><small>${esc(x.name)}</small></button>`; }).join('')}</div>
  <div class="card letter"><div class="chead"><h2>${esc(L0.name)} <span class="tr">${esc(L0.tr)}</span></h2>${say(curLetter)}</div>
    <div class="forms">${[['iso', 'alone'], ['ini', 'start'], ['med', 'middle'], ['fin', 'end']].map(([k, l]) => `<div><span class="ar">${esc(f[k])}</span><small>${l}</small></div>`).join('')}</div>
    <dl class="facts"><dt>Sound</dt><dd>${mix(L0.sound)}</dd><dt>Spot it</dt><dd>${mix(L0.tip)}</dd>${D.LETTER_DIA[curLetter] ? `<dt>Dialects</dt><dd>${mix(D.LETTER_DIA[curLetter])}</dd>` : ''}</dl>
    ${ex.length ? `<h3>In words</h3>${wlist(ex.map(wrow))}` : ''}
    <div class="chead"><h3>Write it</h3><span class="row"><a class="btn sm" href="#write">Write from memory</a><button class="btn sm" data-a="clearpad">Clear</button></span></div><p class="mut">Trace the grey letter with your finger or mouse: main stroke first, dots last.</p>
    <canvas class="pad" id="pad" width="600" height="600" data-c="${esc(curLetter)}" aria-label="Writing pad"></canvas></div></div>`;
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
  return `${libHead('build', 'Tap letters to build a word, right to left. Watch each one change shape as it joins its neighbours, then play it.')}
  <div class="grid split even"><div class="card"><div class="built"><div class="slot" aria-live="polite">${esc(word) || '<span class="mut">Your word appears here</span>'}</div>${word ? say(word) : ''}</div>
    ${known ? `<p class="note gold">You know this one: <b>${esc(known.en)}</b> (${esc(known.tr)}).</p>` : ''}
    <div class="row"><button class="btn sm" data-a="bdel" ${bw.length ? '' : 'disabled'}>Delete last</button><button class="btn sm" data-a="bclr" ${bw.length ? '' : 'disabled'}>Clear</button></div>
    ${bw.length ? `<h3>Letter by letter</h3><div class="shapes" dir="rtl">${pos.map((p, i) => `<span><span class="ar">${esc(p.shape)}</span><small dir="ltr">${esc(name(bw[i].c))}</small><small dir="ltr" class="mut">${p.where}</small></span>`).join('')}</div><p class="mut">${bw.some(x => D.NONJOIN.has(x.c)) ? mix('ا د ذ ر ز و') + ' never join to the letter after them, so the next letter starts fresh.' : `Most letters join on both sides. Add ${mix('ا')}, ${mix('د')} or ${mix('و')} to see one that doesn’t.`}</p>` : ''}
    <h3>Or start from a word</h3><div class="picks">${tries.map(([t, l]) => `<button class="pick" data-a="bload" data-t="${esc(t)}"><span class="ar">${esc(t)}</span><small>${esc(l)}</small></button>`).join('')}</div></div>
  <div class="card"><h3>Letters</h3><div class="keys" dir="rtl">${KEYS.map(c => `<button class="key" data-a="bk" data-c="${esc(c)}" aria-label="${esc(name(c))}"><span class="ar">${esc(c)}</span></button>`).join('')}</div>
    <h3>Vowel mark on the last letter</h3><div class="picks">${BMARKS.map(([m, n, h]) => `<button class="pick" data-a="bm" data-m="${m}" ${bw.length ? '' : 'disabled'}><span class="ar">${m ? 'ب' + m : 'ب'}</span><small>${n} <span class="mut">${h}</span></small></button>`).join('')}</div></div></div>`;
}
function setupPad() {
  const c = $('#pad'); if (!c) return; const x = c.getContext('2d'); const ch = c.dataset.c;
  const css = getComputedStyle(document.body); const ink = css.color;
  const bg = () => { x.clearRect(0, 0, 600, 600); x.fillStyle = 'rgba(128,140,160,.28)'; x.font = '360px ' + getComputedStyle(document.documentElement).getPropertyValue('--arf'); x.textAlign = 'center'; x.textBaseline = 'middle'; x.direction = 'rtl'; x.fillText(ch, 300, 280); };
  bg(); c._clear = bg;
  let down = false; const pt = e => { const r = c.getBoundingClientRect(); return [(e.clientX - r.left) * 600 / r.width, (e.clientY - r.top) * 600 / r.height]; };
  c.onpointerdown = e => { down = true; c.setPointerCapture(e.pointerId); x.strokeStyle = ink; x.lineWidth = 22; x.lineCap = 'round'; x.lineJoin = 'round'; x.beginPath(); x.moveTo(...pt(e)); };
  c.onpointermove = e => { if (!down) return; x.lineTo(...pt(e)); x.stroke(); };
  c.onpointerup = () => { down = false; };
  if (document.fonts) document.fonts.ready.then(() => { if (c.isConnected) bg(); });
}
function sounds() {
  const ear = E.unlocked('u3');
  return `${libHead('sounds', 'The sounds English doesn’t have, and the pairs that are easy to mix up. Play each one and copy it until your mouth feels the difference.')}
  <div class="sec"><h2>How to make each sound</h2><div class="grid g3">${D.ARTIC.map(a => `<div class="card sound"><div class="chead"><h3>${esc(a.name[0].toUpperCase() + a.name.slice(1))}</h3><span class="ar">${/^[\u064B-\u0652]$/.test(a.l) ? 'ـ' : ''}${esc(a.l)}</span></div><p>${mix(a.how)}</p><div class="eg">${say(a.ex[0].replace(/ · /g, '، '))}<span class="ar">${esc(a.ex[0])}</span><span class="tr">${esc(a.ex[1])}</span></div></div>`).join('')}</div></div>
  <div class="sec"><div class="chead"><h2>Sound pairs</h2><a class="btn p" href="#ears">Train my ear with real voices</a><button class="btn" data-a="ear" ${ear ? '' : 'disabled'}>${ear ? 'Drill these pairs' : 'The pair drill opens in Unit 3'}</button></div>
  <div class="grid g2">${D.PAIRS.map(p => `<div class="card pair"><h3>${mix(p.what)}</h3><div class="halves">${[p.a, p.b].map(x => `<div>${say(x.ar, 'Play ' + x.tr)}<span class="ar">${esc(x.ar)}</span><span><span class="tr">${esc(x.tr)}</span><small class="mut">${esc(x.en)}</small></span></div>`).join('')}</div></div>`).join('')}</div></div>
  <div class="sec"><h2>Where the heavy letters live</h2><div class="card"><p>${mix('ص ض ط ظ')} are said with the back of the tongue pulled up and back, as if a small ball sits at the back of your mouth. The vowels next to them sound darker: <b>ṣ</b>abr sounds closer to “sobr” than “sabr”. Compare ${mix('سَيْف')} sayf and ${mix('صَيْف')} ṣayf: same shape of word, different weight.</p><p class="mut">Some of these words are recordings of people. The rest use your device’s Arabic voice or Claude’s, which can blur the harder sounds: Me → Settings lists whose voices you hear.</p></div></div>`;
}
let bRoot = 'ktb', bPat = 'mafal', famSel = 'r-ktb';
/* The word with its root letters in gold, or as it is when they aren't all there in order. */
const inGold = (ar, letters) => {
  const same = c => c.replace(/[أإآؤئ]/, 'ء'); let k = 0;
  const out = (ar.match(/.[\u064B-\u0652\u0670]*/gu) || []).map(c => k < 3 && same(c[0]) === same(letters[k]) ? (k++, `<span class="rl">${esc(c)}</span>`) : esc(c)).join('');
  return `<span data-word>${k === 3 ? out : esc(ar)}</span>`;
};
function rootIntro() {
  const eg = [['كِتَاب', 'kitāb', 'a book', 'something written'], ['كَاتِب', 'kātib', 'a writer', 'someone who writes'], ['مَكْتَب', 'maktab', 'a desk or office', 'a place to write']];
  return `<div class="sec"><h2>What is a root?</h2><div class="card rootwhy"><div class="rw-root"><span class="ar rl">ك ت ب</span><span class="tr">k · t · b</span><b>writing</b></div>
  <p>These three letters are about <b>writing</b>. Look for them, in colour, in each word below. They always come in the same order. Only what goes around them changes.</p>
  <div class="grid g3">${eg.map(([ar, tr, en, why]) => `<div class="rw-word"><span class="ar">${inGold(ar, ['ك', 'ت', 'ب'])}</span><span class="tr">${esc(tr)}</span><b>${esc(en)}</b><small class="mut">${esc(why)}</small>${say(ar)}</div>`).join('')}</div>
  <p class="mut">So when you meet a new word with ${mix('ك ت ب')} in it, you can guess it has something to do with writing.</p></div></div>`;
}
function rootBuilder() {
  const r = D.BUILD_ROOTS.find(x => x.id === bRoot), p = D.BUILD_PATTERNS.find(x => x.id === bPat);
  const [ar, tr] = p.make(r, r.l, r.t); const mean = p.id === 'mafal' && r.mafalA ? r.mafalA : r.real[p.id];
  const step = (n, t, more) => `<h3 class="step"><span>${n}</span>${t} <small class="mut">${more}</small></h3>`;
  return `<div class="sec"><h2>Try it yourself</h2><div class="card builder">
  ${step(1, 'Pick a root', 'This sets the topic.')}<div class="picks" role="group" aria-label="Root">${D.BUILD_ROOTS.map(x => `<button class="pick" data-a="broot" data-r="${x.id}" aria-pressed="${x.id === bRoot}"><span class="ar">${esc(x.l.join(' '))}</span><small>${esc(x.core)}</small></button>`).join('')}</div>
  ${step(2, 'Pick the kind of word', 'This sets what goes around the root.')}<div class="picks" role="group" aria-label="Kind of word">${D.BUILD_PATTERNS.map(x => `<button class="pick" data-a="bpat" data-p="${x.id}" aria-pressed="${x.id === bPat}"><b>${esc(x.name)}</b><small>${esc(x.says)}</small></button>`).join('')}</div>
  ${step(3, 'See the word you made', 'The root is in colour.')}<div class="built"><div><span class="ar">${inGold(ar, r.l)}</span><span class="tr">${esc(tr)}</span></div>${say(ar)}</div>
  ${mean ? `<p class="says"><b>${esc(mean)}</b> <span class="mut">${esc(r.core[0].toUpperCase() + r.core.slice(1))} + ${esc(p.says)}</span></p>` : `<p class="says"><b>Arabic doesn’t use this one.</b> <span class="mut">The shape is right, but not every root makes every kind of word. Try another.</span></p>`}</div></div>`;
}
function roots() {
  const open = E.unlocked('u7'), f = D.ROOTS.find(x => x.id === famSel) || D.ROOTS[0], met = L.metRoots().length, n = f.words.filter(x => E.seen(x.id)).length;
  return `${libHead('roots', 'Most Arabic words grow from three letters, called a root. Know the root and you can often guess what a new word is about.')}${rootIntro()}${rootBuilder()}
  <div class="sec"><h2>Word families</h2><p class="lead">All the words here share a root. Pick a topic to see its family.</p><div class="picks fams" role="group" aria-label="Word family">${D.ROOTS.map(r => `<button class="pick" data-a="fam" data-r="${r.id}" aria-pressed="${r === f}"><span class="ar">${esc(r.root)}</span><small>${esc(r.core)}</small></button>`).join('')}</div>
  <div class="card">${wlist(f.words.map(x => wrow({ ar: E.vow(x.ar, x), arHtml: inGold(E.vow(x.ar, x), f.root.split(' ')), say: x.ar, tr: x.tr, en: x.en })))}<div class="row famgo"><button class="btn p" data-a="family" data-r="${f.id}" ${open ? '' : 'disabled'}>${n === f.words.length ? 'Practise this family' : 'Learn this family'}</button><span class="mut">${open ? `${n} of ${f.words.length} words met` : 'Practice opens after Unit 6.'}</span></div></div>
  ${open ? `<div class="card opt-card sage rootmix"><h3>Mix the families</h3><p class="mut">${met > 1 ? `Ten questions from the ${met} families you’ve met, out of ${D.ROOTS.length}: spot the root, then pick the right word from its family.` : 'Learn two families first. Then you can practise telling their roots apart.'}</p><button class="btn p" data-a="families" ${met > 1 ? '' : 'disabled'}>Start mixed practice</button></div>` : ''}</div>
  <details class="card more"><summary><b>For later: the five patterns by name</b></summary><p class="mut">Arabic names each shape with the letters ${mix('ف ع ل')}, which stand for the three letters of any root. You’ll see these names in grammar books.</p>${wlist(D.PATTERNS.map(p => `<li class="wr"><div class="w-ar first"><span class="ar">${esc(p.p)}</span><span class="tr">${esc(p.tr)}</span></div><div class="w-en"><b>${esc(p.m[0].toUpperCase() + p.m.slice(1))}</b></div><div class="w-side egs">${p.ex.split(', ').map(x => `<span>${mix(x)}</span>`).join('')}</div></li>`), 'sided')}</details>`;
}
let verbSel = 0, all13 = false, vOpen = false;
const extraRows = c => { const he = c.rows[3]; const st = he[2].replace(/َ$/, ''), sT = he[3].replace(/a$/, ''); const core = he[4].replace(/^يَ/, '').replace(/ُ$/, ''), cT = he[5].replace(/^ya/, '').replace(/u$/, ''); return D.PRON_EXTRA.map(p => [p[0], p[1], st + p[2], sT + p[3], p[4] + core + p[6], p[5] + cT + p[7], '—', 'uses the plural']); };
function verbs() {
  if (AL.verbq.on()) return AL.verbq.page();
  const c = D.CONJS[verbSel]; const open = E.unlocked('u17'); const stem = c.rows[0][2].slice(0, -2);
  /* The five regular verbs first; the rest in groups by what makes them different (js/verbs-data.js). */
  const pick = i => { const x = D.CONJS[i]; return `<button class="pick" data-a="verb" data-i="${i}" aria-pressed="${i === verbSel}"><span class="ar">${esc(x.verb)}</span><small>${esc(x.en)}</small></button>`; };
  const more = {}; D.CONJS.forEach((x, i) => { if (x.more) (more[x.group] = more[x.group] || []).push(i); });
  const egy = !c.more, cols = [[2, 3], [4, 5], ...(egy ? [[6, 7]] : [])], tap = (ar, tr) => `<button class="tap" data-a="say" data-t="${esc(ar)}"><span class="ar">${esc(ar)}</span></button><span class="tr">${esc(tr)}</span>`;
  return `${libHead('verbs', `${D.CONJS.length} verbs in every common person. The endings and prefixes are the same on almost every regular verb, so one table unlocks thousands. Copy ${mix('دَرَسَ')} into a notebook first, then check yourself on the others.`)}
  ${AL.verbq.bar()}
  <div class="picks" role="group" aria-label="Regular verbs">${D.CONJS.map((x, i) => x.more ? '' : pick(i)).join('')}</div>
  <details class="card fold vmore" ${c.more || vOpen ? 'open' : ''}><summary data-a="vmore"><b>${D.CONJS.filter(x => x.more).length} more verbs, by what makes them different</b></summary><div class="vgroups">${Object.entries(more).map(([g, is]) => `<h3>${esc(g)}</h3><div class="picks" role="group" aria-label="${esc(g)}">${is.map(pick).join('')}</div>`).join('')}<p class="mut">These come with the past, the present and commands in Standard Arabic. They have not been checked by a teacher yet.</p></div></details>
  ${c.more ? `<h2 id="vtable">${mix(c.verb)} ${esc(c.en)}</h2>` : ''}${c.note ? `<p class="note gold">${mix(c.note)}</p>` : ''}
  ${open ? '' : `<p class="note gold">Unit ${esc(E.unit('u9').n)} drills the past tense and Unit ${esc(E.unit('u17').n)} the present. The table is here now so you can start copying it.</p>`}
  <div class="card scroll"><table class="conj"><thead><tr><th>Who</th><th>Past<small>Fuṣḥā</small></th><th>Present<small>Fuṣḥā</small></th>${egy ? '<th>Present<small>Egyptian</small></th>' : ''}</tr></thead><tbody>${c.rows.concat(all13 && egy ? extraRows(c) : []).map(r => `<tr><td><span class="ar">${esc(r[0])}</span><span class="mut">${esc(r[1])}</span></td>${cols.map(([a, b]) => `<td>${r[a] === '—' ? `<span class="mut">—</span><span class="tr">${esc(r[b])}</span>` : tap(r[a], r[b])}</td>`).join('')}</tr>`).join('')}</tbody></table>
    <div class="tfoot">${egy ? `<button class="btn sm" data-a="all13" aria-pressed="${all13}">${all13 ? 'Show the 8 common persons' : 'Show all 13 persons'}</button>` : ''}<span class="mut">${all13 && egy ? 'The extra five are the duals and feminine plurals, used in formal writing and the Qur’an. The dialects use the plural instead.' : 'Tap any form to hear it.'}</span></div></div>
  ${c.cmd && c.cmd.length ? `<div class="card scroll vcmd"><h3>Telling someone to do it</h3><table class="conj"><thead><tr><th>To a man</th><th>To a woman</th><th>To several people</th></tr></thead><tbody><tr>${c.cmd.map(([ar, tr]) => `<td>${tap(ar, tr)}</td>`).join('')}</tr></tbody></table>${c.done ? `<p>When nobody says who did it: ${mix(c.done[0])} <span class="tr">${esc(c.done[1])}</span>, “it was …”. Newspapers use this form a lot.</p>` : ''}</div>` : ''}
  <div class="sec"><h2>What to look for</h2><div class="grid g${egy ? 3 : 2}"><div class="card"><h3>Past: endings</h3><p>${egy ? `Add to the stem ${mix(stem)}` : 'The endings are the same on every verb'}: -tu I, -ta you (m), -ti you (f), -a he, -at she, -nā we, -tum you (pl), -ū they.</p></div>
  <div class="card"><h3>Present: prefixes</h3><p>${/^yu/.test(c.rows[3][5]) ? 'This verb has u after the prefix: ʾu- I, tu- you and she, yu- he, nu- we' : 'a- I, ta- you and she, ya- he, na- we'}, with -īna for you (f) and -ūna for plurals. ${egy ? `The middle vowel (here ${esc((c.rows[3][5].match(/^ya[^aiuā]+([aiu])[^aiuā]+u$/) || [0, 'u'])[1])}) belongs to each verb and has to be learned with it.` : `For the future, put ${mix('سَـ')} in front: ${mix('سَ' + c.rows[3][4])}, he will.`}</p></div>
  ${egy ? `<div class="card"><h3>Egyptian: add b-</h3><p>Egyptian keeps the Fuṣḥā prefixes, drops the final vowels and adds b- in front: ${mix(c.rows[0][6])} ${esc(c.rows[0][7])}, I ${esc(c.en.replace(/^to /, ''))}. Without b- it means “should” or “to”.</p></div>` : ''}</div></div>`;
}
function books() {
  return `${libHead('books', 'Work through a unit here, then read the matching chapters to see the same material explained another way. Buy these or borrow them from a library; your tutor may also send PDFs.')}
  <div class="grid g2">${D.BOOKS.map(b => `<div class="card opt-card"><h3>${esc(b.t)}${b.best ? ' <span class="tag-quran">Start here</span>' : ''}</h3><p>${esc(b.what)}</p><p class="mut foot">Goes with: ${esc(b.units)}</p></div>`).join('')}</div>
  <div class="sec"><h2>Courses and tools online</h2><p class="lead">Pick one and stay with it. Each opens in your browser.</p><div class="grid g3">${D.COURSES.map(c => `<div class="card opt-card"><h3>${esc(c.t)}</h3><p><span class="tag-lev">${esc(c.free)}</span></p><p class="mut">${esc(c.what)}</p><a class="btn sm" href="${c.url}" target="_blank" rel="noopener" aria-label="Open ${esc(c.t)}">Open the site</a></div>`).join('')}</div>
  <p class="note"><b>A teacher helps most with sounds.</b> Mosques, Islamic centres and colleges often run evening or weekend classes for adults. Go to one for reading aloud, and for tajweed, the rules for reciting the Qur’an, because an app can’t hear every mistake.</p></div>
  <div class="sec"><h2>Immersion</h2><p class="lead">Native-speed content is noise until you know a few hundred words, so each idea opens when you’re ready for it. Found a video you like? <a href="#video">Learn its words first</a>.</p><div class="grid g3">${D.IMMERSE.map(x => { const open = E.passed(x.req); return `<div class="card opt-card${open ? '' : ' locked'}"><h3>${esc(x.t)}</h3><p class="mut">${esc(x.why)}</p>${open ? `<a class="btn sm" href="https://www.youtube.com/results?search_query=${encodeURIComponent(x.q)}" target="_blank" rel="noopener" title="${esc(x.q)}">Search YouTube</a>` : `<p class="mut foot">Opens after “${esc(E.unit(x.req).title)}”</p>`}</div>`; }).join('')}</div></div>`;
}
/* The review sheet for a teacher or native speaker: filled in here, or in a downloaded PDF or Excel file that can be loaded back. */
/* The page itself is js/teacher.js. */
let revT = null;
const teacher = () => AL.teacher.page(reviewHead);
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
/* In the Mac, Windows and Android apps a loaded file stays linked, so the app's answers can be written back into it. A web page can't do that.
   REVSEEN holds the answers the file had when the app last read or wrote it, to notice changes made in it since. */
const REVSEEN = 'arabic-lab-review-file'; let revLink = null;
AL.teacher.linked = () => revLink;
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
    const answers = revAnswers(), { out, put, left } = await AL.reviewFiles.update(data, answers);
    if (!await files.write(out)) throw new Error('write failed');
    revSaw(put); AL.toast(`Updated ${revLink}.${left ? ` It has no place for ${left} of your answers, which stay in the app.` : ''}`);
  } catch (e) { AL.toast(e.forUser ? e.message : 'The file couldn’t be updated, so it wasn’t changed.'); }
}
AL.saveFile = (...a) => saveFile(...a);
/* Saves a file: through the app or claude.ai when the page runs there, otherwise as a normal browser download. */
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
let wordQ = '', wordF = 'all', wordShow = 200; const folds = {}; let foldRows = {};   /* the rows of a closed fold are made when it is opened */
function mywords() {
  const S0 = S();
  let list = Object.keys(S0.items).map(E.item).filter(x => x && x.kind !== 'pair');
  const q = wordQ.toLowerCase(), total = list.length;
  if (q) list = list.filter(x => (x.en || '').toLowerCase().includes(q) || (x.tr || '').toLowerCase().includes(q) || (E.norm(q) && E.norm(x.ar).includes(E.norm(q))));
  if (wordF === 'weak') list = list.filter(x => E.strength(x.id) < 0.4); if (wordF === 'due') list = list.filter(x => E.isDue(x.id));
  const back = r => r.due <= E.today() ? 'due now' : (d => d === 1 ? 'back tomorrow' : 'back in ' + d + ' days')(Math.round((new Date(r.due) - new Date(E.today())) / 864e5));
  const row = x => wrow({ ar: x.full ? x.ar : E.vow(x.ar, x), say: x.say || x.ar, tr: x.tr, en: x.en, side: `<div class="bar" title="${Math.round(100 * E.strength(x.id))}% strong"><i style="width:${Math.round(100 * E.strength(x.id))}%"></i></div><small class="mut">${back(S0.items[x.id])}</small>` });
  /* One fold for each unit, the furthest along first. Searching or filtering opens them all. */
  const groups = D.UNITS.map(u => [u, list.filter(x => x.unit === u.id)]).filter(g => g[1].length).reverse();
  Object.keys(KIND).forEach(k => { const xs = list.filter(x => x.ext === k); if (xs.length) groups.push([{ id: k, title: KIND[k] }, xs]); });
  const rest = list.filter(x => !x.ext && !E.unit(x.unit)); if (rest.length) groups.push([{ id: 'other', title: 'Other words' }, rest]);
  const every = !!q || wordF !== 'all', found = list.length; foldRows = {};
  if (every) { let left = wordShow; groups.forEach(g => { g[2] = g[1].length; g[1] = g[1].slice(0, left); left -= g[1].length; }); }
  return `${libHead('mywords', `Every letter, word and phrase you have met: ${total} so far. The bar is how well you know it, and it grows each day you get it right.`)}
  <div class="ctls"><input type="search" id="mq" placeholder="Search English or Arabic" value="${esc(wordQ)}" aria-label="Search my words">${seg('Which words', [['all', 'All'], ['weak', 'Weakest'], ['due', 'Due today']], wordF, 'wf', 'f')}</div>${vowBar()}
  ${groups.filter(g => g[1].length).map(([u, xs, n = xs.length], i) => { const html = () => wlist(xs.map(row), 'sided'), open = every || (u.id in folds ? folds[u.id] : !i); return `<details class="card fold"${open ? ' open' : ''}><summary${every ? '' : ` data-fold="${u.id}"`}><b>${esc(u.title)}</b><span class="mut">${u.n ? `Unit ${esc(u.n)} · ` : ''}${n} item${n === 1 ? '' : 's'}</span></summary>${open ? html() : (foldRows[u.id] = html, '')}</details>`; }).join('') + (every && found > wordShow ? `<div class="tfoot"><button class="btn" data-a="wordmore">Show more</button><span class="mut">${(found - wordShow).toLocaleString()} left</span></div>` : '')
    || `<div class="card"><p class="mut">${total ? 'Nothing matches.' : 'Nothing yet: the words you meet in lessons collect here.'}</p></div>`}`;
}
let suraSel = 'fatiha', wordSel = null;
function quran() {
  if (AL.pray.on()) return AL.pray.page();
  const open = E.unlocked('a2');
  const prayer = `<div class="sec"><h2>The words of the prayer</h2><div class="card">${wlist(D.PRAYER.map(x => wrow({ ar: x.ar, tr: x.tr, en: x.en, note: esc(x.when) })), 'long')}</div></div>`;
  const top = libHead('quran', 'Al-Fātiḥa and al-Ikhlāṣ word by word, and everything you say in the prayer. For every surah, <a href="#surah">read the Qur’an</a>.') + AL.pray.way();
  if (!open) return `${top}<div class="card"><h3>These two surahs open with Branch A</h3><p>You can study them word by word when you reach Unit A2 (after Unit 5 and A1). You need to read vowelled text first, or the words are just shapes.</p><button class="btn b" data-a="unit" data-u="${E.unlocked('a1') ? 'a1' : 'u5'}">Go to ${E.unlocked('a1') ? 'A1' : 'Unit 5'}</button></div>${prayer}`;
  const s = D.SURAS[suraSel];
  const w0 = wordSel ? s.ayat[wordSel[0]][wordSel[1]] : null;
  return `${top}
  <div class="ctls">${seg('Sura', Object.entries(D.SURAS).map(([k, v]) => [k, `${esc(v.name)} <small>${esc(v.en)}</small>`]), suraSel, 'sura', 's')}</div>
  <div class="card sura" data-sura="${suraSel}">${s.ayat.map((ay, ai) => `<div class="ayah">${ay.map((wd, wi) => `<span role="button" tabindex="0" class="w${wordSel && wordSel[0] === ai && wordSel[1] === wi ? ' on' : ''}" data-a="qw" data-ai="${ai}" data-wi="${wi}">${esc(wd[0])}</span>`).join(' ')} <span class="ayn">﴿${(ai + 1).toLocaleString('ar-EG')}﴾</span></div>`).join('')}
  <div class="note gold gloss">${w0 ? `<span class="ar">${esc(w0[0])}</span> <span class="tr">${esc(w0[1])}</span> <b>${esc(w0[2])}</b>${w0[3] ? ` <span class="mut">root ${mix(w0[3])}</span>` : ''}` : 'Point at a word for its meaning, or tap it for its root too. Select a verse to read it in English.'}</div>
  <div class="tfoot"><button class="btn sm" data-a="recite" data-s="${suraSel === 'fatiha' ? 1 : 112}">${I('play')} Listen</button><span class="mut">Recited by Shaikh Muhammad Ayyub (King Fahd Complex). Single words use a device voice. The text was typed for study and no scholar has checked it: compare it with a printed muṣḥaf.</span></div></div>${prayer}`;
}
let phraseQ = '';
function registerSec() {
  return `<p class="mut">The same thing said at different levels. You’ll read the first line, hear the last, and want to recognise all of them.</p><div class="grid g2">${D.REGISTER.map(r => `<div class="card"><h3>${esc(r.t)}</h3><p class="mut">${esc(r.en)}</p>${wlist(r.rows.map(([lab, ar, tr]) => `<li class="wr"><span class="w-lead">${esc(lab)}</span><div class="w-ar"><span class="ar">${esc(ar)}</span><span class="tr">${esc(tr)}</span></div>${say(ar)}</li>`))}<p class="why">${mix(r.why)}</p></div>`).join('')}</div>`;
}
function three(q) {
  const rows = D.THREE.filter(t => !q || t.some(x => String(x).toLowerCase().includes(q)) || (E.norm(q) && t.some(x => E.norm(x).includes(E.norm(q)))));
  if (!rows.length) return '';
  const cell = (ar, tr, tag) => `<td data-l="${TAGN[tag]}"><span role="button" tabindex="0" class="tap" data-a="say" data-t="${esc(ar)}"><span class="ar">${esc(tag === 'fusha' ? E.vow(ar, { tag }) : ar)}</span></span><span class="tr">${esc(tr)}</span></td>`;
  return `<p class="mut">Where all three match, you only need to learn it once. Tap a phrase to hear it.</p><div class="card scroll"><table class="conj three"><thead><tr><th>Meaning</th><th>Fuṣḥā</th><th>Egyptian</th><th>Levantine</th></tr></thead><tbody>${rows.map(t => `<tr><td><b>${esc(t[0])}</b></td>${cell(t[1], t[2], 'fusha')}${cell(t[3], t[4], 'egy')}${cell(t[5], t[6], 'lev')}</tr>`).join('')}</tbody></table></div>`;
}
let phraseTab = 'three';
function phrases() {
  const V = D.VOCAB, sets = [['fusha', 'Everyday Fuṣḥā', V.u6, 'Unit 6'], ['egy', 'Egyptian', [].concat(V.egy1, V.egy2, V.egy3, V.egy4, V.egy5), 'Branch B'], ['lev', 'Levantine', [].concat(V.lev1, V.lev2), 'Branch C'], ['prayer', 'Prayer', D.PRAYER, 'Branch A']];
  const q = phraseQ.toLowerCase();
  const m = x => !q || x.en.toLowerCase().includes(q) || x.tr.toLowerCase().includes(q) || (E.norm(q) && E.norm(x.ar).includes(E.norm(q)));
  const list = xs => `<div class="card">${wlist(xs.map(x => wrow({ ar: E.vow(x.ar, x), say: x.ar, tr: x.tr, en: x.en })), 'long')}</div>`;
  /* A search looks through every part; otherwise one part shows at a time. */
  const found = q ? [['Three ways', three(q)], ['One idea, three ways', AL.ideas.html(q)], ...sets.map(([, t, xs]) => [t, xs.some(m) && list(xs.filter(m))])].filter(x => x[1]) : null;
  const set = sets.find(x => x[0] === phraseTab);
  return `${libHead('phrases', 'Everyday phrases in Fuṣḥā, Egyptian and Levantine, side by side or one at a time.')}
  <div class="ctls"><input type="search" id="pq" placeholder="Search every phrase" value="${esc(phraseQ)}" aria-label="Search phrases">${q ? '' : seg('Part of the phrasebook', [['three', 'Side by side'], ['ideas', 'One idea, three ways'], ['ladder', 'Formal to street'], ...sets.map(([k, t]) => [k, esc(t)])], phraseTab, 'ptab', 'p')}</div>${vowBar()}
  <div id="plist">${found ? found.map(([t, h]) => `<div class="sec"><h2>${esc(t)}</h2>${h}</div>`).join('') || '<div class="card"><p class="mut">Nothing matches.</p></div>'
    : phraseTab === 'three' ? three('') : phraseTab === 'ideas' ? AL.ideas.html() : phraseTab === 'ladder' ? registerSec() : `<p class="mut">${set[2].length} phrases, taught in ${set[3]}.${phraseTab === 'lev' ? ' ' + esc(D.DIALECT_NAMES.lev) + '.' : ''}</p>${list(set[2])}`}</div>`;
}



/* ---------- Grammar reference ---------- */
let gAns = {};
const gcheck = id => { const c = D.GCHECK[id]; if (!c) return ''; const got = gAns[id];
  return `<div class="gchk"><p><b>Quick check</b> ${mix(c[0])}</p><div class="chips">${c[1].map((o, i) => `<button class="btn sm${got == null ? '' : i === c[2] ? ' right' : i === got ? ' wrong' : ''}" data-a="gchk" data-g="${id}" data-i="${i}" ${got == null ? '' : 'disabled'}>${mix(o)}</button>`).join('')}</div>${got == null ? '' : `<p>${got === c[2] ? '✓' : '✗'} ${mix(c[3])}</p>${got === c[2] ? '' : AL.why.box({ q: c[0], right: c[1][c[2]], mine: c[1][got], about: c[3] })}`}</div>`; };
const unitTag = id => { const u = E.unit(id); if (!u) return ''; const ok = E.passed(id); return `<span class="${ok ? 'tag-done' : 'tag-unit'}">${ok ? '✓ ' : ''}Unit ${esc(u.n)}</span>`; };
let gLevel = null;
function grammar() {
  const lv = ['Pre-A1', 'A1', 'A2', 'B1', 'B2'], at = l => D.GRAMMAR.filter(g => g.level === l);
  /* Opens at the first level with something still to pass. */
  const cur = gLevel || lv.find(l => at(l).some(g => g.units.some(u => E.unit(u) && !E.passed(u)))) || lv[0];
  return `${libHead('grammar', 'Every grammar point in the course, in the order you meet it. Each one names the unit that drills it.')}
  <div class="ctls">${seg('Level', lv.map(l => [l, l]), cur, 'glevel', 'l')}</div>
  <div class="grid g2">${at(cur).map(g => `<div class="card gram"><div class="chead"><h3>${esc(g.title)}</h3><div class="row">${g.units.map(unitTag).join('')}</div></div>
    <p>${mix(g.sum)}</p>${wlist(g.ex.map(e => wrow({ ar: E.vow(e[0], { tag: 'fusha' }), say: e[0].replace(/[←/]/g, ' '), tr: e[1], en: e[2] })))}${gcheck(g.id)}${g.id === 'g-case' ? '<p><a class="btn sm" href="#endings">Practise case endings</a></p>' : ''}</div>`).join('')}</div>`;
}

/* ---------- Verb forms I–X ---------- */
/* Verb forms: every part is on until you turn it off, and the choice is kept. */
const VSECS = [['forms', 'The ten forms'], ['look', 'What to look for'], ['weak', 'Weak verbs']];
const vOn = k => !(S().settings.formsHide || []).includes(k);
const vSwitches = (label, items) => `<div class="onoff" role="group" aria-label="${esc(label)}">${items.map(([k, l]) => `<button role="switch" aria-checked="${vOn(k)}" data-a="vsec" data-k="${esc(k)}"><i></i>${esc(l)}</button>`).join('')}</div>`;
function forms() {
  const weak = D.WEAKV.map(v => ['weak-' + v.t, v.t]), shown = D.WEAKV.filter(v => vOn('weak-' + v.t));
  return `${libHead('forms', 'The same root can go through about ten patterns, and each one shifts the meaning in a predictable way. Learn the shapes and you can guess a verb you have never seen.')}
  <div class="ctls"><span class="mut">Show</span>${vSwitches('Sections to show', VSECS)}</div>
  ${VSECS.some(([k]) => vOn(k)) ? '' : '<p class="card mut">Every section is off. Turn one on above to see it.</p>'}${vOn('forms') ? `${E.unlocked('u23') ? '' : `<p class="note gold">Unit ${esc(E.unit('u23').n)} drills these. The table is here so you can start recognising them.</p>`}
  <div class="card scroll"><table class="vforms"><thead><tr><th>Form</th><th>What it adds</th><th class="end">Pattern<small>past · present · noun · doer</small></th><th class="end">Example</th><th></th></tr></thead><tbody>${D.VFORMS.map(f => `<tr>
    <td><b class="roman">${esc(f.n)}</b></td><td>${esc(f.m)}</td>
    <td class="w-ar"><span class="ar">${f.p.map(esc).join(' · ')}</span></td>
    <td class="w-ar"><span class="ar">${f.ex.map(esc).join(' · ')}</span><span class="tr">${esc(f.tr)}</span><small class="mut">${esc(f.en)}</small></td><td>${say(f.ex.filter(x => x[0] !== '(').join('، '), 'Play ' + f.en)}</td></tr>`).join('')}</tbody></table><p class="tfoot mut">Form I has no fixed verbal noun: each verb has its own.</p></div>` : ''}
  ${vOn('look') ? `<div class="sec"><h2>What to look for</h2><div class="grid g3"><div class="card"><h3>Spot the form</h3><p>Look at what is added to the three root letters: a doubled middle (II), ā after the first (III), a- in front (IV), ta- (V, VI), in- (VII), a t after the first letter (VIII), ista- (X).</p></div>
  <div class="card"><h3>The present gives it away</h3><p>Forms II, III and IV start the present with <b>yu-</b> (yuʿallimu, yusāʿidu, yursilu). All the others start with <b>ya-</b>.</p></div>
  <div class="card"><h3>The doer starts with mu-</h3><p>From Form II on, put mu- on the present stem to get the person who does it: muʿallim (teacher), mutaʿallim (learner), mustakhdim (user).</p></div></div></div>` : ''}
  ${vOn('weak') ? `<div class="sec"><h2>Weak verbs</h2><p class="lead">When a root contains ${mix('و')}, ${mix('ي')} or a hamza, or ends in two identical letters, the vowels shift. Five families cover almost every case; each changes in the same places.</p>${vSwitches('Weak verbs to show', weak)}<div class="grid g2">${shown.map(v => `<div class="card"><div class="chead"><h3>${esc(v.t)}</h3><span class="ar">${esc(v.ar)}</span></div><p>${mix(v.rule)}</p><p class="mut">Example root ${mix(v.root)}, ${esc(v.en)}</p>${wlist(v.f.map(f => wrow({ ar: f[1], tr: f[2], en: f[0] })))}</div>`).join('')}</div></div>` : ''}`;
}

/* ---------- Top 10,000 news words ---------- */
let topBand = 0, topQ = '', topNew = false, topShow = 100, knownSet = null, knownAt = -1;
const BANDS = [[1, 100], [101, 500], [501, 1000], [1001, 2000], [2001, 5000], [5001, 10000]];
const freqKnown = () => E.once('known', () => {
  const n = Object.keys(S().items).length; if (knownSet && knownAt === n) return knownSet;
  knownSet = new Set(); knownAt = n;
  Object.keys(S().items).forEach(id => { const it = E.ITEMS[id]; if (!it || ['letter', 'mark', 'pair'].includes(it.kind) || it.tag === 'egy' || it.tag === 'lev') return; E.norm(it.ar).split(' ').forEach(w => { if (w.length > 1) { knownSet.add(w); knownSet.add(w.replace(/^ال/, '')); } }); });
  return knownSet;
});
const knownAs = (k, K) => K.has(k) || K.has(k.replace(/^ال/, '')) || K.has(k.replace(/^و/, '')) || K.has(k.replace(/^وال/, '')), isKnown = (ar, K) => knownAs(E.norm(ar), K);
/* The plain spelling of word i of the list, worked out once. */
const plain = [], plainOf = i => plain[i] || (plain[i] = E.norm(window.AL_FREQ[i][0]));
E.knowsNews = ar => isKnown(ar, freqKnown());
E.topCoverage = top => { const F = window.AL_FREQ || []; const K = freqKnown(); let c = 0; for (let i = 0; i < Math.min(top, F.length); i++) if (knownAs(plainOf(i), K)) c++; return c; };
function topWords() {
  const F = window.AL_FREQ || []; const K = freqKnown();
  const top = libHead('top', 'The words that appear most often in Arabic news, ranked: how much of real written Arabic you already cover, and which common words to learn next.');
  if (!F.length) return `${top}<p class="mut">The word list didn’t load.</p>`;
  const [a, b] = BANDS[topBand]; const q = topQ.trim(), qa = E.norm(q), ql = q.toLowerCase();
  let rows = []; F.forEach((r, i) => { const rank = i + 1; if (q ? !((qa && plainOf(i).includes(qa)) || (!qa && r[1].toLowerCase().includes(ql))) : (rank < a || rank > b)) return; const kn = knownAs(plainOf(i), K); if (topNew && kn) return; rows.push([rank, r, kn]); });
  const total = rows.length, short = !AL.load.has('freq') && (q || topBand > 3); rows = rows.slice(0, topShow);
  if (short) AL.load.file('freq').then(ok => { if (!ok) AL.toast('The rest of the words didn’t load. Check your connection and try again.'); });
  const cov = [100, 500, 1000, 2000].map(n => [n, E.topCoverage(n)]);
  return `${top}
  <div class="grid covgrid">${cov.map(([n, c]) => `<div class="card"><div class="mut">Top ${n.toLocaleString()}</div><b class="num">${c}</b> <span class="mut">known</span><div class="bar"><i style="width:${Math.round(100 * c / n)}%"></i></div></div>`).join('')}</div>
  ${topQ.trim() ? '' : AL.practice.strip(topBand)}
  <div class="ctls"><input type="search" id="tq" placeholder="Search all 10,000" value="${esc(topQ)}" aria-label="Search the word list">${q ? '' : seg('Rank', BANDS.map(([x, y], i) => [i, `${x.toLocaleString()}–${y.toLocaleString()}`]), topBand, 'topband', 'i')}
    <button class="btn sm ${topNew ? 'b' : ''}" data-a="topnew" aria-pressed="${topNew}">Only words I don’t know</button></div>
  <div class="card">${rows.length ? wlist(rows.map(([rank, r, kn]) => `<li class="wr"><span class="w-lead rank">${rank}</span><div class="w-en">${r[1] ? mix(r[1]) : '<span class="mut">meaning not in the dictionary</span>'}</div>${kn ? '<div class="w-side have">✓ <span>known</span></div>' : ''}<div class="w-ar"><span class="ar">${esc(r[0])}</span></div>${say(r[0])}</li>`), 'news') : `<p class="mut">${short ? 'Opening the words…' : 'No words match.'}</p>`}
  ${total > topShow ? `<div class="tfoot"><button class="btn" data-a="topmore">Show more</button><span class="mut">${(total - topShow).toLocaleString()} left</span></div>` : ''}</div>
  <details class="card fold about"><summary><b>About this list</b></summary><p>It counts word forms in news text (2020–2022), so it leans to politics and the economy, and the same word can appear with and without al-. The words are unvowelled, as in newspapers. The meanings of the first 500 were written for this course and are waiting for a teacher’s check. The rest were extracted by machine from English Wiktionary and no one has checked them: one can belong to a different word spelled the same way. “Known” counts the Standard Arabic words in your lessons, so dialect words aren’t matched.</p><p class="mut">Ranks: Leipzig Corpora Collection (CC BY 4.0). Meanings: Wiktionary contributors (CC BY-SA 4.0); this list is shared under the same licence.</p></details>`;
}

/* ---------- Stories: graded reading and listening ---------- */
const TAGN = { fusha: 'Fuṣḥā', egy: 'Egyptian', lev: 'Levantine' };
let storySel = null, sAt = -1, sMode = 'read', sTok = null, sEn = {}, sAllEn = false, sReveal = {}, sAns = {}, sDone = null, sLook = new Set(), sMore = false;
const hash = t => { let h = 2166136261; for (const c of t) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } h ^= h >>> 13; h = Math.imul(h, 2654435761); return (h ^ (h >>> 16)) >>> 0; };
const qOrder = (st, qi) => st.qs[qi][1].map((o, i) => i).sort((a, b) => hash(st.id + qi + a) - hash(st.id + qi + b));
const storyRec = id => (S().stories || {})[id] || {};
const newCount = st => new Set([].concat(...E.pieces(st)).filter(p => p.src === 'new').map(p => E.norm(p.text))).size;
function storyNudge() {
  const m = AL.coach.offers('data-ms') ? null : AL.mystery.next(), box = m ? `<div class="card nudge"><div><p class="over">Mystery</p><h3>${esc(m.t)}</h3><p class="mut">${esc(m.about)}</p></div><button class="btn" ${m.go}>${m.begun ? 'Carry on' : 'Choose a case'}</button></div>` : ''; if (m && m.begun) return box;
  const st = D.STORIES.find(x => E.storyOpen(x) && !storyRec(x.id).read);
  if (!st) return box;
  return `<div class="card nudge"><div><p class="over">New story · ${esc(TAGN[st.tag])}</p><h3>${esc(st.t)}</h3><span class="ar">${esc(st.ar)}</span></div><div class="row"><button class="btn" data-a="story" data-s="${st.id}" data-m="read">Read it</button><button class="btn" data-a="story" data-s="${st.id}" data-m="listen">Listen first</button></div></div>`;
}
/* The shelves of stories: shut to begin with, and each stays as it was left while the app is open. */
const shelves = new Set();
const shelf = (k, name, n, html) => `<details class="card fold shelf" data-shelf="${k}"${shelves.has(k) ? ' open' : ''}><summary><b>${name}</b><span class="mut">${n}</span></summary><div class="shelf-in">${html}</div></details>`;
document.addEventListener('toggle', e => { const k = e.target.dataset && e.target.dataset.shelf; if (k) shelves[e.target.open ? 'add' : 'delete'](k); }, true);
function stories() {
  if (storySel) return storyReader(D.STORIES.find(x => x.id === storySel));
  const open = D.STORIES.filter(E.storyOpen), shut = D.STORIES.filter(st => !E.storyOpen(st));
  const facts = st => `${st.lines.length} lines · ${newCount(st)} new word${newCount(st) === 1 ? '' : 's'}${newCount(st) > 12 ? ' · <b>challenge</b>' : ''}`;
  const card = st => { const r = storyRec(st.id); return `<div class="card story-card"><div class="chead"><div><span class="tag-${st.tag}">${esc(TAGN[st.tag])}</span><h3>${esc(st.t)}</h3></div><span class="ar">${esc(st.ar)}</span></div>
    ${AL.reads.badge(st)}<p class="mut" style="margin-top:8px">${facts(st)}${r.read ? ` · read ${r.read}%` : ''}${r.listen ? ` · by ear ${r.listen}%` : ''}</p>
    <div class="row"><button class="btn sm ${r.read ? '' : 'p'}" data-a="story" data-s="${st.id}" data-m="read">${r.read ? 'Read again' : 'Read'}</button><button class="btn sm" data-a="story" data-s="${st.id}" data-m="listen">Listen first</button></div></div>`; };
  const set = open.filter(st => st.set === 'common'), short = open.filter(st => st.set === 'short'), rest = open.filter(st => !st.set), ofSet = D.STORIES.filter(st => st.set === 'common').length;
  const easy = AL.reads.easiest(3), done = st => { const r = storyRec(st.id); return [r.read && `read ${r.read}%`, r.listen && `by ear ${r.listen}%`].filter(Boolean).join(' · '); };
  const btns = (st, main) => `<div class="row"><button class="btn sm${main ? ' p' : ''}" data-a="story" data-s="${st.id}" data-m="read">${storyRec(st.id).read ? 'Again' : 'Read'}</button><button class="btn sm" data-a="story" data-s="${st.id}" data-m="listen">Listen first</button></div>`;
  return `${libHead('stories', 'Tap any word to see what it means. Start with the texts you know nearly all of: you pick up more from those.')}
  ${easy.length ? `<section class="easiest"><h2>Easiest for you now</h2><div class="easyrow">${easy.map(st => `<div class="card">${AL.reads.badge(st)}<h3>${esc(st.t)}</h3><span class="ar">${esc(st.ar)}</span><p class="mut" style="margin:0">${st.lines.length} lines · ${esc(TAGN[st.tag])}</p>${btns(st, true)}</div>`).join('')}</div></section>` : ''}
  ${AL.timed.card()}<div class="shelves">${set.length ? shelf('common', 'Common words, story by story', `${set.length} of ${ofSet}`, `<p class="mut">Read these in order. Each one brings in four or five of the commonest Arabic words, and later ones use most of them again. The Arabic has not been checked by a teacher yet.</p><div class="grid g2">${set.map(card).join('')}</div>`) : ''}
  ${short.length ? shelf('short', 'Short reads', short.length, `<p class="mut">Texts of five lines, made of words from your units. ${short.length < D.STORIES.filter(st => st.set === 'short').length ? 'More open as you pass units. ' : ''}The Arabic has not been checked by a teacher yet.</p>${wlist(AL.reads.byEase(short).map(st => `<li class="wr"><div class="w-en"><b>${esc(st.t)}</b><small>${done(st)}</small></div><div class="w-side">${AL.reads.badge(st)}</div><div class="w-ar"><span class="ar">${esc(st.ar)}</span></div>${btns(st)}</li>`), 'sided shorts')}`) : ''}
  ${rest.length ? shelf('more', set.length || short.length ? 'More stories' : 'Stories', rest.length, `<div class="grid g2">${rest.map(card).join('')}</div>`) : ''}
  ${shut.length ? shelf('later', 'Opening later', shut.length, `<p class="mut">Each story opens when you pass the unit it builds on.</p><ul class="wlist sided">${shut.map(st => { const u = E.unit(st.req); return `<li class="wr"><div class="w-en"><b>${esc(st.t)}</b><small>${facts(st)}</small></div><div class="w-side"><span class="tag-${st.tag}">${esc(TAGN[st.tag])}</span></div><div class="w-ar"><span class="ar">${esc(st.ar)}</span><small class="mut">After Unit ${esc(u ? u.n : st.req)}</small></div></li>`; }).join('')}</ul>`) : ''}</div>`;
}
function storyReader(st) {
  const P = E.pieces(st), r = storyRec(st.id), listen = sMode === 'listen';
  const disp = t => st.tag === 'fusha' ? E.vow(t, { tag: 'fusha' }) : t;
  const lines = st.lines.map((l, li) => {
    const hidden = listen && !sReveal[li] && !sDone;
    const text = hidden ? `<span class="mut" style="font-size:15px">Line ${li + 1}: listen, then answer below</span>` : P[li].map((p, pi) => `<span role="button" tabindex="0" class="tok ${p.src}${sTok && sTok[0] === li && sTok[1] === pi ? ' on' : ''}" data-a="tok" data-l="${li}" data-p="${pi}">${esc(disp(p.text))}${AL.lines.under() && p.en ? `<small>${esc(p.en)}</small>` : ''}</span>`).join(' ');
    return `<div class="sline${li === sAt ? ' here' : ''}">${l[0] ? `<div class="spk ar">${esc(l[0])}</div>` : ''}<div class="stext${hidden ? '' : ' ar'}">${text}</div>
      <div class="sctl"><button class="play sm" data-a="say" data-t="${esc(l[1])}" aria-label="Play line ${li + 1}">${I('play')}</button>${hidden ? `<button class="btn sm" data-a="sreveal" data-l="${li}">Show text</button>` : `<button class="btn sm${sEn[li] || sAllEn ? ' b' : ''}" data-a="lineen" data-l="${li}" aria-pressed="${!!(sEn[li] || sAllEn)}">English</button>${AL.lines.aloud(l[1])}`}</div>
      ${!hidden && (sEn[li] || sAllEn) ? `<div class="sen">${esc(l[3])}<div class="tr" style="font-size:14px">${esc(l[2])}</div></div>` : ''}</div>`;
  }).join('');
  let gl = '';
  if (sTok) { const p = P[sTok[0]] && P[sTok[0]][sTok[1]]; if (p) {
    const why = { known: p.phrase ? 'A phrase you know' : 'A word you know', form: p.base ? `A form of <span class="ar" style="font-size:20px">${esc(p.base.ar)}</span> (${esc(p.base.en)})` : 'A form of a word you know', phrase: 'From a phrase you know', common: 'A common word', new: 'New word', name: 'A name' }[p.src] || '';
    const canAdd = p.id && E.ITEMS[p.id] && !E.seen(p.id);
    gl = `<div class="glossbar card" role="status"><div style="flex:1;min-width:0"><div class="row" style="gap:10px;align-items:baseline"><span class="ar" style="font-size:30px">${esc(p.text.replace(/[؟،.!:]/g, ''))}</span>${p.tr ? `<span class="tr">${esc(p.tr)}</span>` : ''}</div><b>${esc(p.en || '')}</b><div class="mut" style="font-size:13px">${why}</div></div>
      <div class="row" style="gap:6px"><button class="play sm" data-a="say" data-t="${esc(p.ar || p.text)}" aria-label="Play">${I('play')}</button>${canAdd ? `<button class="btn sm" data-a="learnword" data-id="${esc(p.id)}">Add to review</button>` : ''}<button class="btn sm" data-a="tokx" aria-label="Close">${I('x')}</button></div>${(h => h.trim() ? `<details class="gmore"${sMore ? ' open' : ''}><summary data-a="tokmore">More about this word</summary>${h}</details>` : '')(AL.lines.about(AL.reads.wordId(p, st), st.lines[sTok[0]][1]))}</div>`;
  } }
  const qs = st.qs.map((q, qi) => `<div class="sq"><p style="margin:0 0 8px"><b>${qi + 1}. ${esc(q[0])}</b></p><div class="chips">${qOrder(st, qi).map(o => { const pick = sAns[qi] === o; const cls = sDone ? (o === 0 ? ' right' : pick ? ' wrong' : '') : pick ? ' b' : ''; return `<button class="btn sm${cls}" data-a="sq" data-q="${qi}" data-o="${o}" ${sDone ? 'disabled' : ''} aria-pressed="${pick}">${esc(q[1][o])}</button>`; }).join('')}</div>${sDone && sAns[qi] !== 0 ? AL.why.box({ q: `A question about a short text: ${q[0]}`, right: q[1][0], mine: q[1][sAns[qi]], about: `The text: ${st.lines.map(l => `${l[1]} (${l[3]})`).join(' ')}`, tag: st.tag }) : ''}</div>`).join('');
  const all = st.qs.every((q, qi) => sAns[qi] !== undefined);
  const unread = D.STORIES.filter(x => x.id !== st.id && E.storyOpen(x) && !storyRec(x.id).read), next = unread.find(x => x.set === st.set) || unread[0];
  return `<header class="phead"><div class="ptop"><button class="crumb" data-a="storyback">All stories</button>${seg('Mode', [['read', 'Read'], ['listen', 'Listen first']], listen ? 'listen' : 'read', 'smode', 'm')}</div>
    <div class="chead"><div><span class="tag-${st.tag}">${esc(TAGN[st.tag])}</span><h1>${esc(st.t)}</h1></div><span class="ar">${esc(st.ar)}</span></div>
    <p class="lead">${listen ? 'First guess from the title what happens. Listen to the whole text once, jotting down words you catch. Then listen again and answer, and only show the text to check.' : 'Tap any word for its meaning. Words with <span class="tok new">this underline</span> are new; ones with <span class="tok form">this underline</span> are forms of words you know. Words you tap come back in your reviews.'}${st.set ? ' Not yet checked by a teacher.' : ''}</p>${AL.reads.badge(st)}</header>
  <div class="ctls">${st.tag === 'fusha' && !listen ? vowBar() : ''}${!listen ? `${AL.lines.underBtn()}<button class="btn sm${sAllEn ? ' b' : ''}" data-a="allen" aria-pressed="${sAllEn}">${sAllEn ? 'Hide' : 'Show'} all English</button>` : `<button class="btn sm" data-a="sreveal" data-l="all">Show all the text</button>`}
    <span class="row" role="group" aria-label="Listen line by line"><button class="btn sm${sAt < 0 ? '' : ' b'}" data-a="snext">${I('play')} ${sAt < 0 ? 'Listen line by line' : sAt + 1 < st.lines.length ? `Next line (${sAt + 2} of ${st.lines.length})` : 'From the start'}</button>${sAt < 0 ? '' : '<button class="btn sm" data-a="sagain">Again</button>'}</span></div>
  <div class="card story" data-story="${st.id}">${lines}</div>${gl}
  ${st.words && (!listen || sDone) ? `<div class="sec"><h2>Common words in this story</h2><p class="lead">Each with another sentence to read. Later stories use most of them again.</p><div class="card" data-story="${st.id}">${wlist(st.words.flatMap(([ar, tr, en, ex, exTr, exEn]) => [wrow({ ar, tr, en }), `<li class="wr eg"><div class="w-en">${esc(exEn)}</div><div class="w-ar"><span class="ar">${esc(disp(ex))}</span><span class="tr">${esc(exTr)}</span></div>${say(ex)}</li>`]), 'cw')}</div></div>` : ''}
  <div class="sec"><h2>Check your understanding</h2><div class="card">${qs}
    ${sDone ? `<div class="note gold" style="margin-top:12px"><b>${sDone.c} of ${st.qs.length} right.</b> ${sDone.pts > 0 ? `+${sDone.pts} points. ` : sDone.c < st.qs.length ? 'Read it again and try once more. ' : ''}${listen ? 'Now read it with the text to check what you missed. ' : ''}${sDone.kept ? `${sDone.kept === 1 ? 'The word you looked up comes' : `${sDone.kept} words you looked up come`} back in your reviews.` : ''}</div>
      <div class="row" style="margin-top:12px">${listen ? `<button class="btn" data-a="smode" data-m="read">Read along</button>` : ''}<button class="btn" data-a="sretry">Try the questions again</button>${next ? `<button class="btn p" data-a="story" data-s="${next.id}" data-m="read">Next story: ${esc(next.t)}</button>` : ''}${AL.steps.back()}</div>${AL.retell.offer(st)}`
      : `<button class="btn p" data-a="ssubmit" style="margin-top:12px" ${all ? '' : 'disabled'}>Check my answers</button>`}</div></div>
  ${r.read || r.listen ? `<p class="mut">Best so far: read ${r.read || 0}% · by ear ${r.listen || 0}%</p>` : ''}`;
}

/* ---------- Skills dashboard ---------- */
/* Two parts: the level and what to work on next (Me), and the six skills with what you can do (Me, Skills). */
const CANDO = [['u5', 'Read any Arabic word with its vowel marks'], ['u6', 'Greet people and introduce yourself'], ['u11', 'Describe things: big, new, beautiful'], ['u12', 'Say where things are'], ['u13', 'Talk about your family and your studies'], ['u14', 'Count and ask the time'], ['u17', 'Talk about past, present and future'], ['u20', 'Make plans and invite someone'], ['u21', 'Tell a short story about the past'], ['u24', 'Read signs and notices'], ['u25', 'Write a formal email'], ['u27', 'Rescue a conversation when you get lost'], ['b2', 'Take a taxi in Cairo'], ['b3', 'Order breakfast in an Egyptian café'], ['d1', 'Explain where it hurts'], ['read3', 'Read a short story'], ['listen2', 'Follow a short conversation by ear']];
function skillParts() {
  const s = S(), st = s.stories || {}, sk = s.skills || {};
  const trunk = D.UNITS.filter(u => !u.branch), tp = trunk.filter(u => E.passed(u.id)).length;
  const band = [['u5', 'Pre-A1', 'learning the script'], ['u13', 'A1, early', 'first conversations'], ['u18', 'A1', 'everyday basics'], ['u22', 'A2', 'plans, stories and reasons'], ['u28', 'B1, early', 'work, news and longer texts']].find(b => !E.passed(b[0])) || [null, 'B1', 'every unit passed'];
  const letters = Object.keys(D.LETTERS).filter(c => E.seen('L' + c)).length;
  const words = E.measures();
  const read = Object.values(st).filter(r => (r.read || 0) >= 75).length, heard = Object.values(st).filter(r => (r.listen || 0) >= 75).length;
  const open = D.STORIES.filter(E.storyOpen).length;
  const tiles = {
    script: [`${letters}<small> / 28 letters</small>`, 'Shapes, joining and vowel marks', '#letters', 'Letters'],
    vocab: [`${words.met}<small> words and phrases met</small>`, `${words.learned} learned · ${E.topCoverage(1000)} of the top 1,000 news words`, 'daily', 'Daily 5'],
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
  const level = `<div class="card skillhead"><div><div class="mut">Level</div><b style="font-size:26px">${esc(band[1])}</b> <span class="mut">${esc(band[2])}</span><div class="bar" style="margin-top:8px;max-width:360px"><i style="width:${Math.round(100 * tp / trunk.length)}%"></i></div><small class="mut">${tp} of ${trunk.length} main units passed</small></div>
    ${focus ? `<div class="note gold" style="margin:0;max-width:420px"><b>Focus next: ${esc(name(focus))}.</b> ${scored.length && focus === scored[0][0] && scored[0][1] < 0.75 ? `Your last answers were ${Math.round(100 * scored[0][1])}% right, your lowest skill.` : 'You have barely practised it yet.'} <a href="${tiles[focus][2].startsWith('#') ? tiles[focus][2] : '#review'}"${tiles[focus][2].startsWith('#') ? '' : ` data-a="${tiles[focus][2]}"`}>${esc(tiles[focus][3])} →</a></div>` : ''}</div>`;
  const six = `<div class="grid g3 skills" data-b="six">${accs.map(([k, a, n]) => { const t = tiles[k]; const go = t[2].startsWith('#') ? `<a class="btn sm" href="${t[2]}">${esc(t[3])}</a>` : `<button class="btn sm" data-a="${t[2]}" ${t[2] === 'ear' && !E.unlocked('u3') ? 'disabled' : ''}>${esc(t[3])}</button>`;
    return `<div class="card skill${focus === k ? ' focus' : ''}" data-bi="${k}"><div class="row" style="justify-content:space-between"><b>${esc(name(k))}</b>${go}</div><div class="big">${t[0]}</div><div class="mut" style="font-size:13px">${esc(t[1])}</div>
    ${a === null ? `<div class="mut" style="font-size:13px;margin-top:8px">${n ? 'A few more answers to score it' : 'Not practised yet'}</div>` : `<div class="row" style="margin-top:8px;gap:8px"><div class="bar" style="flex:1"><i style="width:${Math.round(100 * a)}%;background:${a >= 0.8 ? 'var(--sage-d,var(--lapis))' : a >= 0.6 ? 'var(--gold)' : 'var(--orange)'}"></i></div><small>${Math.round(100 * a)}%</small></div><div class="mut" style="font-size:12px">last ${Math.min(40, n)} answers · ${n} in all</div>`}</div>`; }).join('')}</div>
  <div class="sec" data-b="can"><h2>What you can do</h2><div class="card"><ul class="cando">${can.map(([ok, t]) => `<li class="${ok ? 'ok' : ''}"><span aria-hidden="true">${ok ? '✓' : '○'}</span> ${esc(t)}${ok ? '' : ' <span class="mut">(not yet)</span>'}</li>`).join('')}</ul></div></div>`;
  return { level, six };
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
let chat = { scen: null, msgs: [], busy: false }, variety = S().settings.oneArabic || 'egy';
const VARIETY = { fusha: 'Fuṣḥā', egy: 'Egyptian', lev: 'Levantine' };
let scenG = 'day', way = null;   /* how to talk: 'call', 'type' or 'minute' */
const wayNow = () => way || (E.canAI() ? 'call' : 'minute');
AL.talk = { variety: () => variety };
function talk() {
  const after = () => block('missions', AL.missions.entry()) + block('tutor', AL.teacher.call(variety));
  if (AL.call.on()) return `${pageHead('', null, 'talk', 'Talk', '')}${AL.call.page()}`;
  const w = wayNow(), ways = seg('How to talk', [['call', 'Phone call'], ['type', 'Type'], ['minute', '60-second answer']], w, 'way', 'v');
  if (w === 'minute') return `${pageHead('', null, 'talk', 'Talk', '')}${AL.minute.on() ? '' : `<div class="ctl">${ways}</div>`}${AL.minute.page()}${AL.minute.on() ? '' : after()}`;
  const ai = E.canAI(), scene = SCEN.find(s => s.id === chat.scen);
  return `${pageHead('', null, 'talk', 'Talk', w === 'call' ? 'Pick a scene and Claude rings. Speak, listen to the answer, and get your corrections when you hang up.' : 'Claude plays a partner who uses only the Arabic you have unlocked, corrects you gently and gives you the next thing to say.')}
  ${scene ? '' : `<div class="ctl">${ways}</div>`}
  ${!ai && appHere() && S().settings.ai !== false ? `<div class="card"><h3>Conversation needs Claude</h3><p>The partner runs on Claude with your own Anthropic API key. What you use is billed to that account. The rest of the app works without it.</p><button class="btn p" data-a="app" data-do="setKey">Add a key</button></div>`
    : !ai ? `<div class="card"><h3>Conversation needs Claude</h3><p>The partner works when this page is open on claude.ai or in the Claude app and you allow it to ask Claude. ${E.S().settings.ai === false ? 'You turned it off in Me → Settings.' : 'It isn’t available in this view.'}</p></div>`
    : scene ? `<div class="card"><div class="chead"><div><p class="over">${VARIETY[variety]}</p><h2>${esc(scene.t)}</h2></div><button class="btn sm" data-a="scenback">Change scene</button></div>
    <div class="chat" id="chat">${chat.msgs.map(msgHtml).join('')}${chat.busy ? '<div class="msg"><span class="mut">Typing…</span></div>' : ''}</div>
    <form id="talkf" class="row" autocomplete="off"><input type="text" id="talkin" lang="ar" dir="auto" placeholder="Reply in Arabic, transliteration or English" aria-label="Your reply">${E.canDictate() ? `<button type="button" class="btn" data-a="talkmic" id="talkmic" aria-label="Speak your reply">${I('mic')}</button>` : ''}<button class="btn p" ${chat.busy ? 'disabled' : ''}>Send</button></form></div>`
    : `<div class="ctl"><span class="mut">Which Arabic?</span>${seg('Which Arabic', Object.entries(VARIETY), variety, 'variety', 'v')}</div>
    <div class="sec"><h2>Pick a scene</h2><div class="ctls">${seg('Kind of scene', SCEN_GROUPS, scenG, 'sceng', 'g')}</div>
    <div class="scenes">${SCEN.filter(s => s.g === scenG).map(s => `<button class="card scene" data-a="scen" data-s="${s.id}">${esc(s.t)}</button>`).join('')}</div></div>${w === 'call' ? AL.call.recent(id => (SCEN.find(s => s.id === id) || {}).t || 'a scene') : ''}`}
${scene ? AL.teacher.call(variety) : after()}`;
}
const msgHtml = m => m.me ? `<div class="msg me">${esc(m.text)}</div>` : `<div class="msg"><span class="ar">${esc(m.ar || '')}</span>${m.tr ? `<div class="tr">${esc(m.tr)}</div>` : ''}${m.en ? `<div>${esc(m.en)}</div>` : ''}${m.ar ? `<button class="btn sm" data-a="say" data-t="${esc(m.ar)}" style="margin-top:6px">${I('play')} Play</button>` : ''}${m.fix ? `<div class="fix"><b>Tip:</b> ${esc(m.fix)}</div>` : ''}${m.next ? `<div class="fix">You could say: <span class="ar" style="font-size:20px">${esc(m.next.ar || '')}</span> <span class="tr">${esc(m.next.tr || '')}</span> · ${esc(m.next.en || '')}</div>` : ''}</div>`;
async function talkTurn(userText) {
  const sc = SCEN.find(s => s.id === chat.scen);
  if (userText) chat.msgs.push({ me: true, text: userText });
  const mine = chat; chat.busy = true; AL.render();
  const sys = `You are a friendly Arabic conversation partner for a beginner${S().settings.nameTr ? ' called ' + S().settings.nameTr.replace(/[^\p{L} '-]/gu, '') : ''}. Speak ${variety === 'egy' ? 'Egyptian Colloquial Arabic (Cairo), as people really talk, written in Arabic script with vowel marks where they help; use g for ج and a glottal stop for ق in the transliteration' : variety === 'lev' ? 'Levantine Colloquial Arabic (Damascus/Amman), written in Arabic script with vowel marks where they help' : 'Modern Standard Arabic (Fuṣḥā), fully vowelled'}. Scene: ${sc.p.replace('Amman', variety === 'egy' ? 'Cairo' : 'Amman')}
The learner's level: ${E.levelSummary()}
Rules: reply with ONE short line (at most 10 words) of simple, fully vowelled Arabic that mostly uses words the learner knows, plus at most one new word. If the learner wrote something with a mistake, or wrote English or transliteration, give a one-sentence correction showing the Arabic they should have said. Always suggest one short thing they could say next.
Answer ONLY with JSON: {"ar": "...", "tr": "...", "en": "...", "fix": "... or empty", "next": {"ar": "...", "tr": "...", "en": "..."}}`;
  const convo = chat.msgs.map(m => m.me ? `Learner: ${m.text}` : `You: ${m.ar}`).join('\n') || '(Start the conversation.)';
  try {
    const r = await E.ask(`${sys}\n\nConversation so far:\n${convo}`, { modelTier: 'default' });
    const j = JSON.parse((r.text.match(/\{[\s\S]*\}/) || ['{}'])[0]);
    if (chat !== mine) return; /* They changed scene while Claude was thinking. */
    chat.msgs.push({ ar: j.ar, tr: j.tr, en: j.en, fix: j.fix, next: j.next });
    if (userText) E.award(3, 'Spoke with your partner');
    if (chat.msgs.filter(m => m.me).length >= 3) E.stepDone('say');
    E.save();
    setTimeout(() => { if (j.ar) E.say(j.ar); }, 100);
  } catch (e) { mine.msgs.push({ en: e && e.code === 'rate_limited' ? 'Claude is busy. Wait a moment and send again.' : 'Couldn’t reach Claude. Try again.' }); }
  mine.busy = false; if (chat !== mine) return; AL.render();
  const c = $('#chat'); if (c) c.lastElementChild && c.lastElementChild.scrollIntoView({ block: 'nearest' });
  const inp = $('#talkin'); if (inp) inp.focus();
}

/* ---------- the Windows and Android apps ----------
   What the Mac app keeps in its menus. */
const appHere = () => ['windows', 'android'].includes(E.app());
AL.noVoice = () => appHere() ? 'There’s no Arabic voice on this device yet. Me → Settings shows how to add one.' : 'No Arabic voice found. Try another voice in Me → Settings.';
const VOICE = { windows: 'In Windows Settings, open Time & language, then Language & region. Choose Add a language, pick Arabic (Egypt) or Arabic (Saudi Arabia), and leave Text-to-speech ticked. Then close Arabic lab and open it again.',
  android: 'In the settings that open, choose Google’s speech services as the engine (it’s free in the Play Store if it’s missing), then install its Arabic voice. Then close Arabic lab and open it again.' };
let appInfo = null;
const appCard = () => {
  if (!E.app()) return '';
  if (!appInfo) { appInfo = {}; window.claude.use('app').then(a => a.info()).then(i => { appInfo = i; if (route() === 'settings') AL.render(); }).catch(() => { }); }
  const about = `<p style="margin:0">Arabic lab for ${{ mac: 'Mac', windows: 'Windows', android: 'Android' }[E.app()]}${appInfo.build ? `, build ${appInfo.build}` : ''}.</p><button class="btn sm" data-a="app" data-do="updates">Check for updates</button>`;
  if (!appHere()) return `<div class="sec"><h2>This app</h2><div class="card row" style="justify-content:space-between;gap:16px;flex-wrap:wrap">${about}</div></div>`;
  return `<div class="sec"><h2>This app</h2><div class="grid g2">
    <div class="card"><h3>Arabic voice</h3><p>${E.audio.ok() ? 'This device has an Arabic voice, so words and sentences can be played.' : `This device has no Arabic voice yet, so nothing can be played. ${VOICE[E.app()]}`}</p><button class="btn sm${E.audio.ok() ? '' : ' p'}" data-a="app" data-do="voice">Open voice settings</button></div>
    <div class="card"><h3>Conversation partner</h3><p>${appInfo.key ? 'Talk is on. It runs on Claude with your own Anthropic API key.' : 'Talk runs on Claude and needs your own Anthropic API key. What you use is billed to that account. Everything else in the app works without it.'}</p><div class="row"><button class="btn sm" data-a="app" data-do="setKey">${appInfo.key ? 'Change the key' : 'Add a key'}</button>${appInfo.key ? '<button class="btn sm" data-a="app" data-do="removeKey">Remove the key</button>' : ''}</div></div></div>
    <div class="card row" style="justify-content:space-between;gap:16px;flex-wrap:wrap;margin-top:16px">${about}</div></div>`;
};

/* ---------- Me: five pages, each about one thing ---------- */
const ME = [['me', 'Overview'], ['engine', 'Learning engine'], ['skills', 'Skills'], ['badges', 'Badges'], ['appearance', 'Appearance'], ['settings', 'Settings']];
const meHead = (r, title, lead) => pageHead('', ME, r, title, lead);
AL.parts.meHead = meHead;
function me() {
  const s = S(), r = E.rank(), st = s.settings, m = E.measures();
  const passed = D.UNITS.filter(u => E.passed(u.id)).length;
  return `${meHead('me', 'Me', 'How you’re doing, at a glance.')}
  <div class="grid g4 metiles" data-b="tiles"><div class="card" data-bi="kept"><div class="mut">Remembered after 30 days</div><b style="font-size:28px">${m.asked ? m.kept : '–'}</b><div class="mut">${m.asked ? `of ${m.asked} words asked again a month or more later` : m.from ? `first result on ${shortDay(m.from)}` : 'starts with your first words'}</div></div><div class="card" data-bi="learned"><div class="mut">Learned</div><b style="font-size:28px">${m.learned}</b><div class="mut">of ${m.met} words met · right on three separate days</div></div>
  <div class="card" data-bi="streak"><div class="mut">Streak</div><b style="font-size:28px">${E.streak()} day${E.streak() === 1 ? '' : 's'}</b><div class="mut">${E.daysStudied()} day${E.daysStudied() === 1 ? '' : 's'} studied in all · ${E.skipsLeft()} of ${E.SKIPS} days off left this week</div></div><div class="card" data-bi="units"><div class="mut">Units passed</div><b style="font-size:28px">${passed}</b><div class="mut">of ${D.UNITS.length} · ${s.speakPasses || 0} phrases spoken</div></div></div>
  <div class="sec" data-b="hours"><h2>Your hours</h2>${AL.hours.card()}${AL.month.link()}</div>
  <div class="sec" data-b="level"><h2>Your level</h2>${skillParts().level}</div>
  <div class="sec" data-b="days"><h2>Last 21 days</h2><div class="card"><div class="hist" id="hist"></div><p class="mut" style="margin:8px 0 0">Points per day. Daily goal: ${st.goal}.</p></div></div>`;
}
function skills() {
  const s = S();
  return `${meHead('skills', 'Skills', 'Your six skills, what you can do so far, and whether it’s staying with you.')}
  ${skillParts().six}
  <div class="sec" data-b="far"><h2>How far have you come?</h2>${AL.level.card()}</div>
  <div class="sec" data-b="checks"><h2>Is it sticking?</h2><div class="grid g2">
    <div class="card"><h3>Retention checks</h3>${(s.retention || []).length ? `<div class="chips" style="margin-bottom:10px">${s.retention.slice(-8).map(x => `<span class="pill${x.pct >= 80 ? ' s' : ''}">${new Date(x.at).toLocaleDateString(undefined, { day: 'numeric', month: 'short' })}: ${x.pct}%</span>`).join('')}</div>` : '<p class="mut">No check yet. The first one appears on the Path a week after you pass two units.</p>'}
      ${D.UNITS.filter(u => (s.units[u.id] || {}).refresh).length ? `<p><b>Needs a refresh:</b> ${D.UNITS.filter(u => (s.units[u.id] || {}).refresh).map(u => esc(u.title)).join(', ')}. Pass that checkpoint again to clear it.</p>` : ''}
      <p class="mut" style="margin:0">Placed units from the level test are checked too, so a lucky placement shows up here.</p>${E.retainPool().length >= 2 ? '<button class="btn sm" data-a="retain" style="margin-top:12px">Take a check now</button>' : ''}</div>
    <div class="card"><h3>Honesty</h3><ul class="plain" style="margin:0;padding-left:18px;line-height:1.7">
      <li>Answers too fast to have read the question: <b>${s.fast || 0}</b> (no points)</li>
      <li>Speaking marked “I said it right” by you: <b>${s.selfSpeak || 0}</b>${s.selfSpeak ? ' (on trust: checkpoints give these no points)' : ''}</li>
      <li>Checkpoints failed then locked: <b>${Object.values(s.units).filter(x => x.failAt).length}</b> currently waiting for practice</li>
      <li>Checkpoints passed: <b>${D.UNITS.filter(u => (s.units[u.id] || {}).passed && !(s.units[u.id] || {}).placed).length}</b> by test, <b>${D.UNITS.filter(u => (s.units[u.id] || {}).placed).length}</b> by placement</li></ul></div></div></div>`;
}
function badges() {
  const s = S();
  return `${meHead('badges', 'Badges and points', 'Points show effort. What you remember is on the <a href="#me">Overview</a>.')}
  <p class="lead"><b class="ar" style="font-size:22px">${esc(E.rank().ar)}</b> ${esc(E.rank().en)} · ${s.points.toLocaleString()} points</p>
  <div class="badges" data-b="badges">${E.BADGES.map(b => `<div class="badge${s.badges[b.id] ? ' got' : ''}"><div class="bi">${s.badges[b.id] ? '✓' : 'ع'}</div><b>${esc(b.t)}</b><small>${esc(b.d)}</small></div>`).join('')}</div>
  <div class="sec" data-b="points"><h2>Points history</h2><div class="card scroll" style="max-height:340px;overflow-y:auto">${(s.log || []).length ? `<table class="plog"><tbody>${s.log.slice(-60).reverse().map(([t, n, why]) => `<tr><td class="mut">${new Date(t).toLocaleString(undefined, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}</td><td>${esc(why || '')}</td><td style="text-align:right;font-weight:700;color:${n >= 0 ? 'var(--ok)' : 'var(--bad)'}">${n >= 0 ? '+' : ''}${n}</td></tr>`).join('')}</tbody></table>` : '<p class="mut">Nothing yet.</p>'}</div></div>`;
}
function settings() {
  const st = S().settings;
  const sel = (id, v, opts) => `<select id="${id}" data-set="${id}">${opts.map(([k, l]) => `<option value="${k}"${String(v) === String(k) ? ' selected' : ''}>${esc(l)}</option>`).join('')}</select>`;
  return `${meHead('settings', 'Settings', 'Changes save as you make them.')}
  <div class="grid g2 sets">
    <div class="card"><h3>You</h3>
    <label>Your name in Arabic letters <input type="text" data-set="nameAr" value="${esc(st.nameAr || '')}" placeholder="e.g. مُحَمَّد" dir="rtl" lang="ar"><span class="mut">Used in “my name is …” and by the conversation partner. Ask your tutor how to spell it.</span></label>
    <label>Your name in English letters <input type="text" data-set="nameTr" value="${esc(st.nameTr || '')}" placeholder="e.g. Muhammad"></label>
    <label>Daily goal ${sel('goal', st.goal, [[30, '30 points: casual'], [60, '60 points: regular'], [120, '120 points: serious'], [200, '200 points: intense']])}</label></div>
    <div class="card"><h3>Learning</h3>
    <label>Reviews ${sel('lift', st.lift || 0, [[-1, 'Easier: mostly choices'], [0, 'Matched to me (recommended)'], [1, 'Harder: typing and recalling sooner']])}<span class="mut">Matched: a word starts with choices and moves to typing or saying as you get it right. You can also change this during a review.</span></label>
    <label>One kind of Arabic first ${sel('oneArabic', st.oneArabic || '', [['', 'Off: Egyptian opens after Unit 6'], ['fusha', 'Standard Arabic first'], ['egy', 'Egyptian first, from Unit 6']])}<span class="mut">Keeps the other kinds closed until you finish the one you chose. Units you have begun stay open. The research on this is thin, so choose what suits you.</span></label></div>
    <div class="card"><h3>Reading</h3>
    <label>Vowel marks ${sel('vowels', st.vowels || 'auto', [['auto', 'Full, then fewer from Unit 13 (recommended)'], ['full', 'Always full'], ['light', 'Light: only the marks a reader needs'], ['none', 'None, like real-world text']])}<span class="mut">Qur’anic text always keeps every mark.</span></label>
    <label>From Unit 13, take marks away ${sel('fade', st.fade || 'on', [['on', 'Word by word, as I learn each one'], ['off', 'From every word at once']])}<span class="mut">New words keep all their marks. No study has tested this yet, so change it if it doesn’t suit you.</span></label>
    <label>After a story, offer telling it back ${sel('retell', st.retell || 'on', [['on', 'Yes'], ['off', 'No']])}</label>
    <label>Transliteration ${sel('translit', st.translit, [['auto', 'Fade out after Unit 4 (recommended)'], ['always', 'Always show'], ['never', 'Never show']])}</label></div>
    <div class="card"><h3>Sound</h3>
    <label>Voice ${sel('voice', st.voice, [['auto', 'Real recordings, else a computer voice (recommended)'], ['device', 'Device voice only'], ['claude', 'Claude voice']])}<span class="mut">Computer voice: ${esc(E.audio.name())}</span></label>
    ${E.voices().length > 1 ? `<label>Computer voice <select id="pcvoice"><option value="">Choose for me</option>${E.voices().map(v => `<option value="${esc(v.id)}"${E.voice() && E.voice().id === v.id ? ' selected' : ''}>${esc(v.name)}${v.better ? ' (higher quality)' : ''}</option>`).join('')}</select><span class="mut">Used for sentences, and for words with no recording. New Arabic voices added to this device show up here after you open the app again.</span></label><p><button class="btn sm" data-a="tryvoice">${I('play')} Hear this voice</button></p>` : ''}
    <label>Speaking speed ${sel('rate', st.rate, [[0.7, 'Slow'], [0.85, 'Steady'], [1, 'Natural']])}</label></div>
    <div class="card"><h3>While you study</h3>
    <label>Soft sounds ${sel('sounds', st.sounds || 'on', [['on', 'On: a quiet note after each answer'], ['off', 'Off']])}</label>
    <label>Small animations ${sel('motion', st.motion || 'on', [['on', 'On'], ['off', 'Off']])}<span class="mut">These are always off if your device is set to reduce motion.</span></label>
    <label>Focus mode ${sel('focus', st.focus || 'off', [['off', 'Off'], ['on', 'On: only the question on the screen']])}<span class="mut">You can also press F during a question.</span></label></div>
    <div class="card"><h3>Claude</h3>
    <label>Claude features ${sel('ai', st.ai === false ? 'off' : 'on', [['on', 'On: explanations and conversation'], ['off', 'Off']])}</label></div></div>
  ${AL.habit.settings()}
  <div class="sec"><h2>Where your progress is saved</h2><div class="card">${AL.saving.status()}
    <div class="row"><button class="btn sm p" data-save="open">Choose where to save</button><button class="btn sm" data-a="copyprog">Copy my progress</button><button class="btn sm" data-a="pasteprog">Paste progress from another device</button></div>
    <textarea id="progin" hidden placeholder="Paste the copied progress here, then press Merge" aria-label="Progress to merge"></textarea><button class="btn sm b" data-a="mergeprog" id="mergebtn" hidden style="margin-top:8px">Merge</button></div></div>
  <div class="sec"><h2>Safety and updates</h2><div class="grid g2 safety">${AL.backups.card()}${AL.report.card()}${AL.check.card()}<div class="card"><h3>What’s new</h3><p>What changed in each update, with a link to try it.</p><a class="btn sm" href="#new">See what’s new</a></div></div></div>
  ${appCard()}${AL.anywhere && AL.anywhere.info() ? `<div class="sec"><h2>In other apps</h2>${AL.anywhere.card()}</div>` : ''}
  <div class="sec"><h2>Your level</h2><div class="card row" style="justify-content:space-between;gap:16px;flex-wrap:wrap"><p style="margin:0;max-width:56ch">${S().placement ? `Last level test: ${new Date(S().placement.at).toLocaleDateString()}, ${esc(S().placement.score)} right. It placed you at ${S().placement.level ? esc((D.PLACEMENT.find(x => x.id === S().placement.level) || {}).label || 'the start') : 'the start'}.` : 'You haven’t taken the level test.'} Retaking it can skip units you already know; it never takes progress away.</p><button class="btn p" data-a="place">Take the level test</button></div></div>
  ${AL.keys.any() ? '<div class="sec"><h2>Keyboard</h2><div class="card row" style="justify-content:space-between;gap:16px"><p style="margin:0">Open any main page from the keyboard. Press ? to see how.</p><button class="btn sm" data-keys="1">See the shortcuts</button></div></div>' : ''}
  <div class="sec"><h2>About this course</h2><div class="card"><p>Built from a review of Duolingo, Busuu, Pimsleur, Rosetta Stone, Memrise, Kaleela, Qur’an-word apps and dialect apps. <a href="${RESEARCH}" target="_blank" rel="noopener">Read the research</a>.</p><p class="mut">Qur’anic text was typed for study: check it against a printed muṣḥaf.</p>${voiceCredits()}<button class="btn sm" data-a="reset">Start again from zero</button></div></div>`;
}
/* The people heard in the app. Their licences ask for credit, so this stays reachable. */
function voiceCredits() {
  const V = window.AL_VOICES; if (!V) E.loadVoices().then(() => { const x = $('#voices'); if (x && window.AL_VOICES) x.outerHTML = voiceCredits(); });
  const n = V ? Object.keys(V.say).length : 0;
  return `<details id="voices" class="fold"><summary><b>Whose voices you hear</b></summary><p>${V ? `${n} words are said by people. ` : ''}Everything else uses your device’s Arabic voice or Claude’s.</p>${V ? `<ul>${V.people.map((p, i) => `<li><b>${esc(p.name)}</b>, ${V.clips.filter(c => c[0] === i).length} recordings. ${esc(p.about)} <a href="${esc(p.licenceUrl)}" target="_blank" rel="noopener">${esc(p.licence)}</a></li>`).join('')}</ul><p class="mut">From the Shtooka project’s free recordings, trimmed and set to one loudness. Every file is listed in <a href="https://github.com/m1mcr/arabic-lab/blob/main/VOICE-SOURCES.md" target="_blank" rel="noopener">the list of sources</a>.</p>` : ''}
  <p>The Qur’an is recited by Shaikh Muhammad Ayyub, from the King Fahd Glorious Qur’an Printing Complex, <a href="https://qurancomplex.gov.sa/en/" target="_blank" rel="noopener">qurancomplex.gov.sa</a>.</p></details>`;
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
  if (a === 'recite') return AL.quran.listen(+b.dataset.s);
  if (a === 'say') { E.initTTS(); const ok = await E.say(b.dataset.t); if (!ok) AL.toast(AL.noVoice()); }
  else if (a === 'reread') AL.render();
  else if (a === 'unit') unitSheet(b.dataset.u);
  else if (a === 'go') { const k = b.dataset.k, u = b.dataset.u; if (k === 'check' && E.checkWait(u)) { AL.toast(`Practise this unit first, or wait ${Math.ceil(E.checkWait(u) / 60000)} min.`); return; } L.start(k === 'check' ? L.checkpoint(u) : k === 'practice' ? L.practice(u) : L.lesson(u)); }
  else if (a === 'place') L.start(L.placement());
  else if (a === 'learnword') { E.learn(b.dataset.id); E.save(); AL.toast('Added: it comes back in your next review.'); AL.render(); }
  else if (a === 'revpdf') revDownload('pdf');
  else if (a === 'revsave') revDownload('xlsx');
  else if (a === 'revload') revPick();
  else if (a === 'revupdate') revUpdate();
  else if (a === 'revpick') {
    const ref = b.dataset.ref, v = b.getAttribute('aria-pressed') === 'true' ? '' : b.dataset.v;
    E.reviewSet(ref, { v }); E.save();
    b.parentElement.querySelectorAll('button').forEach(x => { x.setAttribute('aria-pressed', x.dataset.v === v); });
    AL.teacher.recount();
  }
  else if (a === 'ptab') { phraseTab = b.dataset.p; AL.render(); }
  else if (a === 'glevel') { gLevel = b.dataset.l; AL.render(); }
  else if (a === 'sceng') { scenG = b.dataset.g; AL.render(); }
  else if (a === 'scenback') { chat = { scen: null, msgs: [], busy: false }; AL.render(); }
  else if (a === 'wf') { wordF = b.dataset.f; wordShow = 200; AL.render(); }
  else if (a === 'wordmore') { wordShow += 200; AL.render(); }
  else if (a === 'zero') { S().skipPlace = true; E.save(); AL.render(); }
  else if (a === 'daily') L.start(L.review(5));
  else if (a === 'fullrev') L.start(L.review(15));
  else if (a === 'kindrev') L.start(L.review(15, { kind: b.dataset.k }));
  else if (a === 'ear') L.start(L.pairs());
  else if (a === 'retain') { const s = L.retention(); if (s.steps.length >= 5) L.start(s); else AL.toast('Pass a few units first: the check uses units passed a week or more ago.'); }
  else if (a === 'dict') { const s = L.dictation(); if (s.steps.length) L.start(s); else AL.toast('Learn a few words first, then come back.'); }
  else if (a === 'speaking') { const s = L.speaking(+b.dataset.n || 10); if (s.steps.length) L.start(s); else AL.toast('Learn a few phrases in Unit 6 first, then come back.'); }
  else if (a === 'letter') { curLetter = b.dataset.c; AL.render(); E.say(curLetter); }
  else if (a === 'vow') { S().settings.vowels = b.dataset.v; E.save(); AL.render(); }
  else if (a === 'broot') { bRoot = b.dataset.r; AL.render(); }
  else if (a === 'family') L.start(L.family(b.dataset.r));
  else if (a === 'families') L.start(L.families());
  else if (a === 'verbopen') { verbSel = +b.dataset.i; location.hash = 'verbs'; }
  else if (a === 'gramopen') { gLevel = b.dataset.l; location.hash = 'grammar'; }
  else if (a === 'fam') { famSel = b.dataset.r; AL.render(); }
  else if (a === 'vsec') { const st = S().settings, h = st.formsHide || [], k = b.dataset.k; st.formsHide = h.includes(k) ? h.filter(x => x !== k) : [...h, k]; E.save(); AL.render(); }
  else if (a === 'bpat') { bPat = b.dataset.p; AL.render(); }
  else if (a === 'verb') { verbSel = +b.dataset.i; AL.render(); }
  else if (a === 'bk') { if (bw.length < 14) bw.push({ c: b.dataset.c, m: '' }); AL.render(); }
  else if (a === 'bm') { const x = bw[bw.length - 1]; if (x) { const m = b.dataset.m; if (!m) x.m = ''; else if (m === '\u0651') x.m = x.m.includes(m) ? x.m.replace(m, '') : m + x.m; else x.m = (x.m.includes('\u0651') ? '\u0651' : '') + m; } AL.render(); }
  else if (a === 'bdel') { bw.pop(); AL.render(); }
  else if (a === 'bclr') { bw = []; AL.render(); }
  else if (a === 'bload') { bw = []; for (const ch of b.dataset.t) { if (/[\u064B-\u0652]/.test(ch) && bw.length) bw[bw.length - 1].m += ch; else if (ch.trim()) bw.push({ c: ch, m: '' }); } AL.render(); E.say(b.dataset.t); }
  else if (a === 'snext' || a === 'sagain') { const st = D.STORIES.find(x => x.id === storySel); if (a === 'snext') sAt = (sAt + 1) % st.lines.length; AL.render(); const at = document.querySelectorAll('.sline')[sAt]; at.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); E.initTTS(); if (!await E.say(st.lines[sAt][1])) AL.toast(AL.noVoice()); }
  else if (a === 'story') { sAt = -1; storySel = b.dataset.s; sMode = b.dataset.m || 'read'; sTok = null; sEn = {}; sAllEn = false; sReveal = {}; sAns = {}; sDone = null; sLook = new Set(); if (location.hash !== '#stories') location.hash = 'stories'; else AL.render(); window.scrollTo(0, 0); }
  else if (a === 'storyback') { storySel = null; AL.render(); window.scrollTo(0, 0); }
  else if (a === 'smode') { sMode = b.dataset.m; sTok = null; sAt = -1; AL.render(); }
  else if (a === 'tok') { sTok = [+b.dataset.l, +b.dataset.p]; AL.render(); const st = D.STORIES.find(x => x.id === storySel); const p = E.pieces(st)[sTok[0]][sTok[1]], look = AL.reads.wordId(p, st); if (look) sLook.add(look); E.say(p.ar && p.src !== 'new' ? p.ar : p.text.replace(/[؟،.!:]/g, '')); }
  else if (a === 'tokmore') sMore = !b.parentElement.open;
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
    const kept = AL.reads.keep(sLook); E.stepDone('read'); sDone = { c, pts, kept }; E.checkBadges && E.checkBadges(); E.save(); AL.render();
  }
  else if (a === 'topband') { topBand = +b.dataset.i; topShow = 100; AL.render(); }
  else if (a === 'topnew') { topNew = !topNew; topShow = 100; AL.render(); }
  else if (a === 'topmore') { topShow += 200; AL.render(); }
  else if (a === 'vmore') vOpen = !b.parentElement.open;
  else if (a === 'all13') { all13 = !all13; AL.render(); }
  else if (a === 'gchk') { const id = b.dataset.g, i = +b.dataset.i; if (gAns[id] == null) { gAns[id] = i; E.skill('reading', i === D.GCHECK[id][2]); E.save(); } AL.render(); }
  else if (a === 'clearpad') { const c = $('#pad'); c && c._clear && c._clear(); }
  else if (a === 'sura') { suraSel = b.dataset.s; wordSel = null; AL.render(); }
  else if (a === 'qw') { wordSel = [+b.dataset.ai, +b.dataset.wi]; AL.render(); const w = D.SURAS[suraSel].ayat[wordSel[0]][wordSel[1]]; E.say(w[0]); }
  else if (a === 'variety') { variety = b.dataset.v; chat = { scen: null, msgs: [], busy: false }; AL.render(); }
  else if (a === 'way') { way = b.dataset.v; AL.render(); }
  else if (a === 'scen' && wayNow() === 'call') AL.call.start(SCEN.find(s => s.id === b.dataset.s), variety);
  else if (a === 'scen') { E.initTTS(); chat = { scen: b.dataset.s, msgs: [], busy: false }; talkTurn(null); }
  else if (a === 'talkmic') {
    const inp = $('#talkin'); b.classList.add('b');
    try { const t = await E.listen(x => { inp.value = x; }); inp.value = t; } catch (err) { AL.toast('Speech recognition isn’t available. Type instead.'); }
    b.classList.remove('b');
  }
  else if (a === 'app') window.claude.use('app').then(x => x[b.dataset.do]()).catch(() => { });
  else if (a === 'copyprog') { try { await navigator.clipboard.writeText(JSON.stringify(E.snapshot())); AL.toast('Copied. Paste it into Me on the other device.'); } catch (err) { AL.toast('Couldn’t copy here.'); } }
  else if (a === 'pasteprog') { $('#progin').hidden = false; $('#mergebtn').hidden = false; $('#progin').focus(); }
  else if (a === 'mergeprog') { try { await AL.backups.before('add'); const n = E.merge(JSON.parse($('#progin').value), { anyway: true }); E.save(); AL.toast(n ? 'Merged.' : 'Nothing new in that progress.'); AL.render(); } catch (err) { AL.toast('That isn’t Arabic lab progress.'); } }
  else if (a === 'reset') AL.modal('Start again from zero?', '<p>This clears every word learned, your points, streak and badges on this device and your account. Your hours stay. A copy is kept first, in Settings, under Automatic copies.</p>', [{ l: 'Cancel' }, { l: 'Erase my progress', c: 'b', fn: async () => { if (!await AL.backups.before('reset')) return AL.modal('No copy could be made', '<p>Without one, starting again can’t be undone. You can save a copy as a file first, under Automatic copies.</p>', [{ l: 'Cancel' }, { l: 'Erase anyway', c: 'b', fn: cleared }]); cleared(); } }]);
});
const cleared = () => { E.reset(); AL.render(); AL.toast('Progress cleared.'); };
/* Which folds are open, so a redraw keeps them that way. */
document.addEventListener('click', e => { const f = e.target.closest('summary[data-fold]'); if (!f) return; const k = f.dataset.fold; folds[k] = !f.parentElement.open; if (folds[k] && foldRows[k] && !f.nextElementSibling) f.insertAdjacentHTML('afterend', foldRows[k]()); });
document.addEventListener('change', e => {
  if (e.target.id === 'revfile') { const f = e.target.files[0]; e.target.value = ''; if (f) revLoad(f); return; }
  if (e.target.dataset && (e.target.dataset.rev || e.target.dataset.revwho)) return revNow();
  const k = e.target.dataset && e.target.dataset.set; if (!k) return;
  let v = e.target.value; if (['rate', 'goal', 'lift'].includes(k)) v = Number(v); if (k === 'ai') v = v === 'on';
  S().settings[k] = v;
  if (k === 'ai' && v) E.initAI();
  if (k === 'oneArabic' && v) variety = v;
  if (k === 'nameAr' || k === 'nameTr') { v = String(v).slice(0, 40); S().settings[k] = v; E.personalize(); }
  E.save(); AL.render(); AL.toast('Saved.');
});
document.addEventListener('input', e => {
  if (e.target.dataset.rev) { E.reviewSet(e.target.dataset.rev, { n: e.target.value }); return revLater(); }
  if (e.target.dataset.revwho) { E.reviewWho(e.target.dataset.revwho, e.target.value); return revLater(); }
  if (e.target.id === 'tq') { topQ = e.target.value; topShow = 100; const pos = e.target.selectionStart; AL.render(); const n = $('#tq'); n.focus(); n.setSelectionRange(pos, pos); return; }
  if (e.target.id === 'mq') { wordQ = e.target.value; wordShow = 200; const pos = e.target.selectionStart; AL.render(); const n = $('#mq'); n.focus(); n.setSelectionRange(pos, pos); return; }
  if (e.target.id === 'pq') { phraseQ = e.target.value; const pos = e.target.selectionStart; AL.render(); const n = $('#pq'); n.focus(); n.setSelectionRange(pos, pos); }
});
document.addEventListener('submit', e => {
  if (e.target.id !== 'talkf') return; e.preventDefault();
  const t = $('#talkin').value.trim(); if (!t || chat.busy) return; talkTurn(t);
});
document.addEventListener('keydown', e => {
  /* Enter on Why?, or in a follow-up question, is for that and not for the next question. */
  if (e.target.closest && e.target.closest('[data-why],.whyp input,.whyp button')) return;
  if (L.active() && e.target.id === 'dictin' && e.key === 'Enter') { const b = document.querySelector('.run [data-a=check]'); if (b) { b.click(); e.preventDefault(); } return; }
  if (L.active() && e.target.id !== 'dictin' && e.key === 'Enter' && document.querySelector('.run [data-a=next]')) { document.querySelector('.run [data-a=next]').click(); e.preventDefault(); return; }
  if (!L.active() || e.target.matches('input,textarea')) return;
  const n = Number(e.key); const opts = document.querySelectorAll('.run .opt');
  if (n >= 1 && n <= opts.length) { opts[n - 1].click(); e.preventDefault(); }
  else if (e.key === 'Enter') { const b = document.querySelector('.run [data-a=next], .run [data-a=check]:not(:disabled), .run [data-a=turn], .run [data-a=cardyes]'); if (b) { b.click(); e.preventDefault(); } }
});
/* Progress from another device redraws the page, but not under someone who is typing in the review sheet. */
document.addEventListener('al-remote', () => { const f = document.activeElement; if (f && f.dataset && (f.dataset.rev || f.dataset.revwho)) return; AL.render(); });
/* The rest of the word list came in while a page that shows it was open. */
document.addEventListener('al-file', e => { if (e.detail === 'freq' && ['top', 'own', 'photo', 'video'].includes(route()) && !(document.activeElement || {}).matches?.('textarea')) AL.render(); });
window.addEventListener('pagehide', revNow);
document.addEventListener('change', e => { if (e.target.id !== 'pcvoice') return; E.voice(e.target.value); AL.render(); const to = $('#pcvoice'); if (to) to.focus({ preventScroll: true }); });
document.addEventListener('click', e => { if (e.target.closest('[data-a=tryvoice]')) E.say('أَهْلًا وَسَهْلًا، كَيْفَ حَالُكَ الْيَوْمَ؟').then(ok => { if (!ok) AL.toast(AL.noVoice()); }); });
document.addEventListener('al-audio', () => { if (['settings', 'talk'].includes(route()) && !L.active()) AL.render(); });

if (E.checkBadges().length) E.save();
AL.place.first(); AL.render(); AL.place.show(); AL.keys.label();
revFiles().then(f => f && f.name()).then(n => { if (n) { revLink = n; if (route() === 'teacher') AL.render(); } }).catch(() => { });
setTimeout(() => { E.initSync(); E.initAI(); E.initDictation(); E.initTTS(); }, 50);
})(window.AL = window.AL || {});
