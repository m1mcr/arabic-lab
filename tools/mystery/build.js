/* Makes js/mystery-data.js (the missing mapmaker, its extra papers and the words you already know) and js/verbs-data.js (more verbs for the
   Verb table) from the plain text in content/. Change the text or arabic.js and run this; never edit the two files by hand.
   The story, its Arabic and the word list come from Athar, Mohid's own Mac app, brought over at Mohid's ask on 25 December 2026. No teacher has checked the Arabic.
   The pictures are Lucide's. Run in an empty folder, then point it here:
     npm i lucide-static
     node <this repository>/tools/mystery/build.js node_modules
   Stops with a list if a word can't be read, is used before it is met, or an answer is missing. */
const fs = require('node:fs'), path = require('node:path'), A = require('./arabic.js');
const from = process.argv[2], src = f => fs.readFileSync(path.join(__dirname, 'content', f + '.txt'), 'utf8'), out = f => path.join(__dirname, '..', '..', 'js', f);
const lex = A.lexicon(src('lexicon')), cells = s => s.split(' | ').map(x => x.trim()), wrong = [], need = (ok, what) => { if (!ok) wrong.push(what); };

/* ---------- pictures ---------- */
const PIC = { 'cup.and.saucer': 'coffee', map: 'map', clock: 'clock', shippingbox: 'package', key: 'key', house: 'house', 'door.left.hand.closed': 'door-closed', 'door.garage.closed': 'warehouse', 'door.left.hand.open': 'door-open', book: 'book', 'sun.max': 'sun', mug: 'cup-soda', moon: 'moon', heart: 'heart', graduationcap: 'graduation-cap', fish: 'fish',
  'arrow.up': 'arrow-up', 'arrow.left': 'arrow-left', 'arrow.down': 'arrow-down', 'arrow.right': 'arrow-right', 'arrow.left.and.right': 'arrow-left-right', 'arrow.turn.up.right': 'corner-up-right', 'water.waves': 'waves', tree: 'tree-deciduous', tram: 'train-front', 'table.furniture': 'table', sunrise: 'sunrise', sparkles: 'gem', questionmark: 'circle-question-mark', plus: 'plus',
  'person.crop.square': 'square-user-round', 'person.2.crop.square.stack': 'users-round', 'figure.child': 'baby', 'figure.walk': 'footprints', 'pencil.slash': 'pencil-off', pencil: 'pencil', oven: 'croissant', 'moon.stars': 'moon-star', lock: 'lock', 'lamp.desk': 'lamp-desk', 'frying.pan': 'cooking-pot', 'fork.knife': 'utensils', flame: 'flame', eye: 'eye', exclamationmark: 'citrus', 'drop.fill': 'droplet', drop: 'glass-water',
  cube: 'candy', 'circle.fill': 'citrus', 'circle.circle': 'circle-dot', checkmark: 'check', chair: 'armchair', calendar: 'calendar', 'building.columns': 'landmark', 'building.2': 'building-2', 'books.vertical': 'library', bag: 'shopping-bag',
  photo: 'image', envelope: 'mail', closed: 'notebook', bubble: 'message-square-text', newspaper: 'newspaper', wave: 'audio-lines', seal: 'mail-open' };
const COVER = ['key', 'coffee', 'image', 'map', 'train-front', 'mail', 'notebook', 'message-square-text', 'utensils', 'newspaper', 'audio-lines', 'mail-open'], pics = {};
const pic = name => {
  if (!pics[name]) { const f = path.join(from, 'lucide-static/icons', name + '.svg'); if (!fs.existsSync(f)) { wrong.push('no picture ' + name); return ''; }
    pics[name] = fs.readFileSync(f, 'utf8').replace(/<!--.*?-->/gs, '').replace(/^[\s\S]*?<svg[^>]*>|<\/svg>\s*$/g, '').replace(/\s*\n\s*/g, '').replace(/ \/>/g, '/>'); }
  return name;
};

