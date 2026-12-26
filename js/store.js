/* Arabic lab: the progress on this device, saved in small pieces, so that an answer writes only what it changed (used by js/engine.js).
   Keys in localStorage: “arabic-lab-v2” is the head (points, settings and other single values), and “arabic-lab-v2/<box>” or “arabic-lab-v2/<box>.<part>” is the rest:
   - a box with many words in it (SPLIT) is shared out over 64 parts by the word's id, as rows [place in the box, id, record];
   - a list in time order (LISTS) has one part for each day;
   - any other box is one piece.
   The head is written last. If saving stops halfway, every piece is still whole, and a new era (E.goBack, E.reset) isn't announced before its pieces are there.
   Before 26 December 2026 the progress was one entry, “arabic-lab-v1”. js/engine.js moves it here and leaves it until a copy has been made (js/backups.js).
   The synced file and the copies are still the whole progress as one JSON object: only this device's storage is in pieces. */
(function (AL) {
const HEAD = 'arabic-lab-v2', OLD = 'arabic-lab-v1', LOST = 'arabic-lab-damaged', PARTS = 64;
const SPLIT = new Set(['items', 'cards', 'qwords', 'conj', 'endings', 'many', 'swords', 'scards', 'saved', 'trans', 'fixes', 'partners', 'twins', 'similar', 'pray', 'diary', 'mistakes', 'hooks', 'mixups']), LISTS = new Set(['answers', 'log']);
const isBox = x => !!x && typeof x === 'object';
/* The same once saved: an undefined field counts as missing. */
const same = (a, b) => {
  if (a === b) return true; if (!isBox(a) || !isBox(b)) return false;
  if (Array.isArray(a)) { if (!Array.isArray(b) || a.length !== b.length) return false; for (let i = 0; i < a.length; i++) if (!same(a[i], b[i])) return false; return true; }
  if (Array.isArray(b)) return false;
  /* The usual case first, because this runs over every word at every answer: the same fields, all the same. */
  const x = Object.keys(a); let i = 0; if (x.length === Object.keys(b).length) while (i < x.length && a[x[i]] !== undefined && (a[x[i]] === b[x[i]] || (isBox(a[x[i]]) && same(a[x[i]], b[x[i]])))) i++;
  if (i === x.length && i === Object.keys(b).length) return true;
  return x.every(k => same(a[k], b[k])) && Object.keys(b).every(k => a[k] !== undefined || b[k] === undefined);
};
const partOf = id => { let h = 2166136261; for (let i = 0; i < id.length; i++) h = Math.imul(h ^ id.charCodeAt(i), 16777619); return (h >>> 0) % PARTS; };
const dayOf = x => Math.floor((Array.isArray(x) && +x[0] || 0) / 864e5);
const empty = v => !(Array.isArray(v) ? v : Object.keys(v)).length;

/* box: localStorage, or something like it. */
AL.mkStore = box => {
  /* What is saved now, to compare with: split[name] is a Map of id -> { part, at, v }, lists[name] a Map of day -> rows, and plain[name] a value. */
  let split = {}, lists = {}, plain = {}, next = {}, unread = [];
  const X = {}, put = (name, v) => box.setItem(`${HEAD}/${name}`, v), drop = name => box.removeItem(`${HEAD}/${name}`);
  const names = () => { const out = []; for (let i = 0; i < box.length; i++) { const k = box.key(i); if (k.startsWith(HEAD + '/')) out.push(k.slice(HEAD.length + 1)); } return out; };

  /* Is this what a piece of that name holds? Rows of a list, rows of a box, or an object. */
  const fits = (name, v) => isBox(v) && (!name.includes('.') || (Array.isArray(v) && v.every(x => Array.isArray(x) && (LISTS.has(name.split('.')[0]) || typeof x[1] === 'string'))));
  /* The progress as one object, or null if nothing is saved here. bad: the names of pieces that couldn't be read. They are put aside, and the rest is kept. */
  X.load = () => {
    split = {}; lists = {}; plain = {}; next = {}; unread = []; X.bad = [];
    const read = (name, key) => { const raw = box.getItem(key); if (raw === null) return undefined; try { const v = JSON.parse(raw); if (fits(name, v)) return v; throw 0; } catch (e) { X.bad.push(name); try { box.setItem(`${LOST}/${name}`, raw); box.removeItem(key); } catch (e) { } return undefined; } };
    const all = names(), head = read('head', HEAD); if (!isBox(head) && !all.length) return null;
    const { nil, ...o } = Object.assign({ app: 'arabic-lab', v: 1 }, head), rows = {}, days = {};
    for (const name of all) {
      const v = read(name, `${HEAD}/${name}`), at = name.indexOf('.'), b = at < 0 ? name : name.slice(0, at), part = +name.slice(at + 1); if (v === undefined) continue;
      unread.push([b, at < 0 ? null : part, box.getItem(`${HEAD}/${name}`)]);
      if (at < 0) o[b] = v;
      else if (LISTS.has(b)) (days[b] = days[b] || []).push([part, v]);
      else for (const [n, id, r] of v) (rows[b] = rows[b] || []).push([n, id, r]);
    }
    for (const [b, list] of Object.entries(rows)) {
      o[b] = {}; for (const [, id, r] of list.sort((x, y) => x[0] - y[0])) o[b][id] = r;
    }
    for (const [b, list] of Object.entries(days)) { o[b] = []; for (const [, v] of list.sort((x, y) => x[0] - y[0])) o[b].push(...v); }
    for (const [k, v] of Object.entries(nil || {})) if (o[k] === undefined) o[k] = v;
    return o;
  };

  /* What was read, a second time, to compare with. It takes as long as reading, so it waits until the app is open and idle, or until the first save. */
  X.ready = () => {
    for (const [b, part, text] of unread) {
      const v = JSON.parse(text); if (part === null) plain[b] = v; else if (LISTS.has(b)) (lists[b] = lists[b] || new Map()).set(part, v);
      else { const m = split[b] = split[b] || new Map(); for (const [n, id, r] of v) { m.set(id, { part, at: n, v: r }); next[b] = Math.max(next[b] || 0, n + 1); } }
    }
    unread = [];
  };

  const saveSplit = (b, now) => {
    const m = split[b] = split[b] || new Map(), dirty = new Set(); let n = 0; next[b] = next[b] || 0;
    for (const id in now) {
      const v = now[id]; if (v === undefined) continue; n++; let w = m.get(id);
      if (!w) m.set(id, w = { part: partOf(id), at: next[b]++, v: undefined }); if (w.v === undefined || !same(w.v, v)) dirty.add(w.part);
    }
    if (n < m.size) for (const [id, w] of m) if (now[id] === undefined) dirty.add(w.part);
    if (!dirty.size) return 0;
    const rows = new Map([...dirty].map(p => [p, []])), gone = []; for (const [id, w] of m) if (dirty.has(w.part)) { if (now[id] === undefined) gone.push([id, w.part]); else rows.get(w.part).push([w.at, id, now[id]]); }
    for (const [p, list] of rows) {
      /* What is saved is only noted once it is: a piece that didn't fit is tried again next time. */
      if (list.length) { const text = JSON.stringify(list); put(`${b}.${p}`, text); for (const [, id, r] of JSON.parse(text)) m.get(id).v = r; } else drop(`${b}.${p}`);
      for (const [id, q] of gone) if (q === p) m.delete(id);
    }
    return rows.size;
  };
  const saveList = (b, now) => {
    const m = lists[b] = lists[b] || new Map(), days = new Map(); let n = 0;
    for (const x of now) { const d = dayOf(x); if (!days.has(d)) days.set(d, []); days.get(d).push(x); }
    for (const [d, v] of days) if (!same(m.get(d), v)) { const text = JSON.stringify(v); put(`${b}.${d}`, text); m.set(d, JSON.parse(text)); n++; }
    for (const d of [...m.keys()]) if (!days.has(d)) { drop(`${b}.${d}`); m.delete(d); n++; }
    return n;
  };
  /* Writes what has changed. Gives how many pieces that was, and throws if there is no room. */
  X.save = S => {
    X.ready(); const head = {}, nil = {}; let n = 1;
    for (const [k, v] of Object.entries(S)) {
      if (v === undefined) continue;
      if (!isBox(v) || k === 'settings') { head[k] = v; continue; }
      if (SPLIT.has(k)) { n += saveSplit(k, v); if (!split[k].size) nil[k] = v; continue; }
      if (empty(v)) { nil[k] = v; if (lists[k]) n += saveList(k, v); else if (k in plain) { drop(k); delete plain[k]; n++; } continue; }
      if (LISTS.has(k)) n += saveList(k, v);
      else if (!same(plain[k], v)) { const text = JSON.stringify(v); put(k, text); plain[k] = JSON.parse(text); n++; }
    }
    /* Boxes that have gone. */
    for (const k of Object.keys(split)) if (!isBox(S[k])) n += saveSplit(k, {});
    for (const k of Object.keys(lists)) if (!isBox(S[k])) n += saveList(k, []);
    for (const k of Object.keys(plain)) if (!isBox(S[k])) { drop(k); delete plain[k]; n++; }
    if (Object.keys(nil).length) head.nil = nil; box.setItem(HEAD, JSON.stringify(head));
    return n;
  };
  /* Puts a whole progress into an empty store and reads it back. False, with nothing left behind, if it didn't fit or didn't come back the same. */
  X.move = S => {
    try { X.save(S); const back = X.load(); if (back && !X.bad.length && same(back, JSON.parse(JSON.stringify(S)))) return true; } catch (e) { }
    X.clear(); return false;
  };
  X.clear = () => { unread = []; names().forEach(drop); box.removeItem(HEAD); split = {}; lists = {}; plain = {}; next = {}; };

  /* The progress as one entry, from before. */
  X.old = { raw: () => box.getItem(OLD), save: S => box.setItem(OLD, JSON.stringify(S)), aside: raw => box.setItem(`${LOST}/old`, raw), drop: () => box.removeItem(OLD) };
  /* Room for the progress itself: the old entry and damaged pieces go first. True if there was anything. */
  X.free = () => { const k = []; for (let i = 0; i < box.length; i++) if (box.key(i) === OLD || box.key(i).startsWith(LOST + '/')) k.push(box.key(i)); k.forEach(x => box.removeItem(x)); return k.length > 0; };
  return X;
};
})(window.AL = window.AL || {});
