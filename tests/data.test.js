/* Checks that the course data holds together: nothing missing, nothing pointing at something that isn't there.
   It can't tell whether the Arabic itself is right: that needs the books or a native speaker. */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const load = require('./load');

const { AL, AL_FREQ } = load('js/data.js', 'js/reads-data.js', 'js/freq.js', 'js/freq-rest.js', 'js/store.js', 'js/engine.js', 'js/practice-data.js');
const { D, E } = AL;
D.UNITS.forEach(u => E.buildUnit(u, {}));

const unitIds = new Set(D.UNITS.map(u => u.id));
const vocab = Object.values(D.VOCAB).flat();
const words = [...vocab, ...D.PRAYER, ...D.QWORDS, ...D.ROOTS.flatMap(r => r.words), ...D.PAIRS.flatMap(p => [p.a, p.b])];

const ARABIC = /[\u0621-\u064A\u0671]/;
const LATIN = /[A-Za-z\u00C0-\u024F\u1E00-\u1EFF]/;
const text = x => typeof x === 'string' && x.trim() !== '';
/* Collects every problem, so one run shows the whole list and not just the first. */
const none = (problems, what) => assert.deepEqual([...problems], [], what);
const repeats = list => list.filter((x, i) => list.indexOf(x) !== i);

test('every word has Arabic, a transliteration and a meaning', () => {
  assert.ok(words.length > 500, `only ${words.length} words loaded`);
  none(words.filter(x => !text(x.id) || !text(x.tr) || !text(x.en)).map(x => x.id || x.ar), 'words with an empty field');
  none(words.filter(x => !ARABIC.test(x.ar)).map(x => x.id), 'words with no Arabic');
  none(words.filter(x => LATIN.test(x.ar)).map(x => x.id), 'words with Latin letters inside the Arabic');
  none(words.filter(x => ARABIC.test(x.tr)).map(x => x.id), 'transliterations with Arabic letters in them');
  none(words.filter(x => !['fusha', 'quran', 'egy', 'lev'].includes(x.tag)).map(x => x.id), 'words with an unknown tag');
});

test('ids are unique, because saved progress points at them', () => {
  const ids = [...words, ...D.MARKS, ...D.PAIRS].map(x => x.id);
  none(repeats(ids), 'repeated item ids');
  none(repeats(D.UNITS.map(u => u.id)), 'repeated unit ids');
  none(repeats(D.STORIES.map(s => s.id)), 'repeated story ids');
  none(repeats(D.GRAMMAR.map(g => g.id)), 'repeated grammar ids');
});

test('every unit from Unit 6 on has things to say aloud', () => {
  const said = Object.entries(D.SAY).flatMap(([u, ids]) => ids.split(' ').map(id => [u, id]));
  none(said.filter(([u, id]) => !E.ITEMS[id] || E.ITEMS[id].unit !== u).map(x => x.join(' ')), 'say-it-aloud ids that are not in that unit');
  none(repeats(said.map(x => x[1])), 'say-it-aloud ids listed twice');
  const path = D.UNITS.filter(u => !u.branch), from = path.findIndex(u => u.id === 'u6');
  none(path.slice(from).filter(u => E.unitItems[u.id].filter(x => x.speak).length < 6).map(u => u.id), 'units with fewer than six things to say');
  none(Object.values(E.ITEMS).filter(x => x.speak && x.ar.includes('…')).map(x => x.id), 'unfinished phrases to say');
});

test('speech is compared fairly', () => {
  const close = (said, id) => E.similar(said, E.ITEMS[id].ar) >= 0.7;
  assert.ok(close('ثلاثة كتب', 'n-3kutub'));
  assert.ok(close('٣ كتب', 'n-3kutub') && close('3 كتب', 'n-3kutub'), 'numbers written as digits');
  assert.ok(close('الساعة ٤:٣٠', 'tm-half'), 'times written as digits');
  assert.ok(close('10', 'n10') && close('١٠٠', 'n100') && !close('٧', 'n10'));
  assert.ok(!close('شكرا', 'ps-market') && !close('', 'n1'));
});

test('suggested replies point at a real phrase', () => {
  none(vocab.filter(x => x.reply && !E.ITEMS[x.reply]).map(x => `${x.id} -> ${x.reply}`), 'replies that lead nowhere');
});

test('every unit has content and can be reached', () => {
  none(D.UNITS.filter(u => !text(u.title) || !text(u.goal) || !text(u.intro) || !text(u.n)).map(u => u.id), 'units with a missing title, goal, intro or number');
  none(D.UNITS.filter(u => !(E.unitItems[u.id] || []).length).map(u => u.id), 'units with nothing to learn');
  none(D.UNITS.filter(u => u.req && !unitIds.has(u.req)).map(u => u.id), 'units that unlock after a unit that does not exist');
  none(Object.keys(D.VOCAB).filter(k => !D.UNITS.some(u => u.words === k)), 'word lists no unit teaches');

  const open = new Set();
  let grew = true;
  while (grew) {
    grew = false;
    for (const u of D.UNITS) if (!open.has(u.id) && (!u.req || open.has(u.req))) { open.add(u.id); grew = true; }
  }
  none([...unitIds].filter(id => !open.has(id)), 'units that can never be unlocked');
});

