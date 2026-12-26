/* Arabic lab: lessons. Builds the steps of a lesson, practice, checkpoint or review, and runs them. */
(function (AL) {
const D = AL.D, E = AL.E, esc = E.esc;
const L = AL.L = {};
const I = name => ({
  play: '<svg class="ic" viewBox="0 0 24 24"><path d="M11 5 6 9H3v6h3l5 4z"/><path d="M15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13"/></svg>',
  slow: '<svg class="ic" viewBox="0 0 24 24"><circle cx="12" cy="13" r="8"/><path d="M12 9v4l2 2M9 2h6"/></svg>',
  mic: '<svg class="ic" viewBox="0 0 24 24"><rect x="9" y="3" width="6" height="12" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/></svg>',
  x: '<svg class="ic" viewBox="0 0 24 24"><path d="M6 6l12 12M18 6 6 18"/></svg>',
  ok: '<svg class="ic" viewBox="0 0 24 24"><path d="m5 12 5 5 9-10"/></svg>',
  back: '<svg class="ic" viewBox="0 0 24 24"><path d="M9 14 4 9l5-5"/><path d="M4 9h11a5 5 0 0 1 0 10h-3"/></svg>',
}[name]);
L.I = I;

/* ---------- choosing distractors ---------- */
const pool = (it, kind) => {
  const same = Object.values(E.ITEMS).filter(x => x.id !== it.id && (kind ? kind.includes(x.kind) : x.kind === it.kind));
  const near = same.filter(x => x.unit === it.unit && (!x.extra || E.seen(x.id)));
  return near.length >= 3 ? near.concat(E.pick(same.filter(x => x.unit !== it.unit && E.seen(x.id)), 4)) : same;
};
/* Two words of one family can mean nearly the same (a drink: sharāb, mashrūb), so they never share a question. */
const ALIKE = [['r-skn-2', 'r-skn-5']];
const alike = (a, b) => { const s = E.senses(a.en); return E.senses(b.en).some(x => s.includes(x)) || ALIKE.some(p => p.includes(a.id) && p.includes(b.id)); };
const options = (it, key, n = 4, kinds) => {
  const out = [it], mixed = AL.mistakes && !kinds ? AL.mistakes.rival(it) : null; const seenVals = new Set([E.norm(it[key]) || it[key]]);
  for (const x of (mixed ? [mixed] : []).concat(E.shuffle(it.rivals ? it.rivals() : pool(it, kinds)))) {
    const v = key === 'ar' ? E.norm(x.ar) : x[key]; if (!v || seenVals.has(v)) continue;
    if (key === 'en' && x.en.toLowerCase() === it.en.toLowerCase()) continue;
    if ((it.kind === 'root' || it.ext) && alike(it, x)) continue;
    seenVals.add(v); out.push(x); if (out.length >= n) break;
  }
  return E.shuffle(out);
};

/* ---------- question types per item ---------- */
const wordsWith = ch => Object.values(E.ITEMS).filter(x => (x.kind === 'word') && E.bare(x.ar).includes(ch) && E.unlocked(x.unit));
/* A checkpoint only asks for speech when something can listen: otherwise it would hand out marks on trust. */
const sayable = (it, mode) => it.speak && (mode !== 'check' || E.canDictate());
L.typesFor = (it, mode) => {
  const t = [];
  if (it.kind === 'letter') { t.push('letter-sound', 'hear-letter', 'form'); if (wordsWith(it.ar).length) t.push('in-word'); }
  else if (it.kind === 'mark') t.push('mark-tr', 'hear-mark');
  else if (it.kind === 'pair') t.push('pair', 'pair');
  else if (it.kind === 'root') { t.push('ar-en', 'pattern', 'hear'); if (sayable(it, mode)) t.push('speak'); }
  else if (it.kind === 'qword') t.push('in-ayah', 'ar-en', 'en-ar');
  else if (it.kind === 'ending' || it.kind === 'many') t.push(it.kind);
  else if (it.ask) t.push('ask');   /* it brings its own question: { prompt, html, opts: [{ id, ar or en }], key } */
  else if (it.kind === 'verb') t.push('ar-en', 'en-ar');
  else if (it.kind === 'quran') t.push('ar-en', 'en-ar');
  else {
    t.push('ar-en', 'en-ar', 'hear');
    if (E.letters(it.ar).length <= 7 && !/\s/.test(E.bare(it.ar).trim())) t.push('spell');
    if (sayable(it, mode)) t.push('speak');
    if (L.canDict(it) && mode !== 'lesson') t.push('dict');
    const nw = it.ar.trim().split(/\s+/).length; if (nw >= 3 && nw <= 9 && !it.ar.includes('…')) t.push('order');
  }
  if (mode !== 'check' && mode !== 'lesson' && AL.lines && ['word', 'root', 'news', 'story'].includes(it.kind) && AL.lines.hasGap(it)) t.push('gap');
  return t;
};
/* ---------- from choosing to producing ----------
   A word starts with choices. Once it has been right on two separate days it is built from tiles, and from three it is typed or said, or for
   Qur'an words, whose spelling isn't today's, recalled before the card is turned. A miss takes it back down two levels, and so back to choices.
   A word that can't be asked a certain way is asked the nearest easier way. */
const STAGES = [['letter-sound', 'hear-letter', 'form', 'in-word', 'mark-tr', 'hear-mark', 'pair', 'ar-en', 'en-ar', 'hear', 'pattern', 'in-ayah', 'ending', 'many', 'gap', 'ask'], ['spell', 'order'], ['type', 'dict', 'speak', 'card']];
L.stage = it => { const n = (E.rec(it.id) || {}).lvl || 0; return n >= 3 ? 2 : n === 2 ? 1 : 0; };
const recallTypes = (it, mode) => {
  const t = L.typesFor(it, mode).filter(x => x !== 'dict' || E.canPlay());
  if (['quran', 'qword'].includes(it.kind)) t.push('card');
  else if (['word', 'root', 'news', 'verb', 'story', 'mistake', 'partner', 'twin'].includes(it.kind) && it.typed !== false && L.canDict(it)) t.push('type');
  return t;
};
L.typeAt = (it, stage, mode, last) => {
  const all = recallTypes(it, mode);
  for (let s = Math.max(0, Math.min(2, stage)); s >= 0; s--) { const t = all.filter(x => STAGES[s].includes(x)); if (t.length) { const other = t.filter(x => x !== last); return E.pick(other.length ? other : t, 1)[0]; } }
  return E.pick(all, 1)[0];
};
/* Dictation: hear it, type it. Only for short items once the alphabet units are done, and only words written in letters the keyboard has. */
const KB = ['ض','ص','ث','ق','ف','غ','ع','ه','خ','ح','ج','د','ش','س','ي','ب','ل','ا','ت','ن','م','ك','ط','ذ','ء','ئ','ؤ','ر','ى','ة','و','ز','ظ','أ','إ','آ'];
L.KB = KB;
L.canDict = it => it && it.ar && E.passed('u4') && !it.ar.includes('…') && it.ar.trim().split(/\s+/).length <= 4 && E.letters(it.ar).length >= 2 && E.letters(it.ar).every(c => KB.includes(c) || c === 'ٱ');
/* Letter-by-letter comparison on the bare spelling: which letters of the answer the learner got, in order (longest common subsequence). */
L.dictDiff = (typed, target) => {
  const a = [...E.norm(typed).replace(/\s/g, '')], b = [...E.norm(target).replace(/\s/g, '')];
  const m = a.length, n = b.length, T = Array.from({ length: m + 1 }, () => new Array(n + 1).fill(0));
  for (let i = m - 1; i >= 0; i--) for (let j = n - 1; j >= 0; j--) T[i][j] = a[i] === b[j] ? T[i + 1][j + 1] + 1 : Math.max(T[i + 1][j], T[i][j + 1]);
  const hit = new Set(); let i = 0, j = 0; while (i < m && j < n) { if (a[i] === b[j]) { hit.add(j); i++; j++; } else if (T[i + 1][j] >= T[i][j + 1]) i++; else j++; }
  return { hit, n, extra: m - hit.size, score: n ? hit.size / Math.max(n, m) : 0 };
};
L.dictation = () => {
  const pool = Object.values(E.ITEMS).filter(x => E.seen(x.id) && L.canDict(x)).sort((a, b) => E.strength(a.id) - E.strength(b.id));
  const its = E.shuffle(pool.slice(0, 24)).slice(0, 10);
  return { title: 'Dictation', mode: 'practice', steps: its.map(it => L.question(it, 'dict', 'practice')) };
};
/* Say it aloud: ten phrases you have met (or n), weakest first. */
L.speaking = (n = 10) => {
  const pool = Object.values(E.ITEMS).filter(x => x.speak && E.seen(x.id)).sort((a, b) => E.strength(a.id) - E.strength(b.id));
  return { title: 'Speaking practice', mode: 'practice', aloud: true, steps: E.shuffle(pool.slice(0, 24)).slice(0, n).map(it => L.question(it, 'speak', 'practice')) };
};
L.question = (it, type, mode) => ({ kind: 'q', it, type: type || E.shuffle(L.typesFor(it, mode))[0], mode });

/* ---------- building sessions ---------- */
L.lesson = unitId => {
  const u = E.unit(unitId); const list = E.unitItems[unitId] || [];
  const fresh = list.filter(x => !E.seen(x.id)).slice(0, u.speakFocus ? 4 : 5);
  const steps = [];
  if (!list.some(x => E.seen(x.id))) steps.push({ kind: 'intro', u });
  fresh.forEach(it => { steps.push({ kind: 'teach', it }); steps.push(L.question(it, it.kind === 'letter' ? 'hear-letter' : it.kind === 'pair' ? 'pair' : it.kind === 'qword' ? 'in-ayah' : 'ar-en', 'lesson')); });
  /* Mix in earlier items from this unit, weakest first, and the new ones again in a different form. */
  const old = list.filter(x => E.seen(x.id) && !fresh.includes(x)).sort((a, b) => E.strength(a.id) - E.strength(b.id)).slice(0, 4);
  const again = E.shuffle(fresh.concat(old)).map(it => L.question(it, null, 'lesson'));
  steps.push(...again);
  /* End by saying two of them aloud, not counting any already asked that way. */
  const speakers = fresh.concat(old).filter(x => x.speak && !again.some(s => s.it === x && s.type === 'speak'));
  E.pick(speakers, 2).forEach(it => steps.push(L.question(it, 'speak', 'lesson')));
  return { title: u.title, unit: unitId, mode: 'lesson', steps, newIds: fresh.map(x => x.id) };
};
L.practice = unitId => {
  const list = (E.unitItems[unitId] || []).filter(x => E.seen(x.id));
  const pickd = list.sort((a, b) => E.strength(a.id) - E.strength(b.id)).slice(0, 10);
  return { title: 'Practice: ' + E.unit(unitId).title, unit: unitId, mode: 'practice', steps: E.shuffle(pickd).map(it => ({ kind: 'q', it, type: null, mode: 'practice' })) };
};
L.checkpoint = unitId => {
  const list = E.unitItems[unitId] || []; const n = Math.min(12, Math.max(8, list.length));
  const its = E.pick(list, n); while (its.length < n) its.push(E.pick(list, 1)[0]);
  return { title: 'Checkpoint: ' + E.unit(unitId).title, unit: unitId, mode: 'check', steps: its.map(it => L.question(it, null, 'check')) };
};
/* The Roots page. One family: teach the words not met yet, then ask for each by its meaning among its relatives. */
L.family = rid => {
  const r = D.ROOTS.find(x => x.id === rid), list = r.words.map(x => E.ITEMS[x.id]), fresh = list.filter(x => !E.seen(x.id));
  const q = (it, type) => L.question(it, type, 'practice'), steps = fresh.flatMap(it => [{ kind: 'teach', it }, q(it, 'ar-en')]);
  steps.push(...E.shuffle(list).map(it => q(it, 'in-family')), ...E.pick(list, fresh.length ? 2 : list.length).map((it, i) => q(it, i % 2 ? 'ar-en' : 'hear')));
  return { title: 'Word family: ' + r.core, mode: 'practice', steps };
};
/* Every family met so far, mixed: which root is this word from, and which relative means this. */
L.metRoots = () => D.ROOTS.filter(r => r.words.some(x => E.seen(x.id)));
L.families = () => {
  const its = L.metRoots().flatMap(r => r.words.filter(x => E.seen(x.id)).map(x => E.ITEMS[x.id])).sort((a, b) => E.strength(a.id) - E.strength(b.id));
  return { title: 'Mixed roots', mode: 'practice', steps: E.shuffle(its.slice(0, 24)).slice(0, 10).map((it, i) => L.question(it, i % 2 ? 'in-family' : 'root-of', 'practice')) };
};
/* What is due, of every kind (or one: kind). The same word met in two places is asked once. It opens with two of the surest words, then the
   kinds are mixed. easy: the words most likely to be remembered, made up to the number with words that aren't due yet. The kind of question is
   chosen when each word comes up (see match below). */
const mixed = list => {
  const out = [], left = E.shuffle(list);
  while (left.length) { const last = out[out.length - 1], i = left.findIndex(x => !last || x.ext !== last.ext); out.push(...left.splice(Math.max(0, i), 1)); }
  return out;
};
L.review = (limit = 15, { easy = false, kind = null } = {}) => {
  const got = new Set(), list = [], sure = (a, b) => E.recall(b.id) - E.recall(a.id);
  const take = its => { for (const it of its) { const k = E.norm(it.ar) || it.id; if (list.length >= limit) break; if (!got.has(k)) { got.add(k); list.push(it); } } };
  const due = E.dueItems().filter(id => !kind || E.kindOf(id) === kind).map(E.item); take(easy ? due.sort(sure) : due);
  if (easy) take(Object.keys(S().items).filter(id => !E.isDue(id) && (!kind || E.kindOf(id) === kind)).map(E.item).filter(Boolean).sort((a, b) => (E.rec(a.id).last || 0) - (E.rec(b.id).last || 0)));
  const first = list.slice().sort(sure).slice(0, list.length > 4 ? 2 : 0);
  return { title: limit <= 5 ? 'Daily 5' : 'Review', mode: 'review', limit, kind, easy, steps: first.concat(mixed(list.filter(x => !first.includes(x)))).map(it => ({ kind: 'q', it, type: null, mode: 'review' })) };
};
L.retention = () => {
  const units = E.retainPool().map(u => u.id);
  const pool = [].concat(...units.map(id => (E.unitItems[id] || []).filter(x => ['word', 'letter', 'root', 'qword'].includes(x.kind))));
  const pickd = E.shuffle(pool).sort((a, b) => ((S().items[a.id] || {}).last || 0) - ((S().items[b.id] || {}).last || 0)).slice(0, 14);
  const recall = it => it.kind === 'letter' ? 'hear-letter' : L.canDict(it) && Math.random() < .35 ? 'dict' : E.pick(['en-ar', 'hear', 'en-ar'], 1)[0];
  return { title: 'Retention check', mode: 'check', retain: true, steps: E.shuffle(pickd).map(it => L.question(it, recall(it), 'check')) };
};
const S = () => E.S();
L.pairs = () => {
  const ps = D.PAIRS.filter(p => { const it = E.ITEMS[p.id]; return it && E.unlocked(it.unit); });
  const its = (ps.length ? ps : D.PAIRS.slice(0, 3)).map(p => E.ITEMS[p.id]).filter(Boolean);
  return { title: 'Ear training', mode: 'practice', steps: Array.from({ length: 10 }, () => L.question(E.pick(its, 1)[0], 'pair', 'practice')) };
};

/* ---------- placement test ----------
   Levels come from D.PLACEMENT, easiest first. Each level asks 5 reading questions drawn from its units; 4 right passes it and moves
   on, fewer stops the test. "I don't know" is always allowed and counts as wrong, so guessing is never needed. No points, no reviews
   are touched during the test: only the result is applied at the end. */
const PLACE_TYPES = { letter: ['letter-sound', 'form'], mark: ['mark-tr'], root: ['ar-en', 'pattern'], word: ['ar-en', 'en-ar'] };
const placeQs = lvl => {
  const its = E.shuffle([].concat(...lvl.units.map(id => E.unitItems[id] || []))).filter(x => PLACE_TYPES[x.kind]);
  return its.slice(0, 5).map(it => Object.assign(L.question(it, E.pick(PLACE_TYPES[it.kind], 1)[0], 'place'), { lvl: lvl.id }));
};
L.placement = () => {
  const first = D.PLACEMENT[0];
  return { title: 'Placement test', mode: 'place', steps: [{ kind: 'pintro' }].concat(placeQs(first)), place: { li: 0, got: {}, n: {}, passed: [] } };
};
/* After each answer: if the level's 5 questions are done, pass (4+) and queue the next level, or stop. */
const placeAdvance = () => {
  const st = cur(); if (!st || st.kind !== 'q') return;
  const P = R.place, lv = D.PLACEMENT[P.li];
  const done = R.steps.filter(x => x.lvl === lv.id && x.answered).length;
  if (done - (P.got[lv.id] || 0) >= 2) { R.steps.length = R.i + 1; return; }   /* two misses: 4 of 5 is out of reach */
  if (done < 5) return;
  if ((P.got[lv.id] || 0) >= 4) { P.passed.push(lv.id); P.li++; if (P.li < D.PLACEMENT.length) R.steps.push(...placeQs(D.PLACEMENT[P.li])); }
  else R.steps.length = R.i + 1;
};

/* ---------- running ---------- */
let R = null;
const layer = () => document.getElementById('layer');
/* ---------- matching the session to the person ----------
   The last few answers set how the next one is asked. Two misses in the last four: the surest word next, one step easier. Five right in a
   row: the least sure word next, one step harder. The learner can also ask for easier or harder at any time, and that choice is kept
   (settings.lift). No exact share of right answers is aimed for: the research has none for people, only that three in four or more is good. */
const adapts = () => R && ['review', 'practice'].includes(R.mode) && !R.aloud;
const lift = () => S().settings.lift || 0;
const form = () => { const h = R.recent; return h.length >= 2 && h.slice(-4).filter(x => !x).length >= 2 ? -1 : h.length >= 5 && h.slice(-5).every(Boolean) ? 1 : 0; };
const match = () => {
  const st = cur(); if (!st || st.kind !== 'q' || st.type) return;
  const f = adapts() ? form() : 0, open = R.steps.map((x, i) => [x, i]).slice(R.i).filter(([x]) => x.kind === 'q' && !x.type && !x.again);
  if (f && !st.again && open.length > 1) { const [, i] = open.sort(([a], [b]) => f * (E.recall(a.it.id) - E.recall(b.it.id)))[0]; R.steps.splice(R.i, 0, R.steps.splice(i, 1)[0]); }
  const now = cur(); now.stage = now.again ? 0 : Math.max(0, Math.min(2, L.stage(now.it) + f + lift())); now.type = L.typeAt(now.it, now.stage, R.mode, R.lastType);
};
/* Easier or harder, from the buttons or from one question ("Show choices"). The question on show changes at once, if it can. */
const reask = to => { const st = cur(), t = L.typeAt(st.it, to, R.mode); if (t === st.type) return false; const { it, mode, again } = st; R.steps[R.i] = { kind: 'q', it, mode, again, type: t, stage: to }; return true; };

/* ---------- leaving halfway ----------
   A lesson, practice round or review that was left (or cut off when the app closed) is kept on this device, outside the progress, and goes on from the same
   question. What was answered is already saved with each answer. Tests are never kept, because the break could be spent looking things up. */
const LEFT = 'arabic-lab-left', KEEP = 3, DAYS = 7;
const keptAll = () => { try { const x = JSON.parse(localStorage.getItem(LEFT) || '[]'); return Array.isArray(x) ? x : []; } catch (e) { return []; } };
const keep = list => { try { if (list.length) localStorage.setItem(LEFT, JSON.stringify(list.slice(0, KEEP))); else localStorage.removeItem(LEFT); } catch (e) { } };
const sessKey = s => [s.mode, s.unit || '', s.title, s.kind || '', s.easy ? 'easy' : ''].join('|');
const canKeep = s => ['lesson', 'practice', 'review'].includes(s.mode) && s.steps.every(x => x.kind === 'intro' || (x.it && E.item(x.it.id) === x.it));
/* A review belongs to its day: tomorrow's asks for the same words anyway. */
const fresh = x => x && x.key && Array.isArray(x.steps) && (x.mode === 'review' ? x.day === E.today() : E.addDays(x.day, DAYS) >= E.today());
const IDS = ['mistakes', 'kept', 'up'], PLAIN = ['title', 'mode', 'unit', 'limit', 'kind', 'easy', 'aloud', 'newIds', 'right', 'wrong', 'pts', 'graded', 'recent', 'again', 'lastType'];
const pack = () => {
  const at = R.i + (R.state === 'shown' ? 1 : 0), o = { key: sessKey(R), day: E.today(), t: Date.now(), i: at };
  for (const k of PLAIN) if (R[k] !== undefined) o[k] = R[k]; for (const k of IDS) o[k] = R[k].map(x => x.id);
  o.steps = R.steps.map(x => x.kind === 'intro' ? { k: 'intro', u: x.u.id } : { k: x.kind, id: x.it.id, ...(x.kind === 'q' ? { type: x.type, mode: x.mode, again: x.again, helped: x.helped } : {}) });
  return o;
};
const unpack = o => {
  const s = { left: true, i: o.i }, items = a => (a || []).map(E.item).filter(Boolean); for (const k of PLAIN) if (o[k] !== undefined) s[k] = o[k]; for (const k of IDS) s[k] = items(o[k]);
  const steps = o.steps.map(x => x.k === 'intro' ? E.unit(x.u) && { kind: 'intro', u: E.unit(x.u) } : E.item(x.id) && { kind: x.k, it: E.item(x.id), ...(x.k === 'q' ? { type: x.type, mode: x.mode, again: x.again, helped: x.helped } : {}) });
  /* A word that has gone since (a mistake taken back) is left out, and in a review so is one answered elsewhere in the meantime. */
  const gone = x => !x || (o.mode === 'review' && x.kind === 'q' && !x.again && ((E.rec(x.it.id) || {}).last || 0) > o.t);
  s.i = steps.slice(0, o.i).filter(Boolean).length; s.steps = [...steps.slice(0, o.i).filter(Boolean), ...steps.slice(o.i).filter(x => !gone(x))];
  return s;
};
const drop = key => { const all = keptAll(), left = all.filter(x => x.key !== key); if (left.length !== all.length) keep(left); };
const keepPlace = () => {
  if (!R || !canKeep(R)) return false; const o = pack(); if (!o.i || o.i >= o.steps.length) { drop(o.key); return false; }
  keep([o, ...keptAll().filter(x => x.key !== o.key && fresh(x))]); return true;
};
/* What was left unfinished, newest first: { key, title, mode, unit, left: questions still to come }. */
L.unfinished = () => keptAll().filter(fresh).map(x => ({ key: x.key, title: x.title, mode: x.mode, unit: x.unit, left: x.steps.slice(x.i).filter(s => s.k === 'q').length }));
L.carryOn = key => { const o = keptAll().find(x => x.key === key && fresh(x)); if (o) begin(unpack(o)); return !!o; };
L.letGo = drop;

const PTS = { lesson: 10, practice: 6, review: 8, check: 0 };
/* Starting what was left halfway goes on from there. */
L.start = sess => {
  const o = sess.steps.length && keptAll().find(x => x.key === sessKey(sess) && fresh(x)), s = o && unpack(o);
  if (s && s.i < s.steps.length) { begin(s); AL.toast('Carrying on from where you left it.'); } else begin(sess);
};
const begin = sess => {
  if (!sess.steps.length) { AL.toast(sess.mode === 'review' ? 'Nothing is due. Come back tomorrow, or learn something new.' : 'Nothing to practise here yet.'); return; }
  R = Object.assign({ i: 0, right: 0, wrong: 0, pts: 0, graded: 0, state: 'ask', answer: null, shownAt: 0, mistakes: [], hinted: false, tries: 0, recent: [], kept: [], up: [], undo: null }, sess);
  E.initTTS(); E.initDictation();
  draw();
};
L.active = () => !!R;
L.peek = () => R && R.steps[R.i];
const cur = () => R && R.steps[R.i];

const trLine = (it, force) => (force || E.showTr()) ? `<div class="tr">${esc(it.tr)}</div>` : '';
const audioBtns = (text, small) => `<button class="play${small ? ' sm' : ''}" data-a="say" data-t="${esc(text)}" aria-label="Play">${I('play')}</button>${small ? '' : ` <button class="btn sm" data-a="say" data-t="${esc(text)}" data-slow="1">${I('slow')} Slowly</button>`}`;
const tag = t => t ? `<span class="tag-${t}">${{ fusha: 'Fuṣḥā', quran: 'Qur’anic', lev: 'Levantine', egy: 'Egyptian' }[t]}</span>` : '';

const sayText = it => it.kind === 'pair' ? '' : it.say || it.ar;
const shownAr = it => it.full ? it.ar : E.vow(it.ar, it);

function body(st) {
  if (st.kind === 'intro') {
    const u = st.u;
    return `<div class="teach"><p class="prompt">Unit ${esc(u.n)}</p><h2>${esc(u.title)}</h2><p style="max-width:56ch;margin:0 auto 14px">${esc(u.intro)}</p><div class="note gold"><b>Goal:</b> ${esc(u.goal)}</div></div>`;
  }
  if (st.kind === 'pintro') return `<div class="teach"><p class="prompt">Before you start</p><h2>Find your level</h2><p style="max-width:56ch;margin:0 auto 14px">A short test, about five minutes. It starts with the alphabet and gets harder in steps; it stops as soon as a step is too hard, and you start the course just there. Everything below your level is marked passed and comes back in review, so nothing is skipped for good.</p><div class="note gold"><b>Don’t guess.</b> If you don’t know, press “I don’t know”. A lucky guess puts you in units you aren’t ready for.</div></div>`;
  if (st.kind === 'teach') return teach(st.it);
  return ask(st);
}

function teach(it) {
  let h = `<div class="teach"><p class="prompt">New ${it.what ? it.what : it.kind === 'letter' ? 'letter' : it.kind === 'mark' ? 'mark' : it.kind === 'pair' ? 'sound pair' : it.kind === 'root' ? 'word from a root' : 'word'} ${tag(it.tag)}</p>`;
  if (it.kind === 'letter') {
    const f = D.forms(it.ar);
    h += `<span class="ar">${esc(it.ar)}</span><h3>${esc(it.name)} <span class="tr">· ${esc(it.tr)}</span></h3><div class="row" style="justify-content:center">${audioBtns(it.ar)}</div>
      <div class="forms">${[['iso', 'alone'], ['ini', 'start'], ['med', 'middle'], ['fin', 'end']].map(([k, l]) => `<div><span class="ar">${esc(f[k])}</span><small>${l}</small></div>`).join('')}</div>
      <div class="note"><b>Sound.</b> ${esc(it.sound)}<br><b>Spot it.</b> ${esc(it.tip)}</div>`;
    const ex = wordsWith(it.ar).slice(0, 3);
    if (ex.length) h += `<p class="mut" style="margin-top:12px">In words: ${ex.map(x => `<span class="ar" style="font-size:22px">${esc(x.ar)}</span> ${esc(x.en)}`).join(' · ')}</p>`;
  } else if (it.kind === 'pair') {
    h += `<p>Two words that differ by one sound. ${esc(it.en)}.</p><div class="grid g2">${[it.a, it.b].map(x => `<div class="card"><span class="ar" style="font-size:52px;display:block">${esc(x.ar)}</span><div class="tr">${esc(x.tr)}</div><p>${esc(x.en)}</p>${audioBtns(x.ar, true)}</div>`).join('')}</div>
      <p class="mut" style="margin-top:10px">Play each a few times. Next you will hear one and choose which.</p>`;
  } else {
    h += `<span class="ar">${esc(it.ar)}</span><div class="tr" style="font-size:18px">${esc(it.tr)}</div><h3 style="margin-top:8px;font-size:24px">${esc(it.en)}</h3><div class="row" style="justify-content:center">${audioBtns(sayText(it))}</div>`;
    const notes = [];
    if (it.root) notes.push(`<b>Root</b> <span class="ar" style="font-size:22px">${esc(it.root)}</span>${it.core ? ' · ' + esc(it.core) : ''}`);
    if (it.pat) notes.push(`<b>Pattern</b> ${esc(it.pat)}`);
    if (it.when) notes.push(`<b>When</b> ${esc(it.when)}`);
    if (it.note) notes.push(esc(it.note));
    if (notes.length) h += `<div class="note" style="margin-top:14px">${notes.join('<br>')}</div>`;
    if (it.kind === 'qword') h += ayahHtml(it, false);
  }
  if (E.canAI()) h += `<div style="margin-top:14px"><button class="btn sm" data-a="explain">Ask Claude to explain</button><div id="explain" class="note" hidden style="margin-top:10px"></div></div>`;
  return h + '</div>';
}

function ayahHtml(it, hide) {
  const s = D.SURAS[it.sura]; const ay = s.ayat[it.ayah];
  return `<div class="ayah" style="margin-top:14px">${ay.map((wd, wi) => `<span class="w${wi === it.word ? ' hl' : ''}">${esc(wd[0])}</span>`).join(' ')} <span class="ayn">﴿${(it.ayah + 1).toLocaleString('ar-EG')}﴾</span></div><p class="mut" style="text-align:center">${esc(s.name)}, verse ${it.ayah + 1}</p>`;
}

/* After an attempt: play it back, to compare with the example. */
const hearMe = st => (st.take ? `<button class="btn" data-a="replay">${I('play')} Hear yourself</button>` : '') + (E.canDictate() && E.canRecord() ? `<button class="btn" data-a="take">${I('mic')} Record yourself</button>` : '');

function ask(st) {
  const it = st.it, t = st.type; let h = '';
  const optHtml = (opts, key) => `<div class="opts">${opts.map((o, i) => `<button class="opt" data-a="choose" data-i="${i}"${key === 'ar' ? ' lang="ar"' : ''}>${key === 'ar' ? `<span class="ar">${esc(o.ar)}</span>` : esc(key === 'tr' ? o.tr : key === 'name' ? o.name + ' · ' + o.tr : o.en)}</button>`).join('')}</div>`;
  if (!st.opts && t === 'in-family') st.opts = E.shuffle([it, ...E.pick(D.ROOTS.find(r => r.id === it.rootId).words.filter(x => x.id !== it.id && !alike(it, x)), 3)]);
  if (!st.opts && t === 'root-of') {
    /* One wrong root shares as many letters as possible (ع ل م and ع م ل), so the order has to be read. */
    const near = r => r.root.split(' ').filter(c => it.root.includes(c)).length, rest = E.shuffle(D.ROOTS.filter(r => r.id !== it.rootId)).sort((a, b) => near(b) - near(a));
    st.opts = E.shuffle([D.ROOTS.find(r => r.id === it.rootId), rest[0], ...E.pick(rest.slice(1), 2)].map(r => ({ id: r.id, ar: r.root }))); st.answerId = it.rootId;
  }
  if (!st.opts && it.choose && ['ar-en', 'en-ar'].includes(t)) st.opts = it.choose(t === 'ar-en');
  if (!st.opts && t === 'gap') { st.gap = AL.lines.gap(it); if (st.gap) st.opts = st.gap.opts; else st.type = 'ar-en'; }
  if (!st.opts && t === 'ask') { st.own = it.ask(); st.opts = st.own.opts; }
  if (!st.opts && t === 'many') st.opts = E.shuffle(it.choices).map(en => ({ id: en === it.en ? it.id : '', en }));
  if (!st.opts && t === 'ending') st.opts = it.forms.map(ar => ({ id: ar === it.form ? it.id : '', ar }));
  if (!st.opts && ['gap', 'ar-en', 'en-ar', 'hear', 'letter-sound', 'hear-letter', 'mark-tr', 'hear-mark', 'pattern', 'in-ayah', 'form', 'in-word'].includes(t)) {
    if (t === 'form') st.opts = options(it, 'ar', 4, ['letter']);
    else if (t === 'in-word') { const yes = E.pick(wordsWith(it.ar), 1)[0]; const no = E.shuffle(Object.values(E.ITEMS).filter(x => x.kind === 'word' && E.seen(x.id) && !E.bare(x.ar).includes(it.ar))).slice(0, 3); if (!yes || no.length < 2) st.type = 'letter-sound'; else { st.opts = E.shuffle([yes].concat(no)); st.answerId = yes.id; } }
    if (!st.opts) st.opts = options(it, ['en-ar', 'hear', 'hear-letter', 'hear-mark', 'pattern'].includes(st.type) ? 'ar' : ['mark-tr'].includes(st.type) ? 'tr' : st.type === 'letter-sound' ? 'name' : 'en', 4, it.kind === 'root' ? ['root', 'word'] : it.kind === 'qword' ? ['qword'] : null);
  }
  const T = st.type;
  if (T === 'ar-en') h = `<p class="prompt">What does this mean?</p><div class="qbig"><span class="ar">${esc(shownAr(it))}</span>${trLine(it)}${audioBtns(sayText(it), true)}</div>${optHtml(st.opts, 'en')}`;
  else if (T === 'many') h = `<p class="prompt">What does the highlighted word mean here?</p><div class="qbig"><span class="ar esent" lang="ar">${it.line}</span>${trLine(it)}${audioBtns(sayText(it), true)}</div>${optHtml(st.opts, 'en')}`;
  else if (T === 'ask') h = `<p class="prompt">${st.own.prompt}</p>${st.own.html}${optHtml(st.opts, st.own.key || 'ar')}`;
  else if (T === 'gap') h = `<p class="prompt">Which word is missing from this line you have read?</p>${AL.lines.gapHtml(st.gap)}${optHtml(st.opts, 'ar')}`;
  else if (T === 'ending') h = `<p class="prompt">Which ending does the highlighted word need?</p><div class="qbig"><span class="ar esent" lang="ar">${it.line}</span><p class="mut">${esc(it.en)}</p></div>${optHtml(st.opts, 'ar')}`;
  else if (T === 'card') h = `<p class="prompt">Say what it means, then check</p><div class="qbig"><span class="ar">${esc(shownAr(it))}</span>${trLine(it)}${audioBtns(sayText(it), true)}${st.open ? `<div class="en turned">${esc(it.en)}</div>${it.tr ? `<div class="tr">${esc(it.tr)}</div>` : ''}` : ''}</div>`;
  else if (T === 'en-ar') h = `<p class="prompt">Choose the Arabic${it.tag === 'egy' && it.kind === 'verb' ? ' (Egyptian)' : ''}</p><div class="qbig"><div class="en">${esc(it.en)}</div></div>${optHtml(st.opts, 'ar')}`;
  else if (T === 'hear' || T === 'hear-letter' || T === 'hear-mark') h = `<p class="prompt">Listen and choose what you hear</p><div class="qbig">${audioBtns(it.ar)}</div>${optHtml(st.opts, 'ar')}`;
  else if (T === 'letter-sound') h = `<p class="prompt">Which letter is this?</p><div class="qbig"><span class="ar">${esc(it.ar)}</span></div>${optHtml(st.opts, 'name')}`;
  else if (T === 'mark-tr') h = `<p class="prompt">How is this read?</p><div class="qbig"><span class="ar">${esc(it.ar)}</span></div>${optHtml(st.opts, 'tr')}`;
  else if (T === 'form') { if (!st.shape) { const f = D.forms(it.ar); st.shape = E.pick(['ini', 'med', 'fin'].filter(k => f[k] !== f.iso || k === 'fin'), 1)[0]; st.shapeText = f[st.shape]; } h = `<p class="prompt">This letter is written ${{ ini: 'at the start of a word', med: 'in the middle of a word', fin: 'at the end of a word' }[st.shape]}. Which letter is it?</p><div class="qbig"><span class="ar">${esc(st.shapeText)}</span></div>${optHtml(st.opts, 'ar')}`; }
  else if (T === 'in-word') h = `<p class="prompt">Which word contains <span class="ar" style="font-size:26px">${esc(it.ar)}</span> (${esc(it.name)})?</p>${optHtml(st.opts, 'ar')}`;
  else if (T === 'pattern') { const r = D.ROOTS.find(x => x.id === it.rootId); h = `<p class="prompt">Root <span class="ar" style="font-size:24px">${esc(r.root)}</span> means ${esc(r.core)}. Which word means “${esc(it.en)}”?</p><p class="mut">Pattern hint: ${esc(it.pat || '')}</p>${optHtml(st.opts.map(o => o), 'ar')}`; }
  else if (T === 'in-family') h = `<p class="prompt">These words all come from <span class="ar" style="font-size:24px">${esc(it.root)}</span> (${esc(it.core)}). Which one means “${esc(it.en)}”?</p>${it.pat ? `<p class="mut">Pattern hint: ${esc(it.pat)}</p>` : ''}${optHtml(st.opts, 'ar')}`;
  else if (T === 'root-of') h = `<p class="prompt">Which root does this word come from?</p><div class="qbig"><span class="ar">${esc(E.vow(it.ar, it))}</span>${trLine(it)}${audioBtns(it.ar, true)}</div><p class="mut">Look for the three letters, in the same order.</p>${optHtml(st.opts, 'ar')}`;
  else if (T === 'in-ayah') h = `<p class="prompt">What does the highlighted word mean?</p>${ayahHtml(it)}${trLine(it)}${optHtml(st.opts, 'en')}`;
  else if (T === 'pair') {
    if (!st.target) st.target = Math.random() < .5 ? it.a : it.b;
    st.opts = [it.a, it.b];
    h = `<p class="prompt">Which word do you hear? (${esc(it.en)})</p><div class="qbig">${audioBtns(st.target.ar)}</div>${optHtml(st.opts, 'ar')}`;
  }
  else if (T === 'spell') {
    if (!st.tiles) { const letters = E.letters(it.ar); const extra = E.pick(Object.keys(D.LETTERS).filter(c => !letters.includes(c)), 2); st.tiles = E.shuffle(letters.concat(extra)).map((c, i) => ({ c, i, used: false })); st.built = []; }
    h = `<p class="prompt">Spell “${esc(it.en)}”, right to left</p><div class="qbig">${audioBtns(it.ar, true)}</div><div class="slot" id="slot">${esc(st.built.map(i => st.tiles[i].c).join(''))}</div>
      <div class="tiles">${st.tiles.map((t, i) => `<button class="tile" data-a="tile" data-i="${i}" ${t.used ? 'disabled' : ''}>${esc(t.c)}</button>`).join('')}</div>
      <div class="row" style="justify-content:center"><button class="btn sm" data-a="untile">${I('back')} Undo</button></div>`;
  }
  else if (T === 'dict' || T === 'type') {
    const heard = T === 'dict', ask = heard ? 'Type what you hear' : 'Type the Arabic';
    if (R.state === 'shown') {
      const d = L.dictDiff(st.typed || '', it.ar); let k = 0;
      const shown = [...E.bare(it.ar)].map(c => /\s/.test(c) ? ' ' : `<span class="${d.hit.has(k++) ? 'dok' : 'dmiss'}">${esc(c)}</span>`).join('');
      h = `<p class="prompt">${ask}</p><div class="qbig"><span class="ar dres" style="font-size:clamp(34px,7vw,54px)">${shown}</span><div class="ar" style="font-size:24px;margin-top:4px">${esc(shownAr(it))}</div>${trLine(it, true)}<div style="font-weight:700;margin-top:6px">${esc(it.en)}</div><div style="margin-top:8px">${audioBtns(it.ar)}</div></div>
        <p class="mut" style="text-align:center">You typed: <span class="ar" style="font-size:22px">${esc(st.typed || '—')}</span>${R.answer === true ? '' : ` · ${d.hit.size} of ${d.n} letters right${d.extra ? `, ${d.extra} extra` : ''}`}. ${R.answer === true ? '' : ' Letters in red are the ones you missed.'}</p>`;
    } else {
      h = `<p class="prompt">${ask}${it.tag === 'egy' ? ' ' + tag('egy') : ''}</p><div class="qbig">${heard ? audioBtns(it.ar) : it.typeHtml || `<div class="en">${esc(it.en)}</div>`}</div>
        <input id="dictin" class="dictin" type="text" lang="ar" dir="rtl" autocomplete="off" autocapitalize="off" spellcheck="false" aria-label="${heard ? 'Type the Arabic you hear' : 'Type it in Arabic'}" value="${esc(st.typed || '')}">
        <div class="kb" role="group" aria-label="Arabic keyboard">${KB.map(c => `<button class="key" data-a="key" data-k="${c}">${c}</button>`).join('')}<button class="key wide" data-a="key" data-k=" ">space</button><button class="key wide" data-a="key" data-k="⌫" aria-label="Delete">⌫</button></div>
        <p class="mut" id="dtip" role="status" style="text-align:center;font-size:14px">${st.tip ? `<b>${st.tip}</b> ` : ''}No need for vowel marks, and أ/ا or ة/ه both count. ${E.showTr() || !heard ? '' : 'Stuck? Play it slowly first.'}</p>`;
    }
  }
  else if (T === 'order') {
    if (!st.tiles) { const ws = it.ar.trim().split(/\s+/); let sh = E.shuffle(ws.map((c, i) => ({ c, i, used: false }))); if (sh.every((t, i) => t.i === i)) sh = sh.slice(1).concat(sh[0]); st.tiles = sh.map((t, j) => ({ c: t.c, used: false })); st.built = []; }
    h = `<p class="prompt">Put the words in order: “${esc(it.en)}”</p><p class="mut" style="text-align:center;margin-top:-6px">Arabic reads right to left: tap the first word first.</p><div class="slot ar" id="slot" style="min-height:64px;font-size:26px">${esc(st.built.map(i => st.tiles[i].c).join(' '))}</div>
      <div class="tiles">${st.tiles.map((t, i) => `<button class="tile wtile" data-a="tile" data-i="${i}" ${t.used ? 'disabled' : ''}>${esc(E.vow(t.c, it))}</button>`).join('')}</div>
      <div class="row" style="justify-content:center"><button class="btn sm" data-a="untile">${I('back')} Undo</button></div>`;
  }
  else if (T === 'speak') {
    h = `<p class="prompt">Say it out loud ${it.tag === 'fusha' ? '' : tag(it.tag)}</p><div class="qbig"><span class="ar" style="font-size:clamp(36px,7vw,60px)">${esc(E.vow(it.ar, it))}</span>${trLine(it, true)}<div style="font-weight:700;margin-top:6px">${esc(it.en)}</div><div style="margin-top:10px">${audioBtns(it.ar)}</div></div>
      ${E.canDictate() ? `<button class="mic" id="mic" data-a="listen" aria-label="Start speaking">${I('mic')}</button><div class="heard" id="heard"></div><p class="mut" style="text-align:center" id="speak-tip">Listen first, then tap the microphone and say it. Arabic speech recognition is strict, so 70% is a pass.</p>`
        : E.canRecord() ? `<button class="mic" id="mic" data-a="take" aria-label="Record yourself">${I('mic')}</button><p class="mut" style="text-align:center" id="speak-tip">Listen first, then tap the microphone, say it, and tap again to stop. Nothing scores you here, so compare the two yourself.</p>`
        : `<div class="note">Say it aloud three times, copying the audio. Speech recognition isn’t available here (it works in Chrome and in the Claude desktop app), so this one is on your honour.</div>`}<div class="row" id="hearme" style="justify-content:center">${hearMe(st)}</div>`;
  }
  if (R.mode !== 'check' && R.mode !== 'place' && !E.showTr() && it.tr && !['speak', 'pair', 'mark-tr', 'letter-sound', 'dict', 'type', 'in-family', 'ending', 'gap', 'ask'].includes(T) && !st.open && st.state !== 'hinted') h += `<div class="row" style="justify-content:center;margin-top:14px"><button class="btn sm" data-a="hint">Show transliteration</button></div>`;
  if (st.state === 'hinted') h += `<p class="tr" style="text-align:center;margin-top:12px">${esc(it.tr)}</p>`;
  if (AL.hooks && R.mode !== 'check' && R.mode !== 'place') h += AL.hooks.inLesson(st, R.state === 'shown' ? R.answer : null);
  if (R.state === 'shown' && R.answer === false && R.mode !== 'place') h += AL.why.panel(AL.why.lesson(st));
  return h;
}

function foot(st) {
  if (R.state === 'ask' && st.kind === 'q') {
    const ease = adapts() && ['dict', 'type', 'card', 'spell', 'order'].includes(st.type) ? '<button class="btn" data-a="choices">Show choices</button>' : '<span></span>';
    if (st.type === 'card') return `<div class="runin">${st.open ? '<button class="btn" data-a="cardno">Still learning</button><button class="btn p" data-a="cardyes">I knew it</button>' : `${ease}<button class="btn p" data-a="turn">Show the answer</button>`}</div>`;
    if (st.type === 'dict' || st.type === 'type') return `<div class="runin"><div class="row"><button class="btn" data-a="dictskip">I don’t know</button>${ease}</div><button class="btn p" data-a="check">Check</button></div>`;
    if (st.type === 'spell' || st.type === 'order') return `<div class="runin">${ease}<button class="btn p" data-a="check" ${st.built && st.built.length ? '' : 'disabled'}>Check</button></div>`;
    if (st.type === 'speak') return `<div class="runin"><button class="btn" data-a="skipspeak">I can’t speak now</button>${E.canDictate() ? `<button class="btn" data-a="selfok" ${R.tries ? '' : 'disabled'} title="After one try">I said it right</button>` : `<button class="btn p" data-a="selfok">I said it aloud</button>`}</div>`;
    if (R.mode === 'place') return `<div class="runin"><span class="mut">Level ${R.place.li + 1} of ${D.PLACEMENT.length}: ${esc(D.PLACEMENT[R.place.li].label)}</span><button class="btn" data-a="dunno">I don’t know</button></div>`;
    return `<div class="runin"><span class="mut">${R.retain ? 'Retention check: no hints, from units passed a week or more ago' : R.mode === 'check' ? 'Checkpoint: no hints, 80% to pass' : ''}</span><span></span></div>`;
  }
  if (st.kind === 'pintro') return `<div class="runin"><button class="btn" data-a="quit">Not now</button><button class="btn p" data-a="next">Start the test</button></div>`;
  if (st.kind !== 'q') return `<div class="runin"><span></span><button class="btn p" data-a="next">${st.kind === 'intro' ? 'Start' : 'Got it'}</button></div>`;
  if (R.mode === 'place') return `<div class="runin"><div class="fb">${R.answer === true ? I('ok') + '<span>Noted</span>' : '<span>Noted</span>'}</div><button class="btn p" data-a="next">Next</button></div>`;
  const ok = R.answer === true;
  const it = st.it;
  const right = st.type === 'pair' ? st.target : it;
  const from = st.type === 'root-of' ? `<small>From <span class="ar" style="font-size:22px">${esc(it.root)}</span> ${esc(it.core)}</small>` : '';
  const msg = R.answer === 'fast' ? '<span>Too fast to have read it, so it doesn’t count.</span>' : ok ? `${I('ok')}<span>${E.shuffle(['Correct', 'Well done', 'Excellent', 'Spot on', 'أَحْسَنْتَ'])[0]}${from}${ok && it.why ? `<small>${esc(it.why)}</small>` : `<small>${esc(R.next || '')}</small>`}</span>` : `${I('x')}<span>Not quite<small>Answer: <span class="ar" style="font-size:22px">${esc(it.form || right.ar)}</span> ${it.form ? '' : `${esc(right.tr)}${right.tr ? ' · ' : ''}${esc(right.en)}`}</small>${it.why ? `<small>${esc(it.why)}</small>` : ''}${from}</span>`;
  return `<div class="runin"><div class="fb">${msg}</div><div class="row">${L.canUndo() ? `<button class="btn undo" data-a="undo" title="Tapped the wrong one? Take the answer back">${I('back')} Undo</button>` : ''}${R.answer === false ? AL.why.btn(AL.why.lesson(st)) : ''}<button class="btn ${ok ? 'p' : 'b'}" data-a="next">Continue</button></div></div>`;
}

function draw() {
  E.stopTake();
  if (!R) { layer().innerHTML = ''; return; }
  if (R.i >= R.steps.length) return finish();
  match(); const st = cur(), isNew = !st.shownAt; if (isNew) st.shownAt = Date.now();
  if (isNew || R.state === 'shown') keepPlace();
  const pct = R.mode === 'place' ? Math.round(100 * (R.place.li + (R.steps.filter(x => x.lvl === (D.PLACEMENT[R.place.li] || {}).id && x.answered).length / 5)) / D.PLACEMENT.length) : Math.round(100 * R.i / R.steps.length);
  layer().innerHTML = `<div class="run${isNew ? ' new' : ''}" role="dialog" aria-label="${esc(R.title)}">
    <div class="runh"><button class="btn sm" data-a="quit" aria-label="Leave">${I('x')}</button>${AL.day ? AL.day.tag() : ''}<div class="bar" aria-label="Progress"><i style="width:${pct}%"></i></div>${adapts() ? `<div class="lift" role="group" aria-label="How hard the questions are"><button class="btn sm" data-a="lift" data-v="-1" ${lift() < 0 ? 'disabled' : ''}>Easier</button><button class="btn sm" data-a="lift" data-v="1" ${lift() > 0 ? 'disabled' : ''}>Harder</button></div>` : ''}${AL.focus ? AL.focus.button() : ''}</div>
    <div class="runb"><div class="runin" id="rbody">${body(st)}</div></div>
    <div class="runf ${R.state === 'shown' && st.kind === 'q' ? (R.answer === true ? 'ok' : 'bad') : ''}" id="rfoot">${foot(st)}</div></div>`;
  if (R.state === 'ask' && st.kind === 'q' && ['hear', 'hear-letter', 'hear-mark', 'pair'].includes(st.type) && !st.played) { st.played = true; setTimeout(() => E.say(st.type === 'pair' ? st.target.ar : sayText(st.it)), 250); }
  if (R.state === 'ask' && ['dict', 'type'].includes(st.type) && window.matchMedia('(pointer:fine)').matches) { const f = document.getElementById('dictin'); if (f) f.focus(); }
  if (R.state === 'ask' && st.type === 'dict' && adapts() && !st.played) { st.played = true; setTimeout(() => E.say(sayText(st.it)), 250); }
  if (st.kind === 'teach' && !st.played) { st.played = true; setTimeout(() => { const t = sayText(st.it); if (t) E.say(t); }, 300); }
  const f = layer().querySelector('.runb'); if (f) f.scrollTop = 0;
}

/* ---------- taking an answer back ----------
   For a tap on the wrong button. The progress goes back to what it was before the answer. A card the learner marks themselves is simply marked again; any other
   question has shown its answer by then, so the word comes back a few questions later instead. */
const remember = st => {
  const back = E.before(st.it.id), copy = {}; for (const k of ['steps', 'mistakes', 'recent', 'kept', 'up']) copy[k] = R[k].slice(); for (const k of ['i', 'right', 'wrong', 'pts', 'graded', 'lastType']) copy[k] = R[k]; copy.again = Object.assign({}, R.again);
  return () => {
    back(); Object.assign(R, copy, { state: 'ask', answer: null, undo: null, tries: 0 });
    if (st.type === 'card') { st.open = true; st.shownAt = Date.now(); }
    else { R.steps.splice(R.i, 1); R.steps.splice(Math.min(R.steps.length, R.i + 4), 0, { kind: 'q', it: st.it, type: adapts() ? null : R.mode === 'lesson' ? L.question(st.it, null, 'lesson').type : st.type, mode: R.mode, again: st.again }); }
    E.save();
  };
};
L.canUndo = () => !!(R && R.undo && R.state === 'shown');
L.undo = () => { if (!L.canUndo()) return false; const st = cur(), card = st.type === 'card'; R.undo(); draw(); AL.toast(card ? 'Taken back. Mark it again.' : 'Taken back. It comes up again soon.'); return true; };

const SKILL_OF = { 'letter-sound': 'script', form: 'script', 'in-word': 'script', 'mark-tr': 'script', hear: 'listening', 'hear-letter': 'listening', 'hear-mark': 'listening', pair: 'listening', speak: 'speaking', spell: 'writing', order: 'writing', dict: 'writing', type: 'writing', card: 'vocab', ending: 'reading', many: 'reading', gap: 'reading', ask: 'vocab', 'ar-en': 'vocab', 'en-ar': 'vocab', pattern: 'vocab' };
const HOW = { spell: 'build', order: 'build', dict: 'hear', type: 'type', speak: 'say', card: 'card' };
const inDays = n => n < 1 ? 'Back later today' : n === 1 ? 'Back tomorrow' : `Back in ${n} days`;
function grade(ok, extra = 0) {
  const st = cur(); if (!st || st.answered) return; const it = st.it;
  if (R.mode === 'place') { st.answered = true; if (ok) { R.right++; R.place.got[st.lvl] = (R.place.got[st.lvl] || 0) + 1; } else R.wrong++; R.answer = ok; R.state = 'shown'; R.lastPts = 0; placeAdvance(); return draw(); } const fast = Date.now() - st.shownAt < 700 && !['speak', 'spell', 'card'].includes(st.type);
  if (fast && R.mode !== 'review') { E.S().fast = (E.S().fast || 0) + 1; R.answer = 'fast'; R.lastPts = 0; R.state = 'shown'; R.wrong++; return draw(); }
  if (R.mode !== 'check') R.undo = remember(st);
  R.answer = ok; R.state = 'shown'; R.graded++; if (AL.feel) AL.feel[ok ? 'right' : 'wrong']();
  let p = 0;
  if (R.mode === 'check') { if (ok) R.right++; else { R.wrong++; R.mistakes.push(it); } }
  else {
    if (ok) { R.right++; p = (PTS[R.mode] || 8) + extra - (st.state === 'hinted' ? 2 : 0); }
    else {
      /* A miss costs no points. The word comes back after a few others, with choices, up to twice. */
      R.wrong++; R.mistakes.push(it); R.again = R.again || {}; R.again[it.id] = (R.again[it.id] || 0) + 1;
      if (R.again[it.id] <= 2) { if (adapts()) R.steps.splice(Math.min(R.steps.length, R.i + 5), 0, { kind: 'q', it, type: null, mode: R.mode, again: true }); else R.steps.push(L.question(it, null, R.mode)); }
    }
  }
  R.recent.push(ok); R.lastType = st.type;
  if (st.type === 'pair') { E.S().pairStats.n++; if (ok) E.S().pairStats.ok++; }
  const was = Object.assign({}, E.rec(it.id));
  if (ok && was.last && Date.now() - was.last >= 7 * 864e5) R.kept.push(it);
  E.grade(it.id, ok, { how: HOW[st.type] || 'pick', helped: !!st.helped });
  if (!ok && AL.mistakes) AL.mistakes.missed(it, st);
  const r = E.rec(it.id); if (ok && r.lvl === 3 && (was.lvl || 0) < 3) { R.up.push(it); if (AL.mistakes) AL.mistakes.fixed(it); }
  R.next = R.mode === 'check' ? '' : inDays(Math.round((new Date(r.due) - new Date(E.today())) / 864e5));
  E.skill(SKILL_OF[st.type] || 'vocab', ok);
  if (p) { E.award(p, 'Correct: ' + it.en); R.pts += p; }
  R.lastPts = p; E.save(); draw();
}

L.onClick = async e => {
  if (!R) return false;
  const b = e.target.closest('[data-a]'); if (!b || !layer().contains(b)) return false;
  const a = b.dataset.a, st = cur();
  if (a === 'say') { E.initTTS(); const ok = await E.say(b.dataset.t, !!b.dataset.slow); if (!ok) AL.toast(AL.noVoice()); return true; }
  if (a === 'quit' && R.mode === 'place') { const done = R.place.passed.length; AL.modal('Stop the test?', `<p>${done ? 'You will be placed on what you have passed so far.' : 'You will start from the first unit. You can take the test later from Me → Settings.'}</p>`, [{ l: 'Keep going' }, { l: 'Stop here', c: 'b', fn: () => { R.steps.length = R.i; R.i = R.steps.length; draw(); } }]); return true; }
  if (a === 'undo') { L.undo(); return true; }
  if (a === 'quit' && canKeep(R)) { const kept = keepPlace(); R = null; E.quiet(); draw(); if (AL.day) AL.day.stop(); AL.render(); if (kept) AL.toast('Your place is kept. Pick it up from Path.'); return true; }
  if (a === 'quit') { AL.modal('Leave this ' + (R.mode === 'check' ? 'checkpoint' : 'session') + '?', `<p>What you have answered so far is saved. ${R.mode === 'check' ? 'The checkpoint won’t count.' : ''}</p>`, [{ l: 'Keep going' }, { l: 'Leave', c: 'b', fn: () => { R = null; draw(); if (AL.day) AL.day.stop(); AL.render(); } }]); return true; }
  if (a === 'next') { if (st.kind === 'teach') E.learn(st.it.id); R.i++; R.undo = null; R.state = 'ask'; R.answer = null; R.tries = 0; draw(); return true; }
  if (a === 'dunno' && R.mode === 'place' && R.state === 'ask') { st.shownAt = 0; grade(false); return true; }
  if (a === 'turn') { st.open = true; document.getElementById('rbody').innerHTML = body(st); document.getElementById('rfoot').innerHTML = foot(st); const y = layer().querySelector('[data-a=cardyes]'); if (y) y.focus(); return true; }
  if (a === 'cardyes' || a === 'cardno') { grade(a === 'cardyes'); return true; }
  /* Choices for this one question: a right answer counts, but the word stays at its level. */
  if (a === 'choices') { if (reask(0)) cur().helped = L.stage(cur().it) > 0; draw(); return true; }
  if (a === 'lift') {
    const v = +b.dataset.v, set = S().settings; set.lift = Math.max(-1, Math.min(1, lift() + v)); E.save();
    if (R.state === 'ask' && st.kind === 'q' && !st.again) reask(Math.max(0, Math.min(2, (st.stage || 0) + v)));
    AL.toast(set.lift < 0 ? 'Easier: more choices, less typing. This is kept until you change it.' : set.lift > 0 ? 'Harder: typing and recalling sooner. This is kept until you change it.' : 'Matched to you: each word’s questions follow how well you know it.');
    draw(); return true;
  }
  if (a === 'hint') { st.state = 'hinted'; document.getElementById('rbody').innerHTML = body(st); return true; }
  if (a === 'choose' && R.state === 'ask') {
    const o = st.opts[+b.dataset.i];
    const isRight = x => st.type === 'pair' ? x === st.target : x.id === (st.answerId || st.it.id), ok = isRight(o);
    layer().querySelectorAll('.opt').forEach((el, i) => { if (isRight(st.opts[i])) el.classList.add('right'); else if (el === b) el.classList.add('wrong'); });
    st.picked = o; setTimeout(() => grade(ok), 250); return true;
  }
  if (a === 'tile') { const i = +b.dataset.i; st.tiles[i].used = true; st.built.push(i); document.getElementById('rbody').innerHTML = body(st); document.getElementById('rfoot').innerHTML = foot(st); return true; }
  if (a === 'untile') { const i = st.built.pop(); if (i != null) st.tiles[i].used = false; document.getElementById('rbody').innerHTML = body(st); document.getElementById('rfoot').innerHTML = foot(st); return true; }
  if (a === 'key' && ['dict', 'type'].includes(st.type)) { const inp = document.getElementById('dictin'); const k = b.dataset.k; inp.value = k === '⌫' ? [...inp.value].slice(0, -1).join('') : inp.value + k; st.typed = inp.value; return true; }
  if ((a === 'check' || a === 'dictskip') && ['dict', 'type'].includes(st.type)) { const inp = document.getElementById('dictin'); st.typed = a === 'dictskip' ? '' : (inp ? inp.value.trim() : st.typed || ''); if (a === 'check' && !E.norm(st.typed)) { inp && inp.focus(); return true; }
    const flat = x => E.norm(x).replace(/\s/g, ''), ok = flat(st.typed) === flat(st.it.ar);
    /* One second try, for another word that means the same, or for a slip of one letter in a longer word. */
    if (!ok && a === 'check' && !st.tip) {
      const other = st.type === 'type' && [...Object.values(E.ITEMS), ...(st.it.rivals ? st.it.rivals() : [])].some(x => x.id !== st.it.id && flat(x.ar) === flat(st.typed) && alike(x, st.it)), slip = flat(st.it.ar).length >= 4 && E.lev(flat(st.typed), flat(st.it.ar)) === 1;
      if (other || slip) { st.tip = other ? 'That can mean this too. Try the other word you know for it.' : 'Nearly. One letter is off, so look again.'; draw(); return true; }
    }
    grade(ok, 4); return true; }
  if (a === 'check' && st.type === 'order') { const built = st.built.map(i => st.tiles[i].c).join(' '); grade(E.norm(built) === E.norm(st.it.ar)); return true; }
  if (a === 'check' && st.type === 'spell') { const built = st.built.map(i => st.tiles[i].c).join(''); grade(E.norm(built) === E.norm(st.it.ar)); return true; }
  if (a === 'replay') { if (!await E.replay()) AL.toast('There’s no recording to play. Try saying it again.'); return true; }
  if (a === 'take') {
    if (b.classList.contains('on')) { E.stopTake(); return true; }
    const tip = document.getElementById('speak-tip'); b.classList.add('on'); if (!b.classList.contains('mic')) b.textContent = 'Stop recording'; tip.textContent = 'Recording… tap again when you’ve finished.';
    try {
      st.take = await E.recordTake(); if (cur() !== st) return true;
      tip.textContent = st.take ? 'Play the example, then yourself. Try again if they don’t match.' : 'Nothing was recorded. Try again.';
    } catch (err) { if (cur() !== st) return true; tip.textContent = 'The microphone isn’t available here. Say it aloud three times, copying the audio.'; b.hidden = !E.canRecord(); }
    b.classList.remove('on'); document.getElementById('hearme').innerHTML = hearMe(st); return true;
  }
  if (a === 'skipspeak') { if (adapts() && !R.aloud) { reask(0); } else R.steps.splice(R.i, 1); R.state = 'ask'; draw(); return true; }
  if (a === 'selfok') { E.S().selfSpeak = (E.S().selfSpeak || 0) + 1; const st2 = cur(); st2.shownAt = 0; if (AL.feel) AL.feel.right(); R.answer = true; R.state = 'shown'; R.right++; R.graded++; const p = R.mode === 'check' ? 0 : 5; if (p) { E.award(p, 'Spoke: ' + st.it.en); R.pts += p; } R.lastPts = p; R.recent.push(true); R.lastType = 'speak'; E.grade(st.it.id, true, { how: 'say' }); R.next = ''; E.save(); draw(); return true; }
  if (a === 'listen') {
    const mic = document.getElementById('mic'), heard = document.getElementById('heard'), tip = document.getElementById('speak-tip');
    if (mic.classList.contains('on')) { E.stopListening(); return true; }
    mic.classList.add('on'); heard.textContent = ''; tip.textContent = 'Listening… tap again when you’ve finished.';
    try {
      const text = await E.listen(t => { heard.textContent = t; }, () => { });
      mic.classList.remove('on'); R.tries++;
      if (E.canReplay()) { st.take = true; document.getElementById('hearme').innerHTML = hearMe(st); }
      const sc = E.similar(text, st.it.ar);
      document.getElementById('rfoot').innerHTML = foot(st);
      if (sc >= 0.7) { E.S().speakPasses = (E.S().speakPasses || 0) + 1; tip.textContent = `Recognised ${Math.round(sc * 100)}%.`; setTimeout(() => grade(true, 5), 400); }
      else tip.textContent = text ? `Heard ${Math.round(sc * 100)}% of it. Listen again and retry, or mark it if you know you said it right.` : 'I didn’t catch anything. Check the microphone and try again.';
    } catch (err) {
      mic.classList.remove('on');
      tip.textContent = err && err.code === 'not_granted' ? 'Microphone access was declined, so this one is on your honour.' : 'Speech recognition stopped. Try again, or mark it yourself.';
      R.tries = Math.max(1, R.tries); document.getElementById('rfoot').innerHTML = foot(st);
    }
    return true;
  }
  if (a === 'explain') {
    const box = document.getElementById('explain'); box.hidden = false; box.textContent = 'Thinking…'; b.disabled = true;
    const it = st.it;
    try {
      const r = await E.ask(`You are a patient Arabic teacher for an English-speaking beginner. In under 120 words, explain the ${it.kind === 'letter' ? 'Arabic letter' : 'Arabic word or phrase'} “${it.ar}” (${it.tr}, “${it.en}”). Cover: how to pronounce it (mouth position for any hard sound), its root and pattern if it has one, and one short example sentence in fully vowelled Arabic with transliteration and English. Plain text, no markdown headings.`, { onText: ({ text }) => { box.textContent = text; } });
      box.textContent = r.text;
    } catch (err) { box.textContent = 'Couldn’t reach Claude just now.'; }
    return true;
  }
  return true;
};

function finishPlace(r) {
  const S = E.S(); const P = r.place;
  const had = D.UNITS.filter(u => E.passed(u.id)).length;
  const passed = P.passed.map(id => D.PLACEMENT.find(x => x.id === id));
  const units = [].concat(...passed.map(x => x.units));
  const fresh = units.filter(id => !E.passed(id)).length;
  E.applyPlacement(units);
  S.placement = { at: Date.now(), level: passed.length ? passed[passed.length - 1].id : null, units, score: r.right + '/' + (r.right + r.wrong) };
  E.save();
  const top = passed[passed.length - 1], nu = E.nextUnit();
  const where = nu ? `Unit ${esc(nu.n)}, “${esc(nu.title)}”` : 'the branches';
  const title = passed.length ? 'Your level: ' + top.label : had ? 'Your progress is kept' : 'Start from the beginning';
  const body = passed.length
    ? `<p>You passed ${passed.length} of ${D.PLACEMENT.length} levels (${esc(top.cefr)}).${fresh ? ` ${fresh} unit${fresh > 1 ? 's are' : ' is'} now marked passed, and their words are in your review queue at an easy level, so anything you’ve half-forgotten resurfaces over the next week.` : ' You had already passed everything this covers.'}</p>`
    : had ? '<p>The test didn’t find anything new to skip. Nothing you’ve already passed is taken away.</p>' : '<p>The alphabet is the right place to start. That’s where most learners begin.</p>';
  AL.modal(title, `${body}<div class="note gold"><b>You continue at</b> ${where}.</div><p class="mut" style="margin-top:10px">You can retake the test from Me → Settings whenever you like.</p>`,
    [{ l: 'Start learning', c: 'p', fn: () => { location.hash = 'path'; AL.render(); } }]);
  draw();
}
function finish() {
  const r = R; R = null; drop(sessKey(r)); if (AL.feel) AL.feel.done();
  const total = r.right + r.wrong; const pct = total ? Math.round(100 * r.right / total) : 0;
  const S = E.S(); let extra = '';
  if (r.mode === 'place') return finishPlace(r);
  /* Three steps page: speaking practice is its last step, and until the first story opens a lesson stands in for reading. */
  if (r.aloud) E.stepDone('say'); else if (r.unit && !D.STORIES.some(E.storyOpen)) E.stepDone('read');
  if (r.mode === 'practice' && r.unit) { const st = S.units[r.unit] = S.units[r.unit] || {}; st.practisedAt = Date.now(); }
  if (r.retain) {
    const byUnit = {}; r.steps.filter(x => x.kind === 'q').forEach(x => { const u = x.it.unit; byUnit[u] = byUnit[u] || { n: 0, miss: 0 }; byUnit[u].n++; });
    r.mistakes.forEach(x => { if (byUnit[x.unit]) byUnit[x.unit].miss++; });
    const flagged = Object.entries(byUnit).filter(([, v]) => v.miss / v.n >= 0.4).map(([k]) => k);
    flagged.forEach(id => { const st = S.units[id]; st.refresh = Date.now(); (E.unitItems[id] || []).forEach(it => { const rec = S.items[it.id]; if (rec) { rec.due = E.today(); rec.lvl = Math.min(rec.lvl || 0, 1); } }); });
    S.retention = (S.retention || []).concat([{ at: Date.now(), pct, n: total, flagged }]).slice(-20);
    if (pct >= 80) { E.award(20, 'Retention check passed'); r.pts += 20; }
    extra = pct >= 80 ? `<div class="note gold" style="margin-top:12px"><b>${pct}%: it stuck.</b> The next check is in a week.</div>`
      : `<div class="note" style="margin-top:12px"><b>${pct}%: some of it has faded.</b> ${flagged.length ? `${flagged.map(id => '“' + esc(E.unit(id).title) + '”').join(', ')} ${flagged.length > 1 ? 'are' : 'is'} marked <b>needs a refresh</b>: their words are due today, and the mark clears when you pass that checkpoint again.` : 'The words you missed are due today.'}</div>`;
    const badges = E.checkBadges(); E.save();
    AL.modal(pct >= 80 ? 'Retention check passed' : 'Time for a refresh', `<div class="grid sum" style="margin:6px 0 4px"><div class="card"><b style="font-size:28px">${pct}%</b><div class="mut">remembered</div></div><div class="card"><b style="font-size:28px">${r.kept.length}</b><div class="mut">right after a week or more</div></div><div class="card"><b style="font-size:28px">${total}</b><div class="mut">questions</div></div></div>${extra}${AL.habit.end(r)}`, [{ l: 'Done', c: 'p', fn: () => AL.render() }]);
    return draw();
  }
  if (r.mode === 'check') {
    const u = E.unit(r.unit); const st = S.units[r.unit] = S.units[r.unit] || {};
    st.tries = (st.tries || 0) + 1; st.best = Math.max(st.best || 0, pct);
    if (pct >= 80) { delete st.refresh; delete st.failAt;
      const first = !st.passed; st.passed = Date.now();
      if (first) { E.award(50, 'Passed checkpoint: ' + u.title); r.pts += 50; if (pct === 100) { E.award(25, 'Perfect checkpoint'); r.pts += 25; } }
      const opened = D.UNITS.filter(x => x.req === r.unit).map(x => x.title), cases = first && AL.mystery ? AL.mystery.opens(r.unit) : 0; if (cases) opened.push(`${cases} new mysteries`);
      extra = `<div class="note gold" style="margin-top:12px"><b>Passed at ${pct}%.</b> ${first ? '' : 'You had already passed this one.'} ${opened.length ? 'Unlocked: ' + opened.map(esc).join(', ') + '.' : ''}</div>`;
    } else { st.failAt = Date.now(); extra = `<div class="note" style="margin-top:12px"><b>${pct}%: you need 80% to pass.</b> The items you missed are now due for review. The checkpoint opens again after a practice round on this unit, or in 15 minutes. The questions are drawn fresh each time.</div>`; }
  } else if (r.mode === 'lesson' && total) { E.award(5, 'Finished a lesson'); r.pts += 5; }
  const badges = E.checkBadges(); E.save();
  /* A review can run on into the next one while there is more to do. Once the day counts, stopping is the first choice. */
  const left = r.mode === 'review' && !r.easy ? E.dueItems().filter(id => !r.kind || E.kindOf(id) === r.kind).length : 0;
  const enough = !left || E.day().done, done = { l: 'Done', c: enough ? 'p' : '', fn: () => AL.render() }, more = left ? [done, { l: `Next ${Math.min(left, r.limit || 15)}`, c: enough ? '' : 'p', fn: () => { AL.render(); L.start(L.review(r.limit || 15, { kind: r.kind })); } }] : [done];
  if (r.mode !== 'check' && total >= 5 && pct < 75) extra += '<p class="mut" style="margin:12px 0 0">That was a hard round. Having to search for a word is part of how it stays with you.</p>';
  const miss = [...new Map(r.mistakes.map(x => [x.id, x])).values()].slice(0, 8);
  AL.modal(r.mode === 'check' ? (pct >= 80 ? 'Checkpoint passed' : 'Not yet') : 'Session complete',
    `<div class="grid sum" style="margin:6px 0 4px"><div class="card"><b style="font-size:28px">${pct}%</b><div class="mut">correct</div></div><div class="card"><b style="font-size:28px">${r.up.length}</b><div class="mut">newly learned</div></div><div class="card"><b style="font-size:28px">${E.streak()}</b><div class="mut">day streak</div></div></div>${extra}${AL.habit.end(r)}
     ${r.up.length ? `<p class="mut" style="margin:12px 0 0">Learned means right on three separate days: ${r.up.slice(0, 6).map(x => `<span class="ar" style="font-size:20px">${esc(x.ar)}</span> ${esc(x.en)}`).join(' · ')}</p>` : ''}
     ${miss.length ? `<h4 style="margin-top:16px">To review</h4><div class="chips">${miss.map(x => `<span class="pill"><span class="ar" style="font-size:20px">${esc(x.ar)}</span> ${esc(x.en)}</span>`).join('')}</div>` : ''}
     ${badges.length ? `<h4 style="margin-top:16px">New badge${badges.length > 1 ? 's' : ''}</h4><div class="chips">${badges.map(b => `<span class="pill s">${esc(b.t)}</span>`).join('')}</div>` : ''}`,
    AL.day ? AL.day.after(more) : more);
  draw();
}

})(window.AL = window.AL || {});
