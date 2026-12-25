/* Arabic lab: keeping it up. The day card on Path, the way back after missed days, a study time, one optional reminder and a clear place to stop.
   What counts as a day is in engine.js (E.studied, E.day, E.streak); this file only shows it.
   Kept out on purpose, because the research found harm or no gain: guilt, countdowns, prizes, paid repair and more than one reminder a day. */
(function (AL) {
const E = AL.E, L = AL.L, esc = E.esc;
const X = AL.habit = {};
const count = (n, one) => `${n} ${one}${n === 1 ? '' : 's'}`;

/* ---------- the day card ---------- */
const round = (label, main) => `<button class="btn${main ? ' p' : ''}" data-habit="round">${label}</button>`;
const footer = () => { const days = E.daysStudied(), left = E.skipsLeft();
  return `<p class="mut dayfoot"><span>${days ? `<b>${count(days, 'day')}</b> studied in all` : 'Your first day'}</span>${left ? `<span><b>${left} of ${E.SKIPS}</b> days off left this week</span>` : ''}<span>${X.cue() ? `Study time: <b>${X.cue()}</b>` : ''} <button class="lnk" data-habit="time">${X.cue() ? 'Change' : 'Choose a study time'}</button></span></p>`; };
/* After missed days the card comes first on the page. */
X.back = () => !E.day().done && E.away() > 0;
X.card = () => {
  const d = E.day(), away = d.done ? 0 : E.away(), streak = E.streak();
  let over = 'Today', title, text, btns = '', bar = '';
  if (d.done) {
    title = d.waiting ? 'Today counts' : 'You’re done for today';
    text = d.waiting ? `${count(d.waiting, 'word')} can wait until tomorrow, or do another round if you’d like to.` : 'Nothing is left to review. This is a good place to stop: more today adds little, and words last longer with a night in between.';
    if (d.waiting) btns = round(`Another ${Math.min(E.ROUND, d.waiting)}`);
  } else if (d.off) {
    title = 'A day off'; text = `Nothing to do today. ${streak ? 'Your streak carries on tomorrow.' : ''} If you change your mind, a round still counts.`;
    if (d.waiting) btns = round('Two-minute round');
  } else {
    bar = `<div class="bar" role="img" aria-label="${d.got} of ${d.got + d.need}"><i style="width:${Math.round(100 * d.got / Math.max(1, d.got + d.need))}%"></i></div>`;
    const what = d.waiting ? `${d.got ? `${d.need} more` : count(d.need, 'review')}` : `${d.need}${d.got ? ' more' : ''} answer${d.need === 1 ? '' : 's'}`;
    if (away) {
      over = away > 1 ? `${away} days away` : 'After a day away'; title = 'Welcome back';
      text = `${streak ? `Your days off covered it, so your streak of ${streak} is still going. ` : 'Everything you learned is still here. '}${d.waiting ? `Start small: ${what}, about two minutes, and today counts.${d.waiting > 2 * E.ROUND ? ' There’s no need to clear the whole pile.' : ''}` : 'Nothing is waiting, so carry on with your next lesson.'}`;
    } else {
      title = d.waiting ? `${what[0].toUpperCase() + what.slice(1)} and today counts` : 'Do a lesson and today counts';
      text = d.waiting ? `About ${d.need > 5 ? 'two minutes' : 'a minute'}. ${d.waiting > d.need ? `${d.waiting} words are waiting, but you don’t have to clear them all today.` : 'That is everything waiting today.'}` : `Nothing is waiting to be reviewed. ${what[0].toUpperCase() + what.slice(1)} in any activity will do, or finish one of your three steps.`;
    }
    if (d.waiting) btns = round(d.got ? 'Carry on' : 'Two-minute round', true);
    if (!d.got && !away && E.daysStudied() && E.skipsLeft()) btns += '<button class="btn" data-habit="off">Take today off</button>';
  }
  return `<div class="card daycard${d.done ? ' done' : ''}"><p class="over">${over}</p><h3>${title}</h3><p>${text}</p>${bar}${btns ? `<div class="row">${btns}</div>` : ''}${footer()}</div>`;
};
/* The same in one line, for the foot of today's plan on Path. */
X.line = () => {
  const d = E.day(), left = E.skipsLeft(), n = `${count(d.need, d.waiting ? 'review' : 'answer')}`;
  return `<div class="dayline"><span>${d.done ? '<b>Today counts.</b> A good place to stop.' : d.off ? '<b>A day off.</b> A round still counts if you change your mind.' : `<b>${d.got ? n.replace(' ', ' more ') : n}</b> and today counts`}</span><span class="row">${!d.done && !d.off && !d.got && E.daysStudied() && left ? `<button class="lnk" data-habit="off" title="${left} of ${E.SKIPS} days off left this week">Take today off</button>` : ''}<button class="lnk" data-habit="time">${X.cue() || 'Choose a study time'}</button></span></div>`;
};
/* For the end of a round (lesson.js): what was remembered, and whether this is a good place to stop. r.kept holds words remembered after a week or more. */
X.end = (r = {}) => {
  const d = E.day(), kept = [...new Set((r.kept || []).map(x => x.id))].length, min = (E.S().settings.plan || {}).min, full = min && d.secs >= min * 60, out = [];
  if (kept) out.push(`You remembered <b>${count(kept, 'word')}</b> you hadn’t seen for a week or more.`);
  if (!d.done) out.push(d.waiting ? `<b>${d.need} more review${d.need === 1 ? '' : 's'}</b> and today counts.` : `<b>${d.need} more answer${d.need === 1 ? '' : 's'}</b> and today counts.`);
  else if (!d.waiting) out.push('<b>Nothing is left to review today.</b> This is a good place to stop.');
  else out.push(full ? `<b>That’s about your ${min} minutes.</b> This is a good place to stop. The rest will keep until tomorrow.` : `<b>Today counts.</b> ${count(d.waiting, 'word')} can wait until tomorrow.`);
  return `<div class="note dayend">${out.map(x => `<p>${x}</p>`).join('')}</div>`;
};

/* ---------- a study time ----------
   settings.study is { after, own, at }: what it follows, the learner's own words for it, and the time as HH:MM. It is shared between devices. */
const CUES = { fajr: ['After Fajr', '06:00'], tea: ['With my morning tea or coffee', '08:00'], way: ['On the way to work or class', '08:30'], lunch: ['After lunch', '13:00'], maghrib: ['After Maghrib', '18:00'], bed: ['Before bed', '21:30'], own: ['Something else', '19:00'] };
const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;
const study = () => { const x = E.S().settings.study; return x && CUES[x.after] && TIME.test(x.at) ? x : null; };
const label = x => x.after === 'own' ? x.own || 'My study time' : CUES[x.after][0];
X.cue = () => { const x = study(); return x ? `${esc(label(x))}, ${x.at}` : ''; };

/* ---------- one reminder ----------
   Set on the device itself, so it comes even when the app is closed. The choice stays on the device, or every device would remind at once.
   Only the next few days are set, and they are set again each time the app is used. So it stops by itself when it is ignored.
   Each one can be worked out ahead, because the day a word is due is already known. */
const ON = 'arabic-lab-reminder', DAYS = 5;
let bridge = null, looked = false;
const wants = () => { try { return localStorage.getItem(ON) === '1'; } catch (e) { return false; } };
const want = on => { try { if (on) localStorage.setItem(ON, '1'); else localStorage.removeItem(ON); } catch (e) { } };
const reminds = async () => { if (!looked) { looked = true; try { bridge = window.claude && window.claude.use ? await window.claude.use('reminders') : null; } catch (e) { bridge = null; } } return bridge; };
X.reminders = (now = new Date()) => {
  const x = study(), out = []; if (!x) return out;
  const [h, m] = x.at.split(':').map(Number), today = E.day();
  for (let k = 0; out.length < DAYS; k++) {
    const at = new Date(now.getFullYear(), now.getMonth(), now.getDate() + k, h, m);
    if (at - now < 6e4 || (!k && (today.done || today.off))) continue;
    const n = E.waiting(E.today(at)).length;
    out.push({ at: at.getTime(), title: `Time for Arabic: ${label(x)[0].toLowerCase() + label(x).slice(1)}`,
      body: n > E.ROUND ? `${n > 30 ? 'Your reviews' : `${n} reviews`} are ready. ${E.ROUND} is enough for today.` : n ? `${count(n, 'review')} and today counts.` : 'Nothing to review, so it’s a good day for a lesson.' });
  }
  out[DAYS - 1].body += ' This is the last reminder until you open the app.';
  return out;
};
const setReminders = async () => { const b = await reminds(); if (!b) return false; try { return await b.set(wants() ? X.reminders() : []); } catch (e) { return false; } };
let later = null;
const resetSoon = () => { if (!wants()) return; clearTimeout(later); later = setTimeout(setReminders, 1500); };
/* Without an app to remind them (claude.ai, a browser), their own calendar can. Four weeks, then it ends. */
X.calendar = (now = new Date()) => {
  const x = study(), [h, m] = x.at.split(':').map(Number), p = n => String(n).padStart(2, '0'), first = new Date(now.getFullYear(), now.getMonth(), now.getDate() + (now.getHours() * 60 + now.getMinutes() < h * 60 + m ? 0 : 1), h, m);
  const stamp = d => `${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}T${p(d.getHours())}${p(d.getMinutes())}00`, text = s => s.replace(/[\\;,]/g, '\\$&').replace(/\s+/g, ' ');
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Arabic lab//Study time//EN', 'BEGIN:VEVENT', `UID:study-${now.getTime()}@arabic-lab`, `DTSTAMP:${now.toISOString().replace(/[-:]|\.\d+/g, '')}`, `DTSTART:${stamp(first)}`, 'DURATION:PT15M', 'RRULE:FREQ=DAILY;COUNT=28',
    'SUMMARY:Arabic', `DESCRIPTION:${text(label(x))}. ${E.ROUND} reviews are enough for the day.`, 'BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:Arabic', 'TRIGGER:PT0M', 'END:VALARM', 'END:VEVENT', 'END:VCALENDAR', ''].join('\r\n');
};
const saveCalendar = async () => {
  const data = new Blob([X.calendar()], { type: 'text/calendar' }), filename = 'Arabic study time.ics';
  let d = null; try { d = window.claude && window.claude.use ? await window.claude.use('downloads') : null; } catch (e) { }
  try {
    if (d) await d.save({ filename, data });
    else { const a = document.createElement('a'), url = URL.createObjectURL(data); a.href = url; a.download = filename; a.click(); setTimeout(() => URL.revokeObjectURL(url), 1000); }
  } catch (e) { AL.toast('The file wasn’t saved.'); }
};
const BLOCKED = { mac: 'Notifications are off for Arabic lab. Turn them on in System Settings, under Notifications, then try again.', windows: 'Notifications are off. Turn them on in Windows Settings, under System, then Notifications.', android: 'Notifications are off for Arabic lab. Turn them on in the phone’s Settings, under Apps, then try again.' };

/* ---------- choosing them ---------- */
const reminderRow = has => has
  ? `<div class="onoff"><button role="switch" aria-checked="${wants()}" data-habit="remind"><i></i>Remind me on this device</button></div><p class="mut">One a day at most, and none on a day you’ve already studied here. It stops after ${DAYS} days if you don’t open the app. Turn it on only on the device you study on most.</p>`
  : `<button class="btn sm" data-habit="calendar">Add it to my calendar</button><p class="mut">${E.app() ? 'This copy of the app can’t send reminders yet, so update it, or use your calendar.' : 'This version can’t send reminders, but your calendar can. The Mac, Windows and Android apps have their own.'} The file adds a daily entry for four weeks.</p>`;
X.settings = () => `<div class="sec"><h2>Study time</h2><div class="card daytime"><p>${X.cue() ? `<b>${X.cue()}.</b> Tying study to something you already do each day is what turns it into a habit.` : 'Tie your study to something you already do each day. That is what turns it into a habit.'}</p>
  <button class="btn${X.cue() ? ' sm' : ' p'}" data-habit="time">${X.cue() ? 'Change the time or reminder' : 'Choose a study time'}</button></div></div>`;
X.choose = async () => {
  const has = !!await reminds(), x = Object.assign({ after: '', own: '', at: '' }, study()), was = x.after;
  const v = AL.modal('When will you study?', `<p>Pick something you already do every day, and study straight after it. Mornings tend to stick best, but the best time is one you’ll keep.</p>
    <div class="askopts daycues">${Object.entries(CUES).map(([k, [l]]) => `<button class="opt askopt${x.after === k ? ' sel' : ''}" data-habit="cue" data-k="${k}" aria-pressed="${x.after === k}"><b>${l}</b></button>`).join('')}</div>
    <label class="dayown"${was === 'own' ? '' : ' hidden'}>After what? <input type="text" maxlength="40" value="${esc(x.own)}" placeholder="After the school run"></label>
    <label class="dayat"${was ? '' : ' hidden'}>Usual time <input type="time" value="${x.at}"></label>
    <div class="dayremind"${was ? '' : ' hidden'}>${reminderRow(has)}</div>`, [{ l: 'Done', c: 'p' }]);
  const own = v.querySelector('.dayown input'), at = v.querySelector('.dayat input');
  const keep = () => { if (!x.after) return; x.own = own.value.trim(); if (TIME.test(at.value)) x.at = at.value; E.S().settings.study = { after: x.after, own: x.own, at: x.at }; E.save(); AL.render(); };
  v.addEventListener('change', keep);
  v.addEventListener('click', async e => {
    const b = e.target.closest('[data-habit]'); if (!b) return;
    if (b.dataset.habit === 'cue') {
      x.after = b.dataset.k; at.value = x.at = CUES[x.after][1];
      v.querySelectorAll('.daycues .opt').forEach(o => { o.classList.toggle('sel', o === b); o.setAttribute('aria-pressed', o === b); });
      v.querySelector('.dayown').hidden = x.after !== 'own'; v.querySelector('.dayat').hidden = v.querySelector('.dayremind').hidden = false;
      keep(); if (x.after === 'own') own.focus();
    } else if (b.dataset.habit === 'calendar') { keep(); saveCalendar(); }
    else if (b.dataset.habit === 'remind') {
      const on = b.getAttribute('aria-checked') !== 'true';
      keep();
      if (on) { let ok = false; try { ok = await bridge.ask(); } catch (e) { } if (!ok) return AL.toast(BLOCKED[E.app()] || 'Reminders aren’t allowed here.'); }
      want(on); b.setAttribute('aria-checked', on);
      if (!await setReminders() && on) { want(false); b.setAttribute('aria-checked', false); AL.toast('The reminder couldn’t be set on this device.'); }
    }
  });
};

/* ---------- events ---------- */
document.addEventListener('click', e => {
  const b = e.target.closest('[data-habit]'); if (!b) return; const a = b.dataset.habit;
  if (a === 'round') L.start(L.review(E.ROUND, { easy: true }));
  else if (a === 'time') X.choose();
  else if (a === 'off') { E.dayOff(); setReminders(); AL.render(); }
});
/* The day has just been earned. Say nothing in the middle of a round: its end screen does. Take today's reminder away at once, in case the app closes. */
document.addEventListener('al-day', () => { if (wants()) setTimeout(setReminders); if (!L.active()) AL.toast('Today counts.'); });
document.addEventListener('al-save', resetSoon);
document.addEventListener('al-remote', resetSoon);
/* A page left open overnight shows the new day when it is looked at again. */
let shown = E.today();
document.addEventListener('visibilitychange', () => { if (!document.hidden && shown !== E.today()) { shown = E.today(); AL.render(); } });
setTimeout(resetSoon, 1000);
})(window.AL = window.AL || {});
