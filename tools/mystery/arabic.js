/* The Arabic part of the mystery's build: letters and their marks, Latin letters, verb tables, and working out what a printed word is made of.
   Carried over from Athar's Swift code (AtharKit), so both apps read a line the same way. Used by build.js only; nothing here is loaded by the app. */
const F = '\u064e', U = '\u064f', K = '\u0650', SUK = '\u0652', SH = '\u0651', DAG = '\u0670', TF = '\u064b', TU = '\u064c', TK = '\u064d';
const VOWELS = [F, U, K, TF, TU, TK, DAG], MARKS = [...VOWELS, SUK, SH], SUN = 'تثدذرزسشصضطظلن';
const isLetter = c => /[\u0621-\u063a\u0641-\u064a]/.test(c);

/* One letter and its marks. */
const unit = (b, m = []) => ({ b, m: new Set(m) });
const units = s => { const out = []; for (const c of s) if (MARKS.includes(c)) { if (out.length) out[out.length - 1].m.add(c); } else if (isLetter(c)) out.push(unit(c)); return out; };
const uText = u => u.b + (u.m.has(SH) ? SH : '') + [...u.m].filter(x => x !== SH).sort().join('');
const text = a => a.map(uText).join('');
const tidy = s => text(units(s));
const vowelled = u => VOWELS.some(v => u.m.has(v));
const same = (a, b) => a.size === b.size && [...a].every(x => b.has(x));
const without = (m, x) => new Set([...m].filter(y => y !== x));
const plain = c => 'أإآ'.includes(c) ? 'ا' : c === 'ى' ? 'ي' : c;
const skeleton = a => a.map(u => plain(u.b)).join('');

/* ---------- Latin letters ---------- */
const LATIN = { ب: 'b', ت: 't', ث: 'th', ج: 'j', ح: 'ḥ', خ: 'kh', د: 'd', ذ: 'dh', ر: 'r', ز: 'z', س: 's', ش: 'sh', ص: 'ṣ', ض: 'ḍ', ط: 'ṭ', ظ: 'ẓ', ع: 'ʿ', غ: 'gh', ف: 'f', ق: 'q', ك: 'k', ل: 'l', م: 'm', ن: 'n', ه: 'h', و: 'w', ي: 'y', ء: 'ʾ', ؤ: 'ʾ', ئ: 'ʾ', أ: 'ʾ', إ: 'ʾ' };
const vowel = m => m.has(DAG) ? 'ā' : m.has(F) ? 'a' : m.has(U) ? 'u' : m.has(K) ? 'i' : m.has(TF) ? 'an' : m.has(TU) ? 'un' : m.has(TK) ? 'in' : '';
const letter = (x, article) => x.b === 'آ' ? 'ā' : (l => (x.m.has(SH) && !article ? l + l : l) + vowel(x.m))(article && 'أإ'.includes(x.b) ? '' : LATIN[x.b] || '');
/* prefixes is how many one-letter words are joined to the front; afterVowel says the word before ended in a vowel, which swallows a joining alif. */
const latin = (word, prefixes = 0, afterVowel = false) => {
  const u = units(word); let out = '', i = 0;
  const sun = x => SUN.includes(x.b) && x.m.has(SH) ? LATIN[x.b] : 'l';
  while (i < u.length) {
    const x = u[i], short = vowel(x.m), start = i === 0 || i === prefixes;
    if (start && i > 0 && prefixes > 0) out += '-';
    if (start && x.b === 'ا' && !x.m.size && i + 2 < u.length && u[i + 1].b === 'ل' && !u[i + 1].m.has(SH) && (!vowelled(u[i + 1]) || (u[i + 1].m.size === 1 && u[i + 1].m.has(K) && u[i + 2].b === 'ا' && !u[i + 2].m.size))) {
      out += i > 0 || afterVowel ? '' : 'a';
      if (u[i + 2].b === 'ا') { out += 'l-i'; i += 3; continue; }
      out += sun(u[i + 2]) + '-' + letter(u[i + 2], true); i += 3; continue;
    }
    if (i === 1 && prefixes === 1 && u[0].b === 'ل' && x.b === 'ل' && !vowelled(x) && !x.m.has(SH) && i + 1 < u.length) { out += sun(u[2]) + '-' + letter(u[2], true); i += 2; continue; }
    if (x.b === 'ا') { if (start) { if (!(i > 0 || afterVowel)) out += short || ((u[i + 1] || {}).b === 'ل' ? 'a' : 'i'); } else if (out.endsWith('a')) out = out.slice(0, -1) + 'ā'; }
    else if (x.b === 'ى') { if (!(out.endsWith('an') && u[i - 1].m.has(TF)) && out.endsWith('a')) out = out.slice(0, -1) + 'ā'; }
    else if (x.b === 'آ') out += (start ? '' : 'ʾ') + 'ā';
    else if (start && 'أإ'.includes(x.b)) out += short || (x.b === 'إ' ? 'i' : 'a');
    else if (x.b === 'ة') { if (short) out += 't' + short; }
    else if (x.b === 'و' && !x.m.size && out.endsWith('u')) out = out.slice(0, -1) + 'ū';
    else if (x.b === 'ي' && !x.m.size && out.endsWith('i')) out = out.slice(0, -1) + 'ī';
    else out += letter(x, false);
    i++;
  }
  return out.replace(/al-lāh/g, 'allāh').replace(/l-lāh/g, 'llāh');
};