/* ---------- lines and papers ---------- */
/* Egyptian sounds, where the Fuṣḥā rules would read the spelling wrongly. */
const EGY = { izzay: 'izzayy', kwayyis: 'kwayyis', ayiz: 'ʿāyiz', eh: 'ēh', fen: 'fēn', dilwaqti: 'dilwaʾti', mish: 'mish', leh: 'lēh', bikam: 'bi-kām' };
const used = new Set(), all = {}, seen = {};
const words = (ar, en, tr) => {
  const ts = (tr || '').split(' '), ws = A.line(lex, ar);
  return ws.map((x, i) => {
    if (x.t === '←') return [x.t];
    need(lex.sure(x.r), `can't read ${x.t} in “${ar}”`); if (!x.r) return [x.t]; used.add(x.r.entry);
    const w = [x.t, x.r.entry, A.meaning(lex, x.r, en), tr && ts.length === ws.length ? ts[i].replace(/[,?!.]$/, '') : x.tr.replace(/[,?!.:]$/, '')], put = (n, v) => { while (w.length < n) w.push(0); w.push(v); };
    if (x.r.front.length + x.r.back.length) w.push([x.r.front.map(p => [p.text, p.meaning]), x.r.back.map(p => [p.text, p.meaning])]);
    if (x.r.grammar) put(5, x.r.grammar);
    return w;
  });
};
const line = (raw, id) => {
  const f = raw.split('||').map(x => x.trim()), x = Object.fromEntries((f[2] || '').split('; ').filter(Boolean).map(p => [p.slice(0, p.indexOf('=')), p.slice(p.indexOf('=') + 1)]));
  need(f[0] && f[1], `${id} has no English`); const w = words(f[0], f[1], x.tr);
  const l = { ar: f[0], tr: x.tr || A.line(lex, f[0]).map(t => t.tr).join(' ').trim(), en: f[1], w };
  if (x.i) l.i = pic(PIC[x.i]); if (x.n) l.n = x.n; if (x.s) l.s = x.s; if (x.h) l.h = 1; return all[id] = l;
};
const choice = f => { need(f.length === 4 && new Set(f.slice(1)).size === 3, `choices of “${f[0]}”`); return f; };

const chapters = []; let c = null, paper = null;
const last = a => a[a.length - 1];
const strip = s => { const [ar, en] = s.split(' = '); if (en) { words(ar, en).forEach(w => need(!w[1] || (seen[w[1]] || 99) <= c.n, `${c.n}: the puzzle uses ${w[1]} too early`)); return { ar, en }; } need(all[s], `no line ${s}`); return s; };
for (const raw of src('folders').split('\n').filter(Boolean)) {
  if (raw.startsWith('# ')) { const [n, t, ar, , about] = cells(raw.slice(2)); chapters.push(c = { n: +n, t, ar, i: pic(COVER[n - 1]), about, papers: [], find: [], decoys: [], spot: [], prove: [], reply: [], beats: [] }); continue; }
  if (raw[0] !== '@') { const l = line(raw, `${paper.id}.${paper.lines.length + 1}`); paper.lines.push(l); l.w.forEach(w => { if (w[1] && !seen[w[1]]) seen[w[1]] = c.n; }); continue; }
  const at = raw.indexOf(' '), k = raw.slice(1, at), f = cells(raw.slice(at + 1));
  if (k === 'doc') c.papers.push(paper = { id: f[0], kind: f[1], t: f[2], about: f[3], lines: [] });
  else if (k === 'unknown') { need(!chapters.some(x => x.find.some(y => y[0] === f[0])), `${f[0]} is asked for twice`); need(seen[f[0]] === c.n || c.papers.some(p => p.lines.some(l => l.w.some(w => w[1] === f[0]))), `${f[0]} is not in chapter ${c.n}`); c.find.push(f); }
  else if (k === 'decoy') c.decoys = f[0].split('; ');
  else if (k === 'observe') c.spot.push({ t: f[0], q: choice(f.slice(1, 5)), rule: f[5], ex: [], drills: [] });
  else if (k === 'ex') { last(c.spot).ex = f[0].split(' '); last(c.spot).ex.forEach(x => need(all[x], `no example ${x}`)); }
  else if (k === 'drill') last(c.spot).drills.push(choice(f));
  else if (k === 'finding') { need(c.papers.some(p => f[4].startsWith(p.id + '.')) && all[f[4]], `no proof ${f[4]}`); c.prove.push([...choice(f.slice(0, 4)), f[4]]); }
  else if (k === 'reply') { [...words(f[1], f[0]), ...words(f[2], '')].forEach(w => need(!w[1] || (seen[w[1]] || 99) <= c.n, `${c.n}: the reply uses ${w[1]} too early`)); c.reply.push({ q: f[0], ar: f[1], tr: c.n === 11 ? { 'السَّاعَة فِين؟': 'is-sāʿa fēn?', 'مِش عَارِف': 'mish ʿārif' }[f[1]] : A.line(lex, f[1]).map(x => x.tr).join(' '), extra: f[2].split(' '), then: f[3] }); }
  else if (k === 'log') c.log = f[0]; else if (k === 'beat') c.beats.push(f[0]); else if (k === 'next') c.next = f[0];
  else if (k === 'hunch') c.hunch = { by: +f[0], q: choice(f.slice(1, 5)), truth: f[5] };
  else if (k === 'puzzle') c.puzzle = f[0] === 'order' ? { t: f[1], q: f[2], then: f[3], order: f[4].split(', ').map(strip) }
    : { t: f[1], q: f[2], then: f[3], sort: f.slice(4).map(g => { const i = g.indexOf(': '); return [g.slice(0, i), g.slice(i + 2).split(', ').map(strip)]; }) };
  else throw new Error(raw);
}
for (const x of chapters) {
  need(x.beats.length === Math.floor(x.find.length / 3), `chapter ${x.n}: margin notes`); need(x.log && x.papers.length > 2 && x.spot.length === 2 && x.reply.length === 2, `chapter ${x.n} is incomplete`);
  need(x.n === 12 || (x.next && x.hunch && x.hunch.by > x.n), `chapter ${x.n} leaves nothing open`);
  const m = x.find.map(f => lex.byId[f[0]].gloss).concat(x.decoys); need(new Set(m).size === m.length, `chapter ${x.n}: two meanings are the same`);
}
const extras = []; let x = null;
for (const raw of src('loose').split('\n').filter(Boolean)) {
  if (raw.startsWith('# ')) { const [id, after, kind, t] = cells(raw.slice(2)); extras.push(x = { id, after: +after, kind, t, lines: [] }); }
  else if (raw.startsWith('@q ')) x.q = choice(cells(raw.slice(3))); else x.lines.push(line(raw, `${x.id}.${x.lines.length + 1}`));
}
const labels = []; let s = null;
for (const raw of src('script').split('\n').filter(Boolean)) {
  const at = raw.indexOf(' '), k = raw.slice(0, at), f = cells(raw.slice(at + 1));
  if (k === '#') labels.push(s = { t: f[1], about: f[2], words: [] }); else if (k === '@letters') s.letters = f[0].split(' '); else if (k === '@word') s.words.push(f); else if (k === '@found') { s.found = f[0]; s.story = f[1]; }
}
const list = {}; lex.entries.filter(e => used.has(e.id)).forEach(e => { list[e.id] = [e.head, e.gloss, EGY[e.id] || A.latin(e.head), e.kind, e.root, e.others.join(' '), e.note]; });

