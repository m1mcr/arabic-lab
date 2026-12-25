/* Arabic lab: whole-Qur'an reciters for the reader: who may be offered, when each word is said, playing, and surahs kept on this device.
   js/quran/reciters.js and js/quran/t-*.js are made by tools/reciters/times.py. The recordings themselves are never in the app:
   they are played from their publishers, or downloaded into the app's own storage when the learner asks. See QURAN-SOURCES.md. */
(function (AL) {
const E = AL.E, Q = window.AL_QURAN, S = () => E.S();
const changed = () => document.dispatchEvent(new Event('al-reciters'));
const script = src => new Promise((done, fail) => { const el = document.createElement('script'); el.src = src; el.onload = done; el.onerror = fail; document.head.appendChild(el); });

/* ---------- who may be offered ----------
   .github/workflows/reciters.yml asks every three days whether each recording may still be used, and publishes one 1 or 0 for each
   surah. A reciter shows only once that has said yes. The last answer is kept, so downloads work with no connection. */
const STATUS = 'https://raw.githubusercontent.com/m1mcr/arabic-lab/recitation-status/status.json', KEY = 'arabic-lab-reciters';
const saved = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } };
let state = saved(), ready = null;
const people = () => (Q.reciters || []).filter(r => ((state.ok || {})[r.id] || '').includes('1'));
const has = (r, s) => r.bytes[s - 1] > 0 && ((state.ok || {})[r.id] || '')[s - 1] === '1';
const who = () => { const l = people(); return l.find(r => r.id === S().settings.reciter) || l[0] || null; };
/* A page on claude.ai can't play or fetch anything from other sites. */
const closed = () => !!window.claude && !window.claude.native;
const load = () => ready = ready || (async () => {
  if (closed()) return;
  try { await script('js/quran/reciters.js'); await listed(); } catch (e) { ready = null; return; }
  changed();
  if (Date.now() - (state.at || 0) < 432e5) return;
  try {
    const r = await fetch(STATUS, { cache: 'no-store' }); if (!r.ok) return; const { ok } = await r.json(); if (!ok) return;
    state = { ok, at: Date.now() }; try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { }
    await tidy(); changed();
  } catch (e) { }
})();

/* ---------- surahs kept on this device ---------- */
let db = null, kept = {};   /* kept['husary/112'] = { k, bytes, want } */
const open = () => db = db || new Promise((ok, no) => {
  const r = indexedDB.open('arabic-lab-audio', 1);
  r.onupgradeneeded = () => { r.result.createObjectStore('audio'); r.result.createObjectStore('list', { keyPath: 'k' }); };
  r.onsuccess = () => ok(r.result); r.onerror = () => { db = null; no(r.error); };
});
const work = async (mode, f) => { const d = await open(); return new Promise((ok, no) => { const t = d.transaction(['audio', 'list'], mode), r = f(t.objectStore('audio'), t.objectStore('list')); t.oncomplete = () => ok(r && r.result); t.onabort = t.onerror = () => no(t.error); }); };
const listed = async () => { try { kept = Object.fromEntries((await work('readonly', (a, l) => l.getAll())).map(x => [x.k, x])); } catch (e) { kept = {}; } };
const key = (r, s) => `${r.id}/${s}`;
const remove = async keys => { await work('readwrite', (a, l) => { for (const k of keys) { a.delete(k); l.delete(k); } }); for (const k of keys) delete kept[k]; changed(); };
/* Recordings that were withdrawn or replaced go from this device too, as Quran Foundation's terms ask. */
const tidy = async () => { const old = Object.values(kept).filter(x => { const [id, s] = x.k.split('/'), r = Q.reciters.find(y => y.id === id); return !r || !has(r, +s) || r.bytes[s - 1] !== x.want; }).map(x => x.k); if (old.length) await remove(old); };

