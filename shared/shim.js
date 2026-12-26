/* Arabic lab: the page's side of the Windows and Android apps. Each app puts this in before the page's own scripts, with
   __PLATFORM__ filled in. It gives the page window.claude.use(name), in the same shape as claude.ai and the Mac app
   (macapp/Shared.swift), so the page needs no code of its own for each app. */
(function () {
  const platform = '__PLATFORM__';
  if (window.top !== window) return;
  const send = m => platform === 'windows' ? window.chrome.webview.postMessage(m) : window.ArabicLabHost.post(JSON.stringify(m));
  const waiting = {}; let last = 0;
  const call = (to, op, body) => new Promise((ok, no) => { const id = ++last; waiting[id] = [ok, no]; send(Object.assign({}, body, { id, to, op })); });
  window.__alReply = r => { const w = waiting[r.id]; if (!w) return; delete waiting[r.id]; if (r.error) w[1](new Error(r.error)); else w[0](r.value === undefined ? null : r.value); };

  const toBytes = b => Uint8Array.from(atob(b), c => c.charCodeAt(0));
  const toBase64 = blob => new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(String(r.result).split(',')[1] || ''); r.onerror = no; r.readAsDataURL(blob); });
  const coded = e => { for (const c of ['not_granted', 'rate_limited']) if (e.message.includes(c)) e.code = c; return e; };

  const sample = async (prompt, opts = {}) => { try { const images = await Promise.all((opts.images || []).map(toBase64)); return { text: await call('ai', 'msg', { prompt: String(prompt), maxTokens: opts.maxTokens || 2000, images }) }; } catch (e) { throw coded(e); } };
  /* Android only: Windows has no Arabic speech recognition, so there the page records instead. */
  const L = { p: [], f: [], s: [] };
  window.__alSpeech = d => { if (d.text != null) (d.final ? L.f : L.p).forEach(cb => cb({ text: d.text })); if (d.ended) L.s.forEach(cb => cb({ state: 'idle' })); if (d.started) L.s.forEach(cb => cb({ state: 'listening' })); if (d.voice && d.n === V.n) V.s.forEach(cb => cb({ state: d.voice })); };
  const dictation = { start: async () => { const r = await call('speech', 'start'); if (r !== true) { const e = new Error(r || 'failed'); e.code = 'not_granted'; throw e; } window.__alSpeech({ started: true }); },
    stop: () => call('speech', 'stop'), onPartial: cb => L.p.push(cb), onFinal: cb => L.f.push(cb), onState: cb => L.s.push(cb) };
  /* speak() answers once the voice has been asked to start. onState says when it is heard ('speaking') and when it has ended ('idle'); n leaves out word of an earlier line. */
  const V = { n: 0, s: [] };
  const tts = { speak: async (text, o = {}) => { if (!await call('speech', 'say', { text: String(text), rate: o.rate || 1, lang: o.language || 'ar', n: ++V.n })) throw new Error('no voice'); },
    stop: () => { V.n++; return call('speech', 'hush'); }, onState: cb => V.s.push(cb) };
  const db = { doc: () => ({ get: async () => { const t = await call('sync', 'read'); if (!t) return { exists: false, data: () => null }; const d = JSON.parse(t); return { exists: !!d, data: () => d }; },
    set: async o => { if (!await call('sync', 'write', { text: JSON.stringify(o) })) throw new Error('write failed'); } }) };
  const downloads = { save: async ({ filename, data }) => call('sync', 'saveFile', { name: filename, base64: await toBase64(data) }) };
  const saving = { places: () => call('sync', 'places'), use: id => call('sync', 'use', { place: id }), choose: () => call('sync', 'choose'), off: () => call('sync', 'off') };
  const files = {
    open: async () => { const r = await call('sync', 'reviewOpen'); return r ? { name: r.name, data: toBytes(r.base64) } : null; },
    link: () => call('sync', 'reviewLink'), name: () => call('sync', 'reviewName'),
    read: async () => { const b = await call('sync', 'reviewRead'); return b ? toBytes(b) : null; },
    write: async data => call('sync', 'reviewWrite', { base64: await toBase64(new Blob([data])) }) };
  /* One study reminder a day (js/habit.js): the page works out the next few, and the app sets them on the device in place of the last ones. */
  const reminders = { ask: () => call('remind', 'ask'), set: list => call('remind', 'set', { list }) };
  /* Android only: Listen on the go (js/listen.js) with the screen off. wait() is timed by the app, because a hidden page's timers slow down. */
  const listening = { start: (title, text) => call('listening', 'start', { title, text }), state: s => call('listening', 'state', { playing: s === 'playing' }), stop: () => call('listening', 'stop'), wait: ms => call('listening', 'wait', { ms }) };
  /* Windows only: daily copies of the progress as files (js/backups.js). On Android the page keeps them itself. */
  const backups = { list: () => call('backups', 'list'), read: name => call('backups', 'read', { name }), write: (name, text) => call('backups', 'write', { name, text }), remove: name => call('backups', 'remove', { name }) };
  /* The app itself: { build, voice, key }, and what its menus do. */
  const app = { info: () => call('app', 'info'), setKey: () => call('app', 'setKey'), removeKey: () => call('app', 'removeKey'), updates: () => call('app', 'updates'), voice: () => call('app', 'voice') };

  window.claude = { native: true, platform, use: async cap => {
    try {
      if (cap === 'sample') return await call('ai', 'ok') ? sample : null;
      if (cap === 'dictation') return platform === 'android' && await call('speech', 'canListen') ? dictation : null;
      if (cap === 'tts') return platform === 'android' && await call('speech', 'canSay') ? tts : null;
      if (cap === 'backups') return platform === 'windows' ? backups : null;
      if (cap === 'listening') return platform === 'android' ? listening : null;
      if (cap === 'db' || cap === 'user') { if (!await call('sync', 'status')) return null; return cap === 'db' ? db : { id: async () => platform }; }
      return { downloads, files, saving, reminders, app }[cap] || null;
    } catch (_) { return null; }
  } };

  /* Android's Back: close what is open on top of the page, or ask before leaving a lesson. False when there is nothing to close. */
  window.__alBack = () => {
    if (document.querySelector('.veil')) { document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' })); return true; }
    const quit = document.querySelector('#layer [data-a=quit]'); if (quit) { quit.click(); return true; }
    return !!document.querySelector('#layer .run');
  };

  /* The bars around the page take its colour. */
  let was = '';
  const paint = () => { const c = getComputedStyle(document.body).backgroundColor.match(/\d+(\.\d+)?/g); if (!c || c.length > 3 && +c[3] === 0) return; const k = c.slice(0, 3).join(); if (k !== was) { was = k; call('app', 'colour', { r: Math.round(+c[0]), g: Math.round(+c[1]), b: Math.round(+c[2]) }); } };
  document.addEventListener('DOMContentLoaded', () => { paint(); new MutationObserver(paint).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme', 'data-mode', 'style'] }); matchMedia('(prefers-color-scheme:dark)').addEventListener('change', paint); });
})();