/* ---------- verbs ---------- */
/* In the order of the Verb table: I, you (m), you (f), he, she, we, you all, they. */
const ORDER = ['i', 'youM', 'youF', 'he', 'she', 'we', 'youAll', 'they'], CMD = ['youM', 'youF', 'youAll'], pair = ar => [ar, A.latin(ar)];
const HAVE = { darasa: 'to study', kataba: 'to write', shariba: 'to drink', dhahaba: 'to go' }, verbs = [], commands = {};
const order = v => CMD.map(p => v.form('command', p)).filter(Boolean).map(pair);
commands['to understand'] = order(A.makeVerb('فَهِمَ', 'فَهِمْتُ', 'يَفْهَمُ'));
/* What makes a verb irregular, with its own forms as the example. */
const kind = (e, v) => {
  const u = A.units(e.head), p = A.units(e.forms[2]), end = u[u.length - 1], me = `${e.forms[1]}`, now = e.forms[2], say = (g, t) => [g, t];
  if (e.id === 'raa') return say('Weak ending', `The hamza drops out of the present: ${e.head}, but ${now}. It is one of the commonest verbs, so learn it by heart.`);
  if (end.b === 'ى' || end.b === 'ي') return say('Weak ending', `The last letter is weak, so it changes with the ending: ${e.head}, but ${me} and ${v.form('past', 'they')}.`);
  if (u.length === 3 && u[1].b === 'ا' || ['أَضَافَ', 'أَعَادَ', 'أَرَادَ'].includes(e.head)) return say('Long vowel in the middle', `The long vowel shortens before an ending that starts with a consonant: ${e.head}, but ${me}.${e.id === 'jaa' ? ' To say “come!”, people say تَعَالَ, from another verb.' : ''}`);
  if (end.m.has('ّ')) return say('Doubled last letter', `The doubled letter comes apart before an ending that starts with a consonant: ${e.head}, but ${me}.`);
  if (e.id === 'akhadha') return say('With a hamza', 'In “I take” two hamzas join into one long آ: آخُذُ. The command drops the hamza: خُذْ.');
  if (e.id === 'saala') return say('With a hamza', 'The hamza in the middle is an ordinary letter, so every ending is regular. In “was asked” it moves to a different seat: سُئِلَ.');
  if (u[0].b === 'و') return say('Starts with و', `The و drops out of the present: ${e.head}, but ${now}.`);
  if (u.length > 3 || u.some(x => x.m.has('ّ'))) return say('Longer patterns', `Built on a longer pattern than three plain letters, but its endings are regular: ${e.head}, ${me}, ${now}.`);
  if (u.some(x => 'أء'.includes(x.b))) return say('With a hamza', `The endings are regular, but the letter that carries the hamza can change: ${now}, and ${v.form('present', 'they')}.`);
  return say('Regular', '');
};
for (const e of lex.entries.filter(e => e.verb && e.id !== 'zala')) {
  if (HAVE[e.id]) { commands[HAVE[e.id]] = order(e.verb); continue; }
  const [group, note] = kind(e, e.verb), rows = ORDER.map(p => [...pair(e.verb.form('past', p)), ...pair(e.verb.form('present', p))]);
  verbs.push({ en: 'to ' + A.short(e.gloss).replace(/^to /, ''), group, note, rows, cmd: order(e.verb), done: e.verb.passive && !['kana', 'dhahaba', 'nazala', 'wasala', 'rajaa', 'sakana', 'kadhaba', 'waqafa', 'kharaja', 'amila', 'nazara', 'jaa', 'bahatha', 'qabada'].includes(e.id) ? pair(e.verb.passive) : null });
}
need(new Set(verbs.map(v => v.en)).size === verbs.length, 'two verbs share their English');
if (wrong.length) { console.error(wrong.join('\n')); process.exit(1); }