test('all 28 letters are taught, once each', () => {
  const taught = D.UNITS.flatMap(u => u.letters || []);
  assert.equal(Object.keys(D.LETTERS).length, 28);
  none(repeats(taught), 'letters taught twice');
  none(Object.keys(D.LETTERS).filter(ch => !taught.includes(ch)), 'letters no unit teaches');
  none(Object.keys(D.LETTERS).filter(ch => !D.LETTER_EX[ch]), 'letters with no example word');
});

test('the level test, grammar and links to units all use real units', () => {
  none(D.PLACEMENT.flatMap(p => p.units).filter(id => !unitIds.has(id)), 'level test units');
  none(D.PLACEMENT.filter(p => p.units.flatMap(id => E.unitItems[id] || []).length < 5).map(p => p.id), 'levels with fewer than five things to ask');
  none(D.GRAMMAR.flatMap(g => g.units).filter(id => !unitIds.has(id)), 'grammar units');
  none(D.IMMERSE.map(x => x.req).filter(id => !unitIds.has(id)), 'immersion units');
});

test('every grammar topic has a check with one valid answer', () => {
  none(D.GRAMMAR.filter(g => !D.GCHECK[g.id]).map(g => g.id), 'topics with no check');
  none(Object.keys(D.GCHECK).filter(id => !D.GRAMMAR.some(g => g.id === id)), 'checks with no topic');
  none(Object.entries(D.GCHECK).filter(([, [q, options, right, why]]) =>
    !text(q) || !text(why) || options.length < 2 || repeats(options).length || !options.every(text) || !text(options[right])).map(([id]) => id), 'broken checks');
});

test('every story is complete and every word in it can be tapped', () => {
  for (const s of D.STORIES) {
    assert.ok(unitIds.has(s.req), `${s.id} opens after a unit that does not exist: ${s.req}`);
    none(s.lines.filter(l => l.length !== 4 || !l.slice(1).every(text) || !ARABIC.test(l[1])).map(l => l[1]), `${s.id}: incomplete lines`);
    none(s.qs.filter(([q, options]) => !text(q) || options.length < 2 || !options.every(text) || repeats(options).length).map(([q]) => q), `${s.id}: broken questions`);
    none(E.pieces(s).flat().filter(p => p.src === 'none' && ARABIC.test(p.text)).map(p => p.text), `${s.id}: words with no meaning to show`);
  }
});

test('the common-word stories teach what they say, and use it again later', () => {
  const set = D.STORIES.filter(s => s.set === 'common'), used = s => new Set(E.pieces(s).flat().filter(p => p.en).map(p => p.en));
  assert.equal(set.length, 10);
  const taught = set.flatMap(s => s.words.map(w => E.norm(w[0])));
  none(repeats(taught), 'words brought in twice');
  const order = D.UNITS.map(u => u.id), at = set.map(s => order.indexOf(s.req));
  assert.deepEqual([...at], [...at].sort((a, b) => a - b), 'the stories open in order');
  set.forEach((s, i) => {
    none(s.words.filter(w => w.length !== 6 || !w.every(text) || !ARABIC.test(w[3])).map(w => w[0]), `${s.id}: incomplete words`);
    const now = E.pieces(s).flat().filter(p => p.src === 'new').map(p => p.en);
    none(s.words.filter(w => !now.includes(w[2])).map(w => w[0]), `${s.id}: words that are not in the story`);
    if (i) assert.ok(set.slice(0, i).flatMap(x => x.words).filter(w => used(s).has(w[2])).length > 0, `${s.id} repeats no earlier word`);
  });
});

test('the reference tables have no gaps', () => {
  none(D.THREE.filter(r => r.length !== 7 || !r.every(text)).map(r => r[0]), 'three-way phrases');
  none(D.CONJS.filter(c => c.rows.length !== 8 || !c.rows.every(r => r.length === 8 && r.every(text))).map(c => c.en), 'verb tables');
  none(Object.entries(D.SURAS).flatMap(([k, s]) => s.ayat.flatMap((ay, i) => ay.filter(w => w.length !== 4 || !w.slice(0, 3).every(text)).map(() => `${k} ${i + 1}`))), 'words of the sūras');
  assert.equal(D.VFORMS.length, 10);
  none(D.VFORMS.filter(f => f.p.length !== 4 || f.ex.length !== 4 || !text(f.en)).map(f => f.n), 'verb forms');
});

test('the word frequency list has 10,000 different words', () => {
  assert.equal(AL_FREQ.length, 10000);
  assert.equal(new Set(AL_FREQ.map(r => r[0])).size, 10000);
  none(AL_FREQ.filter(r => r.length !== 3 || !/^[\u0600-\u06FF\s]+$/.test(r[0])).map(r => r[0]), 'broken rows');
});

