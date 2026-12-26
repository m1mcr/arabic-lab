/* Arabic lab: Real-life listening (#realears): fast speech, numbers, and speech over noise.
   Fast speech and the noise use only Arabic already in the course and the stories. Number sprints make their own (js/numbers.js, unchecked).
   Progress is heard[kind] = { n, ok, h, t, lvl }: answers, right ones, the last 40, when, and the level reached. It never moves a word in the review schedule,
   because missing a word in a noisy room doesn't mean it was forgotten. */
(function (AL) {
const D = AL.D, E = AL.E, N = AL.numbers, Z = AL.noise, esc = E.esc, I = AL.L.I, X = AL.realears = {};
const ROUND = 8, SPEEDS = { 1: 'Normal', 1.25: 'Fast', 1.5: 'Very fast' };
const TABS = { fast: 'Fast speech', numbers: 'Numbers', noise: 'Background noise' };
const TYPES = { price: 'Prices', time: 'Times', phone: 'Phone numbers' }, KINDS = { fusha: 'Fuṣḥā', egy: 'Egyptian' }, PLACES = { cafe: 'Café', phone: 'Bad phone line' }, WITH = { words: 'Words', lines: 'Sentences' };
const set = () => Object.assign({ tab: 'fast', speed: 1.25, type: 'price', kind: 'fusha', place: 'cafe', with: 'words' }, E.S().settings.realears);
const rec = k => (E.S().heard || {})[k], lvlOf = k => (rec(k) || {}).lvl || 0;
const done = (k, ok, lvl) => { E.heardDone(k, ok, lvl); E.skill('listening', ok); E.save(); };
let run = null;

/* ---------- where words join ----------
   What happens between two words when they are said without a stop, worked out from the vowelled text. The rules are the standard ones, and the last three are for Fuṣḥā only. */
const V = '[\u064b-\u0652\u0670]', stops = w => /[.؟?!،؛:]$/.test(w), clean = w => w.replace(/[.؟?!،؛:«»]/g, '').normalize('NFC');
const AL_ = new RegExp(`^ا${V}*ل`), FRONT = new RegExp(`^[وفبك]${V}?ال(?![\\u064e-\\u0650])`);   /* and al-, not a word such as والِد */
const letterName = c => (D.LETTERS[c] || {}).tr || c;
/* The letter after al-, if it is doubled: a sun letter. The l of al- itself in a word such as اللغة isn't one to point out. */
const sun = w => { const m = w.match(new RegExp(`^(?:[وفبك]${V}?)?ا${V}*ل([ء-ي])(${V}*)`)); return m && m[2].includes('ّ') && m[1] !== 'ل' ? m[1] : ''; };
const longEnd = w => /[اى]$/.test(w) || /ِي$/.test(w) || /ُو$/.test(w);
X.joins = (line, tag) => {
  const ws = line.trim().split(/\s+/), out = [], fus = tag === 'fusha';
  ws.forEach((w, i) => {
    const c = clean(w), prev = i && !stops(ws[i - 1]) ? clean(ws[i - 1]) : '', al = AL_.test(c), wasl = !al && fus && c[0] === 'ا', notes = []; let two = false;
    /* In the dialects il- keeps its vowel after a consonant: arūḥ il-maḥaṭṭa. */
    if (prev && (wasl || al && (fus || longEnd(prev) || /ة$/.test(prev)))) { two = true; notes.push(`${al ? 'The vowel of al-' : 'The first vowel of the second word'} drops out, so the two run together.`); if (longEnd(prev)) notes.push('The long vowel before it is cut short.'); }
    if (FRONT.test(c)) notes.push('The small word at the front joins on, and the vowel of al- drops out.');
    if ((al || FRONT.test(c)) && sun(c)) notes.push(`The l of al- isn’t said: it becomes a second ${letterName(sun(c))}.`);
    if (fus && /ة[ً-ِ]$/.test(prev)) { two = true; notes.push('ة is said as t, because another word follows.'); }
    if (fus && /(نْ|[ًٌٍ][اى]?)$/.test(prev) && c[0] === 'ب') { two = true; notes.push('n before b is usually said as m.'); }
    if (notes.length) out.push({ ar: two ? `${prev} ${c}` : c, notes });
  });
  const end = clean(ws[ws.length - 1]);
  if (fus && /ة[ً-ِ]$/.test(end)) out.push({ ar: end, notes: ['At a stop, ة and its ending are said as just -a.'] });
  else if (fus && /[ٌ-ِ]$/.test(end)) out.push({ ar: end, notes: ['At a stop, the last short vowel is usually dropped.'] });
  return out;
};

/* ---------- what there is to listen to ---------- */
/* Lines of stories already read and phrases already met, of a few words each. Never the prayer or the Qur'an: they aren't for speeding up or talking over. */
const lines = (least, most) => {
  const out = [], used = new Set(), add = (ar, tr, en, tag) => { const k = E.norm(ar), n = ar.trim().split(/\s+/).length; if (n < least || n > most || used.has(k) || /…|\.\.\.|___/.test(ar + en)) return; used.add(k); out.push({ ar: ar.trim(), tr, en, tag }); };
  D.STORIES.forEach(st => { const r = (E.S().stories || {})[st.id]; if (E.storyOpen(st) && r && (r.read || r.listen)) st.lines.forEach(l => add(l[1], l[2], l[3], st.tag)); });
  E.knownWords().forEach(it => { if (it.kind === 'word' && it.tag !== 'quran' && (E.unit(it.unit) || {}).branch !== 'A') add(it.ar, it.tr, it.en, it.tag || 'fusha'); });
  return out;
};
/* Recorded words the learner has met; all of the recorded words if that is too few. */
const words = () => {
  const V = window.AL_VOICES; if (!V) return []; const by = new Map(), top = new Map();
  Object.values(D.TOP).forEach(x => top.set(E.sayKey(x.ar), x.en)); Object.values(E.ITEMS).forEach(x => { if (['word', 'root'].includes(x.kind)) { const k = E.sayKey(x.ar); if (V.say[k] !== undefined) by.set(k, { ar: x.ar, tr: x.tr, en: x.en, met: E.seen(x.id) }); } });
  Object.keys(V.say).forEach(k => { if (!by.has(k) && top.get(k)) by.set(k, { ar: k, tr: '', en: top.get(k), met: E.knowsNews(k) }); });
  const all = [...by.values()], met = all.filter(x => x.met); return met.length >= 12 ? met : all;
};
const clash = (a, b) => { const s = E.senses(a.en); return E.norm(a.ar) === E.norm(b.ar) || E.senses(b.en).some(x => s.includes(x)); };
const three = (q, pool) => { const out = []; for (const x of E.shuffle(pool).sort((a, b) => Math.abs(E.letters(a.ar).length - E.letters(q.ar).length) - Math.abs(E.letters(b.ar).length - E.letters(q.ar).length))) { if (!clash(q, x) && !out.some(o => clash(o, x))) out.push(x); if (out.length === 3) break; } return out; };

/* ---------- a round ---------- */
const key = s => s.tab === 'fast' ? 'fast' : s.tab === 'numbers' ? `${s.type}-${s.kind}` : `${s.place}-${s.with}`;
const start = async () => {
  const s = set(), k = key(s), r = { s, k, at: 0, right: 0, lvl: lvlOf(k), row: 0, qs: [], ms: [] }; await E.initTTS();
  if (s.tab === 'fast') { const pool = lines(3, 6), joined = E.shuffle(pool).sort((a, b) => !!X.joins(b.ar, b.tag).length - !!X.joins(a.ar, a.tag).length); r.qs = joined.slice(0, ROUND).map(q => { const ws = q.ar.split(/\s+/).map(clean), other = E.pick(pool.filter(x => x !== q && x.tag === q.tag).flatMap(x => x.ar.split(/\s+/).map(clean)).filter((w, i, a) => a.indexOf(w) === i && !ws.some(v => E.norm(v) === E.norm(w))), 2); return Object.assign({ ws, tiles: E.shuffle([...ws, ...other]), put: [] }, q); }); }
  else if (s.tab === 'numbers') r.qs = Array(ROUND).fill(0).map(() => null);
  else { if (s.with === 'words') await E.loadVoices(); const pool = s.with === 'words' ? words() : lines(2, 7); r.qs = E.shuffle(pool).slice(0, ROUND).map(q => { const V = s.with === 'words' && E.recording(q.ar); return Object.assign({ mp3: V ? V.mp3 : '', opts: E.shuffle([q, ...three(q, pool)]) }, q); }).filter(q => s.with === 'lines' || q.mp3); }
  if (location.hash !== '#realears' || !r.qs.length) return;
  run = r; next(); AL.render(); window.scrollTo(0, 0); play(); focus();
};
/* A number is made when its turn comes, because the level can change in the middle of a round. */
const next = () => { const r = run; if (r.s.tab === 'numbers' && r.at < r.qs.length) { let q; do q = N.ask(r.s.type, r.s.kind, r.lvl); while (r.at && q.is === r.qs[r.at - 1].is); r.qs[r.at] = q; } };
const now = () => run && run.qs[run.at];
/* Up a level after two right in a row, down one after a miss. */
const top = r => r.s.tab === 'numbers' ? 2 : r.s.tab === 'noise' ? Z.LEVELS.length - 1 : 0;
const answer = ok => { const r = run; if (ok) { r.right++; r.row++; } else r.row = 0; const was = r.lvl; if (r.row >= 2) { r.lvl = Math.min(top(r), r.lvl + 1); r.row = 0; } else if (!ok) r.lvl = Math.max(0, r.lvl - 1); now().moved = r.lvl - was; done(r.k, ok, r.lvl); };
const play = async (rate, quiet) => {
  const r = run, q = now(); if (!q) return; q.shown = q.shown || Date.now(); const s = r.s;
  if (s.tab === 'fast') return say(q.ar, rate || s.speed);
  if (s.tab === 'numbers') return say(q.ar, rate || 1);
  E.quiet(); const lvl = q.lvl === undefined ? q.lvl = r.lvl : q.lvl; if (quiet) Z.stop(); else await Z.start(s.place, lvl).catch(() => { }); if (now() !== q) return Z.stop();
  if (!quiet) await new Promise(ok => setTimeout(ok, 700)); if (now() !== q) return;
  if (q.mp3) { if (quiet) await E.playClip(q.mp3); else await Z.play(q.mp3, s.place, lvl).catch(() => E.playClip(q.mp3)); } else await say(q.ar, 1);
};
const say = async (t, rate) => { const me = run; if (!await E.sayDone(t, { rate }) && !E.canPlay() && run === me) AL.toast('There’s no Arabic voice on this device. You can add one in its settings.'); };
/* One word at a time, with a breath between, to hear what the join took away. */
const apart = async q => { for (const w of q.ws) { if (now() !== q || !await E.sayDone(w, { rate: .85 })) return; await new Promise(ok => setTimeout(ok, 250)); } };
const stop = () => { E.quiet(); Z.stop(); run = null; };

/* ---------- the page ---------- */
const pct = k => { const r = rec(k); return r ? `${Math.round(100 * [...r.h].filter(x => x === '1').length / r.h.length)}% of your last ${r.h.length} right` : 'Not tried yet'; };
const home = () => {
  const { libHead, seg } = AL.parts, s = set(), pick = (label, all, v, k) => `<span>${label}</span>${seg(label, Object.entries(all), String(v), 'rl-' + k, 'v')}`, k = key(s);
  const go = (text, open, why) => open ? `<button class="btn p" data-rl="start">${I('play')} ${text}</button>` : `<button class="btn" disabled>${why}</button>`;
  let card, note;
  if (s.tab === 'fast') {
    const n = lines(3, 6).length;
    card = `<h2>Hear how words run together</h2><p>Listen to a line at full speed and put its words in order. Then see where they joined, and hear them one at a time.</p><div class="lset">${pick('Speed', SPEEDS, s.speed, 'speed')}</div>${go('Start listening', n >= 4, 'Read a story first')}`;
    note = 'These are lines from stories you’ve read and phrases you’ve met, said by the computer voice. Real people blend words even more.';
  } else if (s.tab === 'numbers') {
    card = `<h2>Catch the number</h2><p>Listen, then type it in figures. The numbers get longer as you get them right.</p><div class="lset">${pick('Listen for', TYPES, s.type, 'type')}${pick('Arabic', KINDS, s.kind, 'kind')}</div>${go('Start a sprint', true)}`;
    note = `You’re on level ${lvlOf(k) + 1} of 3 here: ${N.LEVELS[s.type][lvlOf(k)].toLowerCase()}. <b>Not checked yet:</b> a teacher still needs to look over the number words.`;
  } else {
    const n = s.with === 'lines' ? lines(2, 7).length : 99;
    card = `<h2>Follow someone in a noisy place</h2><p>Pick what they meant. The noise gets louder when you’re right twice in a row, and quieter when you miss one.</p><div class="lset">${pick('Where', PLACES, s.place, 'place')}${pick('Listen to', WITH, s.with, 'with')}</div>${go('Start listening', Z.ok() && n >= 8, 'Learn a few phrases first')}`;
    note = `You’re on noise level ${lvlOf(k) + 1} of ${Z.LEVELS.length} here. ${s.with === 'words' ? 'The words are recordings of real people.' : `Sentences use the computer voice${s.place === 'phone' ? ', which can’t be put through the phone line, so you hear the line’s noise over it' : ''}.`} Missing one doesn’t change your reviews.`;
  }
  return `${libHead('realears', 'Arabic as you’ll meet it: quick, full of numbers, and with other people talking.')}
  <div class="rltabs">${seg('Kind of listening', Object.entries(TABS), s.tab, 'rl-tab', 'v')}</div>
  <div class="card peach lgo">${card}<p class="mut rlpct">${pct(k)}</p></div><p class="note">${note}</p>`;
};
const arabic = q => esc(q.ar), meter = r => `<div class="rlvl" role="img" aria-label="Level ${r.lvl + 1} of ${top(r) + 1}">${Array.from({ length: top(r) + 1 }, (_, i) => `<i class="${i <= r.lvl ? 'on' : ''}"></i>`).join('')}<span>${r.s.tab === 'noise' ? 'Noise' : 'Level'} ${r.lvl + 1}</span></div>`;
const nextBtn = r => `<div class="row pxbtns"><button class="btn p" data-rl="next">${r.at + 1 < r.qs.length ? 'Next' : 'Finish'}</button></div>`;
const fast = (r, q) => {
  const end = q.ok !== undefined, tile = (w, i) => `<button class="btn tile ar" data-rl="tile" data-i="${i}" ${q.put.includes(i) || end ? 'disabled' : ''}>${esc(w)}</button>`;
  return `<div class="card vqask"><p class="mut">${end ? '' : 'Put the words in the order you hear them. Two of them aren’t there.'}</p>
      ${end ? `<div class="ar big long" lang="ar">${arabic(q)}</div><p>${q.tr ? `<span class="tr">${esc(q.tr)}</span><br>` : ''}<b>${esc(q.en)}</b></p>` : `<div class="rlput" dir="rtl">${q.ws.map((_, i) => q.put[i] === undefined ? '<span class="slotw"></span>' : `<button class="btn tile ar" data-rl="back" data-i="${i}" aria-label="Take back ${esc(q.tiles[q.put[i]])}">${esc(q.tiles[q.put[i]])}</button>`).join('')}</div>`}
      <div class="row pxbtns"><button class="btn" data-rl="play">${I('play')} ${SPEEDS[r.s.speed]}</button><button class="btn" data-rl="slow">${I('slow')} Slower</button>${end ? '<button class="btn" data-rl="apart">One word at a time</button>' : ''}</div></div>
    ${end ? '' : `<div class="rltiles" dir="rtl">${q.tiles.map(tile).join('')}</div><div class="row pxbtns"><button class="btn p" data-rl="check" ${q.put.length === q.ws.length ? '' : 'disabled'}>Check</button></div>`}
    ${end ? `<div class="card ${q.ok ? 'sage' : 'yel'}" role="status"><p><b>${q.ok ? 'Right.' : 'Not quite.'}</b> ${q.ok ? '' : `You had: <span class="ar" lang="ar">${esc(q.put.map(i => q.tiles[i]).join(' '))}</span>`}</p>${joinList(q)}</div>${nextBtn(r)}` : ''}`;
};
const joinList = q => { const js = X.joins(q.ar, q.tag); return js.length ? `<ul class="rljoins">${js.map(j => `<li><span class="ar" lang="ar">${esc(j.ar)}</span><span>${j.notes.map(esc).join(' ')}</span></li>`).join('')}</ul>` : '<p>Nothing changes at the joins in this one. Only the speed makes it hard.</p>'; };
const numbers = (r, q) => {
  const end = q.ok !== undefined, t = r.s.type;
  return `${meter(r)}<div class="card vqask"><p class="mut">${{ price: 'How much is it?', time: 'What time is it?', phone: 'What’s the number?' }[t]}</p>${end ? `<div class="rlnum">${esc(q.is)} <span class="ar" lang="ar">${N.arabicDigits(q.is)}</span></div><div class="ar big long" lang="ar">${arabic(q)}</div><p class="tr">${esc(q.tr)}</p>` : `<form data-rlform><input id="rlin" class="rlin" inputmode="${t === 'time' ? 'text' : 'numeric'}" autocomplete="off" maxlength="12" aria-label="${t === 'time' ? 'The time, such as 3:15' : 'The number in figures'}" placeholder="${t === 'time' ? '3:15' : ''}"><button class="btn p">Check</button></form>`}
    <div class="row pxbtns"><button class="btn" data-rl="play">${I('play')} Play again</button><button class="btn" data-rl="slow">${I('slow')} Slower</button></div></div>
    ${end ? `<div class="card ${q.ok ? 'sage' : 'yel'}" role="status"><p><b>${q.ok ? 'Right' : 'Not quite'}</b>${q.ok ? `, in ${(q.ms / 1000).toFixed(1)} seconds.` : `. You typed ${esc(q.typed)}.`}${q.moved > 0 ? ` The next ones are harder: ${N.LEVELS[t][r.lvl].toLowerCase()}.` : ''}</p></div>${nextBtn(r)}` : ''}`;
};
const noise = (r, q) => {
  const end = q.pick !== undefined;
  return `${meter(r)}<div class="card vqask"><p class="mut">${end ? 'They said' : 'What did they mean?'}</p>${end ? `<div class="ar big long" lang="ar">${arabic(q)}</div>${q.tr ? `<p class="tr">${esc(q.tr)}</p>` : ''}` : ''}<div class="row pxbtns"><button class="btn" data-rl="play">${I('play')} Play again</button>${end ? '<button class="btn" data-rl="quiet">Without the noise</button>' : ''}</div></div>
    <div class="opts vqopts">${q.opts.map((o, i) => `<button class="opt${!end ? '' : o.ar === q.ar ? ' right' : i === q.pick ? ' wrong' : ''}" data-rl="pick" data-i="${i}" ${end ? 'disabled' : ''}><b>${esc(o.en)}</b></button>`).join('')}</div>
    ${end ? `<div class="card ${q.ok ? 'sage' : 'yel'}" role="status"><p><b>${q.ok ? 'Right.' : 'Not that one.'}</b> ${q.moved > 0 ? 'The noise goes up a level.' : q.moved < 0 ? 'The noise goes down a level.' : q.ok ? '' : 'Play it without the noise, then with it again.'}</p></div>${nextBtn(r)}` : ''}`;
};
X.page = () => {
  if (!run) return home(); const r = run, q = now(), t = r.s.tab, head = `<header class="phead"><div class="ptop"><button class="crumb" data-rl="stop">Real-life listening</button></div><h1>${TABS[t]}</h1></header>`;
  if (!q) { const avg = r.ms.length ? r.ms.reduce((a, b) => a + b, 0) / r.ms.length / 1000 : 0;
    return `${head}<div class="px"><div class="card pxend peach"><b class="num">${r.right} of ${r.qs.length}</b><p>${t === 'numbers' && avg ? `${avg.toFixed(1)} seconds each for the ones you got right. ` : ''}${t === 'fast' ? 'Words that run together get easier to pick apart the more of them you hear.' : `Next time you start on level ${r.lvl + 1} of ${top(r) + 1}.`}</p><div class="row"><button class="btn" data-rl="stop">Change it</button><button class="btn p" data-rl="start">Go again</button></div></div></div>`; }
  return `${head}<div class="px run-off"><div class="bar pxbar" role="img" aria-label="${r.at + 1} of ${r.qs.length}"><i style="width:${Math.round(100 * r.at / r.qs.length)}%"></i></div>${{ fast, numbers, noise }[t](r, q)}</div>`;
};
const focus = sel => { const x = document.querySelector(sel || '#rlin'); if (x) x.focus({ preventScroll: true }); };
document.addEventListener('submit', e => {
  if (!e.target.matches('[data-rlform]')) return; e.preventDefault(); const q = now(), v = document.getElementById('rlin').value; if (!v.trim() || !q || q.ok !== undefined) return;
  q.ms = Date.now() - q.shown; q.typed = v.trim(); q.ok = N.same(run.s.type, v, q.is); if (q.ok) run.ms.push(q.ms); answer(q.ok); AL.render(); focus('[data-rl=next]');
});
document.addEventListener('click', e => {
  const o = e.target.closest('[data-a^=rl-]'); if (o) { const k = o.dataset.a.slice(3), v = o.dataset.v; E.S().settings.realears = Object.assign(set(), { [k]: k === 'speed' ? +v : v }); E.save(); AL.render(); return; }
  const b = e.target.closest('[data-rl]'); if (!b || b.disabled) return; const a = b.dataset.rl, q = now(), i = +b.dataset.i;
  if (a === 'start') { stop(); return start(); }
  if (a === 'play') { play(); return focus(); } if (a === 'slow') { play(.7); return focus(); } if (a === 'quiet') return play(1, true); if (a === 'apart') return apart(q);
  if (a === 'stop') stop();
  else if (a === 'tile') { if (q.put.length < q.ws.length) q.put.push(i); }
  else if (a === 'back') q.put.splice(i, 1);
  else if (a === 'check') { q.ok = q.put.map(i => q.tiles[i]).join(' ') === q.ws.join(' '); answer(q.ok); }
  else if (a === 'pick') { q.pick = i; q.ok = q.opts[i].ar === q.ar; answer(q.ok); Z.stop(); }
  else if (a === 'next') { E.quiet(); Z.stop(); run.at++; next(); if (run.at === run.qs.length) { if (run.right) E.award(run.right, 'Real-life listening'); E.checkBadges(); E.save(); } }
  AL.render(); if (a === 'next') { window.scrollTo(0, 0); play(); focus(); }
  const to = { check: '[data-rl=next]', pick: '[data-rl=next]', tile: '[data-rl=check]:enabled,.rltiles .btn:enabled' }[a]; if (to) focus(to);
});
window.addEventListener('hashchange', () => { if (run) stop(); }, true);
})(window.AL = window.AL || {});