/* ---------- verbs: every form from three, “he did”, “I did” and “he does” ---------- */
const PEOPLE = ['i', 'we', 'youM', 'youF', 'youAll', 'he', 'she', 'they'];
const WHO = { i: 'I', we: 'we', youM: 'you (to a man)', youF: 'you (to a woman)', youAll: 'you all', he: 'he', she: 'she', they: 'they' };
const swapFinal = (a, v) => { const l = a[a.length - 1]; return text(a.slice(0, -1)) + l.b + (l.m.has(SH) ? SH : '') + v; };
/* Inside a word a hamza sits on the letter that suits the vowels around it: yaqraʾu, but yaqraʾūna on a wāw. */
const seat = s => {
  const u = units(s); let i = -1; u.forEach((x, n) => { if ('أء'.includes(x.b)) i = n; });
  if (i < 1 || !(i < u.length - 1 || u[i].m.has(K) || u[i - 1].m.has(K))) return s;
  if (u[i].m.has(K) || u[i - 1].m.has(K) || u[i - 1].b === 'ي') u[i].b = 'ئ'; else if (u[i].m.has(U)) u[i].b = 'ؤ';
  return text(u);
};
const makeVerb = (past3, past1, present3, command, noCommand) => {
  const v = {}, three = units(past3), pres = units(present3), end = three[three.length - 1], stem = text(units(past1).slice(0, -1));
  const past = p => p === 'i' ? past1 : p === 'we' ? (units(stem).pop().b === 'ن' ? stem.slice(0, -1) + SH + F + 'ا' : stem + 'نَا') : p === 'youM' ? stem + 'تَ' : p === 'youF' ? stem + 'تِ' : p === 'youAll' ? stem + 'تُمْ' : p === 'he' ? past3
    : p === 'she' ? (end.b === 'ى' ? text(three.slice(0, -1)) : past3) + 'تْ' : end.b === 'ى' ? text(three.slice(0, -1)) + 'وْا' : swapFinal(end.b === 'ي' ? three.slice(0, -1) : three, U) + 'وا';
  const present = p => {
    let u = pres.map(x => unit(x.b, x.m));
    const lead = c => { if (c === 'أ' && u.length > 1 && u[1].b === 'أ' && u[1].m.size === 1 && u[1].m.has(SUK)) { u.shift(); u[0] = unit('آ'); } else u[0] = unit(c, u[0].m); };
    if (p === 'he') return present3;
    if (p === 'i') { lead('أ'); return text(u); }
    if (p === 'we') { lead('ن'); return text(u); }
    if (p === 'youM' || p === 'she') { lead('ت'); return text(u); }
    if (p !== 'they') lead('ت');
    const fem = p === 'youF', last = u[u.length - 1], weak = !last.m.size;
    if (weak && last.b === 'ى') return text(u.slice(0, -1)) + (fem ? 'يْنَ' : 'وْنَ');
    return swapFinal(weak ? u.slice(0, -1) : u, fem ? K : U) + (fem ? 'ينَ' : 'ونَ');
  };
  /* The present cut short, as it is after lam and lā: only where the ending drops an n. */
  v.shortened = p => ['youF', 'youAll', 'they'].includes(p) ? text(units(v.form('present', p)).slice(0, -1)) + (p === 'youF' ? '' : 'ا') : null;
  const order = p => {
    if (noCommand || !['youM', 'youF', 'youAll'].includes(p)) return null;
    if (p === 'youM') { if (command) return command; if (three.length === 3 && three[1].b === 'ا') return text(units(past1).slice(0, -1)); }
    if (command && command.startsWith('خُ')) return p === 'youF' ? 'خُذِي' : 'خُذُوا';
    let body;
    if (p === 'youM') { body = pres.slice(1).map(x => unit(x.b, x.m)); const l = body[body.length - 1]; if (!l.m.size) body.pop(); else body[body.length - 1] = unit(l.b, l.m.has(SH) ? [SH, F] : [SUK]); }
    else body = units(v.shortened(p)).slice(1);
    if (pres[0].m.has(U) && three[0].b === 'أ') return 'أَ' + text(body);
    if (body[0].m.size === 1 && body[0].m.has(SUK)) return (pres[2] && pres[2].m.has(U) ? 'اُ' : 'اِ') + text(body);
    return text(body);
  };
  v.form = (t, p) => {
    const x = t === 'past' ? past(p) : t === 'present' ? present(p) : t === 'future' ? 'سَ' + present(p) : order(p); if (!x) return null;
    return tidy('أء'.includes(end.b) && ['youF', 'youAll', 'they'].includes(p) && !(t === 'past' && p !== 'they') ? seat(x) : x);
  };
  /* “It was done”: only for plain three-letter verbs, which are the ones the papers use. */
  v.passive = three.length !== 3 || three.some(x => x.m.has(SH)) || 'اىي'.includes(three[1].b) || 'اىي'.includes(three[2].b) ? null
    : text([unit(three[0].b, [U]), unit(three[1].b === 'أ' ? 'ئ' : three[1].b, [K]), three[2].b === 'أ' ? unit('ئ', three[2].m) : three[2]]);
  return v;
};

