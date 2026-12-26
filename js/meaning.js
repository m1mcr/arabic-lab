/* Arabic lab: meanings in place. Point at an Arabic word to see what it means; select a phrase or some verses to read them in English.
   AL.mkMeaning is the dictionary (no page needed, so the checks can read it). The rest shows it on the page. */
(function (AL) {
const ARABIC = /[ء-ي]/, EDGE = /^[^ء-يٱ]+|[^ء-يٱً-ْٰۖ-ۭ]+$/g;
/* A word with its vowels, but without the ending that changes with its place in the sentence. مَنْ (who) and مِنْ (from) stay apart. */
const strict = s => String(s).replace(EDGE, '').normalize('NFC').replace(/[ٰـْۖ-ۭ]/g, '').replace(/ٱ/g, 'ا').replace(/[ً-ِ]+$/, '');

/* The same with its ending kept, because the ending is all that tells katabta (you wrote) from katabtu (I wrote). */
const exact = s => String(s).replace(EDGE, '').normalize('NFC').replace(/[ٰـْۖ-ۭ]/g, '').replace(/ٱ/g, 'ا');
/* "he", "to write", present → "he writes" */
const PAST = { write: 'wrote', drink: 'drank', understand: 'understood', go: 'went', 'go out': 'went out', draw: 'drew', know: 'knew', read: 'read', say: 'said', 'come down': 'came down', come: 'came', 'come back': 'came back', break: 'broke', find: 'found',
  take: 'took', make: 'made', pay: 'paid', see: 'saw', hear: 'heard', buy: 'bought', sell: 'sold', steal: 'stole', put: 'put', forget: 'forgot', think: 'thought', lose: 'lost', teach: 'taught', hide: 'hid', leave: 'left', stop: 'stopped', chop: 'chopped' }, WHOM = { m: 'to a man', f: 'to a woman', pl: 'to several people' };
const inEnglish = (who, verb, past, more) => {
  const v = verb.replace(/^to /, ''), [, p, x] = who.match(/^(\S+)(?: \((\w+)\))?/), one = p === 'he' || p === 'she';
  const [w, ...rest] = v.split(' '), s = /[^aeiou]y$/.test(w) ? w.slice(0, -1) + 'ies' : /(o|s|sh|ch|x)$/.test(w) ? w + 'es' : w + 's';
  const form = v === 'be' ? (past ? (one || p === 'I' ? 'was' : 'were') : one ? 'is' : p === 'I' ? 'am' : 'are') : past ? PAST[v] || (/[^aeiou]y$/.test(v) ? v.slice(0, -1) + 'ied' : /e$/.test(v) ? v + 'd' : v + 'ed') : one ? [s, ...rest].join(' ') : v;
  const note = [WHOM[x], more].filter(Boolean).join(', '); return `${p} ${form}${note ? ` (${note})` : ''}`;
};

AL.verbEn = inEnglish;
AL.mkMeaning = (D, norm, freq) => {
  const byForm = new Map(), byLetters = new Map(), byExact = new Map(), trOf = new Map(), trExact = new Map(), said = new Map(), dict = new Map();
  let longest = 2;
  const words = s => String(s).split(/\s+/).filter(t => norm(t));
  const put = (ar, en, tr) => { const x = { en, tr: tr || '' }, k = strict(ar), n = norm(ar); if (!byForm.has(k)) byForm.set(k, x); if (!byLetters.has(n)) byLetters.set(n, x); };
  /* A phrase with its English. When the Arabic and the transliteration have the same number of words, each word's reading is known too. */
  const phrase = (ar, tr, en, extra) => {
    const ws = words(ar), ts = String(tr || '').split(/\s+/).filter(Boolean); if (ws.length < 2) return;
    if (ts.length === ws.length) ws.forEach((w, i) => { const k = strict(w), t = ts[i].replace(/^[(“]+|[.,?!;:)”]+$/g, ''); if (!trOf.has(k)) trOf.set(k, t); if (!trExact.has(exact(w))) trExact.set(exact(w), t); });
    const k = ws.map(norm).join(' '); if (en && !said.has(k)) { said.set(k, Object.assign({ en, tr }, extra)); longest = Math.max(longest, ws.length); }
  };
  const item = x => words(x.ar).length > 1 ? phrase(x.ar, x.tr, x.en) : put(x.ar, x.en, x.tr);

  Object.values(D.SURAS).forEach(s => s.ayat.forEach((ay, i) => phrase(ay.map(w => w[0]).join(' '), ay.map(w => w[1]).join(' '), s.verses[i], { quran: true })));
  Object.values(D.VOCAB).forEach(list => list.forEach(item));
  D.ROOTS.forEach(r => r.words.forEach(item)); D.QWORDS.forEach(item); D.PRAYER.forEach(item);
  const only = (ar, en, tr) => { const k = exact(ar); if (!byExact.has(k)) byExact.set(k, { en, tr: tr || '' }); put(ar, en, tr); };
  D.WORDS.forEach(([ar, tr, en]) => only(ar, en, tr));
  Object.values(D.LETTER_EX).forEach(x => put(x[0], x[2], x[1])); D.PAIRS.forEach(p => { item(p.a); item(p.b); });
  D.CONJS.forEach(c => c.rows.forEach(r => { put(r[0], r[1]); [[2, true], [4, false], [6, false, 'Egyptian']].forEach(([i, past, more]) => { if (r[i]) only(r[i], inEnglish(r[1], c.en, past, more), r[i + 1]); }); }));
  D.WEAKV.forEach(v => v.f.forEach(f => item({ ar: f[1], tr: f[2], en: f[0] })));
  D.THREE.forEach(t => [1, 3, 5].forEach(i => item({ ar: t[i], tr: t[i + 1], en: t[0] })));
  D.REGISTER.forEach(r => r.rows.forEach(x => phrase(x[1], x[2], r.en)));
  D.GRAMMAR.forEach(g => g.ex.forEach(x => item({ ar: x[0], tr: x[1], en: x[2] })));
  D.STORIES.forEach(st => {
    st.lines.forEach(([, ar, tr, en]) => {
      phrase(ar, tr, en);
      /* A line of several sentences: each one on its own as well. */
      const cut = s => s.split(/(?<=[.!?؟])\s+/), a = cut(ar), t = cut(tr), e = cut(en);
      if (a.length > 1 && a.length === t.length && a.length === e.length) a.forEach((x, i) => phrase(x, t[i], e[i]));
    });
    (st.words || []).forEach(([ar, tr, en, ex, exTr, exEn]) => { put(ar, en, tr); phrase(ex, exTr, exEn); });
    Object.entries(st.g).forEach(([ar, en]) => { if (!byForm.has(strict(ar))) byForm.set(strict(ar), { en, tr: '' }); });
  });
  Object.values(D.SURAS).forEach(s => s.ayat.forEach(ay => ay.forEach(w => put(w[0], w[2], w[1]))));
  Object.entries(D.GLOSS).forEach(([ar, en]) => put(ar, en));
  (freq || []).forEach(r => { const k = norm(r[0]); if (r[1] && !dict.has(k) && !/\b(verbal noun|elative|plural|singular|dual|masculine|feminine) .*\bof\b|^Used with/i.test(r[1])) dict.set(k, r[1]); });

  const pieces = D.mkLookup(D, norm);
  /* What one word means: { en, tr, from?, dict? }, or null. gloss: the story's own word list, when the word is in a story. */
  const word = (raw, gloss) => {
    const k = strict(raw), n = norm(raw); if (n.length < 2) return null;
    const done = x => ({ ar: raw.replace(EDGE, ''), en: x.en, tr: trExact.get(exact(raw)) || x.tr || trOf.get(k) || '', from: x.from, dict: !!x.dict });
    const course = () => { const p = pieces(raw.replace(EDGE, ''), gloss)[0]; return p && p.en && p.src !== 'phrase' ? { en: p.en, tr: p.tr, from: p.src === 'form' && p.base ? p.base : null } : null; };
    let x = (gloss && course()) || byExact.get(exact(raw)) || byForm.get(k) || course() || byLetters.get(n);
    if (!x) for (const cut of ['', 'ال', 'و', 'وال', 'ف', 'ب', 'بال', 'ل']) if (n.startsWith(cut) && n.length > cut.length + 1 && dict.has(n.slice(cut.length))) { x = { en: dict.get(n.slice(cut.length)), dict: true }; break; }
    return x ? done(x) : null;
  };
  /* What a phrase means, in the largest pieces the app has English for. whole: every piece is a full phrase, so the English reads naturally. */
  const read = (text, gloss, known) => {
    const ws = words(text), ks = ws.map(norm), out = [];
    for (let i = 0; i < ws.length;) {
      let n = Math.min(longest, ws.length - i), hit = null;
      for (; n > 1; n--) if ((hit = said.get(ks.slice(i, i + n).join(' ')))) break;
      if (hit) { out.push(Object.assign({ ar: ws.slice(i, i + n).join(' '), phrase: true }, hit)); i += n; continue; }
      out.push((known && known[i]) || word(ws[i], gloss) || { ar: ws[i], en: '', tr: trOf.get(strict(ws[i])) || '' }); i++;
    }
    return { parts: out, whole: out.length > 0 && out.every(p => p.phrase) };
  };
  return { word, read, words };
};

if (typeof document === 'undefined' || !AL.E) return;

/* ---------- on the page ---------- */
const E = AL.E, D = AL.D, esc = E.esc;
const AR = '.ar,.ayah,.stext', OFF = '.run,.run-off,input,textarea,[aria-hidden=true],.logo,#mean,#means';
let M = null; const book = () => { if (!M) { M = AL.mkMeaning(D, E.norm, window.AL_FREQ); AL.load.file('freq'); } return M; };
document.addEventListener('al-file', e => { if (e.detail === 'freq') M = null; });   /* the rest of the word list is here (js/load.js) */
const showTr = () => E.S().settings.hoverTr !== false;
const arabicIn = el => el && !el.closest(OFF) ? el.closest(AR) : null;
const story = el => { const b = el.closest('[data-story]'); const st = b && D.STORIES.find(x => x.id === b.dataset.story); return st ? st.g : null; };
/* A page can give its own meanings, which win over the dictionary:
   - a word: <span data-en="…" data-tr="…">
   - a whole line or verse: data-line-en, data-line-tr and data-source on the element with class ar, ayah or stext. Used when all of it is selected.
   A word of the two suras in js/data.js knows its own meaning there. */
const inSura = el => {
  const own = el.closest('[data-en]'); if (own) return { ar: own.textContent.trim(), en: own.dataset.en, tr: own.dataset.tr || '' }; const b = el.closest('.w[data-ai]'), s = b && D.SURAS[b.closest('[data-sura]').dataset.sura]; const w = s && s.ayat[b.dataset.ai][b.dataset.wi]; return w ? { ar: w[0], en: w[2], tr: w[1], root: w[3] } : null; };

const tip = document.createElement('div'); tip.id = 'mean'; tip.hidden = true; tip.setAttribute('role', 'tooltip'); document.body.appendChild(tip);
const box = document.createElement('div'); box.id = 'means'; box.hidden = true; box.setAttribute('role', 'region'); box.setAttribute('aria-label', 'Meaning of what you selected'); document.body.appendChild(box);
const mark = r => { if (!window.CSS || !CSS.highlights) return; if (r) CSS.highlights.set('mean', new Highlight(r)); else CSS.highlights.delete('mean'); };
/* Above what it explains, or below when there is no room, and never off the side. */
const place = (el, r, below) => {
  el.hidden = false; const w = el.offsetWidth, h = el.offsetHeight, up = r.top - h - 8, down = r.bottom + 8;
  const y = below ? (down + h < innerHeight - 8 ? down : up) : (up > 8 ? up : down);
  el.style.left = Math.max(8, Math.min(innerWidth - w - 8, r.left + r.width / 2 - w / 2)) + 'px'; el.style.top = Math.max(8, Math.min(innerHeight - h - 8, y)) + 'px';
};
let at = null, wait = 0;
const hideTip = () => { clearTimeout(wait); at = null; tip.hidden = true; mark(null); };
const isWord = c => c !== undefined && !/\s/.test(c);
/* The Arabic word under the pointer, as a range. */
const wordAt = (x, y) => {
  const el = document.elementFromPoint(x, y); if (!arabicIn(el)) return null;
  let node, i; if (document.caretPositionFromPoint) { const p = document.caretPositionFromPoint(x, y); node = p && p.offsetNode; i = p && p.offset; } else { const p = document.caretRangeFromPoint(x, y); node = p && p.startContainer; i = p && p.startOffset; }
  if (!node || node.nodeType !== 3 || !arabicIn(node.parentElement)) return null;
  /* A word written in more than one colour is still one word. */
  const whole = node.parentElement.closest('[data-word]'); if (whole) { const r = document.createRange(); r.selectNodeContents(whole); return r; }
  const s = node.data; if (!isWord(s[i]) && isWord(s[i - 1])) i--;
  let a = i, b = i; while (a > 0 && isWord(s[a - 1])) a--; while (b < s.length && isWord(s[b])) b++;
  if (!ARABIC.test(s.slice(a, b))) return null;
  const r = document.createRange(); r.setStart(node, a); r.setEnd(node, b); const q = r.getBoundingClientRect();
  return x >= q.left - 3 && x <= q.right + 3 && y >= q.top - 3 && y <= q.bottom + 3 ? r : null;
};
const tipFor = r => {
  const c = r.startContainer, el = c.nodeType === 3 ? c.parentElement : c, x = inSura(el) || book().word(r.toString(), story(el)); if (!x) return hideTip();
  tip.innerHTML = `<b>${esc(x.en)}</b>${showTr() && x.tr ? `<span class="tr">${esc(x.tr)}</span>` : ''}${x.from ? `<small>from <span lang="ar" dir="rtl">${esc(x.from.ar)}</span>, ${esc(x.from.en)}</small>` : ''}${x.dict ? '<small>From a dictionary, not checked</small>' : ''}${!inSura(el) && AL.senses ? AL.senses.also(r.toString(), x.en) : ''}${AL.tajweed ? AL.tajweed.about(el.closest('.w')) : ''}`;
  mark(r); place(tip, r.getBoundingClientRect());
};
document.addEventListener('pointermove', e => {
  if (e.pointerType === 'touch' || e.buttons || !box.hidden) return at && hideTip();
  const r = wordAt(e.clientX, e.clientY); if (!r) return at && hideTip();
  if (at && at.startContainer === r.startContainer && at.startOffset === r.startOffset) return;
  hideTip(); at = r; wait = setTimeout(() => at === r && r.startContainer.isConnected && tipFor(r), 120);
});
document.documentElement.addEventListener('pointerleave', hideTip);
/* With a finger there is no pointing, so a tap does it. Words that already do something when tapped keep doing that.
   A mouse click does the same on a page that gives its own meanings, such as the Qur'an reader. */
document.addEventListener('click', e => { if ((e.pointerType !== 'touch' && !e.target.closest('[data-en]')) || !box.hidden) return; const r = !e.target.closest('button,a,[role=button]') && wordAt(e.clientX, e.clientY); hideTip(); if (r) { at = r; tipFor(r); } });

/* The Arabic inside the selection, one entry per line of the page, in whole words. */
const picked = () => {
  const sel = getSelection(); if (!sel.rangeCount || sel.isCollapsed) return null;
  const range = sel.getRangeAt(0), root = range.commonAncestorContainer, lines = []; let last = null;
  const walk = document.createTreeWalker(root.nodeType === 3 ? root.parentNode : root, NodeFilter.SHOW_TEXT);
  for (let n = walk.nextNode(); n; n = walk.nextNode()) {
    if (!range.intersectsNode(n) || !ARABIC.test(n.data) || n.parentElement.closest('button,.spk')) continue;
    const line = arabicIn(n.parentElement); if (!line || !line.getClientRects().length) continue;
    let a = n === range.startContainer ? range.startOffset : 0, b = n === range.endContainer ? range.endOffset : n.length; if (a >= b) continue;
    while (a > 0 && isWord(n.data[a]) && isWord(n.data[a - 1])) a--; while (b < n.length && isWord(n.data[b - 1]) && isWord(n.data[b])) b++;
    const whole = n.parentElement.closest('[data-word]'); if (whole && whole === last) continue; last = whole;
    const text = whole ? whole.textContent : n.data.slice(a, b), ws = book().words(text); if (!ws.length) continue;
    const own = inSura(n.parentElement); let L = lines[lines.length - 1];
    if (!L || L.el !== line) lines.push(L = { el: line, text: '', known: [], gloss: story(line) });
    ws.forEach(() => L.known.push(own)); L.text += ' ' + text;
  }
  return lines.length ? { range, lines } : null;
};
let now = null;
const hideBox = () => { if (now && now.card) mark(null); box.hidden = true; now = null; };
/* A page's own card about one word, in the same place. */
const card = (range, html) => { hideTip(); now = { range, card: performance.now() }; box.innerHTML = html; place(box, range.getBoundingClientRect(), true); mark(range); };
const drawBox = () => {
  const { lines, ai } = now, tr = showTr(), full = l => l.el.dataset.lineEn && l.known.length === book().words([...l.el.childNodes].map(n => n.textContent).join(' ')).length;
  const all = lines.map(l => full(l) ? { whole: true, parts: [{ phrase: true, en: l.el.dataset.lineEn, tr: l.el.dataset.lineTr }] } : book().read(l.text, l.gloss, l.known)), sources = [...new Set(lines.filter(full).map(l => l.el.dataset.source).filter(Boolean))], whole = all.every(x => x.whole), n = all.reduce((c, x) => c + x.parts.length, 0);
  const one = n === 1, quran = all.some(x => x.parts.some(p => p.quran)) || lines.some(l => l.known.some(Boolean));
  const en = p => p.en || '…', chip = p => `<span class="mw"><span lang="ar" dir="rtl">${esc(p.ar)}</span><b>${esc(en(p))}</b>${tr && p.tr ? `<i>${esc(p.tr)}</i>` : ''}</span>`;
  const natural = x => `<p class="men">${esc(x.parts.map(en).join(' '))}</p>${tr ? `<p class="tr">${esc(x.parts.map(p => p.tr).filter(Boolean).join(' '))}</p>` : ''}`;
  box.innerHTML = `<div class="mbody">${ai && ai.en ? `<p class="men">${esc(ai.en)}</p>` : ''}${all.map(x => x.whole || one ? natural(x) : `<div class="mws" dir="rtl">${x.parts.map(chip).join('')}</div>`).join('')}</div>
    ${!whole && !one ? `<p class="mut">${ai && ai.en ? 'Translated by Claude, with each word below.' : 'Word by word: the app has no English for this whole phrase.'}</p>` : ''}${sources.map(x => `<p class="mut">${esc(x)}</p>`).join('')}${quran && !sources.length ? `<p class="mut">${all.every(x => x.parts.every(p => p.quran)) ? 'Saheeh International, version 1.1.2, QuranEnc.com' : 'Word meanings written for study. Check them against a published translation.'}</p>` : ''}
    <div class="row"><button class="btn sm" data-a="say" data-t="${esc(lines.map(l => l.text.trim()).join('. '))}">Play</button><button class="btn sm" data-mean="tr" aria-pressed="${tr}">Transliteration: ${tr ? 'on' : 'off'}</button>${!whole && !one && !(ai && ai.en) && E.canAI() ? `<button class="btn sm" data-mean="ai" ${ai ? 'disabled' : ''}>${ai ? (ai.err ? 'Couldn’t reach Claude' : 'Translating…') : 'Translate with Claude'}</button>` : ''}<button class="btn sm" data-mean="x">Close</button></div>`;
  place(box, now.range.getBoundingClientRect(), true);
};
const readSelection = since => {
  const p = picked(); if (!p && now && now.card >= since) return; if (!p) return hideBox();
  if (now && now.key === String(getSelection())) return;
  if (p.lines.reduce((n, l) => n + l.known.length, 0) > 120) return hideBox();
  hideTip(); now = Object.assign(p, { key: String(getSelection()) }); drawBox();
};
box.addEventListener('pointerdown', e => e.preventDefault()); box.addEventListener('mousedown', e => e.preventDefault());
box.addEventListener('click', async e => {
  const b = e.target.closest('[data-mean]'); if (e.target.closest('a')) return hideBox(); if (!b || !now) return; const a = b.dataset.mean;
  if (a === 'x') { mark(null); getSelection().removeAllRanges(); return hideBox(); }
  if (a === 'tr') { E.S().settings.hoverTr = !showTr(); E.save(); return drawBox(); }
  const mine = now; mine.ai = {}; drawBox();
  try { const r = await E.ask(`Translate this Arabic into plain, natural English. Reply with the translation only.\n\n${mine.lines.map(l => l.text.trim()).join('\n')}`); mine.ai.en = String(r.text || '').trim(); if (!mine.ai.en) mine.ai.err = true; } catch (err) { mine.ai.err = true; }
  if (now === mine) drawBox();
});
['pointerup', 'keyup'].forEach(t => document.addEventListener(t, e => { if (e.key !== 'Escape' && !box.contains(e.target)) setTimeout(readSelection, 0, e.timeStamp); }));
/* On a phone the selection is changed with its handles, which send no pointer events. */
let still = 0; document.addEventListener('selectionchange', () => { if (getSelection().isCollapsed) { if (now) hideBox(); return; } if (matchMedia('(pointer:coarse)').matches) { clearTimeout(still); still = setTimeout(readSelection, 400); } });
document.addEventListener('keydown', e => { if (e.key === 'Escape') { hideTip(); hideBox(); } });
window.addEventListener('scroll', () => { hideTip(); if (now) { if (now.range.startContainer.isConnected) place(box, now.range.getBoundingClientRect(), true); else hideBox(); } }, true);
/* For pages that build their own lines: what the dictionary knows, and whether transliteration is on. */
AL.meaning = { card, word: (ar, gloss) => book().word(ar, gloss), read: (ar, gloss) => book().read(ar, gloss), showTr };
window.addEventListener('hashchange', () => { hideTip(); hideBox(); });
/* Words you can tap are plain text rather than buttons, because text in a button can't be selected. Selecting isn't tapping, and the keyboard still works. */
document.addEventListener('click', e => { if (e.target.closest('[role=button]') && !getSelection().isCollapsed) e.stopPropagation(); }, true);
document.addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && e.target.matches && e.target.matches('span[role=button]')) { e.preventDefault(); e.target.click(); } });
})(window.AL = window.AL || {});