test('every Arabic word in the course has a meaning to show', () => {
  const { AL: { mkMeaning } } = load('js/meaning.js'), book = mkMeaning(D, E.norm, AL_FREQ), missing = new Set(), unchecked = new Set();
  const lines = [...words.map(x => [x.ar]), ...D.THREE.flatMap(x => [[x[1]], [x[3]], [x[5]]]), ...D.REGISTER.flatMap(r => r.rows.map(x => [x[1]])), ...D.GRAMMAR.flatMap(g => g.ex.map(x => [x[0]])), ...D.STORIES.flatMap(s => [...s.lines.map(l => l[1]), ...(s.words || []).map(w => w[3])].map(ar => [ar, s.g]))];
  lines.forEach(([ar, gloss]) => book.words(ar).forEach(w => { if (E.norm(w).length < 2) return; const m = book.word(w, gloss); if (!m || !text(m.en)) missing.add(w); else if (m.dict) unchecked.add(w); }));
  none(missing, 'words with no meaning: add them to WORDS in js/data.js');
  none(unchecked, 'words with only a dictionary meaning, which is often the wrong one: add them to WORDS in js/data.js');
});

test('words that differ only in their vowels keep their own meanings', () => {
  const { AL: { mkMeaning } } = load('js/meaning.js'), book = mkMeaning(D, E.norm, AL_FREQ), en = w => book.word(w).en;
  assert.deepEqual([en('مَنْ'), en('كَتَبْتُ'), en('كَتَبْتِ'), en('أَنْتِ')], ['who?', 'I wrote', 'you wrote (to a woman)', 'you (to a woman)']);
  Object.values(D.SURAS).forEach(s => assert.equal(s.verses.length, s.ayat.length));
  const s = Object.values(D.SURAS)[0], two = s.ayat.slice(0, 2).flat().map(w => w[0]).join(' ');
  assert.deepEqual(Array.from(book.read(two).parts, p => p.en), Array.from(s.verses.slice(0, 2)));
});

test('the Qur’an is complete: every verse has its Arabic, both translations and tafsir, and every word its meaning', () => {
  const files = Array.from({ length: 114 }, (_, i) => `js/quran/s${String(i + 1).padStart(3, '0')}.js`), { AL_QURAN: Q } = load('js/quran/index.js', ...files);
  const letters = /[\u0621-\u064A\u0671]/, problems = [];
  let verses = 0;
  Q.surahs.forEach(x => {
    const T = Q.text[x.id]; verses += x.n;
    if ('basmala' in T !== ![1, 9].includes(x.id)) problems.push(`${x.id}: opening line`);
    for (const [k, list] of Object.entries(T)) if (!['basmala', 'pairs'].includes(k) && list.length !== x.n) problems.push(`${x.id} ${k}: ${list.length} of ${x.n}`);
    T.ar.forEach((ar, i) => {
      const n = ar.split(' ').filter(w => letters.test(w)).length - (i + 1 in T.pairs);
      if (!n || T.wen[i].length !== n || T.wtr[i].length !== n) problems.push(`${x.id}:${i + 1}: words`);
      if (![...Object.keys(Q.trans), 'tafsir'].every(k => text(T[k][i]))) problems.push(`${x.id}:${i + 1}: empty`);
    });
  });
  none(problems);
  assert.equal(verses, 6236);
});

test('every surah has a full introduction, and its passages fit its verses', () => {
  const { AL, AL_QURAN: Q } = load('js/quran/index.js', 'js/quran/goals.js', 'js/intros.js'), { all, when, MOST, DIFFER, MIXED } = AL.intros, problems = [];
  assert.equal(Object.keys(all).length, 114); assert.equal(Q.goals.length, 114);
  assert.deepEqual([...Q.order].sort((a, b) => a - b), Array.from({ length: 114 }, (_, i) => i + 1));
  Q.surahs.forEach(x => {
    const I = all[x.id], at = I.parts.map(p => p[0]);
    if (![I.idea, I.link, I.name, I.look, Q.goals[x.id - 1], ...I.parts.map(p => p[1])].every(text)) problems.push(`${x.id}: empty`);
    if (at[0] !== 1 || at.some((v, i) => v > x.n || (i && v <= at[i - 1]))) problems.push(`${x.id}: passages ${at}`);
    if ((I.link + I.name + I.look).match(/verses? (\d+)/g)?.some(v => +v.match(/\d+/)[0] > x.n)) problems.push(`${x.id}: names a verse it doesn’t have`);
    if (/undefined/.test(when(x.id, x.place))) problems.push(`${x.id}: when`);
  });
  none(problems);
  const listed = [...Object.keys(MOST).map(Number), ...DIFFER, ...MIXED]; assert.equal(new Set(listed).size, listed.length);
});

test('the Qur’an’s commonest words are spelled as published, and their examples use them', () => {
  const files = Array.from({ length: 114 }, (_, i) => `js/quran/s${String(i + 1).padStart(3, '0')}.js`), { AL_QURAN: Q } = load('js/quran/index.js', 'js/quran/words.js', ...files);
  const { total, list } = Q.words, bad = [];
  assert.equal(list.length, 500); assert.equal(new Set(list.map(r => r[0])).size, 500);
  assert.equal(total, Object.values(Q.text).reduce((n, T) => n + T.wen.reduce((m, v) => m + v.length, 0), 0));
  list.forEach(([ar, tr, en, n, s, a, i], at) => {
    const T = Q.text[s], ws = T && T.ar[a - 1].split(' ').filter(w => /[ء-يٱ]/.test(w)), pair = T && T.pairs[a];
    if (pair !== undefined && i >= pair) return bad.push(`${ar}: pick an example without a word in two parts`);
    if (!ws || ws[i].replace(/[ۖ-ۜ]+$/, '') !== ar) bad.push(`${ar} is not word ${i + 1} of ${s}:${a}`);
    if (!tr || !en || /[()[\]]/.test(en) || (at && n > list[at - 1][3])) bad.push(ar);
  });
  assert.deepEqual(bad, []);
});