/* ---------- the word list, and what a printed word is made of ---------- */
const COMMANDS = { akhadha: 'خُذْ', adafa: 'أَضِفْ', aada: 'أَعِدْ', arada: 'أَرِدْ' };
const FRONTS = [['و', 'and'], ['ف', 'so, then'], ['ب', 'with, in, by'], ['ل', 'for, to'], ['ك', 'like'], ['س', 'will']];
const BACKS = [['ني', 'me'], ['ها', 'her, its'], ['هم', 'them, their'], ['كم', 'you all, your'], ['نا', 'us, our'], ['ي', 'my'], ['ه', 'him, his, its'], ['ك', 'you, your'], ['ة', 'feminine'], ['ات', 'plural'], ['ون', 'plural'], ['ين', 'plural'], ['ان', 'two'], ['ا', '']];
const lexicon = src => {
  const entries = [], byId = {}, index = {}, cache = {};
  const add = (e, grammar, s) => { const u = units(s); (index[skeleton(u)] = index[skeleton(u)] || []).push({ entry: e.id, text: s, u, grammar }); };
  for (const line of src.split('\n').filter(l => l.includes('|'))) {
    const f = line.split('|').map(x => x.trim()), isVerb = f[3] === 'v', forms = isVerb ? f[1].split(' ') : [];
    const e = { id: f[0], head: isVerb ? forms[0] : f[1], gloss: f[2], kind: f[3], root: f[4], others: f[5].split(' ').filter(Boolean), note: f[6] };
    entries.push(e); byId[e.id] = e; add(e, isVerb ? 'he · past' : '', e.head);
    if (!isVerb) { e.others.forEach(o => add(e, '', o)); continue; }
    const v = e.verb = makeVerb(...forms, COMMANDS[e.id], ['raa', 'zala'].includes(e.id)); e.forms = forms;
    for (const t of ['past', 'present', 'command']) for (const p of PEOPLE) { const x = v.form(t, p); if (x) add(e, `${t === 'present' && p === 'youM' ? 'she, or you (to a man)' : WHO[p]} · ${t}`, x); }
    for (const p of PEOPLE) { const x = v.shortened(p); if (x) { add(e, `${WHO[p]} · present, cut short`, x); if (x.endsWith('وا')) add(e, `${WHO[p]} · present, cut short`, x.slice(0, -1)); } }
    if (v.passive) { add(e, 'it was … · past, no doer named', v.passive); add(e, 'she, it was … · past, no doer named', v.passive + 'تْ'); }
    e.others.forEach(o => add(e, '', o));
  }
  const work = u => {
    if (!u.length) return null; let best = null;
    const match = (stem, front, back, joined, extra) => { for (const f of index[skeleton(stem)] || []) {
      let cost = front.length * 2 + extra;
      stem.forEach((a, i) => { const b = f.u[i], first = i === 0, last = i === stem.length - 1; if (!b) return;
        if (a.b !== b.b) cost += first && 'اأإ'.includes(a.b) && b.b === 'ا' ? 1 : 6;
        const cut = m => last ? new Set([...m].filter(x => x === SH)) : without(m, SUK), x = cut(a.m), y = cut(b.m);
        if (!same(x, y)) cost += first ? (same(without(x, SH), y) || !y.size || !x.size ? 1 : 5) : 5; });
      if (!same(stem[stem.length - 1].m, f.u[f.u.length - 1].m)) cost += 1;
      if (!best || cost < best.cost) best = { entry: f.entry, front, back, grammar: f.grammar, form: f.text, prefixes: joined, cost };
    } };
    const middle = (at, pieces, article) => {
      const rest = u.slice(at), joined = pieces.length - (article ? 1 : 0); match(rest, pieces, [], joined, 0);
      for (const [s, m] of BACKS) if (rest.length > s.length + 1) {
        const cut = rest.length - s.length; if (rest.slice(cut).map(x => x.b).join('') !== s) continue;
        if (s === 'ا' && !(rest[cut - 1].m.has(TF) || rest[cut - 1].m.has(F))) continue;
        let stem = rest.slice(0, cut); const back = m ? [{ text: 'ـ' + text(rest.slice(cut)), meaning: m }] : [];
        match(stem, pieces, back, joined, m ? 2 : 0);
        if (stem[stem.length - 1].b === 'ت') { stem = [...stem.slice(0, -1), { b: 'ة', m: stem[stem.length - 1].m }]; match(stem, pieces, back, joined, 2); }
        if (s !== 'ة' && stem[stem.length - 1].b === 'ة' && stem.length > 1) match(stem.slice(0, -1), pieces, [{ text: 'ـة', meaning: 'feminine' }, ...back], joined, 4);
      }
    };
    const front = (at, pieces, depth) => {
      middle(at, pieces, false); const the = { text: 'الـ', meaning: 'the' };
      if (at + 2 < u.length && u[at].b === 'ا' && !u[at].m.size && u[at + 1].b === 'ل' && !vowelled(u[at + 1]) && !u[at + 1].m.has(SH)) middle(at + 2, [...pieces, the], true);
      if (at === 1 && u[0].b === 'ل' && u.length > 2 && u[1].b === 'ل' && !vowelled(u[1])) middle(2, [...pieces, the], true);
      const f = FRONTS.find(x => x[0] === u[at].b);
      if (depth >= 2 || at >= u.length - 1 || !f || !vowelled(u[at]) || u[at].m.has(SH) || u[at].m.has(TF)) return;
      front(at + 1, [...pieces, { text: uText(u[at]) + 'ـ', meaning: f[1] }], depth + 1);
    };
    front(0, [], 0); return best;
  };
  const read = t => t in cache ? cache[t] : (cache[t] = work(units(t)));
  return { entries, byId, read, sure: r => !!r && r.cost < 12 };
};

