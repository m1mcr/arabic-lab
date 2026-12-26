/* Arabic lab: how studying feels. Soft sounds for an answer (AL.feel), small movements, and focus mode, which leaves only the question on the screen (AL.focus).
   settings.sounds and settings.motion are 'off' when turned off; settings.focus is 'on' when turned on. The device's own "reduce motion" always wins. */
(function (AL) {
const E = AL.E, st = () => E.S().settings;
const F = AL.feel = {}, X = AL.focus = {};

/* ---------- sounds ----------
   Made in the browser from plain tones, so there is no file to load. They keep quiet while anything Arabic is being said, and on the Qur'an's pages. */
let ctx = null;
const QURAN = /^#(surah|quran|topics|byheart|similar)/;
const play = notes => {
  if (st().sounds === 'off' || QURAN.test(location.hash) && !AL.L.active() || E.audible()) return;
  try {
    ctx = ctx || new (window.AudioContext || window.webkitAudioContext)(); if (ctx.state === 'suspended') ctx.resume().catch(() => { });
    const t0 = ctx.currentTime + .01;
    for (const [hz, at, len, vol] of notes) {
      const o = ctx.createOscillator(), g = ctx.createGain(); o.type = 'sine'; o.frequency.value = hz;
      g.gain.setValueAtTime(0, t0 + at); g.gain.linearRampToValueAtTime(vol, t0 + at + .015); g.gain.exponentialRampToValueAtTime(.0001, t0 + at + len);
      o.connect(g).connect(ctx.destination); o.start(t0 + at); o.stop(t0 + at + len + .02);
    }
    F.last = notes.length;
  } catch (e) { }
};
F.right = () => play([[587, 0, .16, .05], [880, .08, .24, .05]]);
F.wrong = () => play([[262, 0, .24, .045]]);
F.done = () => play([[523, 0, .2, .045], [659, .1, .2, .045], [784, .2, .42, .045]]);

/* ---------- focus ---------- */
const EYE = '<svg class="ic" viewBox="0 0 24 24"><path d="M4 9V5a1 1 0 0 1 1-1h4M15 4h4a1 1 0 0 1 1 1v4M20 15v4a1 1 0 0 1-1 1h-4M9 20H5a1 1 0 0 1-1-1v-4"/><circle cx="12" cy="12" r="2.5"/></svg>';
X.on = () => st().focus === 'on';
X.button = () => `<button class="btn sm focusb" data-focus aria-pressed="${X.on()}" aria-label="Focus mode" title="Focus mode: only the question (F)">${EYE}</button>`;
const apply = () => {
  const d = document.documentElement.dataset; if (X.on()) d.focus = 'on'; else delete d.focus; if (st().motion === 'off') d.motion = 'off'; else delete d.motion;
  document.querySelectorAll('[data-focus]').forEach(b => b.setAttribute && b !== document.documentElement && b.setAttribute('aria-pressed', X.on()));
};
X.toggle = () => { st().focus = X.on() ? 'off' : 'on'; E.save(); AL.toast(X.on() ? 'Focus mode: only the question. Press F, or the same button, to go back.' : 'Focus mode is off.'); };
const asking = () => AL.L.active() || !!document.querySelector('#main :is(.px,.trtext).run-off');
document.addEventListener('click', e => { const b = e.target.closest('button[data-focus]'); if (b) X.toggle(); });
document.addEventListener('keydown', e => {
  if (e.target.matches && e.target.matches('input,textarea,select') || document.querySelector('.veil')) return;
  if ((e.metaKey || e.ctrlKey) && !e.shiftKey && e.key.toLowerCase() === 'z') { if (AL.L.undo() || (!AL.L.active() && AL.practice.undo())) e.preventDefault(); return; }
  if (e.key.toLowerCase() === 'f' && !e.metaKey && !e.ctrlKey && !e.altKey && asking()) { e.preventDefault(); X.toggle(); }
});
document.addEventListener('al-save', apply); document.addEventListener('al-remote', apply);
apply();
})(window.AL = window.AL || {});
