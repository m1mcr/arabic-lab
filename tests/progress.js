/* A sample progress, for the checks of syncing and saving. */
const MIN = 60e3, DAY = 864e5, NOW = Date.now();
/* One of everything the app saves. */
const full = () => ({
  era: NOW - DAY, t: NOW, points: 90, earned: 120, lost: 30, speakPasses: 3, freezes: 1, fast: 4, selfSpeak: 2, skipPlace: true,
  items: { 'La': { lvl: 2, reps: 5, lapses: 1, due: '2026-12-20', first: NOW - DAY, last: NOW - MIN, upDay: '2026-12-19' } },
  units: {
    u1: { passed: NOW - 9 * DAY, best: 90, tries: 1, refresh: NOW - DAY },
    u2: { passed: NOW - 9 * DAY, best: 80, placed: true },
    u3: { best: 50, tries: 2, failAt: NOW - MIN, practisedAt: NOW - 2 * MIN },
  },
  study: { '2026-12-20': { n: 14, r: 10, s: 130, w: 4, ws: 60, rs: 70, d: 1 }, '2026-12-21': { off: 1 } }, days: { '2026-12-19': 40 }, usedFreezes: ['2026-12-18'], badges: { 'first-word': NOW - 9 * DAY },
  log: [[NOW - DAY, 10, 'Read'], [NOW - MIN, -2, 'Missed']],
  pairStats: { n: 12, ok: 9 }, skills: { vocab: { n: 5, ok: 4, h: '11101', last: NOW } }, stories: { s1: { read: 80, listen: 60 } },
  cards: { 'في': { k: 1, t: NOW, f: '2026-12-19' } }, gaps: { 'g-uni': { 1: 83, 2: 50 } }, steps: { '2026-12-19': { words: 1, read: 1 } },
  calls: [{ t: NOW - DAY, s: 'cafe', v: 'egy', secs: 140, n: 6, good: 'Clear greeting.', fixes: [{ said: 'انا يريد', ar: 'أَنَا أُرِيدُ', tr: 'anā urīdu', en: 'I want', why: 'I takes a-.' }] }], minute: { 'm-you': { n: 2, w: 14, t: NOW - DAY } }, shadow: { 's-hello': { n: 1, t: NOW - DAY } },
  ears: { h: { n: 30, ok: 21, h: '1101', ms: 90000, t: NOW } }, heard: { 'cafe-words': { n: 9, ok: 7, h: '110111011', lvl: 2, t: NOW } }, retold: { 's-hello': { n: 2, t: NOW - DAY } },
  mystery: { c: { 1: { w: ['bab', 'miftah'], s: ['0'], p: [0], z: 1, r: [0], g: 1, d: NOW - DAY }, 'bag.1': { w: ['haqiba'], s: ['0'] } }, x: { lp1: NOW - DAY }, h: { kufi: 7 }, l: { 0: 6 } },
  retention: [{ at: NOW - DAY, pct: 64, n: 14, flagged: ['u1'] }],
  timed: { 't-day': [[NOW - DAY, 48, 5, 5, 'read'], [NOW, 71, 3, 5, 'skim']] }, real: { menu: 80 }, ideas: { go: { k: 1, t: NOW, f: '2026-12-21' } }, missions: { hello: { on: 1, t: NOW - DAY, how: 'stuck' }, taxi: { on: 0, t: NOW } }, trip: { '2027-03-01:0': { on: 1, t: NOW } },
  review: { '2026-12-24': { rows: { E1: { v: 'change', n: 'x', t: NOW } }, who: { name: { v: 'A', t: NOW } } } },
  quran: { s: 2, a: 255, at: NOW - MIN }, qwords: { 'مِن': { k: 1, t: NOW, f: '2026-12-19' } }, swords: { 'fusha:قطه': { k: 1, t: NOW, f: '2026-12-21' } }, many: { 'عَيْن:1': { k: 1, t: NOW, f: '2026-12-21' } }, endings: { 'prep:0': { k: 1, t: NOW, f: '2026-12-21' } }, conj: { 'study:past:0': { k: 0, t: NOW, f: '2026-12-20' } },
  saved: { 'شوربه': { ar: 'شوربة', tr: 'shūrba', en: 'soup', t: NOW - DAY }, 'سوق': { ar: 'سوق', tr: '', en: 'market', t: NOW, off: 1, g: 'egy' } }, scards: { 'شوربه': { k: 1, t: NOW, f: '2026-12-21' } },
  diary: { m1: { t: NOW, at: NOW - DAY, k: 'fusha', text: 'انا يذهب', s: [['أَنَا أَذْهَبُ', 'anā adhhabu', 'I go']], n: 1, good: 'x' }, m2: { t: NOW, x: 1 } },
  mistakes: { q1: { t: NOW, at: NOW - DAY, k: 'verb', w: 'يذهب', r: 'أَذْهَبُ', tr: 'adhhabu', en: 'I go', why: 'x', l: 'أَنَا أَذْهَبُ', lt: '', le: 'I go', g: 'fusha', f: 'diary', e: 'm1' }, q2: { t: NOW, x: 1 } },
  fixes: { q1: { k: 1, t: NOW, f: '2026-12-21' } }, partners: { decision: { k: 1, t: NOW, f: '2026-12-21' } }, twins: { big: { k: 0, t: NOW, f: '2026-12-21' } },
  hooks: { bab: { h: 'a baby at the door', t: NOW } }, mixups: { 'bab|bayt': { n: 2, r: 1, d: '2026-12-21', t: NOW } }, slips: { 'ه>ح': { n: 3, t: NOW } },
  similar: { v1a2b3c4: { k: 1, t: NOW, f: '2026-12-21' } }, pray: { 'a-ruku': { k: 1, t: NOW, f: '2026-12-21' }, '1:3': { k: 0, t: NOW - DAY, f: '2026-12-20' } },
  levels: { '2026-11-22': { r: { t: NOW - 9 * DAY, l: 2, q: [['l2-home', 4]] }, l: { t: NOW - 9 * DAY, l: 1, q: [['l1-guest', 5]] }, w: { t: NOW - 9 * DAY, id: 'w-day', text: 'أنا أذهب', l: 2, why: 'x', good: 'y' }, s: { t: NOW - 9 * DAY, id: 's-week', text: 'أنا هنا', secs: 40 }, v: { t: NOW - 9 * DAY, secs: 30 }, x: ['l1-guest', 'l2-home'] } },
  trans: { E1: { k: 1, t: NOW }, P74: { k: 0, t: NOW - DAY } },
  qread: { s: { 1: '29t029t2', 112: '000029t0' }, from: 4, ends: ['2026-12-01'] }, hifz: { 112: { on: 1, t: NOW - DAY }, 114: { on: 0, t: NOW } },
  time: { mac1: { d: { '2026-12-20': 1500 }, p: { learn: 900, quran: 600 } }, phone1: { d: { '2026-12-20': 300 }, p: { learn: 300 } } },
  checks: { '2026-12-12': { t: NOW - 9 * DAY, n: 8, by: 'start', rs: 9, fs: 45, q: .9 }, '2026-12-20': { t: NOW - DAY, n: 9, was: 8, by: 'auto', rs: 9.4, fs: 41, q: .91, seen: 1 } },
  answers: [[NOW - DAY, 'La', 1, 3, 2, 'type', 1], [NOW - MIN, 'news:في', 0, 7, 3, 'pick', 0]],
  placement: { at: NOW - 9 * DAY, level: 'u2', units: ['u1', 'u2'], score: '8/10' },
  settings: { translit: 'never', voice: 'auto', rate: 0.7, goal: 90, ai: false, vowels: 'light', hoverTr: false, plan: { why: 'quran', look: '2026-12-19', min: 30, like: 'say', target: 250, by: '2027-03-24', words: 0 }, coach: { style: 'ask', mix: 75, why: 'quran' }, formsHide: ['look'], study: { after: 'own', own: 'After the school run', at: '09:15' }, look: { theme: 'sea', mode: 'dark', own: { sea: { accent: '#c43d62', paper: { 1: '#101010' } } }, ar: 'amiri' }, nameAr: 'سَارَة' },
});
module.exports = { full, NOW, DAY };