/* ---------- the small meaning under a word: “her age”, “the maps”, “I wrote”, “was lost” ---------- */
const PAST = { 'go out': ['went out', 'taken out'], go: ['went', 'gone'], write: ['wrote', 'written'], drink: ['drank', 'drunk'], draw: ['drew', 'drawn'], know: ['knew', 'known'], read: ['read', 'read'], say: ['said', 'said'], 'come down': ['came down', 'come down'], come: ['came', 'come'], 'come back': ['came back', 'come back'], break: ['broke', 'broken'], find: ['found', 'found'], take: ['took', 'taken'], make: ['made', 'made'], pay: ['paid', 'paid'], see: ['saw', 'seen'], hear: ['heard', 'heard'], buy: ['bought', 'bought'], sell: ['sold', 'sold'], steal: ['stole', 'stolen'], put: ['put', 'put'], forget: ['forgot', 'forgotten'], think: ['thought', 'thought'], lose: ['lost', 'lost'], teach: ['taught', 'taught'], hide: ['hid', 'hidden'], leave: ['left', 'left'], study: ['studied', 'studied'], stop: ['stopped', 'stopped'], chop: ['chopped', 'chopped'], lie: ['lied', 'lied'],
  eat: ['ate', 'eaten'], sleep: ['slept', 'slept'], grow: ['grew', 'grown'], cry: ['cried', 'cried'], sit: ['sat', 'sat'], win: ['won', 'won'], tell: ['told', 'told'], meet: ['met', 'met'], give: ['gave', 'given'], wake: ['woke', 'woken'], get: ['got', 'got'], do: ['did', 'done'], carry: ['carried', 'carried'], try: ['tried', 'tried'], build: ['built', 'built'], sing: ['sang', 'sung'], travel: ['travelled', 'travelled'], understand: ['understood', 'understood'] };