test('words of each surah: every one is where the list says, with its meaning, and the counts agree', () => {
  const { AL_QURAN: Q } = load('js/quran/index.js', 'js/quran/surah-words.js', ...Array.from({ length: 114 }, (_, i) => `js/quran/s${String(i + 1).padStart(3, '0')}.js`));
  const { surahs, prophets } = Q.surahWords, problems = [], named = {};
  const wordsOf = (s, a) => { const out = [], pair = Q.text[s].pairs[a]; let joined = false; Q.text[s].ar[a - 1].split(' ').filter(t => /[ء-يٱ]/.test(t)).forEach(t => { if (!joined && out.length - 1 === pair) { out[pair] += ' ' + t; joined = true; } else out.push(t); }); return out; };
  Q.surahs.forEach(({ id: s, n }) => {
    const d = surahs[s], list = [...d.main, ...d.only]; let count = 0; for (let a = 1; a <= n; a++) count += wordsOf(s, a).length;
    if (count !== d.words) problems.push(`${s}: ${d.words} words, not ${count}`);
    if (!d.main.length || d.only.length > d.alone || d.alone > d.roots) problems.push(`${s}: counts`);
    if (repeats(list.map(r => r[0])).length || repeats(list.map(r => r[1])).length) problems.push(`${s}: a root or word twice`);
    list.forEach(([root, ar, tr, en, here, all, a, i]) => { const w = a <= n && wordsOf(s, a)[i]; if (!root || !tr || !en || /[()[\]]/.test(en) || !w || w.replace(/[ۖ-ۜ]+$/, '') !== ar || here > all) problems.push(`${s}:${a} ${ar}`); });
    none(d.only.filter(r => r[4] !== r[5]).map(r => r[1]), `${s}: words said to be only here`);
    d.names.forEach(([i, k, a]) => { named[i] = (named[i] || 0) + k; if (!prophets[i] || a > n) problems.push(`${s}: prophet ${i}`); });
  });
  none(problems);
  /* How often the Qur'an names each of the 25 prophets, counting Aḥmad (61:6) with Muḥammad. */
  assert.deepEqual([...prophets.map((_, i) => named[i])], [25, 2, 43, 7, 9, 69, 27, 12, 17, 16, 27, 4, 11, 136, 20, 2, 16, 17, 2, 2, 4, 7, 5, 25, 5]);
});

test('the commonest words keep the spelling of the list they come from', () => {
  const top = Object.entries(D.TOP);
  assert.ok(top.length > 450, `only ${top.length} words`);
  none(top.filter(([r, x]) => E.norm(x.ar) !== E.norm(AL_FREQ[r - 1][0])).map(([r, x]) => `${r} ${x.ar}`), 'words that differ from the list');
  none(top.filter(([r, x]) => !text(x.en) || AL_FREQ[r - 1][1] !== x.en).map(([r]) => r), 'meanings missing from the Top 10,000 page');
});

test('every gap is in both languages of its passage, with different choices', () => {
  const once = (line, x) => line.split(new RegExp(`(?<![\\p{L}\\p{M}’])${x}(?![\\p{L}\\p{M}’])`, 'u')).length === 2;
  none(repeats(D.GAPS.map(p => p.id)), 'repeated passage ids');
  for (const p of D.GAPS) {
    assert.ok(unitIds.has(p.req) && text(p.t) && text(p.ar) && p.lines.length, `${p.id} is incomplete`);
    none(p.lines.filter(l => l.length !== 3 || !ARABIC.test(l[1]) || LATIN.test(l[1]) || !LATIN.test(l[2])).map(l => l[1]), `${p.id}: broken lines`);
    none(p.lines.filter(l => l[0] && !D.GAP_NAMES[l[0]]).map(l => l[0]), `${p.id}: speakers with no English name`);
    none(p.gaps.filter(([l, ar, en]) => !once(p.lines[l][1], ar) || !once(p.lines[l][2], en)).map(g => g[1]), `${p.id}: gaps not found once in their line`);
    none(p.gaps.filter(([, ar, en, ars, ens, why]) => [[ar, ars], [en, ens]].some(([x, more]) => { const all = [x, ...more.split('|')]; return all.length < 3 || !all.every(text) || repeats(all).length; }) || !text(why)).map(g => g[1]), `${p.id}: broken choices`);
  }
});

/* MP3 sound starts with eleven set bits. */
const isMp3 = b64 => { const b = Buffer.from(b64, 'base64'); return b.length > 1000 && b[0] === 0xff && (b[1] & 0xe0) === 0xe0; };

test('each recited surah has a recording for every verse', () => {
  const recited = [1, ...Array.from({ length: 16 }, (_, i) => 99 + i)];
  const { AL_QURAN: Q } = load('js/quran/index.js', ...recited.map(s => `js/quran/r${String(s).padStart(3, '0')}.js`));
  assert.deepEqual(Object.keys(Q.voice).map(Number), recited);
  none(recited.filter(s => Q.voice[s].length !== Q.surahs[s - 1].n || !Q.voice[s].every(isMp3)), 'surahs with a missing or broken recording');
});

