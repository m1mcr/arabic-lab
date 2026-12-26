/* Arabic lab: the engine. Items, spaced repetition, points, streaks, unlocks, audio, speech and saving. */
(function (AL) {
const D = AL.D;
const E = AL.E = {};

/* ---------- small helpers ---------- */
E.esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
E.shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
E.pick = (a, n) => E.shuffle(a).slice(0, n);
E.today = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
E.addDays = (key, n) => { const [y, m, d] = key.split('-').map(Number); return E.today(new Date(y, m - 1, d + n)); };
const DAY = 864e5;

/* Arabic text tools: strip vowel marks, normalise letter variants for comparing. */
const HARAKAT = /[ؐ-ًؚ-ٰٟۖ-ۭـ]/g;
E.bare = s => String(s || '').replace(HARAKAT, '');
E.norm = s => E.bare(s).replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').replace(/[ؤئ]/g, 'ء').replace(/[^ء-ي\s]/g, '').replace(/\s+/g, ' ').trim();
E.lev = (a, b) => { const m = a.length, n = b.length; if (!m) return n; if (!n) return m; let p = Array.from({ length: n + 1 }, (_, i) => i); for (let i = 1; i <= m; i++) { const c = [i]; for (let j = 1; j <= n; j++) c[j] = Math.min(p[j] + 1, c[j - 1] + 1, p[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); p = c; } return p[n]; };
/* Speech recognition writes numbers as digits ("٣ كتب", "7:30"), so turn them back into words before comparing. */
const NUM = { 1: 'واحد', 2: 'اثنان', 3: 'ثلاثة', 4: 'أربعة', 5: 'خمسة', 6: 'ستة', 7: 'سبعة', 8: 'ثمانية', 9: 'تسعة', 10: 'عشرة', 20: 'عشرون', 100: 'مئة' };
const spellNums = s => String(s || '').replace(/[٠-٩]/g, c => c.charCodeAt(0) - 0x660).replace(/:30\b/g, ' والنصف').replace(/\d+/g, n => NUM[n] || '');
E.similar = (said, target) => { const a = E.norm(spellNums(said)).replace(/\s/g, ''), b = E.norm(target).replace(/\s/g, ''); if (!b) return 0; return Math.max(0, 1 - E.lev(a, b) / Math.max(a.length, b.length)); };
/* The separate meanings in a translation, to tell when two words could both be the right answer. */
E.senses = en => en.toLowerCase().replace(/\([^)]*\)/g, '').split(/[,;·]/).map(s => s.trim().replace(/^(the|an?) /, '')).filter(Boolean);
/* The base letters of a word, in order, for the spelling tiles. */
E.letters = s => [...E.bare(s).replace(/[\s؟،.!?]/g, '')];

/* ---------- the item registry ---------- */
const ITEMS = E.ITEMS = {};
const add = (it, unit) => { if (!ITEMS[it.id]) ITEMS[it.id] = Object.assign({ unit }, it); return ITEMS[it.id]; };
const letterItem = (ch, unit) => { const L = D.LETTERS[ch] || D.EXTRAS[ch]; return add({ id: 'L' + ch, kind: 'letter', ar: ch, tr: L.tr, en: L.name, name: L.name, sound: L.sound, tip: L.tip, tag: 'fusha' }, unit); };
E.unitItems = {};
E.buildUnit = (u, settings) => {
  let list = [];
  if (u.letters) list = list.concat(u.letters.map(ch => letterItem(ch, u.id)));
  if (u.extras) list = list.concat(u.extras.map(ch => letterItem(ch, u.id)));
  if (u.marks) list = list.concat(D.MARKS.map(m => add({ id: m.id, kind: 'mark', ar: m.ar, tr: m.tr, en: m.name, note: m.meaning, tag: 'fusha' }, u.id)));
  if (u.words) list = list.concat(D.VOCAB[u.words].map(x => add(Object.assign({ kind: 'word' }, x), u.id)));
  if (u.pairs) list = list.concat(u.pairs.map(pid => { const p = D.PAIRS.find(x => x.id === pid); return add({ id: p.id, kind: 'pair', ar: p.a.ar + ' · ' + p.b.ar, tr: p.a.tr + ' · ' + p.b.tr, en: p.what, a: p.a, b: p.b, tag: 'fusha' }, u.id); }));
  if (u.roots) {
    const rootItems = (r, more) => r.words.map(x => add(Object.assign({ kind: 'root', rootId: r.id, root: r.root, core: r.core }, more, x), u.id));
    u.roots.forEach(rid => list.push(...rootItems(D.ROOTS.find(x => x.id === rid))));
    /* The other families are practised on the Roots page. They can come back in review, but the unit and its checkpoint don't count them. */
    D.ROOTS.filter(r => !u.roots.includes(r.id)).forEach(r => rootItems(r, { extra: true }));
  }
  if (u.items === 'prayer') list = list.concat(D.PRAYER.map(x => add(Object.assign({ kind: 'word' }, x), u.id)));
  if (u.items === 'qwords') list = list.concat(D.QWORDS.map(x => add(Object.assign({ kind: 'word' }, x), u.id)));
  if (u.sura) { const s = D.SURAS[u.sura]; const seen = new Set(); s.ayat.forEach((ay, ai) => ay.forEach((wd, wi) => { const key = E.norm(wd[0]); if (seen.has(key)) return; seen.add(key); list.push(add({ id: `${u.sura}-${ai + 1}-${wi + 1}`, kind: 'qword', ar: wd[0], tr: wd[1], en: wd[2], root: wd[3], sura: u.sura, ayah: ai, word: wi, tag: 'quran' }, u.id)); })); }
  E.unitItems[u.id] = list;
  return list;
};
E.unit = id => D.UNITS.find(u => u.id === id);
/* "Make it yours": phrases that use the learner's own name, once it is set in Settings. */
E.personalize = () => {
  const st = S.settings, it = ITEMS['p-ismi']; if (!it) return;
  if (!it.base) it.base = { ar: it.ar, tr: it.tr, en: it.en };
  const ar = (st.nameAr || '').trim(), tr = (st.nameTr || '').trim();
  if (ar) Object.assign(it, { ar: 'اسْمِي ' + ar, tr: 'ismī ' + (tr || ar), en: 'my name is ' + (tr || ar) });
  else Object.assign(it, it.base);
};

/* ---------- every other kind of word on the schedule ----------
   News words, Qur'an words, words looked up in stories, verb forms, case endings and words with several meanings aren't course items, but they come back in review
   like the rest. Each kind has a prefix, and its id is the prefix, a colon and the word's key: news:في. The page that owns a kind says how
   to look one up: E.source('news', { name, get: key => item or null }). E.ITEMS stays the course's own items, so use E.item(id) for any id.
   Each kind also keeps its older record in the progress (box), which says whether it was known last time and when it was first met.
   saved: words saved from a photo, another app or a search (js/search.js). */
const KINDS = { news: 'cards', quran: 'qwords', verb: 'conj', ending: 'endings', many: 'many', story: 'swords', saved: 'scards', mistake: 'fixes', partner: 'partners', twin: 'twins' };
const SOURCES = {}, found = {};
E.source = (kind, src) => { SOURCES[kind] = src; };
E.kindOf = id => { const k = id.slice(0, Math.max(0, id.indexOf(':'))); return KINDS[k] ? k : 'course'; };
E.item = id => {
  if (ITEMS[id]) return ITEMS[id]; if (found[id]) return found[id];
  const k = E.kindOf(id), src = SOURCES[k], it = src && src.get(id.slice(k.length + 1));
  return it ? found[id] = Object.assign({ id, unit: null, ext: k }, it) : null;
};
/* A word taken off the schedule by its page: its source answers null from now on, so what was found before must go. */
E.forget = id => { delete found[id]; };
/* An item whose text can change or go away (a mistake that was taken back) is looked up afresh. */
E.unfind = id => { delete found[id]; };
const boxId = (box, key) => Object.keys(KINDS).find(k => KINDS[k] === box) + ':' + key;

/* ---------- state ---------- */
const fresh = () => ({ app: 'arabic-lab', v: 1, t: 0, points: 0, earned: 0, lost: 0, items: {}, units: {}, days: {}, freezes: 0, usedFreezes: [], badges: {}, log: [], speakPasses: 0, pairStats: { n: 0, ok: 0 }, skills: {}, stories: {}, answers: [],
  settings: { translit: 'auto', voice: 'auto', rate: 0.85, goal: 60, ai: true } });
let S = fresh();
E.S = () => S;
/* While a page is being drawn the progress doesn't change, so anything slow that is worked out from it is worked out once: E.once(name, fn).
   At any other time E.once just runs fn. */
let held = null;
E.hold = fn => { if (held) return fn(); held = new Map(); try { return fn(); } finally { held = null; } };
E.once = (k, fn) => { if (!held) return fn(); if (!held.has(k)) held.set(k, fn()); return held.get(k); };
/* E.trouble says what is wrong with saving on this device: 'unreadable' (some or all of the saved progress was there but damaged) or 'full' (no room to save).
   Path shows it (js/backups.js). */
E.trouble = '';
/* Saved in pieces (js/store.js). whole1: they didn't fit beside the old entry, so everything stays in that one entry until they do. */
let whole1 = false, before = null; const box = AL.mkStore((() => { try { return localStorage; } catch (e) { return { length: 0, getItem: () => null, removeItem() { }, setItem() { throw e; } }; } })());
const keep = () => {
  const put = () => whole1 ? box.old.save(S) : box.save(S);
  try { try { put(); } catch (e) { if (whole1 || !box.free()) throw e; before = null; put(); } if (E.trouble === 'full') E.trouble = ''; }
  catch (e) { if (E.trouble !== 'full') { E.trouble = 'full'; document.dispatchEvent(new Event('al-trouble')); } }
};
const whole = o => Object.assign(fresh(), o, { settings: Object.assign(fresh().settings, o.settings || {}) });
try {
  const now = box.load(), raw = box.old.raw(); if (box.bad.length) E.trouble = 'unreadable'; if (now) S = whole(now);
  if (raw) {
    try { before = JSON.parse(raw); } catch (e) { if (!now) E.trouble = 'unreadable'; try { box.old.aside(raw); box.old.drop(); } catch (e) { } }
    if (!before || before.app !== 'arabic-lab') before = null;
    else if (!now) { S = whole(before); whole1 = !box.move(S); before = null; E.oldEntry = !whole1; }
  }
} catch (e) { }   /* this browser keeps nothing: the progress lasts until the page is closed */
E.readySave = () => { try { box.ready(); } catch (e) { } };
/* The old entry goes once a copy of the progress has been made. */
E.dropOld = () => { if (!whole1) try { box.old.drop(); } catch (e) { } E.oldEntry = false; };

let saveT = null;
E.save = () => { S.t = Date.now(); keep(); clearTimeout(saveT); saveT = setTimeout(remoteSave, 2500); document.dispatchEvent(new Event('al-save')); };

/* Merge another copy of the progress (another device) into this one. Safe in any order.
   Every progress field needs a rule here and a sample in tests/progress.js, or it is lost between devices. */
const LOG_MAX = 400, RETENTION_MAX = 20, ANSWERS_MAX = 2000, MISTAKES_MAX = 400, TIMED_MAX = 60;
/* Keep only the newest of a box, the same ones on every device. */
E.trim = (box, max = MISTAKES_MAX) => { const all = S[box] || {}, ids = Object.keys(all); if (ids.length > max) ids.sort((a, b) => all[b].t - all[a].t || (a < b ? -1 : 1)).slice(max).forEach(k => { delete all[k]; }); };
/* Compare as saved: undefined fields and the order of keys don't count. */
const canon = x => x && typeof x === 'object' && !Array.isArray(x) ? Object.fromEntries(Object.keys(x).sort().map(k => [k, canon(x[k])])) : x;
const same = (a, b) => JSON.stringify(canon(a)) === JSON.stringify(canon(b));
const newer = (a, b) => Math.max(a || 0, b || 0) || undefined;
/* Both lists in time order, without repeats, keeping the latest. */
const mergeList = (a, b, at, max) => [...new Map([...(a || []), ...(b || [])].map(x => [JSON.stringify(canon(x)), x])).entries()]
  .sort(([ka, x], [kb, y]) => at(x) - at(y) || (ka < kb ? -1 : 1)).map(([, x]) => x).slice(-max);
const mergeUnit = (m, r) => {
  const passed = newer(m.passed, r.passed);
  /* The lock and the "needs a refresh" mark clear on a pass, so a pass on either device after them wins. */
  const open = at => at && at > (passed || 0) ? at : undefined;
  const byTest = u => u.passed && !u.placed && u.tries;
  return {
    unlocked: m.unlocked || r.unlocked, passed, best: Math.max(m.best || 0, r.best || 0) || undefined, tries: newer(m.tries, r.tries),
    placed: ((m.placed || r.placed) && !byTest(m) && !byTest(r)) || undefined,
    refresh: open(newer(m.refresh, r.refresh)), failAt: open(newer(m.failAt, r.failAt)), practisedAt: newer(m.practisedAt, r.practisedAt),
  };
};
/* The copy with more answers wins. With the same answers, a retention check may have made the word due sooner: keep that. */
const itemWins = (r, m) => {
  const d = (r.reps || 0) - (m.reps || 0) || (r.last || 0) - (m.last || 0) || (m.lvl || 0) - (r.lvl || 0);
  return d ? d > 0 : (r.due || '') < (m.due || '');
};
/* Verses read, four characters for each verse of a surah: a number in base 36, or 0000 if it was never marked. The number grows with time
   (one step of 2 every ten minutes), and an odd one means the mark was taken off, so the bigger number is always the newer one. */
const mergeRead = (a, b) => { let r = ''; for (let i = 0; i < Math.max(a.length, b.length); i += 4) { const x = a.slice(i, i + 4) || '0000', y = b.slice(i, i + 4) || '0000'; r += x > y ? x : y; } return r; };
/* Merging only ever adds, so going back to an earlier copy, or starting again, would be undone by the next device that syncs. Both
   therefore begin a new era: a copy from a later era replaces this one whole, and a copy from an earlier era is left out.
   anyway: merge it whatever its era, for progress the person chose to bring in, or a place they have just chosen to save in. */
E.merge = (o, { anyway } = {}) => {
  if (!o || o.app !== 'arabic-lab') return 0; let n = 0;
  if (!anyway && (o.era || 0) !== (S.era || 0)) {
    if ((o.era || 0) < (S.era || 0)) { if ((o.t || 0) > S.era && E.beforeReplace) E.beforeReplace('sync', o); return 0; }
    if (E.beforeReplace) E.beforeReplace('sync', E.snapshot());
    takeOver(o); return 1;
  }
  if ((o.era || 0) > (S.era || 0)) { S.era = o.era; n++; }
  const put = (box, k, v) => { if (v !== undefined && !same(box[k], v)) { box[k] = v; n++; } };
  for (const [id, r] of Object.entries(o.items || {})) { const m = S.items[id]; if (!m || itemWins(r, m)) { S.items[id] = r; n++; } }
  for (const [id, r] of Object.entries(o.units || {})) put(S.units, id, JSON.parse(JSON.stringify(mergeUnit(S.units[id] || {}, r))));
  for (const [d, v] of Object.entries(o.days || {})) { if ((S.days[d] || 0) < v) { S.days[d] = v; n++; } }
  for (const [d, v] of Object.entries(o.study || {})) { const m = (S.study = S.study || {})[d] || {}, r = {}; for (const k of ['n', 'r', 's', 'w', 'ws', 'rs', 'd', 'off']) if (m[k] || v[k]) r[k] = Math.max(m[k] || 0, v[k] || 0); put(S.study, d, r); }
  for (const [b, v] of Object.entries(o.badges || {})) if (!S.badges[b]) { S.badges[b] = v; n++; }
  const ahead = (o.earned || 0) - (S.earned || 0) || (o.lost || 0) - (S.lost || 0);
  if (ahead > 0) { S.earned = o.earned || 0; S.lost = o.lost || 0; S.points = o.points || 0; n++; }
  /* Hours in the app: every device counts only its own, upwards, so the larger number is the later one. */
  for (const [id, x] of Object.entries(o.time || {})) { const m = (S.time = S.time || {})[id] || {}, most = (a, b) => { const r = Object.assign({}, a); for (const [k, v] of Object.entries(b || {})) r[k] = Math.max(r[k] || 0, v); return r; }; put(S.time, id, { d: most(m.d, x.d), p: most(m.p, x.p) }); }
  /* The learning engine's weekly check-ins, by day: the one written last wins. */
  for (const [d, v] of Object.entries(o.checks || {})) { const m = (S.checks = S.checks || {})[d]; if (!m || v.t > m.t || (v.t === m.t && JSON.stringify(canon(v)) > JSON.stringify(canon(m)))) put(S.checks, d, v); }
  put(S, 'log', mergeList(S.log, o.log, x => x[0], LOG_MAX));
  put(S, 'answers', mergeList(S.answers, o.answers, x => x[0], ANSWERS_MAX));
  if ((o.retention || []).length) put(S, 'retention', mergeList(S.retention, o.retention, x => x.at, RETENTION_MAX));
  for (const k of ['speakPasses', 'selfSpeak', 'fast']) put(S, k, newer(S[k], o[k]));
  S.skills = S.skills || {}; S.stories = S.stories || {};
  for (const [k, v] of Object.entries(o.skills || {})) if (!S.skills[k] || (v.n || 0) > (S.skills[k].n || 0)) { S.skills[k] = v; n++; }
  const ps = S.pairStats || { n: 0, ok: 0 }, op = o.pairStats || { n: 0, ok: 0 };
  if ((op.n - ps.n || op.ok - ps.ok) > 0) put(S, 'pairStats', op);
  for (const [k, v] of Object.entries(o.stories || {})) { const m = S.stories[k] || {}; const r = { read: Math.max(m.read || 0, v.read || 0), listen: Math.max(m.listen || 0, v.listen || 0) }; if (!same(r, { read: m.read || 0, listen: m.listen || 0 })) { S.stories[k] = r; n++; } }
  /* Words and verb forms practised on cards, review rows translated (trans), sets of similar verses and lines of the prayer (pray): the newest answer wins, and the day each was first met is kept. */
  for (const box of ['cards', 'qwords', 'conj', 'endings', 'many', 'swords', 'scards', 'trans', 'ideas', 'fixes', 'partners', 'twins', 'similar', 'pray']) for (const [k, v] of Object.entries(o[box] || {})) { const m = (S[box] = S[box] || {})[k], d = m ? v.t - m.t : 1; const c = d > 0 || (!d && v.k < m.k) ? v : m, f = m && m.f && v.f ? (m.f < v.f ? m.f : v.f) : c.f; put(S[box], k, f === c.f ? c : Object.assign({}, c, { f })); }
  /* Words saved from outside the course (js/search.js): the later of two changes wins. */
  for (const [k, v] of Object.entries(o.saved || {})) { const m = (S.saved = S.saved || {})[k]; if (!m || v.t > m.t || (v.t === m.t && JSON.stringify(canon(v)) > JSON.stringify(canon(m)))) { put(S.saved, k, v); delete found['saved:' + k]; } }
  for (const [d, v] of Object.entries(o.steps || {})) put(S.steps = S.steps || {}, d, Object.assign({}, S.steps[d], v));
  /* Ear training and real-life listening: the copy with more answers wins. Stories told back: the most times, and the latest day. */
  for (const box of ['ears', 'heard']) for (const [k, v] of Object.entries(o[box] || {})) { const m = (S[box] = S[box] || {})[k]; if (!m || v.n > m.n || (v.n === m.n && v.t > m.t)) put(S[box], k, v); }
  for (const [k, v] of Object.entries(o.retold || {})) { const m = (S.retold = S.retold || {})[k] || { n: 0, t: 0 }; put(S.retold, k, { n: Math.max(m.n, v.n), t: Math.max(m.t, v.t) }); }
  /* Calls with Claude: the latest ones. Answers against the clock and shadowing: the most times, the best, and the latest day. */
  if ((o.calls || []).length) put(S, 'calls', mergeList(S.calls, o.calls, x => x.t, 20));
  for (const [k, v] of Object.entries(o.minute || {})) { const m = (S.minute = S.minute || {})[k] || { n: 0, w: 0, t: 0 }; put(S.minute, k, { n: Math.max(m.n, v.n), w: Math.max(m.w, v.w), t: Math.max(m.t, v.t) }); }
  for (const [k, v] of Object.entries(o.shadow || {})) { const m = (S.shadow = S.shadow || {})[k] || { n: 0, t: 0 }; put(S.shadow, k, { n: Math.max(m.n, v.n), t: Math.max(m.t, v.t) }); }
  /* Timed reading: every try is kept, up to TIMED_MAX a text. Real-world reading: the best share. Missions and trip steps: ticked or unticked last wins. So does the layout, page by page (js/layout.js). */
  for (const [k, v] of Object.entries(o.timed || {})) { const all = S.timed = S.timed || {}; put(all, k, mergeList(all[k], v, x => x[0], TIMED_MAX)); }
  for (const [k, v] of Object.entries(o.real || {})) { const all = S.real = S.real || {}; put(all, k, Math.max(all[k] || 0, v)); }
  for (const box of ['missions', 'trip', 'layout']) for (const [k, v] of Object.entries(o[box] || {})) { const all = S[box] = S[box] || {}, m = all[k]; if (!m || v.t > m.t || (v.t === m.t && JSON.stringify(canon(v)) > JSON.stringify(canon(m)))) put(all, k, v); }
  /* The mystery (js/mystery.js): nothing done on either device is lost. A chapter's lists are joined, the earlier finish is kept, and of two guesses the lower number. */
  if (o.mystery) {
    const m = S.mystery || {}, both = (a, b, how) => { const r = Object.assign({}, a); for (const [k, v] of Object.entries(b || {})) r[k] = r[k] === undefined ? v : how(r[k], v); return r; };
    const join = (a, b) => both(a, b, (x, y) => Array.isArray(x) ? [...new Set([...x, ...y])].sort() : Math.min(x, y));
    put(S, 'mystery', { c: both(m.c, o.mystery.c, join), x: both(m.x, o.mystery.x, Math.min), h: both(m.h, o.mystery.h, Math.max), l: both(m.l, o.mystery.l, Math.max) });
  }
  for (const [k, v] of Object.entries(o.gaps || {})) { const all = S.gaps = S.gaps || {}, r = Object.assign({}, all[k]); for (const [l, p] of Object.entries(v)) r[l] = Math.max(r[l] || 0, p); put(all, k, r); }
  /* A rest day used on one device is used up on both: take it off the count of a copy that hasn't heard about it. */
  const mine = S.usedFreezes || [], theirs = o.usedFreezes || [], used = [...new Set([...mine, ...theirs])].sort();
  put(S, 'freezes', Math.max(0, Math.max((S.freezes || 0) + mine.length, (o.freezes || 0) + theirs.length) - used.length));
  put(S, 'usedFreezes', used);
  for (const [made, r] of Object.entries(o.review || {})) {
    const all = S.review = S.review || {}, m = all[made] = all[made] || { rows: {}, who: {} };
    for (const part of ['rows', 'who']) for (const [k, x] of Object.entries(r[part] || {})) {
      const y = m[part][k], d = y ? x.t - y.t : 1;
      if (d > 0 || (!d && JSON.stringify(canon(x)) > JSON.stringify(canon(y)))) put(m[part], k, x);
    }
  }
  adopt();   /* a copy from an older version may bring words that aren't on the schedule yet */
  if (o.quran && (!S.quran || o.quran.at > S.quran.at)) put(S, 'quran', o.quran);
  for (const [k, v] of Object.entries(o.hifz || {})) { const all = S.hifz = S.hifz || {}, m = all[k]; if (!m || v.t > m.t || (v.t === m.t && v.on > m.on)) put(all, k, v); }
  if (o.qread) {
    const m = S.qread || {}, r = { s: Object.assign({}, m.s) };
    for (const [s, x] of Object.entries(o.qread.s || {})) r.s[s] = mergeRead(r.s[s] || '', x);
    r.from = newer(m.from, o.qread.from); const ends = [...new Set([...(m.ends || []), ...(o.qread.ends || [])])].sort(); if (ends.length) r.ends = ends;
    put(S, 'qread', JSON.parse(JSON.stringify(r)));
  }
  /* Diary, mistakes, memory hooks, words mixed up and letters swapped (js/diary.js, js/mistakes.js, js/hooks.js): the one changed last wins, and one taken out stays as a mark (x). */
  for (const box of ['diary', 'mistakes', 'hooks', 'mixups', 'slips']) for (const [k, v] of Object.entries(o[box] || {})) {
    const m = (S[box] = S[box] || {})[k]; if (!m || v.t > m.t || (v.t === m.t && JSON.stringify(canon(v)) > JSON.stringify(canon(m)))) { put(S[box], k, v); if (box === 'mistakes') E.unfind('mistake:' + k); }
  }
  if (o.mistakes) E.trim('mistakes', MISTAKES_MAX);
  /* Monthly level checks (js/level.js), by the day each was begun: the later answer for each part, and every text either device has shown. */
  for (const [d, v] of Object.entries(o.levels || {})) {
    const all = S.levels = S.levels || {}, m = all[d] || {}, r = Object.assign({}, m);
    for (const k of ['r', 'l', 'w', 's', 'v']) if (v[k] && (!m[k] || v[k].t > m[k].t || (v[k].t === m[k].t && JSON.stringify(canon(v[k])) > JSON.stringify(canon(m[k]))))) r[k] = v[k];
    const x = [...new Set([...(m.x || []), ...(v.x || [])])].sort(); if (x.length) r.x = x; put(all, d, r);
  }
  if (o.skipPlace) put(S, 'skipPlace', true);
  if (o.placement && (!S.placement || o.placement.at > S.placement.at)) put(S, 'placement', o.placement);
  if ((o.t || 0) > (S.t || 0)) { if (o.settings) put(S, 'settings', Object.assign({}, S.settings, o.settings)); S.t = o.t; }
  return n;
};
E.snapshot = () => JSON.parse(JSON.stringify(S));
/* Put another copy in the place of this one. A teacher's review answers and the hours spent aren't learning, so those of both are kept. */
const takeOver = o => {
  const { review, time } = S, era = o.era; S = whole(JSON.parse(JSON.stringify(o)));
  for (const k of Object.keys(found)) delete found[k];
  E.merge({ app: 'arabic-lab', era, review, time }); adopt();
};
/* Always later than the last one, even within the same millisecond or after the clock was put back. */
const newEra = () => Math.max(Date.now(), (S.era || 0) + 1);
/* Starting again clears the learning, not the review answers or the hours. */
E.reset = () => { takeOver(Object.assign(fresh(), { era: newEra() })); E.save(); };
/* Go back to an earlier copy exactly as it was (js/backups.js), on every device that shares this progress. Resolves when it has been saved everywhere it can be now. */
E.goBack = async o => {
  if (!o || o.app !== 'arabic-lab') return false;
  takeOver(Object.assign({}, o, { era: newEra() })); E.save(); await E.flush(); return true;
};
/* Save to the cloud now instead of in a moment: before the app closes to update. */
E.flush = async () => { clearTimeout(saveT); await remoteSave(); };

/* Answers on the Teacher review page, kept by the date of the sheet because its row numbers can change when it is made again.
   Each answer has the time it was given, and a cleared one stays as a blank, so the newest wins between devices. */
E.review = () => (S.review || {})[(window.AL_REVIEW || {}).made] || { rows: {}, who: {} };
const reviewBox = () => { const all = S.review = S.review || {}, k = window.AL_REVIEW.made; return all[k] = all[k] || { rows: {}, who: {} }; };
E.reviewSet = (ref, x) => { const { rows } = reviewBox(); rows[ref] = Object.assign({ v: '', n: '' }, rows[ref], x, { t: Date.now() }); };
E.reviewWho = (k, v) => { reviewBox().who[k] = { v, t: Date.now() }; };

/* Where progress is saved. It is always kept on this device; a copy can also go to the Claude account (on claude.ai) or to a
   cloud folder (the Mac, Windows and Android apps). A copy is only written after it has been read and merged, so one that can't be read is never replaced. */
const ONLY_HERE = 'arabic-lab-only-here';
let db = null, remoteDoc = null, syncRun = 0;
E.sync = { mode: 'device', at: 0, err: '', place: '' };
const native = () => !!(window.claude && window.claude.native);
/* Which app this is: 'mac', 'windows' or 'android', or '' in a browser and on claude.ai. */
E.app = () => native() ? window.claude.platform || 'mac' : '';
const onlyHere = () => { try { return !native() && localStorage.getItem(ONLY_HERE) === '1'; } catch (e) { return false; } };
const remoteSave = async () => {
  if (!db) { if (E.sync.err) await E.initSync(); return; }
  const to = db;
  try { await to.doc(remoteDoc).set(JSON.parse(JSON.stringify(S))); if (db === to) { E.sync.at = Date.now(); E.sync.err = ''; } }
  catch (e) { if (db === to) E.sync.err = `Couldn’t save to your ${native() ? 'cloud folder' : 'account'} just now. Your progress is safe on this device.`; }
};
const connect = async chosen => {
  const run = ++syncRun, current = () => run === syncRun;
  const off = () => { db = null; Object.assign(E.sync, { mode: 'device', err: '', place: '' }); };
  if (!window.claude || !window.claude.use || onlyHere()) return off();
  let d, u, uid;
  try { [d, u] = await Promise.all([window.claude.use('db'), window.claude.use('user')]); uid = d && u && await u.id(); } catch (e) { uid = null; }
  if (!current()) return;
  if (!uid) return off();
  E.sync.mode = native() ? 'folder' : 'account'; remoteDoc = 'data/users/' + uid + '/progress';
  try {
    const p = native() ? await E.places() : null;
    const snap = await d.doc(remoteDoc).get();
    if (!current()) return;
    E.sync.place = p ? p.name : '';
    if (snap && snap.exists && E.merge(snap.data(), { anyway: chosen })) { keep(); document.dispatchEvent(new Event('al-remote')); }
    db = d; E.sync.err = ''; await remoteSave();
  } catch (e) {
    if (!current()) return;
    db = null; E.sync.err = `Couldn’t read the copy in your ${native() ? 'cloud folder' : 'account'} just now, so it has been left alone. Your progress is safe on this device, and the app will try again.`;
  }
};
const state = () => JSON.stringify([E.sync.mode, E.sync.place, E.sync.err]);
E.initSync = async chosen => { const was = state(); await connect(chosen === true); if (state() !== was) document.dispatchEvent(new Event('al-sync')); };
/* The cloud drives set up on this device, and the one in use: { current, name, places: [{ id, name, detail }] }. Not in a browser. */
E.places = async () => { const s = native() ? await window.claude.use('saving') : null; return s ? s.places() : null; };
/* Change where progress is saved: 'device', 'account' (claude.ai), 'folder' (pick one) or the id of a cloud drive.
   Saving stops first and starts again after the new copy has been merged. False if the person cancelled. */
E.saveTo = async where => {
  syncRun++; db = null; clearTimeout(saveT);
  let done = false;
  try {
    if (native()) { const s = await window.claude.use('saving'); done = !!await (where === 'device' ? s.off() : where === 'folder' ? s.choose() : s.use(where)); }
    else { if (where === 'device') localStorage.setItem(ONLY_HERE, '1'); else localStorage.removeItem(ONLY_HERE); done = true; }
  } finally { await E.initSync(done); }
  return done;
};

/* ---------- spaced repetition ----------
   One schedule for every kind of word. A record is { lvl, reps, lapses, due, first, last, upDay }. lvl goes up by one for a right answer
   on a day the word was due (or nearly), so level 3 means it was right on three separate days: that is what the app calls learned. */
const STEPS = [0, 1, 3, 7, 16, 35, 90, 180];
const LEARNED = 3;
E.rec = id => S.items[id] || null;
E.seen = id => !!S.items[id];
E.isDue = id => { const r = S.items[id]; return r && r.due <= E.today(); };
E.learned = id => ((S.items[id] || {}).lvl || 0) >= LEARNED;
const dayNo = key => { const [y, m, d] = key.split('-').map(Number); return Math.round(Date.UTC(y, m - 1, d) / DAY); };
const daysSince = at => at ? Math.max(0, dayNo(E.today()) - dayNo(E.today(new Date(at)))) : 0;

/* Timing that learns from the person. Each answer given a day or more after the last one is kept in answers: [when, id, 1 or 0, days since
   the last answer, level then, how it was asked, times missed by then]. The standard gaps assume nine words in ten are still remembered when they come back.
   Once there are enough answers, each of four groups (short or long gaps, words often missed or not) gets its own stretch: the one that
   best explains what was remembered. A few answers move it only a little, and it never goes below half or above double. */
const TIMING_FROM = 300, GROUP_FROM = 40, HARD = 2;
const groupOf = (lvl, lapses) => (lvl >= 4 ? 'long' : 'short') + ((lapses || 0) >= HARD ? 'Hard' : '');
/* The chance of remembering after t days when the gap g suits this person: 1 straight away, 0.9 at t = g, then falling ever more slowly. */
const chance = (t, g) => 1 / Math.sqrt(1 + .2346 * t / g);
const fit = list => {
  let best = 1, top = -Infinity;
  for (let i = -20; i <= 20; i++) {
    const m = 2 ** (i / 20); let l = -((Math.log(m) / .35) ** 2) / 2;
    for (const [t, g, ok, guess] of list) { const p = guess + (1 - guess) * chance(t, g * m); l += Math.log(ok ? p : 1 - p); }
    if (l > top + 1e-9) { top = l; best = m; }
  }
  return best;
};
let timed = null, timedAt = '', timedFor = null, timedLen = -1;
E.timing = () => {
  if (timed && timedFor === S.answers && timedLen === (S.answers || []).length) return timed;   /* asked for every word on the schedule, so be quick */
  timedFor = S.answers; timedLen = (S.answers || []).length;
  const list = (S.answers || []).filter(x => x[4] >= 1 && x[3] >= 1), key = `${list.length}:${(list[list.length - 1] || [])[0]}`;
  if (timed && timedAt === key) return timed;
  const groups = {}; timedAt = key;
  /* One in four choices is right by luck. */
  for (const [, , ok, days, lvl, how, lapses] of list) { const g = groupOf(lvl, lapses); (groups[g] = groups[g] || []).push([days, STEPS[lvl] || 180, ok, how === 'pick' ? .25 : 0]); }
  const on = list.length >= TIMING_FROM;
  return timed = { on, n: list.length, need: TIMING_FROM, right: list.filter(x => x[2]).length, stretch: Object.fromEntries(Object.entries(groups).filter(([, l]) => on && l.length >= GROUP_FROM).map(([k, l]) => [k, fit(l)])) };
};
const stretch = (lvl, r) => E.timing().stretch[groupOf(lvl, r && r.lapses)] || 1;
/* How many days until a word at this level comes back. */
E.STEPS = STEPS; E.chance = chance;
E.gap = (lvl, r) => lvl < 1 ? 0 : Math.max(1, Math.round(STEPS[lvl] * stretch(lvl, r)));
/* The chance, 0 to 1, that a word is remembered now. A new word has none. */
E.recall = id => { const r = S.items[id]; if (!r) return 0; if (!r.lvl) return .5; return chance(daysSince(r.last || r.first), E.gap(r.lvl, r)); };

/* Every answer in the app comes through here. how: pick (chose it), build (tiles), type, say, card (recalled, then checked), write or hear.
   helped: right, but with choices on a word that was ready for more, so it doesn't move up. */
E.grade = (id, ok, { how = 'pick', helped = false } = {}) => {
  if (how !== 'claim') E.studied(id);
  const t = E.today(), now = Date.now(), r = S.items[id] || { lvl: 0, reps: 0, lapses: 0, due: t, first: now }, days = daysSince(r.last || (r.placed && r.first));
  if (days >= 1 && how !== 'claim') S.answers = (S.answers || []).concat([[now, id, ok ? 1 : 0, days, r.lvl || 0, how, r.lapses || 0]]).slice(-ANSWERS_MAX);
  r.reps = (r.reps || 0) + 1; r.last = now; r.ok = ok ? 1 : 0;
  /* A level is earned at most once a day: answering the same item five times in one sitting is not five days of memory.
     Nor is practising it every day: until half the gap has passed, a right answer only starts the gap again. */
  if (ok) {
    const early = r.lvl > 0 && r.due > t && days * 2 < E.gap(r.lvl, r);
    if ((r.upDay !== t && !early && !helped) || !r.lvl) { r.lvl = Math.min(STEPS.length - 1, (r.lvl || 0) + 1); r.upDay = t; }
    const due = E.addDays(t, E.gap(r.lvl, r)); r.due = early && r.due > due ? r.due : due;
  } else { r.lapses = (r.lapses || 0) + 1; r.lvl = Math.max(0, (r.lvl || 0) - 2); r.due = r.upDay = t; }
  S.items[id] = r;
  const box = KINDS[E.kindOf(id)];
  if (box) { const all = S[box] = S[box] || {}, k = id.slice(id.indexOf(':') + 1), was = all[k]; all[k] = { k: ok ? 1 : 0, t: now, f: was ? was.f : t }; }
};
/* Taking an answer back: called before the answer, it keeps what the answer can change and returns a function that puts it back. Only the word itself is kept
   from items, because the rest is large and no answer touches it. */
E.before = id => {
  const box = KINDS[E.kindOf(id)], key = id.slice(id.indexOf(':') + 1), copy = x => x === undefined ? undefined : JSON.parse(JSON.stringify(x)), t = E.today();
  const small = ['points', 'earned', 'lost', 'log', 'skills', 'pairStats', 'mixups', 'slips', 'speakPasses', 'selfSpeak', 'fast'], was = small.map(k => [k, copy(S[k])]), answers = S.answers, parts = [['items', id], ['study', t], ['days', t], ['steps', t]].concat(box ? [[box, key]] : []).concat(id.startsWith('mistake:') ? [['mistakes', key]] : []).map(([b, k]) => [b, k, copy((S[b] || {})[k]), !!S[b]]);
  return () => {
    for (const [k, v] of was) if (v === undefined) delete S[k]; else S[k] = v;
    S.answers = answers;
    for (const [b, k, v, had] of parts) if (v !== undefined) (S[b] = S[b] || {})[k] = v; else if (!had) delete S[b]; else if (S[b]) delete S[b][k];
    document.dispatchEvent(new CustomEvent('al-points', { detail: { n: 0, why: '' } }));
  };
};
/* Words practised before they had a place on the schedule get one, worked out only from what was saved, so two devices agree:
   a word known last time starts at level 2, a missed one at the beginning. An answer given since then in an older version of the app, on
   another device, is counted here too. Those already overdue are spread out, so they don't all come at once. */
const PER_DAY = 12;
const adopt = () => {
  const t = E.today(), late = [];
  for (const [kind, box] of Object.entries(KINDS)) for (const [k, c] of Object.entries(S[box] || {})) {
    const id = `${kind}:${k}`, r = S.items[id]; if (r && (r.last || 0) >= c.t) continue;
    if (r) { r.last = c.t; r.ok = c.k; r.reps = (r.reps || 0) + 1; if (!c.k) { r.lvl = Math.max(0, r.lvl - 2); r.lapses = (r.lapses || 0) + 1; } r.due = E.addDays(E.today(new Date(c.t)), c.k ? E.gap(Math.max(1, r.lvl), r) : 0); continue; }
    const due = E.addDays(E.today(new Date(c.t)), c.k ? STEPS[2] : 0);
    S.items[id] = { lvl: c.k ? 2 : 0, reps: 1, lapses: c.k ? 0 : 1, first: c.f ? Math.min(c.t, new Date(c.f + 'T12:00').getTime()) : c.t, last: c.t, ok: c.k, due };
    if (due < t) late.push([c.k, c.t, id]);
  }
  late.sort(([a, x, i], [b, y, j]) => a - b || x - y || (i < j ? -1 : 1)).forEach(([, , id], i) => { S.items[id].due = E.addDays(t, Math.floor(i / PER_DAY)); });
};
adopt();
/* Placement: mark units passed and put their items in review at an easy level, spread over the next week. */
E.applyPlacement = unitIds => {
  const t = E.today();
  unitIds.forEach((uid, k) => {
    const st = S.units[uid] = S.units[uid] || {}; if (!st.passed) { st.passed = Date.now(); st.placed = true; st.best = st.best || 80; }
    (E.unitItems[uid] || []).forEach((it, i) => { if (!S.items[it.id]) S.items[it.id] = { lvl: 2, reps: 1, lapses: 0, first: Date.now(), placed: true, due: E.addDays(t, 1 + ((i + k) % 7)) }; });
  });
};
E.learn = id => { if (!S.items[id]) S.items[id] = { lvl: 0, reps: 0, lapses: 0, due: E.today(), first: Date.now() }; };
/* Everything due, of every kind, the longest overdue for its gap first. */
E.dueItems = () => { const t = dayNo(E.today()), late = id => { const r = S.items[id]; return (t - dayNo(r.due)) / Math.max(1, E.gap(r.lvl || 0, r)); }; return Object.keys(S.items).filter(id => E.isDue(id) && E.item(id)).map(id => [late(id), id]).sort(([a, i], [b, j]) => b - a || (i < j ? -1 : 1)).map(x => x[1]); };
/* Course items met, and the real measures: words right on three separate days, and words still right 30 days or more after they were first met. */
E.met = () => Object.keys(S.items).filter(id => ITEMS[id]);
const MONTH = 30;
E.measures = () => {
  const words = Object.keys(S.items).filter(id => { const it = E.item(id); return it && !['letter', 'mark', 'pair', 'mistake', 'twin'].includes(it.kind); });
  const asked = words.filter(id => { const r = S.items[id]; return r.last && dayNo(E.today(new Date(r.last))) - dayNo(E.today(new Date(r.first))) >= MONTH; });
  /* Records from before ok was saved: a miss made a word due the same day, so a later due date means the last answer was right. */
  const kept = asked.filter(id => { const r = S.items[id]; return r.ok !== undefined ? r.ok : r.due > E.today(new Date(r.last)); });
  const firsts = words.map(id => S.items[id].first).filter(Boolean), from = firsts.length ? E.addDays(E.today(new Date(Math.min(...firsts))), MONTH) : '';
  return { met: words.length, learned: words.filter(E.learned).length, asked: asked.length, kept: kept.length, from };
};
E.strength = id => { const r = S.items[id]; return r ? Math.min(1, (r.lvl || 0) / 5) : 0; };

/* ---------- points, study days, badges ---------- */
E.RANKS = [[0, 'مُبْتَدِئ', 'Beginner'], [300, 'طَالِب', 'Student'], [1000, 'قَارِئ', 'Reader'], [2500, 'مُتَكَلِّم', 'Speaker'], [5000, 'فَاهِم', 'Understander'], [10000, 'مُتْقِن', 'Master']];
E.rank = (p = S.points) => { let r = E.RANKS[0], next = null; for (let i = 0; i < E.RANKS.length; i++) { if (p >= E.RANKS[i][0]) { r = E.RANKS[i]; next = E.RANKS[i + 1] || null; } } return { ar: r[1], en: r[2], from: r[0], next }; };
E.award = (n, why) => {
  const t = E.today();
  if (n > 0) { studyDay(); S.earned = (S.earned || 0) + n; S.days[t] = (S.days[t] || 0) + n; }
  if (n < 0) S.lost = (S.lost || 0) - n;
  S.points = Math.max(0, (S.points || 0) + n);
  S.log.push([Date.now(), n, why]); if (S.log.length > LOG_MAX) S.log = S.log.slice(-LOG_MAX);
  document.dispatchEvent(new CustomEvent('al-points', { detail: { n, why } }));
};
/* Study days. study[day] is { n: answers, r: of them, words that were waiting, s: seconds spent answering, w: words met for the first time,
   ws and rs: seconds spent on those and on reviews, including asking a missed one again, d: 1 once the day counts, off: 1 for a day off }.
   A day counts once ROUND waiting words have been answered, or all of them if there are fewer. With nothing waiting, ROUND answers
   of any kind or one finished step will do. Every activity lands here through E.studied and E.stepDone, never by its points.
   Days from before this existed have points and no record: any points counted then, and still do. */
const ROUND = E.ROUND = 10, SKIPS = E.SKIPS = 2;
const studyDay = () => { const all = S.study = S.study || {}, t = E.today(); return all[t] = all[t] || (S.days[t] ? { d: 1 } : {}); };
const counted = d => { const c = (S.study || {})[d]; return c ? !!c.d : S.days[d] > 0; };
const monday = d => { const [y, m, n] = d.split('-').map(Number); return E.addDays(d, -((new Date(y, m - 1, n).getDay() + 6) % 7)); };
/* The words due on a day, by default today. Today's leaves out words met or answered today, so a word missed a minute ago isn't waiting again. */
E.waiting = (day = E.today()) => {
  const t = E.today(), on = x => x && E.today(new Date(x)) === t;
  if (day !== t) return Object.keys(S.items).filter(id => E.item(id) && S.items[id].due <= day);
  return E.dueItems().filter(id => { const r = S.items[id]; return !on(r.last) && !on(r.first); });
};
const dayCounts = c => { if (c.d) return; c.d = 1; document.dispatchEvent(new Event('al-day')); };
let answeredAt = 0;
/* Called once for every answer, before the word's own record changes. */
E.studied = id => {
  const c = studyDay(), wait = E.waiting(), was = wait.includes(id), left = wait.length - (was ? 1 : 0), now = Date.now();
  c.n = (c.n || 0) + 1; if (was) c.r = (c.r || 0) + 1;
  const gap = Math.round((now - answeredAt) / 1000); secs = gap > 120 ? 10 : Math.max(1, gap); c.s = (c.s || 0) + secs; answeredAt = now;   /* after a longer gap they were away */
  const word = id && E.item(id), rec = S.items[id], on = x => x && E.today(new Date(x)) === E.today(), fresh = !rec || (!rec.reps && !rec.placed);
  if (word && fresh) c.w = (c.w || 0) + 1;
  if (word && (fresh || (on(rec.first) && !rec.placed))) c.ws = (c.ws || 0) + secs; else if (word && (was || on(rec.last))) c.rs = (c.rs || 0) + secs;
  if (c.r >= ROUND || (!left && (c.r || c.n >= ROUND))) dayCounts(c);
};
/* Today so far. need is how many answers are left until it counts, and waiting how many words are still to review. */
E.day = () => {
  const c = (S.study || {})[E.today()] || {}, waiting = E.waiting().length, done = counted(E.today()), got = waiting || c.r ? c.r || 0 : c.n || 0;
  return { done, off: !done && !!c.off, waiting, got, need: done ? 0 : waiting ? Math.min(ROUND - got, waiting) : Math.max(0, ROUND - got), secs: c.s || 0 };
};
E.dayOff = () => { studyDay().off = 1; E.save(); };
/* The streak is the number of days studied, going back until a week (Monday to Sunday) with more than two days missed.
   Nothing is stored for a skipped day, so it can't be lost between devices. Rest days used before this existed still cover their day. */
E.streak = () => {
  const used = new Set(S.usedFreezes || []), missed = {}; let n = 0, d = E.today(); if (!counted(d)) d = E.addDays(d, -1);
  for (let i = 0; i < 4000; i++, d = E.addDays(d, -1)) {
    if (counted(d)) n++;
    else if (!used.has(d)) { const w = monday(d); missed[w] = (missed[w] || 0) + 1; if (missed[w] > SKIPS) break; }
  }
  return n;
};
const studyDays = () => [...new Set([...Object.keys(S.days || {}), ...Object.keys(S.study || {})])].filter(counted).sort();
/* How many days have ever been studied. This never goes down. */
E.daysStudied = () => studyDays().length;
/* Days off left this week, not counting days before the first one ever studied. */
E.skipsLeft = () => { const t = E.today(), first = studyDays()[0] || t; let n = SKIPS; for (let d = monday(t); d < t; d = E.addDays(d, 1)) if (d > first && !counted(d)) n--; return Math.max(0, n); };
/* Whole days missed since the last day studied before today. */
E.away = () => { const last = studyDays().filter(d => d < E.today()).pop(); if (!last) return 0; let n = 0; for (let d = E.addDays(last, 1); d < E.today(); d = E.addDays(d, 1)) n++; return n; };
E.todayPts = () => S.days[E.today()] || 0;

E.BADGES = [
  { id: 'first-word', t: 'First word', d: 'Read a real Arabic word', test: () => !!(S.units.u1 && S.units.u1.passed) },
  { id: 'all-letters', t: 'All 28 letters', d: 'Passed the Unit 4 checkpoint', test: () => !!(S.units.u4 && S.units.u4.passed) },
  { id: 'vowels', t: 'Fully vowelled', d: 'Reads vowel marks and al-', test: () => !!(S.units.u5 && S.units.u5.passed) },
  { id: 'first-chat', t: 'First conversation', d: 'Passed First conversations', test: () => !!(S.units.u6 && S.units.u6.passed) },
  { id: 'roots', t: 'Root reader', d: 'Passed the roots unit', test: () => !!(S.units.u7 && S.units.u7.passed) },
  { id: 'prayer', t: 'Prayer understood', d: 'Passed the prayer unit', test: () => !!(S.units.a1 && S.units.a1.passed) },
  { id: 'fatiha', t: 'Al-Fātiḥa', d: 'Understands every word of al-Fātiḥa', test: () => !!(S.units.a2 && S.units.a2.passed) },
  { id: 'w50', t: '50 words', d: 'Learned 50 items', test: () => E.met().length >= 50 },
  { id: 'w150', t: '150 words', d: 'Learned 150 items', test: () => E.met().length >= 150 },
  { id: 'speak10', t: 'Speaks up', d: '10 phrases said and recognised', test: () => (S.speakPasses || 0) >= 10 },
  { id: 'ear', t: 'Trained ear', d: '20 sound pairs heard right', test: () => (S.pairStats.ok || 0) >= 20 },
  { id: 's7', t: 'One week', d: 'A 7-day streak', test: () => E.streak() >= 7 },
  { id: 's30', t: 'One month', d: 'A 30-day streak', test: () => E.streak() >= 30 },
];
E.checkBadges = () => { const got = []; for (const b of E.BADGES) if (!S.badges[b.id] && b.test()) { S.badges[b.id] = Date.now(); got.push(b); } return got; };

/* ---------- unlocks ---------- */
/* "One kind of Arabic first" (settings.oneArabic, off unless chosen): fusha keeps the dialect branches closed until the main path is passed;
   egy opens Egyptian after Unit 6 and keeps the rest of the main path and Levantine closed until it is passed. A unit already begun stays open. */
const ONE = { fusha: ['Standard Arabic', u => u.branch === 'B' || u.branch === 'C', u => !u.branch], egy: ['Egyptian', u => u.branch === 'C' || (!u.branch && +u.n > 6), u => u.branch === 'B'] };
E.heldBy = id => {
  const one = ONE[S.settings.oneArabic], u = E.unit(id); if (!one || !u || !one[1](u) || E.passed(id) || (E.unitItems[id] || []).some(x => !x.extra && S.items[x.id])) return '';
  return D.UNITS.filter(one[2]).every(x => E.passed(x.id)) ? '' : `Waits while you learn ${one[0]} first. You can change that in Me → Settings.`;
};
E.unlocked = id => { const u = E.unit(id); if (!u || E.heldBy(id)) return false; if (!u.req) return true; return !!(S.units[u.req] && S.units[u.req].passed); };
E.passed = id => !!(S.units[id] && S.units[id].passed);
E.unitProgress = id => { const list = E.unitItems[id] || []; const seen = list.filter(x => S.items[x.id]).length; const strong = list.filter(x => E.strength(x.id) >= 0.4).length; return { total: list.length, seen, strong }; };
/* Honesty rules. A failed checkpoint locks for 15 minutes unless you practise the unit first, so it can't be retaken
   until a guess sticks. Retention checks: once a week, a mixed recall test on units passed 7+ days ago (placed ones too). */
const WAIT = 15 * 60 * 1000;
E.checkWait = id => { const st = S.units[id] || {}; if (!st.failAt || (st.practisedAt || 0) > st.failAt) return 0; return Math.max(0, st.failAt + WAIT - Date.now()); };
E.retainPool = () => { const old = Date.now() - 7 * 864e5; return D.UNITS.filter(u => { const st = S.units[u.id]; return st && st.passed && st.passed <= old; }); };
E.retainDue = () => { const units = E.retainPool(); if (units.length < 2) return false; const last = (S.retention || []).slice(-1)[0]; return !last || Date.now() - last.at >= 7 * 864e5; };
E.allLearned = id => { const p = E.unitProgress(id); return p.total > 0 && p.seen >= p.total; };
E.nextUnit = () => (S.settings.oneArabic === 'egy' && D.UNITS.find(u => u.branch === 'B' && E.unlocked(u.id) && !E.passed(u.id))) || D.UNITS.find(u => !u.branch && E.unlocked(u.id) && !E.passed(u.id)) || D.UNITS.find(u => E.unlocked(u.id) && !E.passed(u.id));
E.knownWords = () => Object.keys(S.items).map(id => ITEMS[id]).filter(x => x && x.kind !== 'letter' && x.kind !== 'mark' && x.kind !== 'pair');

/* Transliteration fades: shown before Unit 4 passes, then hidden until asked (unless set always/never). */
/* Vowel marks: full while the script is new, then light (only the marks a reader needs), or none like real-world text.
   Qur'anic text, letters and marks are never touched. */
E.vowMode = () => { const m = S.settings.vowels || 'auto'; return m === 'auto' ? (E.passed('u9') ? 'light' : 'full') : m; };
const MK = /[ً-ْٰ]/, LET = /[ء-ي]/;
const lighten = s => s.split(/(\s+)/).map(word => {
  const cl = []; for (const ch of word) { if (MK.test(ch) && cl.length) cl[cl.length - 1].m.push(ch); else cl.push({ c: ch, m: [] }); }
  const idx = cl.map((x, i) => LET.test(x.c) ? i : -1).filter(i => i >= 0); if (!idx.length) return word;
  idx.forEach((i, k) => {
    const x = cl[i], nx = k < idx.length - 1 ? cl[idx[k + 1]] : null; let m = x.m.filter(c => c !== 'ْ');
    if (!nx) m = m.filter(c => c === 'ّ' || c === 'ٰ');
    else { const nm = nx.m.filter(c => c !== 'ْ'); if (nx.c === 'ا' || nx.c === 'ى') m = m.filter(c => c !== 'َ'); if (nx.c === 'ي' && !nm.length) m = m.filter(c => c !== 'ِ'); if (nx.c === 'و' && !nm.length) m = m.filter(c => c !== 'ُ'); }
    if (k === 0 && x.c === 'ا') m = [];
    x.m = m;
  });
  return cl.map(x => x.c + x.m.join('')).join('');
}).join('');
/* Fading, word by word (settings.fade, on unless it is 'off'): once marks thin out, a word keeps all of them until it is learned (level 3), then the ones a
   reader needs, and none once it has lasted a month (level 5). A word that can be read more than one way always keeps some: it shares its letters
   with another word of the course, or with a common word that has other vowels. */
const FADE = [3, 5]; let byBare = null;
E.fades = () => (S.settings.vowels || 'auto') === 'auto' && S.settings.fade !== 'off' && E.passed('u9');
const plainMarks = w => w.replace(/[ًٌٍَُِْ]*$/, ''); let topBare = null;
const twoWays = word => {
  if (!topBare) { topBare = {}; Object.values(D.TOP || {}).forEach(x => { const k = E.norm(x.ar); (topBare[k] = topBare[k] || []).push(plainMarks(x.ar)); }); }
  const w = word.replace(/[؟،.!:«»]/g, ''); return (topBare[E.norm(w)] || []).some(x => x !== plainMarks(w));
};
const thin = (word, lvl, twin) => lvl < FADE[0] ? word : lvl < FADE[1] || twin ? lighten(word) : word.replace(/[ً-ْٰ]/g, '');
const fadeWord = word => {
  if (!byBare) { byBare = {}; Object.values(ITEMS).forEach(x => { if (['word', 'root'].includes(x.kind) && x.tag === 'fusha' && !/\s/.test(x.ar.trim())) (byBare[E.norm(x.ar)] = byBare[E.norm(x.ar)] || []).push(x); }); }
  const k = E.norm(word), its = byBare[k] || byBare[k.replace(/^و?ال/, '')]; if (!its) return word;
  return thin(word, Math.min(...its.map(x => (S.items[x.id] || {}).lvl || 0)), new Set(its.map(x => x.en)).size > 1 || twoWays(word));
};
E.vow = (ar, it) => {
  if (!ar || (it && (it.tag === 'quran' || ['letter', 'mark', 'pair'].includes(it.kind)))) return ar;
  if (E.fades()) return it && it.id ? thin(String(ar), (S.items[it.id] || {}).lvl || 0, true) : String(ar).split(/(\s+)/).map(fadeWord).join('');
  const m = E.vowMode(); return m === 'full' ? ar : m === 'none' ? String(ar).replace(/[ً-ْٰ]/g, '') : lighten(String(ar));
};
/* Skills: every graded answer counts toward one of six skills. h keeps the last 40 answers (1 right, 0 wrong). */
E.SKILLS = [['script', 'Script'], ['vocab', 'Vocabulary'], ['reading', 'Reading'], ['listening', 'Listening'], ['speaking', 'Speaking'], ['writing', 'Writing']];
E.skill = (k, ok) => { S.skills = S.skills || {}; const s = S.skills[k] || (S.skills[k] = { n: 0, ok: 0, h: '' }); s.n++; if (ok) s.ok++; s.h = (s.h + (ok ? '1' : '0')).slice(-40); s.last = Date.now(); };
E.skillAcc = k => { const s = (S.skills || {})[k]; if (!s || s.h.length < 5) return null; return [...s.h].filter(c => c === '1').length / s.h.length; };
/* Stories: tap-to-define pieces, cached per story. */
let lookFn = null; const pieceCache = {};
/* The words a story sets out to teach (st.words) are new there, even when a phrase or another unit happens to contain them. */
const markNew = (st, line) => { const set = new Set((st.words || []).map(w => E.norm(w[0]))); return line.map(p => { const k = E.norm(p.text); return !p.phrase && [k, k.replace(/^و/, ''), k.replace(/^و?ال/, '')].some(x => set.has(x)) ? Object.assign({}, p, { src: 'new', base: null }) : p; }); };
E.pieces = st => { if (!lookFn) lookFn = D.mkLookup(D, E.norm); return pieceCache[st.id] || (pieceCache[st.id] = st.lines.map(l => markNew(st, lookFn(l[1], st.g)))); };
E.storyOpen = st => E.passed(st.req);
E.storyDone = (id, mode, pct) => { S.stories = S.stories || {}; const r = S.stories[id] || (S.stories[id] = {}); const prev = r[mode] || 0; r[mode] = Math.max(prev, pct); return prev; };
/* Practice page. Flashcards of news words, which aren't course items: k is 1 if known last time, t when that was, f the day the word was first met. Gaps: the best score at each level. */
E.cardDone = (w, ok, box = 'cards', how = 'card') => E.grade(boxId(box, w), ok, { how });
/* "I know it": the learner's word for it. It starts at level 2, like a unit skipped by the level test, and review checks it in a few days. */
E.claim = (w, on, box) => { const id = boxId(box, w); if (on && !E.learned(id)) S.items[id] = Object.assign({ reps: 0, lapses: 0, first: Date.now() }, S.items[id], { lvl: 1, upDay: '', due: E.today() }); E.grade(id, on, { how: 'claim' }); };
E.gapDone = (id, level, pct) => { const all = S.gaps = S.gaps || {}, r = all[id] = all[id] || {}, was = r[level] || 0; r[level] = Math.max(was, pct); return was; };
/* Ear training (js/ears.js), by contrast: n answers, ok right ones, h the last 40 (1 right, 0 wrong), ms spent, t when. */
E.earDone = (id, ok, ms) => { const all = S.ears = S.ears || {}, r = all[id] = all[id] || { n: 0, ok: 0, h: '', ms: 0 }; r.n++; if (ok) r.ok++; r.h = (r.h + (ok ? '1' : '0')).slice(-40); r.ms += ms; r.t = Date.now(); E.studied(id); };
/* Spoken practice: the last calls with their corrections, answers to a question against the clock, and lines spoken along with. */
const CALLS_MAX = 20;
E.callDone = r => { S.calls = [...(S.calls || []), r].slice(-CALLS_MAX); };
E.minuteDone = (id, words) => { const all = S.minute = S.minute || {}, r = all[id] = all[id] || { n: 0, w: 0 }; r.n++; r.w = Math.max(r.w, words); r.t = Date.now(); };
E.shadowDone = id => { const all = S.shadow = S.shadow || {}, r = all[id] = all[id] || { n: 0 }; r.n++; r.t = Date.now(); };
/* Timed reading (js/timed.js): [when, words a minute, right, asked, 'read' or 'skim']. One idea, three ways (js/ideas.js): known last time, when, and since which day. */
E.timedDone = (id, x) => { const all = S.timed = S.timed || {}; all[id] = (all[id] || []).concat([x]).slice(-TIMED_MAX); };
E.ideaDone = (id, ok) => { const all = S.ideas = S.ideas || {}, was = all[id]; all[id] = { k: ok ? 1 : 0, t: Date.now(), f: was ? was.f : E.today() }; };
/* Real-life listening (js/realears.js), the same way, with the level reached. */
E.heardDone = (k, ok, lvl) => { const all = S.heard = S.heard || {}, r = all[k] = all[k] || { n: 0, ok: 0, h: '' }; r.n++; if (ok) r.ok++; r.h = (r.h + (ok ? '1' : '0')).slice(-40); r.lvl = lvl; r.t = Date.now(); E.studied('heard'); };
E.retoldDone = id => { const all = S.retold = S.retold || {}, r = all[id] = all[id] || { n: 0 }; r.n++; r.t = Date.now(); };
/* Three steps page. steps[day] marks which of words, read and say were done that day, wherever in the app they were done. */
E.stepsOn = day => (S.steps || {})[day] || {};
/* q: it was done with the Qur'an. The Qur'an round goes by those marks (qwords, qread, qsay); the ordinary ones count both kinds. */
E.stepDone = (k, q) => {
  const all = S.steps = S.steps || {}, t = E.today(), d = all[t] = all[t] || {}; if (q) d['q' + k] = 1; if (d[k]) return;
  d[k] = 1; const c = studyDay(); if (!E.waiting().length) dayCounts(c);
  const round = !!(d.words && d.read && d.say);
  if (round) E.award(10, 'Finished the three steps');
  document.dispatchEvent(new CustomEvent('al-step', { detail: { k, all: round } }));
};
/* Surahs learned by heart. t is when it was last recited (or unticked), and an unticked one stays with on: 0, so the newest wins between devices. */
E.hifz = s => { const r = (S.hifz || {})[s]; return r && r.on ? r : null; };
E.hifzSet = (s, on) => { (S.hifz = S.hifz || {})[s] = { on: on ? 1 : 0, t: Date.now() }; E.save(); };
/* Verses of the Qur'an marked as read. qread.from is when the present reading began: starting again keeps the old marks but stops counting them. */
const READ0 = Date.UTC(2025, 0, 1), TEN = 6e5, readNow = () => 2 * Math.floor((Date.now() - READ0) / TEN), readTime = v => READ0 + v / 2 * TEN;
const readMark = (s, a) => parseInt((((S.qread || {}).s || {})[s] || '').slice(4 * a - 4, 4 * a) || '0', 36);
E.qread = (s, a) => { const v = readMark(s, a); return v && v % 2 === 0 && v >= ((S.qread || {}).from || 0) ? readTime(v) : 0; };
E.qreadSet = (s, verses, on) => {
  const q = S.qread = S.qread || { s: {} }; let x = q.s[s] || '';
  for (const a of verses) {
    if (!!E.qread(s, a) === !!on) continue;
    const least = Math.max(readNow(), readMark(s, a) + 1, q.from || 0), v = least % 2 === (on ? 0 : 1) ? least : least + 1;
    x = x.padEnd(4 * a, '0'); x = x.slice(0, 4 * a - 4) + v.toString(36).padStart(4, '0') + x.slice(4 * a);
    q.s[s] = x;
  }
  E.save();
};
/* How many verses were read in this reading, in each surah and on each day. */
E.qreadStats = () => {
  const by = {}, days = {}; let n = 0;
  for (const [s, x] of Object.entries((S.qread || {}).s || {})) for (let a = 1; a <= x.length / 4; a++) { const t = E.qread(s, a); if (!t) continue; n++; by[s] = (by[s] || 0) + 1; const d = E.today(new Date(t)); days[d] = (days[d] || 0) + 1; }
  return { n, by, days, today: days[E.today()] || 0, ends: (S.qread || {}).ends || [] };
};
E.qreadAgain = () => {
  const q = S.qread = S.qread || { s: {} }; let top = readNow();
  for (const x of Object.values(q.s)) for (let i = 0; i < x.length; i += 4) top = Math.max(top, parseInt(x.slice(i, i + 4), 36));
  q.from = top + 2 - top % 2; q.ends = [...new Set([...(q.ends || []), E.today()])].sort(); E.save();
};
E.cardsToday = (box = 'cards') => { const t = E.today(), all = S[box] || {}; return Object.keys(all).filter(w => E.today(new Date(all[w].t)) === t); };
/* Is there any sound at all: a recording or a voice? */
E.canPlay = () => E.audio.ok();
E.showTr = () => { const m = S.settings.translit; if (m === 'always') return true; if (m === 'never') return false; return !E.passed('u4'); };

/* ---------- audio ---------- */
let tts = null, ttsTried = false, ttsNow = null, arabicVoice = null, macVoices = [];
/* The computer voice picked in Settings. Each device has its own voices, so the choice stays on the device and isn't synced. */
const VOICE_KEY = 'arabic-lab-voice', chosen = () => { try { return localStorage.getItem(VOICE_KEY) || ''; } catch (e) { return ''; } };
const pickVoice = () => { try { const vs = speechSynthesis.getVoices(); arabicVoice = vs.find(v => /^ar/i.test(v.lang) && v.voiceURI === chosen()) || vs.find(v => /^ar/i.test(v.lang) && /Maged|Majed|Tarik|Laila|Mariam/i.test(v.name)) || vs.find(v => /^ar/i.test(v.lang)) || null; } catch (e) { arabicVoice = null; } };
try { pickVoice(); speechSynthesis.onvoiceschanged = pickVoice; } catch (e) { }
/* The Arabic voices to choose from: in the Mac app the ones macOS lists, which include voices added by other apps, else the browser's. */
E.voices = () => { if (macVoices.length) return macVoices; try { return speechSynthesis.getVoices().filter(v => /^ar/i.test(v.lang)).map(v => ({ id: v.voiceURI, name: v.name, lang: v.lang })); } catch (e) { return []; } };
E.voice = id => { if (id !== undefined) { try { localStorage.setItem(VOICE_KEY, id); } catch (e) { } pickVoice(); } return E.voices().find(v => v.id === chosen()) || null; };
E.audio = { ok: () => !!arabicVoice || !!tts, name: () => E.voice() ? E.voice().name : arabicVoice ? arabicVoice.name + ' (device voice)' : tts ? 'Claude voice' : 'none found' };
E.initTTS = async () => { if (ttsTried) return; ttsTried = true; try { if (window.claude && window.claude.use) tts = await window.claude.use('tts'); } catch (e) { tts = null; }
  try { if (tts && tts.onState) tts.onState(({ state }) => { const on = ttsNow; if (!on) return; if (state === 'speaking') on.start(); else if (state === 'idle' && native()) { ttsNow = null; on.end(true); } }); } catch (e) { }
  try { if (tts && tts.voices) macVoices = await tts.voices() || []; } catch (e) { } document.dispatchEvent(new Event('al-audio')); };
/* Real recordings: js/voices.js holds words said by people (see VOICE-SOURCES.md), and js/quran/r*.js the recitation.
   Both are loaded when first needed. A word without a recording is read by the device's voice. */
let player = null, playing = 0, cut = null, under = null;
/* Stops whatever is playing, and tells its owner if it was cut short. */
const quiet = () => { playing++; try { speechSynthesis.cancel(); } catch (e) { } if (player) player.pause(); if (under) { under(); under = null; }
  if (ttsNow) { ttsNow = null; try { if (tts && tts.stop) Promise.resolve(tts.stop()).catch(() => { }); } catch (e) { } }
  const c = cut; cut = null; if (c) c(); };
E.quiet = quiet;
/* Plays one MP3, given as base64. Resolves true once it starts and false if it can't; onEnd runs if it plays to the end, onCut if another sound or E.quiet() stops it. */
E.playClip = async (b64, rate = 1, onEnd, onCut) => {
  quiet(); const me = playing; cut = onCut || null;
  const url = URL.createObjectURL(new Blob([Uint8Array.from(atob(b64), c => c.charCodeAt(0))], { type: 'audio/mpeg' })), a = player = new Audio(url);
  a.preservesPitch = true; a.playbackRate = rate;
  a.onpause = () => { if (me !== playing || a.ended) URL.revokeObjectURL(url); };   /* not when it is only paused */
  a.onended = () => { if (me !== playing) return; cut = null; if (onEnd) onEnd(); };
  try { await a.play(); return true; } catch (e) { if (me !== playing) return true; cut = null; return false; }   /* stopped by the next sound is not a failure */
};
/* Plays a file from its address, from a point in seconds. Resolves to its audio element once it starts, or null if it can't. */
E.playUrl = async (src, at, onCut) => {
  quiet(); const me = playing; cut = onCut; const a = player = new Audio(); a.preload = 'auto'; a.src = src;
  try {
    if (at) await new Promise((ok, no) => { a.onloadedmetadata = () => { a.currentTime = at; ok(); }; a.onerror = no; a.load(); });
    await a.play(); return a;
  } catch (e) { if (me === playing) cut = null; return null; }
};
/* Pauses what is playing, or carries on. E.clock() is how far it has got, in seconds. */
E.pause = on => { if (!player) return; if (on) player.pause(); else player.play().catch(() => { }); };
E.clock = () => player ? player.currentTime : 0;
/* E.busy: set by a page that is in the middle of something hands-free, so its silences count as time in the app too (js/hours.js). */
E.busy = false;
E.audible = () => { if (E.busy || ttsNow || cur || rec) return true; try { if (speechSynthesis.speaking && !speechSynthesis.paused) return true; } catch (e) { } return !!player && !player.paused && !player.ended; };
let voices = null;
E.loadVoices = () => voices = voices || new Promise(done => {
  const el = document.createElement('script'); el.src = 'js/voices.js'; el.onload = done;
  el.onerror = () => { voices = null; done(); }; document.head.appendChild(el);
});
const sayKey = t => String(t).normalize('NFC').replace(/[؟،؛.!:«»ـ]/g, '').replace(/\s+/g, ' ').trim();
/* The recording of a word, as { mp3, who }, if there is one. Only once loadVoices() is done. */
E.recording = text => { const V = window.AL_VOICES, i = V && V.say[sayKey(text)]; return i === undefined || i === false ? null : { who: V.people[V.clips[i][0]], mp3: V.clips[i][1] }; };
E.sayKey = sayKey;
/* Says it, and tells on.start and on.end(whether it played to the end). Resolves like E.say. */
const enVoice = () => { try { const vs = speechSynthesis.getVoices(); return vs.find(v => /^en[-_]GB/i.test(v.lang)) || vs.find(v => /^en/i.test(v.lang)) || null; } catch (e) { return null; } };
const speak = async (text, { slow, lang = 'ar', rate: pace } = {}, on) => {
  quiet(); const me = playing, ar = lang === 'ar', voice = ar ? arabicVoice : enVoice();
  if (ar && S.settings.voice === 'auto') {
    await E.loadVoices(); if (me !== playing) { on.end(false); return true; }
    const r = E.recording(text); if (r && await E.playClip(r.mp3, (pace || (S.settings.rate < 0.85 ? 0.85 : 1)) * (slow ? 0.7 : 1), () => on.end(true), () => on.end(false))) { on.start(); return true; }
  }
  const rate = (slow ? 0.6 : 1) * (pace || (ar ? S.settings.rate || 0.85 : 1));
  const useDevice = S.settings.voice === 'device' || ((S.settings.voice === 'auto' || !ar) && voice);
  const mac = ar && S.settings.voice !== 'claude' && tts && macVoices.find(v => v.id === chosen());
  /* The apps answer when the voice starts and send word when it ends (tts.onState). claude.ai answers when it has ended. */
  const byTts = async opts => {
    cut = () => on.end(false); ttsNow = on;
    try { await tts.speak(text, Object.assign({ language: lang }, opts)); if (!native()) { if (ttsNow === on) ttsNow = null; on.end(true); } return true; }
    catch (e) { if (ttsNow === on) ttsNow = null; if (e && e.code === 'stopped') { on.end(false); return true; } throw e; }
  };
  const byDevice = lang => {
    try {
      speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(text); u.voice = voice; if (lang) u.lang = voice.lang; u.rate = rate;
      cut = () => on.end(false); u.onstart = () => on.start(); u.onend = () => on.end(true); u.onerror = () => on.end(false);
      speaking = u;   /* some browsers drop an utterance nobody holds, and its end is never told */
      speechSynthesis.speak(u); return true;
    } catch (e) { return false; }
  };
  if (mac) { try { return await byTts({ voice: mac.id, rate: Math.max(0.5, Math.min(1.5, rate)) }); } catch (e) { } }
  if (useDevice && voice && byDevice(true)) return true;
  if (tts) { try { return await byTts({ rate: Math.max(0.7, Math.min(1.5, rate)) }); } catch (e) { if (e && e.code === 'not_granted') tts = null; on.end(false); return false; } }
  if (voice && byDevice()) return true;
  on.end(false); return false;
};
let speaking = null;
E.say = (text, slow) => speak(text, { slow }, { start: () => { }, end: () => { } });
/* Says it and waits for the end. opts: slow, lang ('ar', or 'en'), rate (1 is normal, in place of the setting) and onStart. Resolves true once it has all been said, false if there is no voice or something cut it short.
   A voice that never reports its end is given up on after a time that fits the text. */
E.sayDone = (text, opts = {}) => new Promise(done => {
  let over = false, begun = false; const end = ok => { if (over) return; over = true; clearTimeout(t); done(ok); };
  const t = setTimeout(() => end(begun), (5000 + String(text).length * 220) / Math.min(1, (opts.rate || S.settings.rate || 0.85) * (opts.slow ? 0.6 : 1)));
  const on = { start: () => { if (begun || over) return; begun = true; if (opts.onStart) opts.onStart(); }, end };
  speak(text, opts, on).then(ok => { if (!ok) end(false); }).catch(() => end(false));
});

/* ---------- speech to text ---------- */
let dict = null, dictTried = false, cur = null;
/* The dictation handlers are attached once and routed to whichever listen() is running. */
E.initDictation = async () => {
  if (dictTried) return dict; dictTried = true;
  try { if (window.claude && window.claude.use) dict = await window.claude.use('dictation'); } catch (e) { dict = null; }
  if (dict) {
    dict.onPartial(({ text }) => cur && cur.partial(text));
    dict.onFinal(({ text }) => cur && cur.final(text));
    dict.onState(({ state, reason }) => cur && cur.state(state, reason));
  }
  document.dispatchEvent(new Event('al-audio')); return dict;
};
E.canDictate = () => !!dict;
E.stopListening = () => { if (cur) cur.finish(); };
/* Listen once. Calls back with the text so far; resolves with the final text. Must be called from a click on claude.ai (it rejects with no_gesture).
   Without opts it stops after ten seconds, or once a phrase has settled. With opts: quiet is the silence, in milliseconds, that ends a turn once there are words
   (0 for never), wait is how long to wait for the first word, and max is the longest it can take. */
let dictLang = { language: 'ar' };
E.listen = (onPartial, onState, opts) => new Promise((resolve, reject) => {
  if (!dict) return reject({ code: 'unavailable' });
  if (cur) cur.finish();
  E.stopTake();
  quiet();   /* so the example isn't what gets heard */
  let text = '', soft = '', done = false, timer = null, last = null;
  const all = () => (text + ' ' + soft).replace(/\s+/g, ' ').trim(), arm = ms => { clearTimeout(timer); if (ms) timer = setTimeout(me.finish, ms); };
  /* The Mac sometimes starts its guess afresh after a pause: keep what it had. */
  const afresh = t => { const a = soft.split(/\s+/), b = t.split(/\s+/); return a.length > 2 && b.length <= a.length / 2 && E.norm(a[0]) !== E.norm(b[0]); };
  const me = {
    partial: t => { if (done) return; t = String(t || '').trim(); if (soft && t && afresh(t)) text += ' ' + soft; soft = t; onPartial && onPartial(all()); if (opts && all()) arm(opts.quiet); },
    final: t => { if (done) return; text += ' ' + (t || ''); soft = ''; onPartial && onPartial(all()); arm(opts ? opts.quiet : 1500); },
    state: (st, reason) => { onState && onState(st, reason); if (st === 'idle' && !done) setTimeout(me.finish, 250); },
    finish: () => { if (done) return; done = true; clearTimeout(timer); clearTimeout(last); if (cur === me) cur = null; try { dict.stop().catch(() => { }); } catch (e) { } resolve(all()); },
  };
  cur = me;
  const fail = e => { if (done) return; done = true; clearTimeout(timer); clearTimeout(last); if (cur === me) cur = null; reject(e || { code: 'failed' }); };
  const start = () => { try { return Promise.resolve(dict.start(dictLang)); } catch (e) { return Promise.reject(e); } };
  start().catch(e => { if (!dictLang || !e || e.code !== 'unavailable' || done) throw e; dictLang = undefined; return start(); }).catch(fail);
  arm(opts ? opts.wait : 10000); if (opts && opts.max) last = setTimeout(me.finish, opts.max);
});

/* Listens for up to ms, starting again when recognition stops at a pause, for as long as alive() is true. Calls back with everything so far, and resolves with it.
   Rejects if it couldn't listen at all. */
E.hearFor = async (ms, onText, alive) => {
  const until = Date.now() + ms; let text = '', tries = 0;
  while (alive() && until - Date.now() > 1000) {
    const had = text, t0 = Date.now(), join = t => (had + ' ' + t).trim();
    try { text = join(await E.listen(t => onText(join(t)), null, { quiet: 0, wait: 0, max: until - Date.now() })); onText(text); }
    catch (e) { if (had) break; throw e; }
    if (Date.now() - t0 < 800 && ++tries > 4) break;   /* it won't stay on */
  }
  return text;
};

/* ---------- hearing yourself ----------
   The Mac app keeps the last attempt while it listens. Where there is no speech recognition (Windows, browsers), or it doesn't
   keep the attempt (Android), the page records instead.
   Either way only the last attempt is kept, on this device, and it is never saved with progress or sent anywhere by the app. */
let rec = null, take = null, blob = null, noMic = false;
E.canReplay = () => !!(dict && dict.replay);
E.canRecord = () => { try { return (!dict || native() && !dict.replay) && !noMic && !!navigator.mediaDevices.getUserMedia && !!window.MediaRecorder; } catch (e) { return false; } };
/* Can the learner be recorded at all, also where speech recognition is what usually listens? */
E.canTake = () => E.canRecord() || !!(dict && dict.record);
/* Records until E.stopTake(), or for max milliseconds. Resolves true once there is something to play. onStart is called when the recording has begun:
   what the page plays from then on (E.sayDone) is spoken along with. */
E.recordTake = async (max = 10000, onStart) => {
  if (!E.canRecord() && dict && dict.record) {   /* the Mac app records by itself */
    E.stopListening(); E.stopTake(); quiet(); let stop; const me = rec = { stop: () => { me.off = true; if (stop) stop(); } };
    try { await dict.record(); } catch (e) { if (rec === me) rec = null; throw e; }
    if (!me.off) { if (onStart) onStart(); await new Promise(ok => { stop = ok; setTimeout(ok, max); }); }
    if (rec === me) rec = null; await dict.stop(); return !me.off || !!stop;
  }
  E.stopListening(); E.stopTake(); quiet();
  let stream; const me = rec = { stop: () => { me.off = true; } };
  try { stream = await navigator.mediaDevices.getUserMedia({ audio: true }); } catch (e) { if (rec === me) rec = null; noMic = true; throw e; }
  const end = () => stream.getTracks().forEach(t => t.stop());
  if (me.off) { end(); return false; }
  return new Promise((resolve, reject) => {
    try {
      const m = new MediaRecorder(stream), parts = [];
      const timer = setTimeout(() => me.stop(), max);
      m.ondataavailable = e => { if (e.data.size) parts.push(e.data); };
      m.onstop = () => { clearTimeout(timer); end(); if (rec === me) rec = null; if (take) URL.revokeObjectURL(take); blob = parts.length ? new Blob(parts, { type: m.mimeType }) : null; take = blob && URL.createObjectURL(blob); resolve(!!take); };
      me.stop = () => { if (m.state !== 'inactive') m.stop(); };
      m.start(); if (onStart) onStart();
    } catch (e) { end(); if (rec === me) rec = null; reject(e); }
  });
};
E.stopTake = () => { if (rec) rec.stop(); };
/* The last recording as a file to keep (js/level-run.js). The Mac app hands its own over, from the build that has dictation.take. */
E.canKeepTake = () => { try { return !!window.indexedDB && (E.canRecord() || !!(dict && dict.record && dict.take)); } catch (e) { return false; } };
E.takeBlob = async () => dict && dict.take ? dict.take() : blob;
E.playBlob = async b => { const url = URL.createObjectURL(b), a = await E.playUrl(url); if (!a) { URL.revokeObjectURL(url); return false; } a.addEventListener('ended', () => URL.revokeObjectURL(url)); return true; };
E.replay = async () => {
  quiet();
  try { if (E.canReplay()) return await dict.replay(); if (!take) return false; player = new Audio(take); await player.play(); return true; } catch (e) { return false; }
};

/* Plays the last recording from a point in seconds without stopping what else is playing, so two voices can be heard together. */
let ctx = null, sound = null;
/* Gets it ready first, so that it starts at once. */
E.readyTake = async () => {
  if (E.canReplay() || !blob || sound && sound.of === blob) return;
  try { ctx = ctx || new (window.AudioContext || window.webkitAudioContext)(); if (ctx.state === 'suspended') await ctx.resume(); const of = blob; sound = { of, a: await ctx.decodeAudioData(await of.arrayBuffer()) }; } catch (e) { sound = null; }
};
E.takeOver = async (from = 0) => {
  if (E.canReplay()) return dict.replay({ from, over: true });
  const me = playing; await E.readyTake(); if (!sound || me !== playing) return false;
  try {
    const a = sound.a, src = ctx.createBufferSource(); src.buffer = a; src.connect(ctx.destination); src.start(0, Math.min(from, a.duration)); under = () => { try { src.stop(); } catch (e) { } };
    return true;
  } catch (e) { return false; }
};

/* ---------- Claude as tutor and conversation partner ---------- */
let sample = null, sampleTried = false;
E.initAI = async () => { if (sampleTried) return sample; sampleTried = true; try { if (window.claude && window.claude.use) sample = await window.claude.use('sample'); } catch (e) { sample = null; } document.dispatchEvent(new Event('al-audio')); return sample; };
E.canAI = () => !!sample && S.settings.ai !== false;
E.ask = async (input, opts = {}) => { if (!sample) throw { code: 'unavailable' }; return sample(input, Object.assign({ cache: false }, opts)); };
E.levelSummary = () => {
  const passed = D.UNITS.filter(u => E.passed(u.id)).map(u => u.title);
  const words = E.knownWords().slice(0, 160).map(x => `${E.bare(x.ar)} (${x.en})`).join(', ');
  return `Units passed: ${passed.join('; ') || 'none yet'}. Words and phrases the learner has met: ${words || 'only the alphabet so far'}.`;
};
/* An old entry beside the pieces: it wasn't cleared away yet, or an older version of the app was used here since. Nothing in it may be lost. */
if (before) { E.merge(before); before = null; E.oldEntry = true; keep(); }

})(window.AL = window.AL || {});