const pastOf = v => PAST[v] || (v.includes(' ') && [0, 1].map(i => [pastOf(v.split(' ')[0])[i], ...v.split(' ').slice(1)].join(' '))) || [v.replace(/e?$/, 'ed'), v.replace(/e?$/, 'ed')];
const third = v => { const [w, ...rest] = v.split(' '); return [['go', 'do'].includes(w) || /(s|sh|ch|x)$/.test(w) ? w + 'es' : /[^aeiou]y$/.test(w) ? w.slice(0, -1) + 'ies' : w + 's', ...rest].join(' '); };
const ODD = { man: 'men', child: 'children', person: 'people', thief: 'thieves', fish: 'fish', money: 'money', Mr: 'gentlemen', onions: 'onions', clock: 'hours', oranges: 'oranges', million: 'million', shelf: 'shelves', evidence: 'evidence' };
const plural = n => ODD[n] || (/[^aeiou]y$/.test(n) ? n.slice(0, -1) + 'ies' : /(s|sh|ch|x)$/.test(n) ? n + 'es' : n + 's');
const short = g => g.replace(/\([^)]*\)/g, '').split(/[,;]/).map(s => s.trim()).find(Boolean) || g.replace(/^[() ]+|[() ]+$/g, '');
const OWN = { الْيَوْم: 'today', لَيْلَة: 'night', جَارَة: 'neighbour', زَوْجَة: 'wife', أُسْبُوعَيْن: 'two weeks', بَصَلَة: 'onion', مُدِيرَة: 'director', أَخِي: 'brother', أَخُو: 'brother', أَبِي: 'father', أَبُو: 'father', أُمِّي: 'mother', الِاسْم: 'name', شَايٌ: 'tea', شَيْئ: 'thing', عِنْدِي: 'I have', لِي: 'for me', لَكَ: 'for you', لَك: 'for you', لَهُ: 'for him', لَهَا: 'for her', لَنَا: 'for us', عَلَيَّ: 'on me', إِلَيْكِ: 'to you', إِلَيْكَ: 'to you', بِهِ: 'with it', بِهَا: 'with it',
  مِنِّي: 'than me', بِي: 'me', إِلَيْهِ: 'to him', إِلَيْكُمْ: 'to you', عَلَيْهَا: 'on it', سَنَتَيْن: 'two years', رَجُلَيْن: 'two men', أُذُنَيْنِ: 'two ears', ضَوْؤُ: 'light', حَسَائ: 'soup', الِاتِّصَال: 'call', مُحَامٍ: 'lawyer', أَعْمَال: 'business', بُرْتُقَالَة: 'orange' };