test('every real recording says something in the app, and names who said it', () => {
  const { AL_VOICES: V } = load('js/voices.js');
  assert.ok(V.clips.length > 100, `only ${V.clips.length} recordings`);
  none(V.clips.map((c, i) => [i, c]).filter(([i, [who, mp3]]) => !isMp3(mp3) || !V.people[who] || !Object.values(V.say).includes(i)).map(([i]) => i), 'broken or unused recordings');
  none(V.people.filter(p => ![p.name, p.about, p.licence].every(text) || !/^https:/.test(p.licenceUrl)).map(p => p.name), 'people without a licence');
  const course = fs.readFileSync(path.join(load.ROOT, 'js/data.js'), 'utf8') + fs.readFileSync(path.join(load.ROOT, 'js/practice-data.js'), 'utf8');
  none(Object.keys(V.say).filter(w => !course.includes(w)), 'recordings of words the app does not have');
});

test('inside recitation: every word has a time, in order', () => {
  const recited = [1, ...Array.from({ length: 16 }, (_, i) => 99 + i)], files = recited.map(s => `js/quran/s${String(s).padStart(3, '0')}.js`);
  const { AL_QURAN: Q } = load('js/quran/index.js', 'js/quran/t-inside.js', ...files);
  none(recited.flatMap(s => Q.text[s].wen.map((w, v) => [s, v, w.length, Q.insideTimes[s][v]])).filter(([, , n, l]) => new Set(l.map(x => x[0])).size !== n || l.some((x, i) => i && x[1] < l[i - 1][1])).map(x => x.slice(0, 2).join(':')), 'verses with a missing word time');
});

test('other meanings: every example is a real place in the Qur’an that the reader finds by its spelling', () => {
  const surahs = Array.from({ length: 114 }, (_, i) => `js/quran/s${String(i + 1).padStart(3, '0')}.js`), { AL_QURAN: Q } = load('js/quran/index.js', 'js/quran/senses.js', ...surahs);
  const src = fs.readFileSync(path.join(load.ROOT, 'js/senses.js'), 'utf8'), key = new Function(`return ${src.slice(src.indexOf('w => {', src.indexOf('X.key =')), src.indexOf('};', src.indexOf('X.key =')) + 1)}`)();
  const wordsOf = (s, a) => { const out = [], pair = Q.text[s].pairs[a]; let joined = false; Q.text[s].ar[a - 1].split(' ').filter(t => /[ء-يٱ]/.test(t)).forEach(t => { if (!joined && out.length - 1 === pair) { out[pair] += ' ' + t; joined = true; } else out.push(t); }); return out; };
  const bad = []; Object.entries(Q.senses).forEach(([k, [n, ...list]]) => list.forEach(([en, c, s, a, i]) => { if (key(wordsOf(s, a)[i] || '') !== k || !en || c > n) bad.push(`${k} ${s}:${a}`); }));
  assert.ok(Object.keys(Q.senses).length > 2000); none(bad, 'meanings the reader would not find');
});

test('several meanings: each word has two or more, each with a sentence that marks it once', () => {
  none(D.MANY.filter(([ar, tr, l]) => !text(ar) || !text(tr) || l.length < 2 || repeats(l.map(x => x[0])).length).map(x => x[0]), 'words with too few meanings');
  none(D.MANY.flatMap(x => x[2]).filter(x => x.length !== 4 || !x.every(text) || x[1].split(' ').filter(w => w[0] === '*').length !== 1).map(x => x[1]), 'broken sentences');
});

test('case endings: each sentence has one word to ask about, one cause, and three different endings', () => {
  const bad = [];
  D.ENDINGS.forEach(g => g.s.forEach(([ar, tr, en]) => {
    const ws = ar.split(' '), at = ws.filter(w => w[0] === '*'), by = ws.filter(w => w[0] === '^'), word = (at[0] || '').slice(1).replace(/[؟.،]/g, ''), forms = D.endingsOf(word, g.verb);
    if (at.length !== 1 || by.length !== 1 || !tr || !en || new Set(forms).size !== 3 || !forms.includes(word)) bad.push(`${ar} → ${forms}`);
  }));
  assert.deepEqual(bad, []);
});

