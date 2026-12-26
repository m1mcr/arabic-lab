/* Arabic lab: the Teacher review page (#teacher), and the part of Talk that gets you ready for a tutor call.
   The rows of the review sheet (js/review.js) are shared out here into a space for each kind of Arabic, five stages of rising
   difficulty in each, and short sets. The place comes from the row itself, so the sheet, its refs and saved answers never change for it.
   Two things can be done with a stage: a teacher checks the Arabic, or the learner translates it into English (#teacher/translate).
   Answers from a teacher are E.review(). The learner's own are `trans` in the progress, by ref: { k: 1 right or 0 not yet, t: when }. */
(function (AL) {
'use strict';
const E = AL.E, esc = E.esc, X = AL.teacher = {}, ROUND = 10, SET = 24;

/* ---------- Where a row belongs ---------- */
X.STAGES = [['First words', 'Single words, the commonest first'], ['Phrases', 'Two or three words, and less common words'], ['Sentences', 'Full sentences and short texts'], ['Longer texts', 'Stories, letters and news'], ['Finer points', 'Verb tables, endings and close choices']];
const SPACES = [['fusha', 'Fuṣḥā', ['fusha', 'practice', 'words']], ['egy', 'Egyptian', ['egy']], ['lev', 'Levantine', ['lev']], ['quran', 'Prayer and Qur’an', ['quran']]];
const FINE = /^(Verb table|Verb forms, |What the app tells|Gap choices|Case endings|Several meanings|More verbs|Grammar: |Library, Roots|\S+ verbs$)|grammar note and questions$/;
const words = s => (s.replace(/[\u064b-\u065f\u0670\u0640\u06d6-\u06ed]/g, '').match(/[\u0621-\u064a\u0671]+/g) || []).length;
/* What kind of row it is (rows of one kind share sets), and the text it is part of, which always stays in one piece. */
const place = r => {
  const w = r[5].replace(/, (?:(?:line|word|gap|sentence|meaning|verse|number) \d+|puzzle line|reply to write|grammar note and questions)$/, '');
  if (FINE.test(r[5])) return { kind: /grammar note/.test(r[5]) ? 'Grammar notes' : w.replace(/^Verb forms.*/, 'Verb forms').replace(/^\S+ verbs$/, 'Verbs that change').replace(/:.*/, '').replace(/ practice$/, ''), text: w };
  if (/^Unit /.test(w)) return { kind: 'Words and phrases from the units', text: w };
  if (/word list/.test(w)) return { kind: w.split(':')[0] + ', word list', text: r[0] };
  if (/^Common words /.test(w)) return { kind: 'Common words', text: r[0] };
  if (/^Mystery cases/.test(w)) return { kind: w.split(':')[0], text: w.split(',').slice(0, 2).join(',') };
  if (/^The missing/.test(w)) return { kind: w.split(':')[0], text: (w.match(/^[^:]*: (?:chapter \d+|[^,]*)/) || [w])[0] };
  if (/^Text of/.test(w)) return { kind: 'The surahs', text: w };
  const kind = w.split(':')[0].replace('Formal-to-street', 'Formal to street');
  return { kind, text: /:/.test(w) ? w : r[0] };
};
const checked = r => r[6] && /point at them/.test(r[5]) ? r[6] : r[1].split('\n')[0];
const stageOf = (r, p, mean) => {
  if (FINE.test(r[5])) return 4;
  const given = /^Mystery cases, stage (\d)/.exec(r[5]); if (given) return [1, 1, 2, 2, 3, 3][given[1] - 1] || 3;
  const by = mean <= 1.5 ? 0 : mean <= 2.6 ? 1 : mean <= 5 ? 2 : 3, unit = /^Unit (\d+)/.exec(r[5]), rank = /^Common words (\d+)/.exec(r[5]);
  return (unit && unit[1] > 12) || (rank && rank[1] > 200) ? Math.max(1, by) : by;
};
/* Every space: { id, name, who, rows, stages: [{ rows, sets: [{ name, rows }] }] }. */
X.build = R => {
  const tab = id => R.tabs.find(t => t.id === id), out = SPACES.map(([id, name, tabs]) => ({ id, name, who: tab(tabs[0]).who, list: [] })), into = id => out.find(s => s.id === id);
  SPACES.forEach(([id, , tabs]) => tabs.forEach(t => tab(t).rows.forEach(r => into(t !== 'practice' ? id : /\(Egyptian\)/.test(r[5]) ? 'egy' : /\(Levantine\)/.test(r[5]) ? 'lev' : id).list.push(r))));
  for (const s of out) {
    const texts = new Map();
    s.list.forEach(r => { const p = place(r), k = p.kind + '|' + p.text; if (!texts.has(k)) texts.set(k, { p, rows: [] }); texts.get(k).rows.push(r); });
    s.stages = X.STAGES.map(() => ({ rows: [], sets: [] }));
    for (const { p, rows } of texts.values()) {
      const mean = rows.reduce((n, r) => n + words(checked(r)), 0) / rows.length, st = s.stages[stageOf(rows[0], p, mean)];
      /* Short texts of one kind share a set until it is full. */
      const open = st.sets.filter(x => x.kind === p.kind).pop();
      if (open && open.rows.length + rows.length <= SET) open.rows.push(...rows); else st.sets.push({ kind: p.kind, rows: rows.slice() });
    }
    const first = k => { const i = ['Words and phrases from the units', 'Common words'].indexOf(k); return i < 0 ? 2 : i; };
    for (const st of s.stages) {
      st.sets.sort((a, b) => first(a.kind) - first(b.kind));
      const n = {}; st.sets.forEach(x => { n[x.kind] = (n[x.kind] || 0) + 1; }); const at = {};
      st.sets.forEach(x => { at[x.kind] = (at[x.kind] || 0) + 1; x.name = n[x.kind] > 1 ? `${x.kind}, part ${at[x.kind]}` : x.kind; });
      st.rows = st.sets.flatMap(x => x.rows);
    }
    s.rows = s.stages.flatMap(x => x.rows); delete s.list;
  }
  return out;
};
let built = null; const spaces = () => built = built || X.build(window.AL_REVIEW);
X.spaces = spaces;

/* ---------- Arabic to English ---------- */
/* A row as a translation question, or null when it isn't one: tables, notes about the app, and lists of forms.
   { ref, ar, tr, en, line } where line is the sentence a single word was taken from. */
X.task = r => {
  const [ref, ar, tr, en, , where, form] = r, one = en.split('\n')[0].replace(/\s*·\s*[\u0660-\u0669]+$/, '').trim(), sound = tr.split('\n')[0];
  if (!ar || !one || /^(Verb table|Verb forms|What the app|More verbs|Text of)|grammar note and questions$/.test(where) || ar.includes('·')) return null;
  /* Texts with choices or two halves in one row, names of rules, and prayer lines that already have a row of their own. */
  if (/^(Timed text|Real-world reading|Trip plan|Tajweed colours|Prayer line by line)/.test(where)) return null;
  if (/point at them/.test(where)) return { ref, ar: form || ar, tr: '', en: one, line: form && form !== ar ? ar : '' };
  const eg = /^The example: (.+)$/m.exec(en); if (eg) return { ref, ar, tr: (/^In the example: (.+)$/m.exec(tr) || ['', ''])[1], en: eg[1], line: '' };
  const said = /“(.+)”/.exec(one);
  return { ref, ar: ar.split('\n')[0], tr: sound, en: /reply to write$/.test(where) && said ? said[1] : one, line: '' };
};
const SHORT = { 'i\'m': 'i am', 'can\'t': 'can not', cannot: 'can not', 'won\'t': 'will not', 'let\'s': 'let us', 'n\'t': ' not', '\'re': ' are', '\'ll': ' will', '\'ve': ' have' };
const flat = s => s.toLowerCase().replace(/[’‘`]/g, '\'').replace(/\b(i'm|can't|cannot|won't|let's)\b/g, m => SHORT[m]).replace(/(n't|'re|'ll|'ve)\b/g, m => SHORT[m]).replace(/\b(do|does|did|is|are|was|were|have|has|could|would|should)nt\b/g, '$1 not').replace(/\bim\b/g, 'i am').replace(/\b(it|he|she|that|what|where|who|how|there|here)'s\b/g, '$1 is')
  .replace(/[^\p{L}\p{N}' ]/gu, ' ').replace(/\b(a|an|the)\b/g, ' ').replace(/\s+/g, ' ').trim();
/* True when the English is the same but for small words, short forms and punctuation. Anything else is for the learner to judge: there are many right translations. */
X.right = (typed, en) => {
  const t = flat(typed); if (!t) return false;
  const bare = en.replace(/\([^)]*\)/g, ' '), ways = [en, bare, ...(/[.!?]/.test(en) ? [] : bare.split(/[;,/]/))].map(flat).filter(Boolean);
  return ways.some(w => w === t || w.replace(/^to /, '') === t);
};
const T = () => E.S().trans || {};
const tasksOf = rows => { const got = new Set(); return rows.map(X.task).filter(q => q && !got.has(q.ar + q.en) && got.add(q.ar + q.en)); };
const cache = new Map(), tasks = (s, i) => { const k = s.id + i; if (!cache.has(k)) cache.set(k, tasksOf(s.stages[i].rows)); return cache.get(k); };
X.tasks = tasks;
X.done = (ref, ok) => { const all = E.S().trans = E.S().trans || {}; E.studied(); all[ref] = { k: ok ? 1 : 0, t: Date.now() }; E.skill('reading', ok); };

/* ---------- The page ---------- */
let space = 'fusha', stage = 0, show = 'all', opened = null, run = null;
const mode = () => location.hash.split('/')[1] === 'translate' ? 'translate' : 'check';
const cur = () => spaces().find(s => s.id === space);
const answered = rows => { const a = E.review().rows; return rows.filter(r => a[r[0]] && a[r[0]].v).length; };
const known = qs => { const t = T(); return qs.filter(q => (t[q.ref] || {}).k).length; };
const countOf = key => {
  const [sp, st, set] = key.split('.'), s = spaces().find(x => x.id === sp);
  if (mode() === 'translate') { const qs = st ? tasks(s, +st) : s.stages.flatMap((_, i) => tasks(s, i)); return [known(qs), qs.length]; }
  const rows = set ? s.stages[+st].sets[+set].rows : st ? s.stages[+st].rows : s.rows; return [answered(rows), rows.length];
};
const count = key => { const [n, all] = countOf(key); return `<small class="tcount" data-revn="${key}">${n.toLocaleString()} of ${all.toLocaleString()}</small>`; };
/* After an answer, only the numbers change, so a row being filled in stays where it is. */
X.recount = () => document.querySelectorAll('[data-revn]').forEach(el => { const [n, all] = countOf(el.dataset.revn); el.textContent = `${n.toLocaleString()} of ${all.toLocaleString()}`; const bar = el.parentNode.querySelector('.bar i'); if (bar) bar.style.width = 100 * n / Math.max(1, all) + '%'; });
const br = s => AL.parts.mix(s).replace(/\n/g, '<br>');
const answerBox = ref => {
  const a = E.review().rows[ref] || {};
  return `${AL.parts.seg('Verdict for ' + ref, Object.entries(AL.reviewFiles.VERDICTS), a.v, 'revpick', 'v').replace(/data-a="revpick"/g, `$& data-ref="${ref}"`)}<textarea data-rev="${ref}" rows="1" dir="auto" aria-label="Better version or comment for ${ref}" placeholder="Better version or comment">${esc(a.n || '')}</textarea>`;
};
const row = r => {
  const [ref, ar, tr, en, q, where, form] = r;
  return `<tr><td class="mut">${ref}</td><td>${br(en)}${q ? `<div class="ask"><b>Please check:</b> ${br(q)}</div>` : ''}<small class="mut">${esc(where)}</small></td><td class="w-ar">${form && form !== ar ? `<b class="ar">${esc(form)}</b>` : ''}<span class="ar">${esc(ar)}</span>${tr ? `<span class="tr">${esc(tr)}</span>` : ''}</td><td class="ans">${answerBox(ref)}</td></tr>`;
};
const table = rows => `<div class="scroll"><table class="stack rev"><thead><tr><th>Ref</th><th>Meaning</th><th class="end">Arabic</th><th>Your answer</th></tr></thead><tbody>${rows.map(row).join('')}</tbody></table></div>`;
const stageCards = s => `<div class="tstages" role="group" aria-label="Stage">${X.STAGES.map(([name, about], i) => { const [n, all] = countOf(`${s.id}.${i}`);
  return `<button class="card tstage" data-rv="stage" data-i="${i}" aria-pressed="${i === stage}" ${all ? '' : 'disabled'}><span class="over">Stage ${i + 1}</span><b>${name}</b><span class="mut">${about}</span><span class="tfill"><span class="bar"><i style="width:${100 * n / Math.max(1, all)}%"></i></span>${count(`${s.id}.${i}`)}</span></button>`; }).join('')}</div>`;

const checkView = s => {
  const a = E.review().rows, keep = r => show === 'todo' ? !(a[r[0]] || {}).v : show === 'ask' ? r[4] : true;
  const sets = s.stages[stage].sets.map((x, i) => ({ ...x, i, show: x.rows.filter(keep) })).filter(x => x.show.length);
  if (opened === null) { const next = sets.find(x => answered(x.rows) < x.rows.length) || sets[0]; opened = next ? next.i : -1; }
  return `<div class="ctls">${AL.parts.seg('Rows to show', [['all', 'All rows'], ['todo', 'Not answered'], ['ask', 'With a question']], show, 'revshow', 'k')}<span class="mut hint">Best checked by: ${esc(s.who)}.</span></div>
  ${sets.map(x => `<details class="card fold tset" data-set="${x.i}" ${x.i === opened ? 'open' : ''}><summary><b>${esc(x.name)}</b>${count(`${s.id}.${stage}.${x.i}`)}</summary>${x.i === opened ? table(x.show) : ''}</details>`).join('') || `<div class="card"><p class="mut">${show === 'todo' ? 'Every row in this stage is answered.' : 'No rows in this stage have a question.'}</p></div>`}`;
};
const files = s => {
  const F = AL.reviewFiles, A = E.review(), link = X.linked(), made = new Date(window.AL_REVIEW.made + 'T12:00').toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
  return `<div class="sec"><h2>Files for your teacher</h2><div class="grid g2">
  <div class="card"><h3>One part at a time</h3><p class="mut">Just ${esc(s.name)}, with the answers so far. The PDF holds the stage you are looking at. The Excel file holds all five, each on its own sheet.</p><div class="row"><button class="btn p" data-rv="pdf">Stage ${stage + 1} as PDF</button><button class="btn" data-rv="xlsx">${esc(s.name)} as Excel</button></div></div>
  <div class="card"><h3>The whole sheet</h3><p class="mut">All ${spaces().reduce((n, x) => n + x.rows.length, 0).toLocaleString()} rows in one file. Rows are numbered as they were on ${esc(made)}.</p><div class="row"><button class="btn" data-a="revpdf">Download as PDF</button><button class="btn" data-a="revsave">Download as Excel</button></div></div>
  <div class="card"><h3>Bring answers back</h3><p class="mut">${link ? `<b>${esc(link)}</b> is loaded. Updating it writes the app’s answers into that file; close it in other apps first.` : 'Save the filled-in PDF or Excel file, then load it here to add its answers to the app.'}</p><div class="row">${link ? '<button class="btn p" data-a="revupdate">Update the loaded file</button>' : ''}<button class="btn" data-a="revload">Load a filled-in file</button><input type="file" id="revfile" accept=".pdf,.xlsx,application/pdf,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" hidden></div></div>
  <div class="card whocard"><h3>Who checked it</h3>${Object.entries(F.WHO).map(([k, l]) => `<label>${l}<input type="text" data-revwho="${k}" value="${esc((A.who[k] || {}).v || '')}" dir="auto"></label>`).join('')}</div></div></div>`;
};

/* A round: words missed before first, then new ones in order, then the ones seen longest ago. */
const start = () => {
  const s = cur(), t = T(), rank = q => !t[q.ref] ? 1 : t[q.ref].k ? 2 : 0;
  const qs = tasks(s, stage).slice().sort((a, b) => rank(a) - rank(b) || (rank(a) !== 1 ? t[a.ref].t - t[b.ref].t : 0)).slice(0, ROUND);
  run = { space, stage, qs, n: qs.length, at: 0, right: 0, again: [], typed: '', state: 'ask' };
};
const translateHome = s => {
  const qs = tasks(s, stage), n = known(qs), left = Math.min(ROUND, qs.length);
  return `<div class="card peach learnbar"><div><b>Stage ${stage + 1}: ${X.STAGES[stage][0]}</b><span class="mut">${n} of ${qs.length} right last time</span></div><div class="row"><button class="btn p" data-rv="start">Translate ${left}</button><button class="btn" data-rv="sheet">Worksheet as PDF</button></div></div>
  <p class="note">Read the Arabic, type what it means, then compare. There is more than one good translation, so you have the last word. Most of this Arabic is waiting for a teacher’s check. If yours has corrected a line, you will see their note.</p>`;
};
const runView = () => {
  const r = run, q = r.qs[r.at];
  if (!q) return `<div class="px"><div class="card pxend peach"><b class="num">${r.right} of ${r.n}</b><p>right first time.</p><div class="row"><button class="btn p" data-rv="start">Next ${ROUND}</button><button class="btn" data-rv="stop">Back to the stages</button></div></div>
    ${r.again.length ? `<div class="card"><h3>Worth another look</h3>${AL.parts.wlist(r.again.map(x => AL.parts.wrow({ ar: x.ar, tr: x.tr, en: x.en })))}</div>` : ''}</div>`;
  const a = E.review().rows[q.ref] || {}, seen = r.state !== 'ask';
  return `<div class="px run-off"><div class="bar pxbar" role="img" aria-label="Question ${r.at + 1} of ${r.qs.length}"><i style="width:${Math.round(100 * r.at / r.qs.length)}%"></i></div>
    <div class="card tq"><p class="mut">${q.line ? 'What does this word mean here?' : 'What does this mean in English?'}</p><div class="ar big${words(q.ar) > 4 ? ' long' : ''}" lang="ar">${esc(q.ar)}</div>${q.line ? `<div class="ar tqline" lang="ar">${esc(q.line)}</div>` : ''}${seen && q.tr ? `<p class="tr">${esc(q.tr)}</p>` : ''}${seen ? AL.parts.say(q.ar) : ''}</div>
    ${!seen ? `<form class="card tform" id="trform" autocomplete="off"><label for="trin"><b>Your English</b></label><textarea id="trin" rows="2" lang="en" spellcheck="true">${esc(r.typed)}</textarea><div class="row"><button class="btn p">Check</button><button type="button" class="btn" data-rv="show">Show me</button></div></form>`
    : `<div class="card ${r.state === 'right' ? 'sage' : 'yel'} tans" role="status"><b>${r.state === 'right' ? 'Right.' : r.typed ? 'Compare the two.' : 'Here it is.'}</b><dl class="facts">${r.typed ? `<dt>Yours</dt><dd>${esc(r.typed)}</dd>` : ''}<dt>In the app</dt><dd>${AL.parts.mix(q.en)}</dd>${a.v === 'change' || a.n ? `<dt>Teacher</dt><dd dir="auto">${a.n ? br(a.n) : 'Said that this line needs a change.'}</dd>` : ''}</dl></div>
    <div class="row pxbtns">${r.state === 'right' ? '<button class="btn p" data-rv="next" data-ok="1">Next</button>' : r.typed ? '<button class="btn" data-rv="next" data-ok="0">Not quite</button><button class="btn" data-rv="next" data-ok="1">Mine means the same</button>' : '<button class="btn p" data-rv="next" data-ok="0">Next</button>'}</div>`}</div>`;
};

X.page = head => {
  const m = mode(), s = cur(); if (m === 'check') run = null;
  if (run) return `<header class="phead"><div class="ptop"><button class="crumb" data-rv="stop">Translate into English</button></div><h1>${esc(s.name)}, stage ${run.stage + 1}</h1></header>${runView()}`;
  return `${head('teacher', 'Teacher review', m === 'check' ? 'The Arabic in this app that a native speaker still needs to check, from single words up to whole stories. Answers are saved as you go.' : 'The same Arabic as practice for you: read it and say what it means in English.')}
  <div class="ctl">${AL.parts.seg('What to do', [['check', 'Check the Arabic'], ['translate', 'Translate into English']], m, 'trmode', 'm')}<a class="hint" href="#talk">Get ready for a tutor call</a></div>
  <div class="ctls">${AL.parts.seg('Kind of Arabic', spaces().map(x => [x.id, `${esc(x.name)} ${count(x.id)}`]), s.id, 'revtab', 't')}</div>
  ${stageCards(s)}${m === 'check' ? checkView(s) + files(s) : translateHome(s)}`;
};
X.open = (sp, st) => { space = sp; stage = st || 0; opened = null; location.hash = 'teacher'; };

/* ---------- Before your tutor call ---------- */
let tutor = null, picks = {};
const CALLS = [['fusha', 'Fuṣḥā'], ['egy', 'Egyptian'], ['lev', 'Levantine']], ASK = 5;
const key = ar => E.norm(ar);
let index = null;
/* The review row of a word, if its Arabic is on the sheet as it stands. */
const rowOf = x => { if (!index) { index = {}; for (const s of spaces()) for (const r of s.rows) { const q = X.task(r); if (q && !q.line) { const k = s.id + key(q.ar); (index[k] = index[k] || r); } } } return index[(x.tag || 'fusha') + key(x.ar)] || null; };
/* What to ask about: Arabic you have met yourself, then rows with a question, then the first stages in order. Answered rows are left out. */
const askRows = sp => {
  const a = E.review().rows, todo = r => !(a[r[0]] || {}).v, s = spaces().find(x => x.id === sp), mine = E.knownWords().slice(-60).reverse().filter(x => (x.tag || 'fusha') === sp).map(rowOf).filter(Boolean);
  return [...new Set([...mine, ...s.rows.filter(r => r[4] && r[1]), ...s.rows.filter(r => r[1])])].filter(todo).slice(0, ASK);
};
const asking = () => picks[tutor] = picks[tutor] || askRows(tutor);
const newest = () => E.knownWords().filter(x => x.speak || x.kind === 'word').slice(-24).reverse();
X.call = variety => {
  if (!window.AL_REVIEW) { AL.load.file('review').then(ok => { const x = document.querySelector('#tcall'); if (!x) return; if (!ok) return x.remove();
    /* It keeps its name and its heading, which the learner may have changed (js/layout.js). */
    const t = document.createElement('template'); t.innerHTML = X.call(variety); const el = t.content.firstElementChild; if (x.dataset.b) el.dataset.b = x.dataset.b; el.querySelector('h2').textContent = x.querySelector('h2').textContent; x.replaceWith(el); }); return '<div class="sec tcall" id="tcall"><h2>Before your tutor call</h2><p class="mut">Opening your lists…</p></div>'; }
  tutor = tutor || variety; const a = E.review().rows, prep = newest(), ask = asking(), some = E.met().length > 0;
  const said = x => { const r = rowOf(x), v = r && a[r[0]]; return !v || !v.v ? '' : v.v === 'correct' ? '<span class="have">Checked by a teacher</span>' : v.v === 'change' ? `A teacher would change this${v.n ? ': ' + br(v.n) : ''}` : 'A teacher wasn’t sure'; };
  return `<div class="sec tcall"><div class="chead"><h2>Before your tutor call</h2><button class="btn sm" data-rv="copy">Copy as a list</button></div><p class="lead">Two short lists to bring: words to practise saying, and Arabic from this app to have checked.</p>
  <div class="ctl"><span class="mut">Your tutor speaks</span>${AL.parts.seg('Your tutor speaks', CALLS, tutor, 'trtutor', 'v')}</div>
  <div class="card"><h3>Ask them to check</h3><p class="mut">Tap their verdict during the call. It’s saved in <a href="#teacher" data-rv="review">Teacher review</a>, with every other row.</p>${ask.length ? `<ul class="plain tasks">${ask.map(r => { const q = X.task(r); return `<li><div class="tpair"><div class="w-en"><b>${br(q ? q.en : r[3])}</b></div><div class="w-ar"><span class="ar">${esc(q ? q.ar : r[1])}</span>${(q ? q.tr : r[2]) ? `<span class="tr">${esc(q ? q.tr : r[2])}</span>` : ''}</div>${AL.parts.say(q ? q.ar : r[1])}</div>${r[4] ? `<div class="ask">${br(r[4])}</div>` : ''}<div class="ans">${answerBox(r[0])}</div></li>`; }).join('')}</ul><div class="row"><button class="btn" data-rv="more">Next ${ASK}</button></div>` : '<p>Every row here has an answer.</p>'}</div>
  <div class="card"><h3>Practise saying</h3>${prep.length ? AL.parts.wlist(prep.slice(0, 8).map(x => AL.parts.wrow({ ar: x.ar, tr: x.tr, en: x.en, note: said(x) })), 'two long') + (prep.length > 8 ? `<details class="tmore"><summary>${prep.length - 8} more</summary>${AL.parts.wlist(prep.slice(8).map(x => AL.parts.wrow({ ar: x.ar, tr: x.tr, en: x.en, note: said(x) })), 'two long')}</details>` : '') : `<p class="mut">Your newest words appear here by themselves as you learn them. ${some ? 'You have met only letters so far, and words start soon.' : 'Start with Unit 1 on the <a href="#path">Path</a>.'} The list above works from day one.</p>`}</div></div>`;
};
const callText = () => {
  const line = (ar, tr, en) => `${E.bare(ar)}${tr ? ` (${tr})` : ''}: ${en}`, prep = newest(), ask = asking().map(r => { const q = X.task(r); return line(q ? q.ar : r[1], q ? q.tr : r[2], (q ? q.en : r[3]) + (r[4] ? `. ${r[4]}` : '')).replace(/\n/g, ' '); });
  return [prep.length && `Practise saying\n${prep.map(x => line(x.ar, x.tr, x.en)).join('\n')}`, ask.length && `Please check this Arabic\n${ask.join('\n')}`].filter(Boolean).join('\n\n');
};

/* Files for one stage or one kind of Arabic. */
X.save = async (what, s, i) => {
  AL.toast(i !== undefined && s.stages[i].rows.length > 200 ? 'Making the file. A long stage can take half a minute.' : 'Making the file…'); await new Promise(r => setTimeout(r, 30));
  const A = E.review(), answers = { rows: A.rows, who: Object.fromEntries(Object.entries(A.who).map(([k, x]) => [k, x.v])) }, F = AL.reviewFiles, named = `${s.name}, stage ${i + 1}`;
  try {
    const f = what === 'space' ? await F.partXlsx(s.name, s.stages.map((x, j) => ({ name: `Stage ${j + 1} ${X.STAGES[j][0]}`, rows: x.rows })), answers)
      : what === 'stage' ? await F.partPdf('check', named, `${X.STAGES[i][0]}. Best checked by: ${s.who}. Tick one box for each row, and write a better version if it needs a change.`, s.stages[i].rows, answers)
      : await F.partPdf('translate', `${named}, worksheet`, `${X.STAGES[i][0]}. Write what each line means in English. The answers are at the end. Most of this Arabic is waiting for a teacher’s check.`, tasks(s, i));
    await AL.saveFile(f.name, f.data, f.type);
  } catch (e) { AL.toast(e.forUser ? e.message : 'The file couldn’t be made. Try again.'); }
};

/* ---------- Clicks ---------- */
const focus = sel => { const to = document.querySelector(sel); if (to) to.focus({ preventScroll: true }); };
document.addEventListener('click', async e => {
  const g = e.target.closest('[data-a=revtab],[data-a=revshow],[data-a=trmode],[data-a=trtutor]');
  if (g) {
    const a = g.dataset.a; opened = null;
    if (a === 'trmode') { const m = g.dataset.m; if (m !== mode()) location.hash = m === 'translate' ? 'teacher/translate' : 'teacher'; return; }
    if (a === 'revtab') { space = g.dataset.t; if (!countOf(`${space}.${stage}`)[1]) stage = 0; } else if (a === 'revshow') show = g.dataset.k; else tutor = g.dataset.v;
    AL.render(); return focus(`[data-a=${a}][aria-pressed=true]`);
  }
  const b = e.target.closest('[data-rv]'); if (!b || b.disabled) return; const a = b.dataset.rv;
  if (a === 'review') { space = tutor; stage = 0; opened = null; return; }
  if (a === 'pdf') return X.save('stage', cur(), stage);
  if (a === 'xlsx') return X.save('space', cur());
  if (a === 'sheet') return X.save('translate', cur(), stage);
  if (a === 'copy') { try { await navigator.clipboard.writeText(callText()); AL.toast('Copied. Paste it into your chat with the tutor.'); } catch (err) { AL.toast('Couldn’t copy here.'); } return; }
  if (a === 'stage') { stage = +b.dataset.i; opened = null; }
  else if (a === 'more') { const was = asking(), a0 = E.review().rows, s = spaces().find(x => x.id === tutor), todo = s.rows.filter(r => r[1] && !(a0[r[0]] || {}).v && !was.includes(r)); X.skip = (X.skip || new Set()); was.forEach(r => X.skip.add(r)); picks[tutor] = todo.filter(r => !X.skip.has(r)).sort((x, y) => !!y[4] - !!x[4]).slice(0, ASK); if (!picks[tutor].length) { X.skip.clear(); picks[tutor] = askRows(tutor); } }
  else if (a === 'start') { start(); window.scrollTo(0, 0); }
  else if (a === 'stop') run = null;
  else if (a === 'show') { run.typed = ''; run.state = 'shown'; }
  else if (a === 'next') {
    const r = run, q = r.qs[r.at], ok = b.dataset.ok === '1', first = r.at < r.n;
    if (first) { X.done(q.ref, ok); if (ok) r.right++; else r.again.push(q); }
    if (!ok) r.qs.push(q);
    r.at++; r.typed = ''; r.state = 'ask'; window.scrollTo(0, 0);
    if (r.at === r.qs.length) { E.award(r.right || 1, 'Translating'); E.checkBadges(); }
    E.save();
  }
  AL.render();
  focus({ stage: `[data-rv=stage][data-i="${stage}"]`, more: '[data-rv=more]', start: '#trin', next: '#trin,[data-rv=start]', show: '[data-rv=next]', stop: '[data-rv=start]' }[a]);
});
/* A set's rows are drawn only while it is open: there are hundreds in a stage. */
document.addEventListener('click', e => { const s = e.target.closest('.tset>summary'); if (!s) return; e.preventDefault(); const i = +s.parentNode.dataset.set; opened = opened === i ? -1 : i; AL.render(); focus(`.tset[data-set="${i}"]>summary`); const at = document.querySelector(`.tset[data-set="${i}"]`); if (at && at.getBoundingClientRect().top < 0) at.scrollIntoView(); });
document.addEventListener('input', e => { if (e.target.id === 'trin' && run) run.typed = e.target.value; });
const check = () => { if (!run || run.state !== 'ask') return; const q = run.qs[run.at]; run.typed = run.typed.trim(); if (!run.typed) return AL.toast('Type what you think it means, or choose Show me.'); run.state = X.right(run.typed, q.en) ? 'right' : 'compare'; AL.render(); focus('.pxbtns .btn'); };
document.addEventListener('submit', e => { if (e.target.id === 'trform') { e.preventDefault(); check(); } });
document.addEventListener('keydown', e => { if (e.target.id === 'trin' && e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); check(); } });
window.addEventListener('hashchange', () => { run = null; opened = null; picks = {}; X.skip = null; }, true);
})(window.AL = window.AL || {});