const OBJ = { me: 'me', my: 'me', 'her, its': 'her', 'them, their': 'them', 'you all, your': 'you', 'us, our': 'us', 'him, his, its': 'him', 'you, your': 'you' };
const POSS = { my: 'my', 'her, its': 'her', 'them, their': 'their', 'you all, your': 'your', 'us, our': 'our', 'him, his, its': 'his', 'you, your': 'your' };
const SUBJ = { me: 'I', my: 'I', 'her, its': 'she', 'them, their': 'they', 'you all, your': 'you', 'us, our': 'we', 'him, his, its': 'he', 'you, your': 'you' };
const verbMeaning = (e, grammar, will, you) => {
  if (e.id === 'zala') return 'ceased';
  const [who, tense = 'past'] = grammar.split(' · '), base = short(e.gloss).replace(/^to /, ''), was = e.id === 'kana';
  if (base.startsWith('be ') && !was) { const rest = base.slice(3), s = who.startsWith('she, or you') ? (you ? 'you' : 'she') : who.startsWith('you') ? 'you' : who, one = ['he', 'she'].includes(s);
    return tense === 'command' || !grammar ? base : tense === 'past' ? `${s} ${one || s === 'I' ? 'was' : 'were'} ${rest}` : `${s} ${will ? 'will be' : one ? 'is' : s === 'I' ? 'am' : 'are'} ${rest}`; }
  if (grammar.includes('no doer')) return 'was ' + pastOf(base)[1];
  if (tense === 'command' || !grammar) return base;
  const s = who.startsWith('she, or you') ? (you ? 'you' : 'she') : who.startsWith('you') ? 'you' : who, single = ['he', 'she', 'it'].includes(s);
  if (tense === 'past') return `${s} ${was ? (single || s === 'I' ? 'was' : 'were') : pastOf(base)[0]}`;
  if (will) return `${s} will ${base}`;
  if (tense.startsWith('present, cut')) return was ? 'be' : `${s} ${base}`;
  return `${s} ${was ? (single ? 'is' : s === 'I' ? 'am' : 'are') : single ? third(base) : base}`;
};
const meaning = (lex, r, line) => {
  const e = lex.byId[r.entry], words = new Set(line.toLowerCase().split(/[^\p{L}’]+/u).filter(Boolean)), has = (...w) => w.some(x => words.has(x)), more = x => words.has(x) || (x === 'not' && has('don’t'));
  /* English “it” is he or she in Arabic, so the line decides which word to print. */
  const suit = s => s === 'her' || s === 'him' ? (has(s) ? s : has('it') ? 'it' : (s === 'her' ? has('her', 'she') : has('him', 'he', 'his')) ? s : has('them') ? 'them' : s === 'her' ? 'it' : s) : (s === 'she' || s === 'he') && !has(s) && has('it') ? 'it' : s;
  const ends = r.back.map(x => x.meaning).filter(m => m !== 'feminine'), owner = ends.filter(m => m !== 'plural' && m !== 'two').pop();
  let core, the = true;
  if (e.kind === 'v') { core = verbMeaning(e, r.grammar, r.front.some(x => x.meaning === 'will'), !has('she') && has('you', 'your', 'don’t')); const o = suit(OBJ[owner]); if (o) core += ' ' + o; the = false; }
  else {
    core = e.gloss.split(/[,;]/).map(s => s.trim()).find(s => more(s.toLowerCase())) || short(e.gloss);
    if (e.id === 'ya') core = 'O'; else if (e.id === 'alladhi' && !has('who', 'whoever')) core = 'which'; else if (e.id === 'an' && has('from') && !has('about')) core = 'from'; else if (e.id === 'hal') core = '(question)';
    else if (e.id === 'qahwa' && has('café') && !has('coffee')) core = 'café'; else if (e.id === 'amama' && r.front.some(x => x.meaning === 'the')) core = 'front';
    if (core === 'what' && has('still')) core = 'not';
    core = core.replace(/!/g, ''); const noun = e.kind === 'n';
    if (OWN[r.form]) core = OWN[r.form]; else if (noun && (e.others.includes(r.form) || ends.includes('plural'))) core = plural(core); else if (noun && ends.includes('two')) core = 'two ' + plural(core);
    if (['أَخِي', 'أَبِي', 'أُمِّي'].includes(r.form)) { core = 'my ' + core; the = false; }
    if (owner) { the = false;
      core = e.id === 'kull' ? 'all of ' + (suit(OBJ[owner]) || '') : e.id === 'wahda' ? 'alone' : ['inna', 'anna', 'lakinna', 'lianna'].includes(e.id) ? core + ' ' + (suit(SUBJ[owner]) || '') : e.id === 'inda' ? (SUBJ[owner] || '') + ' have'
        : noun || e.kind === 'adj' ? (POSS[owner] || '') + ' ' + core : core + ' ' + (suit(OBJ[owner]) || ''); }
    if (/^\p{Lu}/u.test(core) || ['today', 'abroad', 'everyone'].includes(core)) the = false;
  }
  const front = [];
  for (const { meaning: m } of r.front) {
    if (m === 'the') { if (the) front.push('the'); } else if (m === 'will') continue; else if (m === 'so, then') front.push(has('then') ? 'then' : 'so');
    else if (m === 'with, in, by') front.push(['with', 'in', 'by', 'at', 'for'].find(x => has(x)) || 'with'); else if (m === 'for, to') front.push(['to', 'for'].find(x => has(x)) || 'for');
    else if (!(m === 'and' && core.startsWith('but'))) front.push(m);
  }
  return [...front, core].join(' ');
};

/* A whole line as words, each with its reading and its sound in this sentence. */
const line = (lex, ar) => {
  let after = false; const words = ar.split(' ').filter(Boolean);
  return words.map((t, i) => {
    const r = lex.read(t); let l = latin(t, r ? r.prefixes : 0, after); const u = units(t), last = u[u.length - 1], next = words[i + 1] && units(words[i + 1])[0];
    if (last && next && (last.m.has(TU) || last.m.has(TK)) && next.b === 'ا' && !next.m.size) l += 'i';
    const c = t[t.length - 1]; after = /[aiuāīū]$/.test(l) && !'،.؟:!'.includes(c); l += c === '؟' ? '?' : c === '،' ? ',' : '.:!'.includes(c) ? c : '';
    return { t, r, tr: l };
  });
};
module.exports = { units, text, tidy, latin, makeVerb, lexicon, meaning, line, short, PEOPLE, WHO, isLetter };