test('reciters: every verse and word has a time, in order, inside its file', () => {
  const vm = require('node:vm'), read = f => fs.readFileSync(path.join(__dirname, '..', 'js/quran', f), 'utf8'), w = {}; const ctx = vm.createContext({ window: w }); const run = f => vm.runInContext(read(f), ctx);
  run('index.js'); run('reciters.js'); const Q = w.AL_QURAN; for (let s = 1; s <= 114; s++) run(`s${String(s).padStart(3, '0')}.js`);
  assert.ok(Q.reciters.length >= 6);
  for (const r of Q.reciters) {
    run(`t-${r.id}.js`); assert.equal(r.bytes.length, 114); assert.equal(Q.times[r.id].length, 114); let heard = 0, all = 0;
    Q.times[r.id].forEach((x, i) => {
      if (!x) return assert.equal(r.bytes[i], 0); const [starts, ends] = x; assert.ok(r.bytes[i] > 0);
      const n = Q.text[i + 1].wen.map(v => v.length), total = n.reduce((a, b) => a + b, 0), got = new Set(); let g = -1, t = 0;
      for (const x of starts) { if (x < 0) { g = -x - 2; continue; } g++; t += x; got.add(g); assert.ok(g < total, `${r.id} ${i + 1}: word ${g} of ${total}`); }
      assert.equal(ends.length, n.length); assert.ok(t / 100 <= r.secs[i] + 1, `${r.id} ${i + 1} runs past its file`);
      const end = ends.reduce((a, b) => a + b, 0) / 100; assert.ok(end <= r.secs[i] + 1.5 && end > r.secs[i] * 0.8, `${r.id} ${i + 1}: ends at ${end} of ${r.secs[i]}`); let k = 0; n.forEach((c, v) => { assert.ok(Array.from({ length: c }, (_, j) => k + j).some(j => got.has(j)), `${r.id} ${i + 1}:${v + 1} has no word`); k += c; });
      heard += got.size; all += total;
    });
    assert.ok(heard / all > 0.995, `${r.id}: ${heard} of ${all} words`);
  }
});

test('every Qur’an topic has a name, a group and real verses', () => {
  const { AL_QURAN: Q } = load('js/quran/index.js', 'js/quran/topics.js'), { list, groups, first, version } = Q.topics, problems = [];
  assert.match(version, /^\d{4}-\d\d-\d\d$/); assert.equal(new Set(list.map(x => x.id)).size, list.length); assert.equal(new Set(list.map(x => x.en)).size, list.length);
  first.forEach(id => { if (!list.some(x => x.id === id)) problems.push(`first ${id}`); });
  groups.forEach(g => { if (!list.some(x => x.g === g)) problems.push(`${g} is empty`); });
  list.forEach(x => {
    if (!x.en || !/[ء-ي]/.test(x.ar) || !groups.includes(x.g)) problems.push(x.en || x.id);
    let last = 0;
    x.v.split(',').forEach(r => { const m = r.match(/^(\d+):(\d+)(?:-(\d+))?$/); if (!m) return problems.push(`${x.en} ${r}`); const [s, a, b] = [+m[1], +m[2], +(m[3] || m[2])], n = (Q.surahs[s - 1] || {}).n; if (a < 1 || b < a || !(b <= n) || s * 1000 + a <= last) problems.push(`${x.en} ${r}`); last = s * 1000 + b; });
  });
  assert.deepEqual(problems, []);
});

test('the short texts open in course order, and every word of theirs can be looked up and reviewed', () => {
  const { AL: { D, E, reads } } = load('js/data.js', 'js/reads-data.js', 'js/freq.js', 'js/store.js', 'js/engine.js', 'js/practice-data.js', 'js/reads.js');
  D.UNITS.forEach(u => E.buildUnit(u, {})); E.knowsNews = () => false; /* js/app.js has the real one */
  const short = D.STORIES.filter(s => s.set === 'short');
  assert.equal(short.length, 39);
  none(repeats(D.STORIES.map(s => s.id)), 'story ids used twice');
  none(short.filter(s => s.lines.length !== 5 || s.lines.some(l => l.length !== 4 || !l.slice(1).every(text)) || s.qs.length !== 2 || s.qs.some(q => q[1].length !== 3 || new Set(q[1]).size !== 3)).map(s => s.id), 'incomplete texts');
  const lost = short.flatMap(s => E.pieces(s).flat().filter(p => p.src !== 'name' && ARABIC.test(p.text) && !reads.wordId(p, s)).map(p => `${s.id}: ${p.text}`));
  none(lost, 'words that could not go into review');
  /* A word looked up joins the schedule once, and is then counted as known. */
  const pet = short.find(s => s.id === 'r-cats'), ids = [...new Set(E.pieces(pet).flat().map(p => reads.wordId(p, pet)).filter(Boolean))], before = reads.pct(pet);
  assert.ok(ids.some(id => id.startsWith('story:')) && ids.filter(id => id.startsWith('story:')).every(id => text(E.item(id).en) && E.item(id).rivals().length >= 3));
  assert.equal(reads.keep(ids), Math.min(8, ids.length));
  assert.ok(reads.pct(pet) > before);
});