const url = (r, s) => r.url.replace('{s}', s).replace('{sss}', String(s).padStart(3, '0'));
let queue = [], now = null;   /* now = { r, s, got, size, stop } */
const next = async () => {
  if (now || !queue.length) return; const { r, s } = queue.shift(); if (kept[key(r, s)] || !has(r, s)) return next();
  const stop = new AbortController(), me = now = { r, s, got: 0, size: r.bytes[s - 1], stop }; changed();
  try {
    const res = await fetch(url(r, s), { signal: stop.signal }); if (!res.ok) throw new Error('gone');
    const size = +res.headers.get('content-length'); if (size) me.size = size;
    /* Another file than the one the word times were made for. The Complex's sizes are worked out from their length, so they aren't exact. */
    if (r.from === 'qf' && size && size !== r.bytes[s - 1]) throw new Error('gone');
    const parts = [], from = res.body.getReader(); let shown = 0;
    for (;;) { const { done, value } = await from.read(); if (done) break; parts.push(value); me.got += value.length; if (Date.now() - shown > 200) { shown = Date.now(); document.dispatchEvent(new CustomEvent('al-download', { detail: me })); } }
    if (size && me.got !== size) throw new Error('cut short');
    const x = { k: key(r, s), bytes: me.got, want: r.bytes[s - 1] };
    await work('readwrite', (a, l) => { a.put(new Blob(parts, { type: 'audio/mpeg' }), x.k); l.put(x); }); kept[x.k] = x;
  } catch (e) {
    if (e.name !== 'AbortError') { queue = []; AL.toast(/quota/i.test(e.name) ? 'This device has no room for more surahs. Remove some first.' : e.message === 'gone' ? 'That recording isn’t available at the moment.' : 'The download stopped. Check your connection and try again.'); }
  }
  now = null; changed(); next();
};
const download = (r, list) => {
  try { if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {}); } catch (e) { }
  for (const s of list) if (has(r, s) && !kept[key(r, s)] && !queue.some(q => q.r === r && q.s === s) && !(now && now.r === r && now.s === s)) queue.push({ r, s });
  next(); changed();
};
const cancel = (r, s) => { queue = s ? queue.filter(q => q.r !== r || q.s !== s) : []; if (now && (!s || now.r === r && now.s === s)) now.stop.abort(); changed(); };

/* ---------- when each word is said ---------- */
const times = {};
const timeline = async (r, s) => {
  if (!(Q.times || {})[r.id]) await script(`js/quran/t-${r.id}.js`);
  const k = key(r, s); if (times[k]) return times[k];
  const [starts, ends] = Q.times[r.id][s - 1], place = []; Q.text[s].wen.forEach((w, i) => w.forEach((_, j) => place.push([i + 1, j])));
  const heard = [], from = [], to = []; let at = 0, w = -1, e = 0;
  for (const n of starts) { if (n < 0) { w = -n - 2; continue; } at += n; const [v, i] = place[++w]; heard.push({ t: at / 100, v, i }); if (from[v] === undefined) from[v] = at / 100; }
  ends.forEach((n, i) => { e += n; to[i + 1] = e / 100; });
  return times[k] = { heard, from, to };
};

/* ---------- playing ----------
   Plays from verse v (0: from the opening line) to the end, or only verse v when one is set. o.times() is how often to say each verse,
   o.at(v, word) runs as each word begins, and o.end(why) once: 'done', 'cut' by another sound, or 'fail'. */
const play = async (r, s, v, one, o) => {
  let over = false, timer = 0, src = '', a = null; const finish = why => { if (over) return; over = true; clearInterval(timer); if (why !== 'cut' && a) a.pause(); if (src.startsWith('blob:')) URL.revokeObjectURL(src); o.end(why); };
  let T; try { T = await timeline(r, s); const f = kept[key(r, s)] && await work('readonly', x => x.get(key(r, s))); src = f ? URL.createObjectURL(f) : url(r, s); } catch (e) { return finish('fail'); }
  if (o.off()) return finish('cut');
  const LEAD = 0.05, last = T.to.length - 1; let verse = v, left = v ? o.times() : 1, seen = '';
  a = await E.playUrl(src, v ? Math.max(0, T.from[v] - LEAD) : 0, () => finish('cut')); if (!a) return finish(over ? 'cut' : 'fail');
  const said = () => {   /* a verse has just ended */
    if (--left > 0) { a.currentTime = Math.max(0, T.from[verse] - LEAD); if (a.paused) a.play().catch(() => finish('fail')); return; }
    if (one || verse >= last) return finish('done');
    verse++; left = o.times();
  };
  const look = () => {
    if (over || a.seeking) return; const t = a.currentTime;
    if (verse && t >= Math.max(T.to[verse] + 0.12, T.from[verse]) && (one || left > 1 || t >= (T.from[verse + 1] || Infinity) - LEAD)) { said(); if (over || a.seeking) return; }
    let i = T.heard.findLastIndex(h => h.t <= t + 0.03); const h = T.heard[i];
    if (h && !verse) { verse = h.v; left = o.times(); }
    const is = h && h.v === verse ? `${h.v}/${h.i}` : `${verse}/`; if (is !== seen) { seen = is; o.at(verse, h && h.v === verse ? h.i : -1); }
  };
  a.onended = () => { if (over) return; if (verse) said(); else finish('done'); }; a.onerror = () => finish('fail');
  timer = setInterval(look, 40); look();
};

AL.recite = { load, people, who, has: s => { const r = who(); return r && has(r, s) ? r : null; }, kept: (r, s) => kept[key(r, s)], all: () => Object.values(kept), download, cancel, remove, busy: () => ({ now, queue }), play };
})(window.AL = window.AL || {});