const lic = fs.readFileSync(path.join(from, 'lucide-static/LICENSE'), 'utf8').trim().replace(/\*\//g, '* /'), { version } = JSON.parse(fs.readFileSync(path.join(from, 'lucide-static/package.json'), 'utf8'));
const NOTE = 'Made by tools/mystery/build.js from tools/mystery/content; do not edit by hand. No teacher has checked the Arabic.';
fs.writeFileSync(out('mystery-data.js'), `/* The missing mapmaker (js/mystery.js), its extra papers, and the words you already know (js/labels.js). ${NOTE}\n   Pictures: Lucide ${version}, https://lucide.dev, with its licence:\n\n${lic} */\n(function (AL) {\nAL.D.MYSTERY = ${JSON.stringify({ chapters, extras, words: list, pics }).replace(/,(?=\{"(?:n|id|t)":)/g, ',\n')};\nAL.D.LABELS = ${JSON.stringify(labels).replace(/,(?=\{"t":)/g, ',\n')};\n})(window.AL = window.AL || {});\n`);
fs.writeFileSync(out('verbs-data.js'), `/* More verbs for the Verb table, most of them irregular, and commands for all of them. ${NOTE} */\n(function (AL) {\nconst D = AL.D, WHO = D.CONJS[0].rows.map(r => [r[0], r[1]]);\nconst MORE = ${JSON.stringify(verbs).replace(/,(?=\{"en":)/g, ',\n')};\nMORE.forEach(v => D.CONJS.push({ verb: v.rows[3][0], tr: v.rows[3][1], en: v.en, group: v.group, note: v.note, cmd: v.cmd, done: v.done, more: true, rows: v.rows.map((r, i) => [...WHO[i], ...r, '', '']) }));\nconst CMD = ${JSON.stringify(commands)};\nD.CONJS.forEach(c => { if (CMD[c.en]) c.cmd = CMD[c.en]; });\n})(window.AL = window.AL || {});\n`);
const lines = Object.keys(all).length;
console.log(`${chapters.length} chapters, ${chapters.reduce((n, x) => n + x.papers.length, 0)} papers and ${extras.length} extras, ${lines} lines, ${chapters.reduce((n, x) => n + x.find.length, 0)} words to work out, ${Object.keys(list).length} words in all, ${verbs.length} more verbs, ${Object.keys(pics).length} pictures`);