test('the mystery: every word is explained, and every answer is there', () => {
  const { AL: { D: { MYSTERY: M, LABELS } } } = load('js/data.js', 'js/verbs-data.js', 'js/mystery-index.js', 'js/mystery-data.js', 'js/cases-data.js');
  /* The mapmaker's chapters are numbered 1 to 12; each shorter case's parts are counted on their own, from 1000 up, so “not later than” works in both. */
  const parts = M.cases.flatMap((k, i) => k.parts.map((c, j) => ({ ...c, n: 1000 + i * 10 + j, id: c.n }))), whole = [...M.chapters, ...parts], sameCase = (a, b) => a < 1000 ? b < 1000 : Math.floor(a / 10) === Math.floor(b / 10);
  const problems = [], papers = [...whole.flatMap(c => c.papers.map(p => [c.n, p])), ...M.extras.map(p => [p.after, p])];
  assert.deepEqual([1, 2, 3, 4, 5, 6].map(s => M.cases.filter(k => k.stage === s).length), [2, 3, 3, 3, 3, 3]); none(repeats(M.cases.map(k => k.id)), 'repeated case ids');
  parts.forEach((c, i) => { const last = i % 2; if (c.id.split('.')[1] !== String(last + 1) || !text(c.log) || (!last && (!text(c.next) || !text(c.hunch.truth) || new Set(c.hunch.q).size !== 4))) problems.push(`${c.id}: its ending`); });
  assert.deepEqual([...M.chapters.map(c => c.n)], [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]); assert.equal(M.extras.length, 10);
  none(repeats(papers.map(([, p]) => p.id)), 'repeated paper ids');
  for (const [k, w] of Object.entries(M.words)) if (!ARABIC.test(w[0]) || !text(w[1]) || !text(w[2]) || LATIN.test(w[0])) problems.push(`word ${k}`);
  const line = {};
  for (const [n, p] of papers) p.lines.forEach((l, i) => {
    const id = `${p.id}.${i + 1}`; line[id] = n;
    if (!ARABIC.test(l.ar) || LATIN.test(l.ar) || !text(l.tr) || !text(l.en)) problems.push(`${id}: incomplete`);
    if (l.i && !M.pics[l.i]) problems.push(`${id}: no picture ${l.i}`);
    for (const w of l.w.filter(w => w[0] !== '←')) { if (!M.words[w[1]] || !text(w[2]) || !text(w[3])) problems.push(`${id}: ${w[0]}`); }
  });
  const three = (q, where) => { if (q.length < 4 || new Set(q.slice(1, 4)).size !== 3 || !q.slice(1, 4).every(text)) problems.push(`${where}: choices of ${q[0]}`); };
  const found = [];
  for (const c of whole) {
    const at = `chapter ${c.id || c.n}`, here = new Set(c.papers.flatMap(p => p.lines.flatMap(l => l.w.map(w => w[1]))));
    for (const [id, clue] of c.find) { found.push(c.id ? c.id.split('.')[0] + ' ' + id : id); if (!here.has(id) || !text(clue)) problems.push(`${at}: ${id}`); }
    const near = [...c.find.map(f => M.words[f[0]][1]), ...c.decoys]; if (new Set(near).size !== near.length) problems.push(`${at}: two choices mean the same`);
    c.spot.forEach(s => { three(s.q, at); s.drills.forEach(d => three(d, at)); s.ex.forEach(x => { if (!(line[x] <= c.n) || !sameCase(c.n, line[x])) problems.push(`${at}: example ${x}`); }); });
    c.prove.forEach(q => { three(q, at); if (c.id ? !(line[q[4]] <= c.n && sameCase(c.n, line[q[4]])) : line[q[4]] !== c.n) problems.push(`${at}: proof ${q[4]}`); });
    c.puzzle && !text(c.puzzle.then) && problems.push(`${at}: puzzle`);
    c.reply.forEach(r => { if (!text(r.ar) || !text(r.then) || r.extra.some(x => r.ar.split(' ').includes(x))) problems.push(`${at}: reply ${r.ar}`); });
    const strips = c.puzzle ? c.puzzle.order || c.puzzle.sort.flatMap(g => g[1]) : [];
    strips.forEach(x => { if (typeof x === 'string' ? !(line[x] <= c.n) : !ARABIC.test(x.ar) || !text(x.en)) problems.push(`${at}: strip ${JSON.stringify(x)}`); });
  }
  M.extras.forEach(p => { if (p.q) three(p.q, p.id); });
  none(repeats(found), 'words worked out twice');
  LABELS.forEach(s => { none(repeats(s.words.map(w => w[1])), `${s.t}: two labels mean the same`); s.words.forEach(w => { if (w.length !== 3 || !ARABIC.test(w[0]) || !w.every(text)) problems.push(`label ${w[0]}`); }); });
  none(problems, 'the mystery');
});

test('every verb has its past, present and commands, and no two mean the same', () => {
  const { AL: { D } } = load('js/data.js', 'js/verbs-data.js');
  assert.equal(D.CONJS.length, 56);
  none(repeats(D.CONJS.map(c => c.en)), 'verbs with the same meaning'); none(repeats(D.CONJS.map(c => c.verb)), 'verbs listed twice');
  none(D.CONJS.filter(c => c.rows.length !== 8 || c.rows.some(r => !r.slice(0, 6).every(text) || !ARABIC.test(r[2]) || !ARABIC.test(r[4]) || LATIN.test(r[2] + r[4]))).map(c => c.en), 'incomplete tables');
  none(D.CONJS.filter(c => c.rows[3][2] !== c.verb).map(c => c.en), 'verbs whose “he” form is not the verb');
  none(D.CONJS.filter(c => c.cmd && c.cmd.length && (c.cmd.length !== 3 || !c.cmd.flat().every(text))).map(c => c.en), 'broken commands');
  none(D.CONJS.filter(c => c.more && (!text(c.group) || c.rows.some(r => r[6]))).map(c => c.en), 'extra verbs with no group, or with Egyptian that nobody wrote');
});

