/* Arabic lab: a phone call with Claude (on Talk). You speak, Claude answers aloud, and what to put right comes at the end, never in the middle.
   A turn goes: Claude thinks, speaks (E.sayDone), then the app listens (E.listen) until you have been quiet for a while. Where the app can't start listening by
   itself (claude.ai) there is a button to press, and where it can't hear Arabic at all (Windows, browsers) you type. */
(function (AL) {
const E = AL.E, esc = E.esc, I = AL.L.I, X = AL.call = {};
const HEAR = { quiet: 2500, wait: 12000, max: 45000 };
const TYPES = 'gender, the, verb, prep, order, idafa, plural, number, ending, neg, pronoun, spelling, word, missing';
const KIND = { egy: 'Egyptian Colloquial Arabic (Cairo), as people really talk, written in Arabic script with vowel marks where they help; use g for ج and a glottal stop for ق in the transliteration',
  lev: 'Levantine Colloquial Arabic (Damascus/Amman), written in Arabic script with vowel marks where they help', fusha: 'Modern Standard Arabic (Fuṣḥā), fully vowelled' };
const NAME = { fusha: 'Fuṣḥā', egy: 'Egyptian', lev: 'Levantine' };
let c = null;
const $ = s => document.querySelector(s), here = () => location.hash.slice(1).split('/')[0] === 'talk';
const draw = () => { if (here()) AL.render(); };
const mmss = s => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
const str = (x, max = 400) => typeof x === 'string' ? x.trim().slice(0, max) : '';
const said = () => c.msgs.filter(m => m.me).length;
const words = () => E.S().settings.callWords === 'on' || (c && c.noVoice);

/* ---------- asking Claude ---------- */
const json = async (prompt, opts) => {
  const r = await E.ask(prompt, Object.assign({ modelTier: 'default' }, opts)), t = String(r.text), a = t.indexOf('{'), b = t.lastIndexOf('}');
  if (a < 0 || b < a) throw new Error('no answer'); return JSON.parse(t.slice(a, b + 1));
};
X.json = json;
const trouble = X.trouble = e => e && e.code === 'rate_limited' ? 'Claude is busy. Wait a moment, then try again.' : e && e.code === 'not_granted' ? 'Claude isn’t allowed to answer here. Check your key or the page’s permissions.' : 'Couldn’t reach Claude.';
const prompt = () => `You are on a phone call with someone learning Arabic. Stay in your role and speak ${KIND[c.v]}.
Scene: ${c.scene.p.replace('Amman', c.v === 'egy' ? 'Cairo' : 'Amman')}
If the scene has parts, move to the next one by saying so in simple Arabic.
The learner's level: ${E.levelSummary()}
Rules: say ONE or two short sentences (at most 14 words in all), mostly with words the learner knows and at most one new word. Your words are read aloud by an Arabic voice, so "ar" holds only Arabic, with no English, brackets or stage directions. Usually end with a simple question, so that the learner can answer.
The learner's lines come from speech recognition, without vowel marks and sometimes misheard. Take the most likely meaning. If a line makes no sense, ask them to say it again, as someone would on the phone. Never correct them or comment on their Arabic during the call.
If the learner says goodbye, or after about ten of their turns, bring the call to a friendly end and set "end" to true.
"next" is one short thing the learner could say in answer.
Answer ONLY with JSON: {"ar": "...", "tr": "...", "en": "...", "end": false, "next": {"ar": "...", "tr": "...", "en": "..."}}

The call so far:
${c.msgs.map(m => m.me ? `Learner: ${m.text}` : `You: ${m.ar}`).join('\n') || '(The learner has just picked up. Greet them first.)'}`;

/* What to put right in what someone said. lines: [{ text, before }], before being what they were answering. Used by the 60-second answers too. */
X.check = async (lines, v, about, heard, note = '') => {
  const j = await json(`You are a careful Arabic teacher. A learner ${about}, in ${KIND[v]}.${note}
The learner's level: ${E.levelSummary()}
What they said, line by line${heard ? '. It comes from speech recognition, so there are no vowel marks, the spelling is the recogniser’s, and words may have been misheard' : ''}:
${lines.map((l, i) => `${l.before ? `(Asked: ${l.before})\n` : ''}${i + 1}. ${l.text}`).join('\n')}

List what most needs putting right: at most six, the most useful first. Only real mistakes of grammar, word choice, a missing word, or English used where an Arabic word was needed. Leave out missing vowel marks, punctuation, and forms that are normal in this kind of Arabic.${heard ? ' Leave out spelling, and anything that looks like a recognition error rather than the learner’s own mistake.' : ''} If there is nothing real to correct, return an empty list. Do not invent mistakes.
For each one:
- "n": the number of the line
- "said": the learner's sentence or phrase, copied exactly
- "wrong": only the wrong words, copied exactly from it
- "ar", "tr", "en": the whole corrected sentence, vowelled, with its transliteration and meaning
- "right", "rightTr", "rightEn": only the one to four corrected words, copied exactly from "ar"
- "type": one of ${TYPES}
- "why": one short, plain English sentence
- "other": a wrong but believable alternative to "right", or ""
"good" is one specific thing they did well, in one plain English sentence. "better" is up to two natural sentences they could use next time.
Answer ONLY with JSON: {"good": "...", "fixes": [{"n": 1, "said": "...", "wrong": "...", "ar": "...", "tr": "...", "en": "...", "right": "...", "rightTr": "...", "rightEn": "...", "type": "...", "why": "...", "other": ""}], "better": [{"ar": "...", "tr": "...", "en": "..."}]}`, { maxTokens: 3500 });
  const list = x => Array.isArray(x) ? x.filter(y => y && str(y.ar)) : [];
  return { good: str(j.good), fixes: list(j.fixes).slice(0, 6).map(f => Object.fromEntries(['said', 'wrong', 'ar', 'tr', 'en', 'right', 'rightTr', 'rightEn', 'type', 'why', 'other'].map(k => [k, str(f[k])]))),
    better: list(j.better).slice(0, 2).map(f => ({ ar: str(f.ar), tr: str(f.tr), en: str(f.en) })) };
};
/* Send mistakes to the mistake notebook, if this app has one. Returns how many it kept. */
X.keep = (fixes, from, v) => {
  if (!AL.mistakes || !AL.mistakes.add || !fixes.length) return 0;
  try { return AL.mistakes.add(fixes.map(f => ({ type: f.type, wrong: f.wrong || f.said, right: f.right, tr: f.rightTr, en: f.rightEn, why: f.why, line: f.ar, lineTr: f.tr, lineEn: f.en, other: f.other })), { from, kind: v }) || 0; } catch (e) { return 0; }
};
/* The corrections, as shown after a call and after a 60-second answer. */
X.report = (r, kept) => {
  const say = AL.parts.say, line = f => `<div class="cfix-r"><div><span class="ar" lang="ar">${esc(f.ar)}</span>${f.tr ? `<span class="tr">${esc(f.tr)}</span>` : ''}<span>${esc(f.en)}</span></div>${say(f.ar)}</div>`;
  return `${r.good ? `<p class="cgood">${esc(r.good)}</p>` : ''}
  ${r.fixes.length ? `<h3>${r.fixes.length === 1 ? 'One thing' : `${r.fixes.length} things`} to put right</h3><ol class="cfixes">${r.fixes.map(f => `<li>${f.said ? `<p class="cfix-s"><span class="mut">You said</span> <span class="ar" lang="ar" dir="auto">${esc(f.said)}</span></p>` : ''}${line(f)}${f.why ? `<p class="mut">${esc(f.why)}</p>` : ''}</li>`).join('')}</ol>` : '<p>Claude found nothing to put right.</p>'}
  ${r.better.length ? `<h3>To say next time</h3><ul class="cfixes">${r.better.map(f => `<li>${line(f)}</li>`).join('')}</ul>` : ''}
  <p class="mut">Claude can be wrong, and speech recognition can mishear you, so ask a teacher about anything that looks odd.${kept && AL.mistakes ? ` ${kept === 1 ? 'One is' : `${kept} are`} in your <a href="#mistakes">mistake notebook</a>.` : ''}</p>`;
};
const lines = r => [...r.fixes, ...r.better].map(f => ({ ar: f.ar, tr: f.tr, en: f.en }));
X.practise = (r, back) => AL.shadow.open({ title: 'Your corrected sentences', lines: lines(r), back });

/* ---------- the call ----------
   c.turn changes whenever something new begins, so an answer or a sound from before is ignored. */
const go = phase => { c.turn++; c.phase = phase; c.heard = ''; E.busy = ['ring', 'think', 'speak', 'listen'].includes(phase); return c.turn; };
const still = (k, turn) => c === k && c.turn === turn;
X.start = (scene, v) => {
  E.initTTS(); c = { scene, v, msgs: [], secs: 0, from: Date.now(), turn: 0, phase: '', hint: false, noMic: !E.canDictate(), silent: 0 };
  think();
};
const think = async () => {
  const k = c, turn = go(c.msgs.length ? 'think' : 'ring'); c.hint = false; draw();
  try {
    const j = await json(prompt(), { maxTokens: 700 }); if (!still(k, turn)) return;
    if (!str(j.ar)) throw new Error('no line');
    const n = j.next || {};
    c.msgs.push({ ar: str(j.ar), tr: str(j.tr), en: str(j.en), end: j.end === true && said() > 1, next: str(n.ar) ? { ar: str(n.ar), tr: str(n.tr), en: str(n.en) } : null });
    speak();
  } catch (e) { if (!still(k, turn)) return; go('lost'); c.problem = trouble(e); draw(); }
};
const last = () => c.msgs.filter(m => !m.me).pop();
const speak = async slow => {
  const k = c, turn = go('speak'), m = last(); draw(); focus();
  const ok = await E.sayDone(m.ar, { slow }); if (!still(k, turn)) return;
  if (!ok && !k.noVoice) k.noVoice = true;   /* nothing was heard, so show it */
  if (m.end) return end(); listen();
};
const listen = async () => {
  const k = c; if (c.noMic) { go('type'); draw(); const i = $('#callin'); if (i) i.focus(); return; }
  const turn = go('listen'); let text = '', to = 'tap';
  /* First, straight from the press: claude.ai only listens then. */
  const p = E.listen(t => { if (!still(k, turn)) return; k.heard = t; const h = $('#callheard'); if (h) h.textContent = t; }, null, HEAR);
  draw(); focus();
  try { text = await p; if (!text) k.silent++; } catch (e) { if (e && (e.code === 'not_granted' || e.code === 'unavailable')) { to = 'type'; k.noMic = true; } else if (!e || e.code !== 'no_gesture') k.silent++; }
  if (!still(k, turn)) return;
  if (text) { k.silent = 0; return reply(text, true); }
  go(to); draw(); focus();
};
const reply = (text, heard) => { c.msgs.push({ me: true, text, heard }); think(); };
const time = () => c.secs + (c.from ? Math.round((Date.now() - c.from) / 1000) : 0);
const hush = () => { E.quiet(); E.stopListening(); };
const stopClock = () => { c.secs = time(); c.from = 0; };
const end = async () => {
  hushAs('marking'); stopClock();
  if (!said()) { c = null; E.busy = false; return draw(); }
  const n = said(); E.award(3 * Math.min(n, 10), 'Phone call: ' + c.scene.t); if (n >= 3) E.stepDone('say'); E.save();
  mark();
};
/* Change what is happening first, so that stopping the sound or the microphone doesn't set off the next step. */
const hushAs = phase => { const t = go(phase); hush(); return t; };
const mark = async () => {
  const k = c, turn = go('marking'), ls = []; draw(); window.scrollTo(0, 0);
  c.msgs.forEach((m, i) => { if (m.me) ls.push({ text: m.text, before: i ? (c.msgs[i - 1].ar || '') : '' }); });
  try {
    const r = await X.check(ls, c.v, `has just had a phone call for practice (scene: ${c.scene.t})`, c.msgs.some(m => m.heard)); if (!still(k, turn)) return;
    c.report = r; c.kept = X.keep(r.fixes, 'call', c.v);
    E.callDone({ t: Date.now(), s: c.scene.id, v: c.v, secs: c.secs, n: said(), good: r.good, fixes: r.fixes.map(({ said, ar, tr, en, why }) => ({ said, ar, tr, en, why })) }); E.save();
    go('done');
  } catch (e) { if (!still(k, turn)) return; go('failed'); c.problem = trouble(e); }
  draw(); focus();
};
X.pause = () => { if (!c || ['paused', 'marking', 'done', 'failed'].includes(c.phase)) return; hushAs('paused'); stopClock(); };
const resume = () => { c.from = Date.now(); const m = c.msgs[c.msgs.length - 1]; if (!m || m.me) think(); else speak(); };

/* ---------- the screen ---------- */
const focus = () => { const b = $('.callcard .btn.p'); if (b && document.activeElement === document.body) b.focus({ preventScroll: true }); };
const STATE = { ring: 'Ringing…', think: 'One moment…', speak: 'Listen', listen: 'Your turn. Speak now.', tap: 'Your turn', type: 'Your turn', paused: 'The call is on hold', lost: 'The line dropped' };
X.on = () => !!c;
X.last = () => (E.S().calls || []).slice(-1)[0] || null;
X.page = () => {
  const k = c, head = `<div class="ctop"><div><p class="over">${NAME[k.v]}</p><h2>${esc(k.scene.t)}</h2></div><span class="ctime" id="calltime">${mmss(time())}</span></div>`;
  if (k.phase === 'marking') return `<div class="card callcard">${head}<p role="status">Claude is going through what you said…</p></div>`;
  if (k.phase === 'failed') return `<div class="card callcard">${head}<p role="status">${esc(k.problem)} Your call is still here, so the corrections can be asked for again.</p><div class="row"><button class="btn p" data-call="mark">Try again</button><button class="btn" data-call="close">Close</button></div></div>${script(k)}`;
  if (k.phase === 'done') return `<div class="card callcard">${head}<p class="mut">You spoke ${said()} ${said() === 1 ? 'time' : 'times'}.</p>${X.report(k.report, k.kept)}
    <div class="row">${lines(k.report).length ? '<button class="btn p" data-call="practise">Practise these aloud</button>' : ''}<button class="btn${lines(k.report).length ? '' : ' p'}" data-call="again">Call again</button><button class="btn" data-call="close">Done</button>${AL.steps.back()}</div></div>${script(k)}`;
  const m = last(), ph = k.phase, live = ['speak', 'listen', 'tap', 'type'].includes(ph);
  const main = { speak: k.noMic ? '' : '<button class="btn p" data-call="answer">Answer now</button>', listen: '<button class="btn p" data-call="said">I’ve finished</button>', tap: `<button class="btn p" data-call="answer">${I('mic')} Tap to speak</button>`, paused: '<button class="btn p" data-call="resume">Carry on</button>', lost: '<button class="btn p" data-call="resume">Try again</button>' }[ph] || '';
  return `<div class="card callcard">${head}
    <div class="cface ${ph}" aria-hidden="true">${I(ph === 'listen' || ph === 'tap' ? 'mic' : 'play')}</div>
    <p class="cstate" role="status">${STATE[ph] || ''}</p>
    ${ph === 'lost' ? `<p>${esc(k.problem)}</p>` : ''}${ph === 'tap' && k.silent ? `<p class="mut">${k.silent > 1 ? 'Nothing was heard again. You can type instead.' : 'Nothing was heard. Take your time.'}</p>` : ''}
    ${ph === 'listen' ? `<p class="ar cheard" id="callheard" lang="ar" dir="rtl">${esc(k.heard)}</p>` : ''}
    ${m && live && words() ? `<div class="cline"><span class="ar" lang="ar">${esc(m.ar)}</span>${m.tr ? `<span class="tr">${esc(m.tr)}</span>` : ''}</div>` : ''}
    ${ph === 'type' ? `<form id="callf" class="row" autocomplete="off"><input type="text" id="callin" lang="ar" dir="auto" placeholder="Say it aloud, then type it" aria-label="Your answer"><button class="btn p">Send</button></form>` : ''}
    ${main ? `<div class="row">${main}</div>` : ''}
    ${m && live && k.hint ? `<div class="chint"><p><b>They said:</b> ${esc(m.en)}</p>${m.next ? `<p><b>You could say:</b> <span class="ar" lang="ar">${esc(m.next.ar)}</span> <span class="tr">${esc(m.next.tr)}</span> ${esc(m.next.en)}</p>` : ''}</div>` : ''}
    <div class="row cmore">${m && live ? `<button class="btn sm" data-call="repeat">Say it again</button><button class="btn sm" data-call="slow">Slower</button><button class="btn sm" data-call="hint" aria-pressed="${k.hint}">${k.hint ? 'Hide help' : 'Help'}</button>${k.noVoice ? '' : `<button class="btn sm" data-call="words" aria-pressed="${words()}">${words() ? 'Hide the words' : 'Show the words'}</button>`}` : ''}${(ph === 'tap' || ph === 'listen') ? '<button class="btn sm" data-call="type">Type instead</button>' : ''}${ph === 'type' && E.canDictate() ? '<button class="btn sm" data-call="voice">Speak instead</button>' : ''}<button class="btn sm chang" data-call="end">Hang up</button></div>
    ${!E.canDictate() && !k.msgs.some(m => m.me) && live ? '<p class="mut cnote">This version can’t hear Arabic. Say your answer aloud first, then type it.</p>' : ''}</div>`;
};
const script = k => `<details class="card cscript"><summary>Everything that was said</summary>${k.msgs.map(m => m.me ? `<div class="msg me" dir="auto">${esc(m.text)}</div>` : `<div class="msg"><span class="ar" lang="ar">${esc(m.ar)}</span>${m.tr ? `<div class="tr">${esc(m.tr)}</div>` : ''}<div>${esc(m.en)}</div></div>`).join('')}</details>`;
/* Under the scenes: the way back to the last call's corrections. */
let old = false;
X.recent = title => {
  const r = X.last(); if (!r) return '';
  return `<details class="card cscript"${old ? ' open' : ''}><summary data-call="old">Your last call: ${esc(title(r.s))}, ${r.fixes.length === 1 ? 'one correction' : `${r.fixes.length} corrections`}</summary>${X.report({ good: r.good || '', fixes: r.fixes, better: [] })}</details>`;
};

document.addEventListener('click', e => {
  const b = e.target.closest('[data-call]'); if (!b) return; const a = b.dataset.call;
  if (a === 'old') { old = !b.parentElement.open; return; }
  if (!c) return;
  if (a === 'answer') { c.turn++; listen(); }
  else if (a === 'said') E.stopListening();
  else if (a === 'repeat' || a === 'slow') { hushAs('speak'); speak(a === 'slow'); }
  else if (a === 'hint') { c.hint = !c.hint; draw(); }
  else if (a === 'words') { E.S().settings.callWords = words() ? 'off' : 'on'; E.save(); draw(); }
  else if (a === 'type') { hushAs('type'); c.noMic = true; listen(); }
  else if (a === 'voice') { c.noMic = false; c.silent = 0; listen(); }
  else if (a === 'resume') resume();
  else if (a === 'end') end();
  else if (a === 'mark') mark();
  else if (a === 'practise') X.practise(c.report, 'talk');
  else if (a === 'again') X.start(c.scene, c.v);
  else if (a === 'close') { c = null; E.busy = false; draw(); }
});
document.addEventListener('submit', e => { if (e.target.id !== 'callf') return; e.preventDefault(); const t = $('#callin').value.trim(); if (t && c && c.phase === 'type') reply(t); });
setInterval(() => { const t = $('#calltime'); if (t && c && c.from) t.textContent = mmss(time()); }, 1000);
/* Going to another page puts the call on hold. */
window.addEventListener('hashchange', () => { if (!here()) X.pause(); }, true);
})(window.AL = window.AL || {});
