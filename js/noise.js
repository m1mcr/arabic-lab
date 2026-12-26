/* Arabic lab: background noise, for Real-life listening (js/realears.js). Everything is made here, so there are no noise files.
   The café is many people talking at once: the app's own word recordings (js/voices.js) laid over each other at different speeds, with a few cups.
   The phone line takes away the low and high sounds, as real lines do, and adds hiss, crackle and drop-outs. */
(function (AL) {
const E = AL.E, X = AL.noise = {};
/* How much louder the speech is than the noise, in decibels, from easy to hard. */
X.LEVELS = [18, 12, 7, 3, 0, -3];
const LOUD = .065, SECS = 9, TALKERS = 9;
let ctx = null, bed = null, voice = null; const beds = {}, clips = new Map();
const context = () => { ctx = ctx || new (window.AudioContext || window.webkitAudioContext)(); if (ctx.state === 'suspended') ctx.resume().catch(() => { }); return ctx; };
X.ok = () => !!(window.AudioContext || window.webkitAudioContext);
const bytes = b64 => Uint8Array.from(atob(b64), c => c.charCodeAt(0)).buffer;
/* The loudness of the sounding parts of a recording, leaving out its silences. */
const rms = d => { let s = 0, n = 0; for (let i = 0; i < d.length; i++) if (Math.abs(d[i]) > .01) { s += d[i] * d[i]; n++; } return n ? Math.sqrt(s / n) : 1; };
const decode = async mp3 => { if (!clips.has(mp3)) { const b = await context().decodeAudioData(bytes(mp3)); clips.set(mp3, { b, k: LOUD / rms(b.getChannelData(0)) }); } return clips.get(mp3); };
const level = (d, to) => { let s = 0; for (const x of d) s += x * x; const k = to / Math.sqrt(s / d.length || 1); for (let i = 0; i < d.length; i++) d[i] *= k; };

const cafe = async () => {
  const c = context(), rate = c.sampleRate, n = rate * SECS, off = new OfflineAudioContext(1, n + rate, rate), room = off.createBiquadFilter(); room.type = 'lowpass'; room.frequency.value = 3200; room.connect(off.destination);
  await E.loadVoices(); const all = window.AL_VOICES ? await Promise.all(E.pick(window.AL_VOICES.clips, 36).map(x => decode(x[1]).catch(() => null))) : [], some = all.filter(Boolean);
  for (let t = 0; t < TALKERS && some.length; t++) for (let at = Math.random() * .8; at < SECS;) {
    const { b, k } = some[Math.floor(Math.random() * some.length)], s = off.createBufferSource(), g = off.createGain(), speed = .8 + .06 * t; s.buffer = b; s.playbackRate.value = speed; g.gain.value = k * (.5 + Math.random() * .5); s.connect(g).connect(room); s.start(at); at += b.duration / speed * (.75 + Math.random() * .3);
  }
  for (let i = 0; i < 4; i++) { const o = off.createOscillator(), g = off.createGain(), at = Math.random() * SECS; o.frequency.value = 2100 + Math.random() * 1500; g.gain.setValueAtTime(.05, at); g.gain.exponentialRampToValueAtTime(.0001, at + .16); o.connect(g).connect(off.destination); o.start(at); o.stop(at + .17); }
  return loop(await off.startRendering(), n);
};
/* Lays the last second over the first, so it goes round without a click. */
const loop = (b, n) => { const d = b.getChannelData(0), extra = d.length - n, out = ctx.createBuffer(1, n, ctx.sampleRate), o = out.getChannelData(0); for (let i = 0; i < n; i++) o[i] = i < extra ? d[i] * i / extra + d[n + i] * (1 - i / extra) : d[i]; level(o, LOUD); return out; };
const line = async () => {
  const c = context(), rate = c.sampleRate, n = rate * SECS, off = new OfflineAudioContext(1, n + rate, rate), src = off.createBufferSource(), b = off.createBuffer(1, n + rate, rate), d = b.getChannelData(0);
  let crack = 0; for (let i = 0; i < d.length; i++) { if (Math.random() < 9 / rate) crack = .9; d[i] = (Math.random() * 2 - 1) * (.16 + crack); crack *= .996; }
  src.buffer = b; const hi = off.createBiquadFilter(), lo = off.createBiquadFilter(); hi.type = 'highpass'; hi.frequency.value = 350; lo.type = 'lowpass'; lo.frequency.value = 3300; src.connect(hi).connect(lo).connect(off.destination); src.start();
  return loop(await off.startRendering(), n);
};
const make = { cafe, phone: line };
/* The noise by itself, going round until X.stop(). lvl is a place in X.LEVELS. */
X.start = async (place, lvl) => {
  X.stop(); const me = bed = {}; const b = beds[place] = beds[place] || await make[place](); if (bed !== me) return;
  const s = ctx.createBufferSource(), g = ctx.createGain(), t = ctx.currentTime; s.buffer = b; s.loop = true; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(10 ** (-X.LEVELS[lvl] / 20), t + .4);
  s.connect(g).connect(ctx.destination); s.start(0, Math.random() * SECS); Object.assign(me, { s, g });
};
X.stop = () => {
  const b = bed, v = voice; bed = voice = null; if (v) { try { v.stop(); } catch (e) { } }
  if (b && b.s) { const t = ctx.currentTime; try { b.g.gain.cancelScheduledValues(t); b.g.gain.setValueAtTime(b.g.gain.value, t); b.g.gain.linearRampToValueAtTime(0, t + .25); b.s.stop(t + .3); } catch (e) { } }
};
/* A recording, over whatever noise is playing. On the phone it goes through the line, with drop-outs from the third level. */
X.play = async (mp3, place, lvl) => {
  const c = context(), { b, k } = await decode(mp3), s = c.createBufferSource(), g = c.createGain(); if (voice) try { voice.stop(); } catch (e) { }
  voice = s; s.buffer = b; g.gain.value = k; let end = g;
  if (place === 'phone') { const hi = c.createBiquadFilter(), lo = c.createBiquadFilter(), cut = c.createGain(); hi.type = 'highpass'; hi.frequency.value = 400; lo.type = 'lowpass'; lo.frequency.value = 3000; end = g.connect(hi).connect(lo).connect(cut);
    const t = c.currentTime + .05; for (let i = 0; i < lvl - 1; i++) { const at = t + Math.random() * b.duration; cut.gain.setValueAtTime(0, at); cut.gain.setValueAtTime(1, at + .05); } }
  s.connect(g); end.connect(c.destination); s.start(c.currentTime + .05); return new Promise(ok => { s.onended = ok; });
};
})(window.AL = window.AL || {});