test('every review row has one place in the stages, and stories stay whole', () => {
  const vm = require('node:vm'), fs = require('node:fs'), path = require('node:path');
  const window = { AL: { E: { esc: x => x } }, addEventListener() { } }, box = vm.createContext({ window, document: { addEventListener() { } }, location: { hash: '' } });
  for (const f of ['js/review.js', 'js/teacher.js']) vm.runInContext(fs.readFileSync(path.join(__dirname, '..', f), 'utf8'), box);
  const X = window.AL.teacher, spaces = X.build(window.AL_REVIEW), all = window.AL_REVIEW.tabs.flatMap(t => t.rows.map(r => r[0]));
  const placed = spaces.flatMap(s => s.stages.flatMap(x => x.sets.flatMap(y => y.rows.map(r => r[0]))));
  assert.equal(placed.length, all.length); assert.deepEqual([...placed].sort(), [...all].sort());
  const at = {}; spaces.forEach(s => s.stages.forEach((x, i) => x.sets.forEach(y => y.rows.forEach(r => { const m = /^((?:Story|Short text|New text): .+?), line/.exec(r[5]); if (m) (at[s.id + m[1]] = at[s.id + m[1]] || new Set()).add(i + y.name); }))));
  assert.deepEqual(Object.entries(at).filter(([, x]) => x.size > 1).map(([k]) => k), [], 'texts split between sets');
  const odd = spaces.flatMap(s => s.rows).map(X.task).filter(q => q && (!/[ء-ي]/.test(q.ar) || /\n|✗|^(Note|Root|Used)/.test(q.ar + q.en) || !X.right(q.en, q.en)));
  assert.equal(odd.map(q => q.ref).join(' '), '', 'rows that can’t be asked as a translation');
});

test('the questions for 60-second answers each have a unit, Arabic, a meaning and three ideas', () => {
  const window = load('js/data.js', 'js/minute-data.js'), { MINUTE, UNITS } = window.AL.D, ids = new Set();
  for (const [id, u, ar, tr, en, ideas] of MINUTE) {
    assert.ok(!ids.has(id), `${id} is there twice`); ids.add(id);
    assert.ok(UNITS.some(x => x.id === u), `${id} needs a unit that doesn't exist: ${u}`);
    assert.match(ar, /[\u064B-\u0652]/, id); assert.ok(tr && en && ideas.length === 3, id);
  }
});

test('timed texts, real-world reading and the three-way sentences are complete', () => {
  const { AL: { D } } = load('js/data.js', 'js/timed-data.js', 'js/realread-data.js', 'js/ideas-data.js');
  const units = new Set(D.UNITS.map(u => u.id)), problems = [], bad = (where, ...xs) => { if (!xs.every(text)) problems.push(`${where}: something is empty`); };
  none(repeats([...D.TIMED, ...D.REAL, ...D.IDEAS].map(x => x.id)), 'ids used twice');
  for (const x of D.TIMED) {
    if (!units.has(x.req)) problems.push(`${x.id}: unit`);
    const gaps = Object.keys(x.gaps); if (gaps.length < 7) problems.push(`${x.id}: too few details to ask five that differ`);
    x.lines.forEach((l, i) => { const names = l.map(s => (s.match(/\{\w+\}/g) || []).join()); if (new Set(names).size !== 1) problems.push(`${x.id} line ${i}: gaps differ: ${names}`); bad(x.id, ...l); if (LATIN.test(l[0].replace(/\{\w+\}/g, ''))) problems.push(`${x.id} line ${i}: Latin letters`); });
    gaps.forEach(g => { const n = x.lines.filter(l => l[0].includes(`{${g}}`)).length, v = x.gaps[g].v; if (n !== 1 || v.length !== 3) problems.push(`${x.id} ${g}: in ${n} lines, ${v.length} choices`); if (new Set(v.map(o => o.say)).size !== 3 || new Set(v.map(o => o.ar)).size !== 3) problems.push(`${x.id} ${g}: two choices the same`); v.forEach(o => { bad(x.id + ' ' + g, o.ar, o.tr, o.en, o.say); if (!ARABIC.test(o.ar) || LATIN.test(o.ar)) problems.push(`${x.id} ${g}: ${o.ar}`); }); });
  }
  for (const p of D.REAL) {
    if (!units.has(p.req)) problems.push(`${p.id}: unit`);
    p.lines.forEach((l, i) => { if (![4, 7].includes(l.length) || LATIN.test(l[1] + (l[4] || ''))) problems.push(`${p.id} line ${i}`); bad(p.id, ...l); });
    p.qs.forEach(([q, a]) => { bad(p.id, q); if (Array.isArray(a) ? new Set(a).size !== 3 : !p.lines[a] || p.lines[a][0] === 'h') problems.push(`${p.id}: ${q}`); });
  }
  for (const x of D.IDEAS) { const n = x.parts.length; for (const k of ['fusha', 'egy', 'lev']) { const s = x.say[k]; if (new Set(s.map(p => p.n)).size !== s.length || s.some(p => !(p.n >= 1 && p.n <= n) || !ARABIC.test(p.ar) || LATIN.test(p.ar) || !text(p.tr))) problems.push(`${x.id} ${k}`); } }
  none(problems, 'reading and sentences');
});
