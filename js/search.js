/* Arabic lab: one search for everything (#search), and the words saved from outside the course.
   X.find looks through the course, the word lists, verbs, roots, stories, grammar and the app's pages at once; the Qur'an follows, because its files are
   loaded the first time it is searched. X.look says what any piece of Arabic means: photo.js and anywhere.js use it too. */
(function (AL) {
const D = AL.D, E = AL.E, esc = E.esc, I = AL.L.I, X = AL.search = {}, S = () => E.S(), Q = () => window.AL_QURAN;
const ARABIC = /[ء-يٱ]/, $ = s => document.querySelector(s);

/* ---------- saved words ----------
   A word saved from a photo, another app or a search that isn't in the course. saved[key] is { ar, tr, en, t, off, g }, and its place in the schedule is
   items['saved:' + key]. The key is the plain spelling and a number when the same spelling was saved with another meaning. off: 1 is a word taken off again.
   g: egy, lev or other when it isn't Fuṣḥā (words from a video, js/video.js). */
const plainKey = ar => E.norm(ar).replace(/\s+/g, '_');
const inList = () => Object.entries(S().saved || {}).filter(([, x]) => !x.off);
E.source('saved', { get: key => {
  const x = (S().saved || {})[key]; if (!x || x.off) return null;
  /* Other words to choose from: the rest that were saved, then common words. */
  return { kind: 'story', tag: x.g === 'other' ? '' : x.g || 'fusha', ar: x.ar, tr: x.tr || '', en: x.en, rivals: () => [...inList().filter(([k]) => k !== key).map(([k, y]) => ({ id: 'saved:' + k, ar: y.ar, tr: y.tr || '', en: y.en })),
    ...Object.entries(D.TOP).slice(0, 200).map(([r, y]) => ({ id: 'news:' + window.AL_FREQ[r - 1][0], ar: y.ar, tr: '', en: y.en }))] };
} });
/* A long dictionary entry is cut to its first two meanings on a card. */
const short = en => { const p = String(en).replace(/\s+/g, ' ').trim().split(/\s*;\s*/); let s = p[0]; if (p[1] && (s + p[1]).length < 60) s += '; ' + p[1]; return s.length > 80 ? s.slice(0, 78).trim() + '…' : s; };
/* The id a word would have, or has, in the schedule. */
const savedKey = x => { const k = plainKey(x.ar), all = S().saved || {}, en = short(x.en); for (let i = 1; ; i++) { const at = i > 1 ? `${k}~${i}` : k; if (!all[at] || all[at].en === en) return at; } };
X.idOf = x => x.id && E.item(x.id) ? x.id : 'saved:' + savedKey(x);
X.isSaved = x => { const id = X.idOf(x); return !!S().items[id] && !!E.item(id); };
X.save = x => {
  if (!x || !x.ar || !x.en) return false; const id = X.idOf(x);
  if (id.startsWith('saved:')) { const k = id.slice(6); (S().saved = S().saved || {})[k] = { ar: x.ar.trim(), tr: x.tr || '', en: short(x.en), t: Date.now(), ...(x.g && x.g !== 'fusha' ? { g: x.g } : {}) }; E.unfind(id); }
  E.learn(id); E.save(); return true;
};
/* Only a word saved this way can be taken off again; a course word stays where the course put it. */
X.unsave = x => { const id = X.idOf(x), k = id.slice(6), w = (S().saved || {})[k]; if (!id.startsWith('saved:') || !w) return false; S().saved[k] = Object.assign({}, w, { off: 1, t: Date.now() }); E.forget(id); E.save(); return true; };

/* ---------- the words to look through ---------- */
const fold = s => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯʿʾʼ’‘'`-]/g, '').replace(/aa/g, 'a').replace(/ee|ii/g, 'i').replace(/oo|uu/g, 'u').replace(/\s+/g, ' ').trim();
const bareEn = s => String(s || '').toLowerCase().replace(/[’‘]/g, "'").replace(/\s+/g, ' ').trim().replace(/^(to|the|an?) (?=\S)/, '');
const noAl = n => n.replace(/^ال(?=..)/, '');
let words = null, phrases = null;
const build = () => {
  AL.load.file('freq');   /* already here, or on its way: see al-file below */
  if (words) return; words = []; phrases = []; const seen = new Map();
  const put = (ar, tr, en, more, rank) => {
    if (!ar || !en || ar.includes('…')) return; const n = E.norm(ar); if (!n) return; const many = /\s/.test(n), key = n + '|' + bareEn(E.senses(en)[0] || en), was = seen.get(key);
    if (was) { if (!was.id && more.id) was.id = more.id; if (!was.tr) was.tr = tr || ''; return; }
    const x = Object.assign({ ar, tr: tr || '', en, n, a: noAl(n), rank, f: fold(tr) }, more); seen.set(key, x); (many ? phrases : words).push(x);
  };
  Object.values(E.ITEMS).forEach(x => { if (['word', 'root', 'qword'].includes(x.kind)) put(x.ar, x.tr, x.en, { id: x.id, tag: x.tag }, x.kind === 'qword' ? 6 : 9); });
  D.CONJS.forEach((c, i) => put(c.verb, c.tr, c.en, { verb: i, tag: 'fusha' }, 8));
  Object.entries(D.TOP).forEach(([r, x]) => put(x.ar, '', x.en, { id: 'news:' + window.AL_FREQ[r - 1][0], tag: 'fusha' }, 8 - r / 500));
  D.WORDS.forEach(([ar, tr, en]) => put(ar, tr, en, { tag: 'fusha' }, 5));
  D.STORIES.forEach(st => (st.words || []).forEach(([ar, tr, en]) => put(ar, tr, en, { id: AL.reads.keyId(st.tag, ar), tag: st.tag }, 6)));
  (AL.mystery ? AL.mystery.storyWords() : []).forEach(w => put(w.ar, w.tr, w.en, { id: AL.reads.keyId(w.tag, w.ar), tag: w.tag }, 5));
  Q().words.list.forEach(([ar, tr, en]) => put(ar, tr, en, { id: 'quran:' + ar, tag: 'quran' }, 4));
  (window.AL_FREQ || []).forEach(([ar, en], i) => { if (en && !/\b(verbal noun|elative|plural|singular|dual|masculine|feminine) .*\bof\b|^Used with/i.test(en)) put(ar, '', en, { dict: true, tag: 'fusha' }, 2 - i / 1e4); });
  const TAG = [[1, 'fusha'], [3, 'egy'], [5, 'lev']]; D.THREE.forEach(t => TAG.forEach(([i, tag]) => put(t[i], t[i + 1], t[0], { tag }, 4)));
  D.REGISTER.forEach(r => r.rows.forEach(x => put(x[1], x[2], r.en, { note: x[0] }, 2)));
};
const safe = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const wordRe = q => new RegExp(`(^|[^\\p{L}])${safe(q)}(?![\\p{L}])`, 'iu');
/* How well an entry answers the question, or 0. The rank of its source settles ties. */
const score = (x, q) => {
  let s = 0;
  if (q.ar) s = x.n === q.n ? 100 : x.a === q.a ? 95 : q.a.length >= 2 && x.a.startsWith(q.a) ? 45 : q.a.length >= 3 && x.n.includes(q.a) ? 20 : 0;
  else {
    const list = x.senses = x.senses || E.senses(x.en).map(bareEn); const i = list.indexOf(q.e);
    s = i >= 0 ? 100 - 4 * Math.min(i, 5) : list.some(t => t.startsWith(q.e + ' ')) ? 50 : q.re.test(x.en) ? 35 : q.e.length >= 3 && list.some(t => t.startsWith(q.e)) ? 25 : 0;
    if (q.f.length >= 2 && x.f) { const t = x.f === q.f || x.f.replace(/^al ?/, '') === q.f ? 92 : q.f.length >= 3 && x.f.startsWith(q.f) ? 30 : 0; s = Math.max(s, t); }
  }
  return s ? s + x.rank : 0;
};
const ask = text => { const t = String(text || '').trim().slice(0, 80), ar = ARABIC.test(t), n = E.norm(t); return { text: t, ar, n, a: noAl(n), e: bareEn(t), f: fold(t), re: ar || !bareEn(t) ? /$^/ : wordRe(bareEn(t)) }; };
const best = (list, q, floor = 0) => list.map(x => [score(x, q), x]).filter(x => x[0] > floor).sort((a, b) => b[0] - a[0] || a[1].n.length - b[1].n.length);

/* ---------- roots, verbs, lines ---------- */
/* The root of a word, from the word families, the verbs and the surah word lists. Unknown roots are left out, never worked out from the letters. */
let rootMap = null, rootsWith = 0;
const rootOf = n => {
  const more = Q().surahWords ? 1 : 0;
  if (!rootMap || rootsWith !== more) {
    rootMap = new Map(); rootsWith = more; const put = (ar, root) => { const k = noAl(E.norm(ar)); if (k && root && !rootMap.has(k)) rootMap.set(k, root.replace(/\s+/g, '').split('').join(' ')); };
    D.ROOTS.forEach(r => r.words.forEach(w => put(w.ar, r.root))); D.WEAKV.forEach(v => v.f.forEach(f => put(f[1], v.root)));
    if (more) Object.values(Q().surahWords.surahs).forEach(d => [...d.main, ...d.only].forEach(([root, ar]) => put(AL.practice.voiced(ar), root)));
  }
  return rootMap.get(noAl(n)) || '';
};
const squash = r => E.norm(r).replace(/\s/g, '');
const verbOf = q => {
  if (!q.ar) { const e = q.e; return D.CONJS.findIndex(c => E.senses(c.en).map(bareEn).includes(e) || fold(c.tr) === q.f); }
  const i = D.CONJS.findIndex(c => E.norm(c.verb) === q.n); if (i >= 0) return i;
  return D.CONJS.findIndex(c => c.rows.some(r => [2, 4, 6].some(k => r[k] && E.norm(r[k]) === q.n)));
};
/* An Arabic word inside a line, on its own or with the little words that join on to it. */
const JOIN = ['', 'و', 'ف', 'ب', 'ل', 'ك', 'ال', 'وال', 'بال', 'لل', 'فال', 'كال'];
const has = (line, forms) => line.split(' ').some(w => forms.some(f => w.endsWith(f) && JOIN.includes(w.slice(0, w.length - f.length))));
const lines = (q, forms) => {
  const open = [], shut = new Set();
  D.STORIES.forEach(st => st.lines.forEach(([, ar, tr, en], i) => { if (!(q.ar ? has(E.norm(ar), forms) : q.re.test(en))) return; if (E.storyOpen(st)) open.push({ st, i, ar, tr, en }); else shut.add(st.id); }));
  /* The menus, signs and messages of Real-world reading, too. */
  (D.REAL || []).forEach(p => p.lines.forEach(([, ar, tr, en]) => { if (ar && en && (q.ar ? has(E.norm(ar), forms) : q.re.test(en))) { if (E.passed(p.req)) open.push({ st: p, real: true, ar, tr, en }); else shut.add(p.id); } }));
  return { open, shut: shut.size };
};
/* Pages by name, by what they are for, and by a few other words people use for them. */
const ALSO = { listen: 'hands free walking driving audio podcast', realears: 'numbers prices phone fast noise', shadow: 'repeat pronunciation', timed: 'speed fast skim comprehension test', realread: 'menu form ticket message', missions: 'challenge task trip travel holiday', diary: 'journal write writing', mistakes: 'errors corrections wrong', partners: 'collocations opposites', similar: 'mutashabihat memorise', settings: 'name voice save sync cloud goal options api key', appearance: 'theme colour color dark light font', month: 'recap summary report', engine: 'pace plan ai', me: 'progress hours time level streak statistics stats', own: 'paste text photo camera picture', video: 'youtube transcript subtitles captions film watch', photo: 'camera picture sign menu ocr scan', handcheck: 'handwriting writing pen paper photo camera letters', translate: 'translator translation', practice: 'flashcards matching gaps quiz', teacher: 'tutor correct check review sheet pdf', ears: 'listening hear', verbs: 'conjugation tense', stories: 'read reading', surah: 'quran koran recitation tafsir', quran: 'salah pray fatiha', topics: 'theme subject', talk: 'chat conversation speak claude', review: 'due repetition revise', course: 'units lessons', letters: 'alphabet', books: 'courses videos textbooks' };
const pagesFor = q => {
  if (q.ar || q.e.length < 2) return []; const all = AL.parts.pages ? AL.parts.pages() : [];
  const at = ([k, l, about]) => { const name = l.toLowerCase().replace(/[’']/g, ''), e = q.e.replace(/'/g, ''); return name === e ? 4 : name.split(/\s+/).some(w => w.startsWith(e)) || name.startsWith(e) ? 3 : (ALSO[k] || '').split(' ').some(w => w === e || (e.length > 3 && w.startsWith(e))) ? 2 : 0; };
  return all.map(p => [at(p), p]).filter(x => x[0]).sort((a, b) => b[0] - a[0]).slice(0, 3).map(x => x[1]);
};

/* Everything except the Qur'an. */
X.find = text => {
  const q = ask(text); if (!q.text || (!q.ar && !q.e) || (q.ar && !q.n)) return null; build();
  const found = best(words, q); let top = found[0] && found[0][0] >= 90 ? found[0][1] : null;
  /* A form the lists don't have, such as "and he wrote" or "my book": the dictionary used when you point at a word knows more of them. */
  if (q.ar && (!top || top.dict) && !/\s/.test(q.n) && AL.meaning) { const m = AL.meaning.word(q.text); if (m && m.en && !m.dict) top = { ar: m.ar, tr: m.tr, en: m.en, n: q.n, a: q.a, from: m.from, id: m.from && m.from.id }; }
  const rest = found.map(x => x[1]).filter(x => x !== top), n = top ? top.n : q.n;
  const verb = verbOf(q) >= 0 ? verbOf(q) : top ? (top.verb !== undefined ? top.verb : verbOf(ask(top.ar))) : -1;
  const letters = q.ar && q.n.replace(/\s/g, '');
  const root = (top && rootOf(n)) || (q.ar && rootOf(q.n)) || (verb >= 0 && rootOf(E.norm(D.CONJS[verb].verb))) || (letters && letters.length === 3 && D.ROOTS.some(r => squash(r.root) === letters) ? letters.split('').join(' ') : '');
  const family = D.ROOTS.find(r => (root && squash(r.root) === squash(root)) || (!q.ar && r.core === q.e)) || null;
  const forms = [...new Set([q.a, top && top.a].filter(f => f && f.length > 1))];
  const said = best(phrases, q).map(x => x[1]).concat(q.ar && !/\s/.test(q.n) ? phrases.filter(x => !x.n.startsWith(q.a) && !x.n.includes(q.a) && has(x.n, forms)) : []);
  const grammar = q.ar || q.e.length < 3 ? [] : D.GRAMMAR.filter(g => q.re.test(g.title) || g.title.toLowerCase().includes(q.e)).concat(D.GRAMMAR.filter(g => !g.title.toLowerCase().includes(q.e) && q.re.test(g.sum))).slice(0, 4);
  return { q, top, words: rest, verb, root, family, phrases: said, lines: lines(q, forms.length ? forms : [q.n]), grammar, pages: pagesFor(q) };
};

/* ---------- the Qur'an ---------- */
let loaded = null, verses = null;
const everySurah = tick => loaded = loaded || (async () => {
  for (let i = 1; i <= 114; i += 6) { await Promise.all(Array.from({ length: Math.min(6, 115 - i) }, (_, k) => AL.quran.load(i + k))); if (tick) tick(Math.min(114, i + 5)); }
  const all = Object.keys(Q().text).length === 114; if (!all) loaded = null; return all;
})();
/* The published spelling writes some long vowels as a small mark, so each word is kept as it is and as it is spelt today. */
const today = w => E.norm(AL.practice.voiced(w));
const transKey = () => { const t = S().settings.quranTrans; return Q().sources[t] && Q().text[1][t] ? t : Object.keys(Q().trans)[0]; };
/* The long way, reading every surah. Only for when the small lists below can't be had or can't answer. */
X.versesRead = async (text, tick) => {
  const q = ask(text); if (q.ar ? q.a.length < 2 : q.e.length < 3) return []; if (!await everySurah(tick)) return null;
  if (!verses) { verses = []; for (let s = 1; s <= 114; s++) Q().text[s].ar.forEach((ar, i) => verses.push([s, i + 1, ar.split(' ').filter(w => ARABIC.test(w))]));   /* pause marks stand alone and aren't words */ }
  const t = transKey(), out = [], many = q.n.split(' '), forms = [q.a, q.n];
  for (const v of verses) {
    if (!q.ar) { if (q.re.test(Q().text[v[0]][t][v[1] - 1].replace(/\[\d+\]/g, ''))) out.push({ s: v[0], a: v[1], at: [] }); continue; }
    const ws = v[3] = v[3] || v[2].map(w => [E.norm(w), today(w)]), hit = (i, f) => ws[i] && ws[i].some(w => many.length > 1 ? w === f : has(w, forms));
    const at = []; for (let i = 0; i < ws.length; i++) if (many.length > 1 ? many.every((f, k) => hit(i + k, f)) : hit(i)) at.push(...many.map((_, k) => i + k));
    /* The reader joins the second half of a pair to its first, so everything after it moves up by one. */
    const pair = Q().text[v[0]].pairs[v[1]]; if (at.length) out.push({ s: v[0], a: v[1], at: pair === undefined ? at : at.map(i => i > pair ? i - 1 : i) });
  }
  return out;
};

/* js/quran/find-ar.js and find-<translation>.js say which verses a word is in, so that a search reads about 0.4 MB and not 7. They are made by
   tools/quran/search-index.js, and give the same verses in the same order as the long way (tests/search.test.js). */
const ABC = Array.from({ length: 95 }, (_, i) => String.fromCharCode(32 + i)).filter(c => !'"\\<'.includes(c)).join(''), DIGIT = {}; [...ABC].forEach((c, i) => { DIGIT[c] = i; });
const numbers = s => { const out = []; for (let i = 0; i < s.length; i++) { const d = DIGIT[s[i]]; out.push(d < 60 ? d : d < 90 ? 60 + (d - 60) * 90 + DIGIT[s[++i]] : 2760 + (d - 90) * 8464 + DIGIT[s[++i]] * 92 + DIGIT[s[++i]]); } return out; };
const lists = {}, coming = {};
const listOf = k => lists[k] ? Promise.resolve(lists[k]) : coming[k] = coming[k] || AL.load.script(`quran/find-${k}`).then(() => {
  const d = Q().find && Q().find[k]; delete coming[k]; if (!d) return null; delete Q().find[k];
  const verses = d.verses.split('\n'), words = d.words.split(' ');
  return lists[k] = k === 'ar' ? { words: words.map(w => { const [a, b] = w.split('/'); return b === undefined ? [a, a] : [a, b]; }), verses: verses.map(numbers), pairs: d.pairs } : { at: new Map(words.map((w, i) => [w, i])), verses };
});
/* Verse number i of the whole Qur'an, counted from 0, as [surah, verse]. */
let starts = null; const placeOf = i => { if (!starts) { let n = 0; starts = Q().surahs.map(x => (n += x.n) - x.n); } let s = 113; while (starts[s] > i) s--; return [s + 1, i - starts[s] + 1]; };
const findArabic = (q, L) => {
  const many = q.n.split(' '), forms = [q.a, q.n], out = [];
  /* Which spellings answer each word asked for. */
  const ok = many.map(f => { const y = new Uint8Array(L.words.length); L.words.forEach((ws, i) => { if (ws.some(w => many.length > 1 ? w === f : has(w, forms))) y[i] = 1; }); return y; });
  L.verses.forEach((ws, v) => {
    const at = []; for (let i = 0; i < ws.length; i++) if (ok.every((y, k) => y[ws[i + k]])) at.push(...many.map((_, k) => i + k));
    if (!at.length) return; const [s, a] = placeOf(v), pair = (L.pairs[s] || {})[a];
    out.push({ s, a, at: pair === undefined ? at : at.map(i => i > pair ? i - 1 : i) });
  });
  return out;
};
const versesOf = (L, w) => { const i = L.at.get(w); let n = 0; return i === undefined ? [] : numbers(L.verses[i]).map(d => n += d); };
/* Reads the surahs these verses are in. */
const surahsFor = async list => { const need = [...new Set(list.map(v => v.s))].filter(s => !Q().text[s]); for (let i = 0; i < need.length; i += 6) await Promise.all(need.slice(i, i + 6).map(s => AL.quran.load(s))); return list.every(v => Q().text[v.s]); };
X.verses = async text => {
  const q = ask(text); if (q.ar ? q.a.length < 2 : q.e.length < 3) return [];
  const t = transKey(), words = q.ar ? [] : q.e.match(/\p{L}+/gu); if (!q.ar && !words) return X.versesRead(text);
  const L = await listOf(q.ar ? 'ar' : t); if (!L) return X.versesRead(text); if (q.ar) return findArabic(q, L);
  const sets = words.map(w => versesOf(L, w)), both = sets.slice(1).map(x => new Set(x)), list = sets[0].filter(v => both.every(x => x.has(v))).map(v => { const [s, a] = placeOf(v); return { s, a, at: [] }; });
  if (words[0] === q.e) return list;
  /* More than one word: these verses have them all, and their text says whether they stand together. */
  return await surahsFor(list) ? list.filter(v => q.re.test(Q().text[v.s][t][v.a - 1].replace(/\[\d+\]/g, ''))) : null;
};

/* ---------- what a piece of Arabic means ----------
   X.look(text) gives { parts: [{ ar, tr, en, dict, id, root, phrase }], whole }. A part with no en is a word the app doesn't know. */
const matchId = p => { build(); const n = E.norm(p.ar), en = bareEn(E.senses(p.en)[0] || p.en); const x = words.find(w => w.id && (w.n === n || w.a === noAl(n)) && (w.en === p.en || bareEn(E.senses(w.en)[0] || w.en) === en)); return x ? x.id : null; };
/* The course's own word for { ar, en }, if it has one: its id, or null. */
X.idFor = matchId;
X.look = text => {
  const r = AL.meaning.read(String(text));
  return { whole: r.whole, parts: r.parts.map(p => Object.assign({ ar: p.ar, tr: p.tr || '', en: p.en || '', dict: !!p.dict, phrase: !!p.phrase, from: p.from || null }, p.en && !p.phrase ? { id: matchId(p), root: rootOf(E.norm(p.ar)) || (p.from ? rootOf(E.norm(p.from.ar)) : '') } : {})) };
};

/* ---------- the page ---------- */
const RECENT = 'arabic-lab-searches';
const recent = () => { try { return JSON.parse(localStorage.getItem(RECENT) || '[]').filter(x => typeof x === 'string').slice(0, 8); } catch (e) { return []; } };
const remember = q => { if (q.length < 2) return; try { localStorage.setItem(RECENT, JSON.stringify([q, ...recent().filter(x => x !== q)].slice(0, 8))); } catch (e) { } };
let text = '', shown = {}, run = 0, held = [];
const fromHash = () => { const h = location.hash.slice(1).split('/'); try { return h[0] === 'search' ? decodeURIComponent(h.slice(1).join('/')) : ''; } catch (e) { return ''; } };
const link = q => '#search/' + encodeURIComponent(q);
const KEPT = '<span class="keptw">✓ In your reviews</span>';
const say = (t, l) => AL.parts.say(t, l);
const keep = x => { const i = held.push(x) - 1, on = X.isSaved(x); return on ? KEPT : `<button class="btn sm keepw" data-keep="${i}">Save to reviews</button>`; };
X.keepBtn = keep; X.root = r => `<bdi class="swroot" lang="ar">${esc(r)}</bdi>`;
const tag = t => t && t !== 'fusha' ? AL.parts.tags(t) : '';
const more = (k, list, n, row, wrap = x => x) => { const all = shown[k], part = all ? list.slice(0, 60) : list.slice(0, n); return wrap(part.map(row).join('')) + (list.length > n && !all ? `<button class="btn sm smore" data-more="${k}">Show ${list.length > 60 ? 'more' : `all ${list.length}`}</button>` : ''); };
const sec = (title, html, note) => `<section class="sec sres"><div class="shead"><h2>${title}</h2>${note ? `<span class="mut">${note}</span>` : ''}</div>${html}</section>`;
const lit = (s, re) => { const m = re.exec(s); if (!m) return esc(s); const a = m.index + (m[1] || '').length; return esc(s.slice(0, a)) + `<mark>${esc(s.slice(a, m.index + m[0].length))}</mark>` + esc(s.slice(m.index + m[0].length)); };
const litAr = (s, forms) => s.split(/(\s+)/).map(w => forms.length && has(E.norm(w), forms) ? `<mark>${esc(w)}</mark>` : esc(w)).join('');

const topCard = r => {
  const x = r.top, fam = r.family;
  return `<div class="card stop"><div class="stop-w"><a class="ar" lang="ar" href="${link(E.bare(x.ar))}">${esc(E.vow(x.ar, x))}</a>${say(x.ar)}</div>
    <div class="stop-t"><b>${esc(x.en)}</b><p class="mut">${[x.tr && `<span class="tr">${esc(x.tr)}</span>`, x.from && `from ${AL.parts.mix(x.from.ar)}, ${esc(x.from.en)}`, r.root && `root ${X.root(r.root)}${fam ? `, ${esc(fam.core)}` : ''}`, tag(x.tag)].filter(Boolean).join(' · ')}</p>${x.dict ? '<p class="mut">From a dictionary, not checked</p>' : ''}</div>
    <div class="stop-b">${keep(x)}</div></div>`;
};
const verbCard = (i, q) => {
  const c = D.CONJS[i], pick = ['أَنَا', 'أَنْتَ', 'هُوَ', 'هِيَ', 'نَحْنُ'], rows = shown.verb ? c.rows : c.rows.filter(r => pick.includes(r[0])), cell = (ar, tr) => `<td class="w-ar${q.ar && E.norm(ar) === q.n ? ' hit' : ''}"><span class="ar">${esc(ar)}</span><span class="tr">${esc(tr)}</span></td>`;
  return `<div class="card scroll"><table class="sverb"><thead><tr><th></th><th class="end">Past</th><th class="end">Present</th></tr></thead><tbody>${rows.map(r => `<tr><td>${esc(r[1])}</td>${cell(r[2], r[3])}${cell(r[4], r[5])}</tr>`).join('')}</tbody></table>
    <div class="row tfoot">${shown.verb || rows.length === c.rows.length ? '' : '<button class="btn sm" data-more="verb">Every person</button>'}<button class="btn sm" data-a="verbopen" data-i="${i}">Open the verb table</button></div></div>`;
};
const results = () => {
  held = []; const r = X.find(text); if (!r) return start();
  const { q } = r, forms = q.ar ? [q.a] : [], out = [], wrow = x => AL.parts.wrow({ ar: E.vow(x.ar, x), say: x.ar, tr: x.tr, en: x.en.length > 110 ? short(x.en) : x.en, note: [tag(x.tag), x.dict ? 'dictionary, not checked' : x.note ? esc(x.note) : ''].filter(Boolean).join(' '), side: keep(x) }), list = h => `<div class="card">${h}</div>`, ul = h => AL.parts.wlist([h], 'sided');
  const go = r.pages.map(([k, l, about]) => `<a class="card goon" href="#${k}"><span><small>Go to</small><b>${esc(l)}</b></span></a>`).join('');
  if (go) out.push(`<div class="sgo">${go}</div>`);
  if (r.top) out.push(topCard(r));
  if (r.verb >= 0) out.push(sec(`The verb ${AL.parts.mix(D.CONJS[r.verb].verb)}`, verbCard(r.verb, q), esc(D.CONJS[r.verb].en)));
  if (r.family) out.push(sec('Same root', list(more('fam', r.family.words.filter(x => !r.top || E.norm(x.ar) !== E.norm(r.top.ar)), 4, x => wrow(Object.assign({ tag: 'fusha' }, x)), ul)), `${X.root(r.family.root)} ${esc(r.family.core)}`));
  if (r.words.length) out.push(sec(r.top ? 'Other words' : 'Words', list(more('words', r.words, 6, wrow, ul))));
  if (r.phrases.length) out.push(sec('Phrases', list(more('phrases', r.phrases, 4, wrow, ul))));
  if (r.lines.open.length || r.lines.shut) out.push(sec('In your stories', r.lines.open.length ? list(more('lines', r.lines.open, 3, x => `<li class="sline2"><p class="ar" lang="ar">${litAr(x.st.tag === 'fusha' ? E.vow(x.ar, { tag: 'fusha' }) : x.ar, forms)}</p><p>${lit(x.en, q.re)}</p><button class="lnk" ${x.real ? `data-realtext="${x.st.id}"` : `data-a="story" data-s="${x.st.id}" data-m="read"`}>${esc(x.st.t)}</button></li>`, h => `<ul class="slines">${h}</ul>`)) : '', r.lines.shut ? `${r.lines.open.length ? 'and in ' : 'In '}${r.lines.shut} that open${r.lines.shut === 1 ? 's' : ''} later` : ''));
  if (r.grammar.length) out.push(sec('Grammar', `<div class="grid g2">${r.grammar.map(g => `<button class="card sgram" data-a="gramopen" data-l="${g.level}"><b>${esc(g.title)}</b><span class="mut">${esc(g.sum.length > 120 ? g.sum.slice(0, 118).trim() + '…' : g.sum)}</span></button>`).join('')}</div>`));
  const none = !out.length ? `<div class="card snone"><p>Nothing in the course or the word lists matches “${esc(q.text)}”.</p><p class="mut">${q.ar ? 'Check the spelling, or try it without its ending.' : 'Try one word, or another word that means the same.'}</p><button class="btn sm" data-totr="1">Translate it instead</button></div>` : '';
  return `${none}${out.join('')}<div id="sverses"></div>`;
};
const EG = [['book', 'English'], ['kitāb', 'Latin letters'], ['كتاب', 'Arabic, with or without vowels'], ['dark', 'a page or setting']];
const start = () => { const r = recent(); return `${r.length ? `<div class="sec sres"><h2>Your last searches</h2><div class="chips">${r.map(q => `<a class="pill" href="${link(q)}" ${ARABIC.test(q) ? 'lang="ar"' : ''}>${esc(q)}</a>`).join('')}</div></div>` : ''}
  <div class="sec sres"><h2>What you can type</h2><div class="card"><ul class="plain segs">${EG.map(([q, w]) => `<li><a href="${link(q)}" ${ARABIC.test(q) ? 'class="ar" lang="ar"' : ''}>${esc(q)}</a><span class="mut">${w}</span></li>`).join('')}</ul></div></div>`; };

const drawVerses = async (list, q) => {
  let box = $('#sverses'); if (!box) return; const me = run;
  /* Only the surahs of the verses about to be shown. */
  if (list && !list.slice(0, shown.verses ? 60 : 3).every(v => Q().text[v.s])) { const ok = await surahsFor(list.slice(0, shown.verses ? 60 : 3)); box = $('#sverses'); if (me !== run || !box) return; if (!ok) list = null; }
  if (list === null) { box.innerHTML = sec('In the Qur’an', '<p class="mut">Some of the Qur’an’s files didn’t load. <button class="lnk" data-again="1">Try again</button></p>'); return; }
  if (!list.length) { box.innerHTML = ''; return; }
  box.innerHTML = sec('In the Qur’an', more('verses', list, 3, v => `<div class="card sverse">${AL.quran.example(v.s, v.a, v.at, q.ar ? null : q.re)}</div>`), `${list.length.toLocaleString()} ${list.length === 1 ? 'verse' : 'verses'}${q.ar ? '' : ' in translation'}`);
};
let got = null;   /* the verses found for the text on the page */
const verseSearch = async () => {
  const me = ++run, t = text, q = ask(t); if (got && got.t === t) return drawVerses(got.list, q); got = null; if (q.ar ? q.a.length < 2 : q.e.length < 3) return;
  await new Promise(r => setTimeout(r, 150)); if (me !== run || !$('#sverses')) return;
  $('#sverses').innerHTML = sec('In the Qur’an', '<p class="mut" role="status">Looking through the Qur’an…</p>');
  const list = await X.verses(t); if (me !== run) return; got = { t, list }; drawVerses(list, q);
};
const draw = () => { const b = $('#sres'); if (b) { b.innerHTML = results(); verseSearch(); } };
X.page = () => {
  const h = fromHash(); if (h !== text) { text = h; shown = {}; } if (!Q().surahWords && AL.surahWords.fetch) AL.surahWords.fetch().then(() => { if ($('#sres') && text) draw(); });
  setTimeout(() => { const b = $('#sq'); if (b && document.activeElement !== b && (!text || !matchMedia('(pointer:coarse)').matches)) b.focus({ preventScroll: true }); if (text) verseSearch(); });
  return `<header class="phead ph"><h1>Search</h1></header><div class="sbox"><svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/></svg><input type="search" id="sq" dir="auto" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="search" placeholder="English or Arabic" aria-label="Search the whole app" value="${esc(text)}"></div><div id="sres">${text ? results() : start()}</div>`;
};
let wait = 0;
const typed = () => { const v = $('#sq').value.trim(); if (v === text) return; text = v; shown = {}; run++; history.replaceState(history.state, '', v ? link(v) : '#search'); AL.place.renamed(); draw(); clearTimeout(wait); wait = setTimeout(() => text === v && remember(v), 1500); };
document.addEventListener('al-file', e => { if (e.detail !== 'freq' || !words) return; words = null; if ($('#sres') && text) draw(); });
let lag = 0; document.addEventListener('input', e => { if (e.target.id === 'sq') { clearTimeout(lag); lag = setTimeout(() => $('#sq') && typed(), 120); } });
document.addEventListener('keydown', e => {
  if (e.target.id === 'sq' && e.key === 'Enter') { typed(); remember(text); if (matchMedia('(pointer:coarse)').matches) e.target.blur(); }
  if ((e.metaKey || e.ctrlKey) && !e.shiftKey && !e.altKey && e.key.toLowerCase() === 'k' && !AL.L.active()) { e.preventDefault(); X.open(); }
});
X.open = q => { const h = q ? link(q) : '#search'; if (location.hash === h) { const b = $('#sq'); if (b) { b.focus(); b.select(); } } else location.hash = h; };
document.addEventListener('click', e => {
  const k = e.target.closest('[data-keep]');
  if (k) { const x = held[+k.dataset.keep]; if (X.save(x)) { const id = X.idOf(x); document.querySelectorAll('[data-keep]').forEach(b => { const y = held[+b.dataset.keep]; if (y && X.idOf(y) === id) b.outerHTML = KEPT; }); AL.toast('Saved. It comes up in your next review.'); } return; }
  const m = e.target.closest('[data-more]'); if (m) { shown[m.dataset.more] = true; if (m.dataset.more === 'verses' && got) drawVerses(got.list, ask(text)); else draw(); return; }
  if (e.target.closest('[data-again]')) { got = null; return verseSearch(); }
  const w = e.target.closest('[data-realtext]'); if (w) return AL.realread.open(w.dataset.realtext);
  if (e.target.closest('[data-totr]')) return AL.load.then('translate', () => AL.translate.open(text));
});
/* A new page starts its own list, so the numbers on its buttons are its own. */
X.fresh = () => { held = []; };
})(window.AL = window.AL || {});
