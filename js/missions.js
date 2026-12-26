/* Arabic lab: Missions (#missions) and the trip plan (#missions/trip), reached from Talk. A mission is something to do in Arabic away from the app: get its
   phrases ready, do it, then say how it went. Its phrases are ones the app already has, so no new Arabic is written here (apart from the names
   of the countries and their money). Progress: missions[id] and trip['date:step'] are { on: 1 or 0, t: when, how: 'well' or 'stuck' }. */
(function (AL) {
const D = AL.D, E = AL.E, esc = E.esc, X = AL.missions = {};
const NAME = { fusha: 'Fuṣḥā', egy: 'Egyptian', lev: 'Levantine' };
/* A phrase is the English of a row in the phrase table (D.THREE), or the id of a course item, or one id for each kind of Arabic (fusha/egy/lev, - for none). */
const HELLO = 'Peace be upon you (hello)', HOW = 'How are you? (to a man)', WELL = 'Thank God, I’m well', PLEASE = 'Please; excuse me (to a man)', AGAIN = 'Could you say that again?', LOST = 'I don’t understand (man)', LITTLE = 'I speak a little Arabic', PRICE = 'How much is this?', DAYS = 'Today / tomorrow / yesterday', SIDES = 'On the right / on the left', DEAR = '-/e-ghali/-';
/* id, group, title, what to do, unit it is easier after, phrases, scene on Talk to rehearse with, piece of real-world reading */
X.LIST = [
['words', 'first', 'Read five Arabic words around you', 'On a food packet, a shop front, a takeaway menu or a sign. Sound each one out before you look it up.', 'u5', [], '', ''],
['hello', 'first', 'Greet someone in Arabic', 'A shopkeeper, a neighbour, a friend, or someone at the mosque. Say hello, ask how they are, and wait for the answer.', 'u6', [HELLO, HOW, WELL], 'meet', ''],
['thanks', 'first', 'Thank someone and say goodbye', 'Finish a real exchange in Arabic, even if the rest of it was in English.', 'u6', ['Thank you', 'Goodbye'], '', ''],
['name', 'first', 'Introduce yourself', 'Say your name and where you’re from, and ask for theirs.', 'u6', ['What’s your name? (to a man)', 'p-ismi/-/-', 'p-min/e-ana-min/-', LITTLE], 'meet', 'form'],
['repeat', 'first', 'Stay in Arabic when you’re lost', 'When you don’t catch something, ask for it again in Arabic instead of switching to English.', 'u6', [LOST, AGAIN, 'What does this word mean?'], 'tutor', ''],
['drink', 'out', 'Order a drink', 'At an Arab café or bakery, ask for a drink the way you like it, and say please.', 'u6', ['I want coffee (man)', 'Without sugar', PLEASE, 'Thank you'], 'cafe', 'menu'],
['price', 'out', 'Ask what something costs', 'In a shop or at a market. Listen for the number before you look at the till.', 'u14', [PRICE, DEAR, AGAIN], 'market', 'bill'],
['meal', 'out', 'Order a whole meal in Arabic', 'From hello to the bill. Read the Arabic side of the menu first.', 'u16', ['-/e-menu/-', 'I want coffee (man)', 'The food is delicious', 'The bill, please'], 'restaurant', 'menu'],
['way', 'out', 'Ask the way', 'Ask someone where a place is, and follow what they say.', 'u12', [PLEASE, 'Where is the station?', SIDES, 'Straight ahead'], 'lost', 'signs'],
['taxi', 'out', 'Take a taxi in Arabic', 'Say where you’re going, talk a little, and tell the driver where to stop.', 'b2', ['fu-ticket/e-3ayiz-aruh/-', SIDES, 'Stop here, please', PRICE], 'taxi', ''],
['menu', 'out', 'Read a real menu in Arabic', 'Find a restaurant’s Arabic menu, in person or online, and work out three dishes and their prices.', 'u14', [], '', 'menu'],
['food', 'people', 'Praise someone’s cooking', 'Tell the person who made it, in Arabic.', 'u6', ['The food is delicious', '-/e-bilhana/-', 'Thank you'], 'dinner', ''],
['work', 'people', 'Ask someone about their work', 'Ask what they do, and one more question after that.', 'u13', ['What do you do for work? (to a man)', 'Great idea!', 'wk-company/-/-'], 'neighbour', ''],
['feel', 'people', 'Say how you really feel', 'When someone asks how you are, give a true answer and a reason.', 'u6', [HOW, 'I’m tired (man)', 'I’m happy (man)', 'Because'], 'neighbour', ''],
['text', 'people', 'Send a message in Arabic', 'Type a greeting and a question to someone who reads Arabic, on an Arabic keyboard.', 'u9', ['Good morning', HOW, 'God willing'], 'plans', 'cairo-chat'],
['invite', 'people', 'Invite someone for coffee', 'Suggest a day, and agree on a time.', 'u20', ['fu-invite', DAYS, 'Great idea!', 'Sorry I’m late (man)'], 'plans', 'wedding'],
['yesterday', 'people', 'Tell someone what you did yesterday', 'Three sentences: where you went, what you did and what it was like.', 'u21', [DAYS, 'ps-market', 'kn-was'], 'neighbour', ''],
['call', 'people', 'Make a short phone call in Arabic', 'With no faces or hands to help. Plan your first sentence before you ring.', 'u22', [HELLO, AGAIN, 'I have a question', 'Goodbye'], 'gp', ''],
['mosque', 'people', 'Talk to someone after the prayer', 'Greet the person beside you, ask where they are from, and wish them well.', 'u13', [HELLO, 'fam-min-ayna/-/-', LITTLE, 'God willing'], 'meet', ''],
['five', 'people', 'Speak only Arabic for five minutes', 'With a friend or a tutor. If a word is missing, go round it in Arabic.', 'u17', ['Of course', 'Maybe', 'But', 'What does this word mean?'], 'free', ''],
].map(([id, g, t, about, req, say, scene, real]) => ({ id, g, t, about, req, say, scene, real }));
const GROUPS = [['first', 'First steps'], ['out', 'Out and about'], ['people', 'With people']];

/* Two weeks before a trip, one step a day: title, phrases, piece to read, mission to look out for there. */
X.STEPS = [
['Hello and how are you', [HELLO, HOW, WELL, 'Good morning', 'Good evening'], '', 'hello'],
['Please, thank you and goodbye', [PLEASE, 'Thank you', 'Yes / no', 'Never mind; sorry', 'Goodbye'], '', 'thanks'],
['When you don’t understand', [LOST, AGAIN, 'What does this word mean?', LITTLE], '', 'repeat'],
['Who you are', ['What’s your name? (to a man)', 'p-ismi/-/-', 'p-min/e-ana-min/-', 'I want to learn Arabic (man)'], 'form', 'name'],
['Numbers and prices', ['n1', 'n2', 'n3', 'n4', 'n5', 'n10', 'n20', 'n100', PRICE], 'bill', 'price'],
['At the café', ['I want coffee (man)', 'Without sugar', 'p-la/e-mayya/-', 'The bill, please'], 'menu', 'drink'],
['Getting around', ['Where is the station?', SIDES, 'Straight ahead', 'Now'], 'ticket', 'way'],
['Taking a taxi', ['-/e-3ayiz-aruh/-', 'Stop here, please', DEAR, PRICE], 'flights', 'taxi'],
['A meal out', ['-/e-menu/-', '-/e-harraq/-', 'The food is delicious', '-/e-bilhana/-', 'Thank you'], 'menu', 'meal'],
['Signs and the hotel', ['sg-entrance', 'sg-closed', 'sg-toilets', 'pos-ayna-hammam/e-funduq/-'], 'signs', 'words'],
['Days and times', [DAYS, 'n-saa', 'dy-juma', 'Sorry I’m late (man)'], 'hours', 'invite'],
['If something goes wrong', ['rp-help', 'I have a headache', 'sg-pharmacy', 'sg-emergency'], 'medicine', 'repeat'],
['Small talk', ['What do you do for work? (to a man)', 'I really like this', 'I’m happy (man)', 'God willing', '-/e-mashallah/-'], '', 'work'],
['The whole trip, from memory', [HELLO, LITTLE, PLEASE, 'I want coffee (man)', PRICE, 'Where is the station?', AGAIN, 'The bill, please', 'Thank you', 'Goodbye'], '', 'five'],
].map(([t, say, real, mission]) => ({ t, say, real, mission }));
const GULF = 'People there speak Gulf Arabic, which this app doesn’t teach. The plan uses Fuṣḥā: people will understand you, but their answers will sound different.', WEST = 'Everyday speech there is far from what this app teaches, and French is common too. The plan uses Fuṣḥā: people will understand you, but their answers will be hard to follow at first.';
/* id, name, Arabic name, how it is said, the Arabic the plan uses, money (Arabic, said, English), a warning if the app doesn't teach the local speech */
X.PLACES = [
['egypt', 'Egypt', 'مِصْر', 'maṣr', 'egy', 'جِنِيه', 'ginēh', 'pound', ''],
['jordan', 'Jordan', 'الْأُرْدُنّ', 'il-urdunn', 'lev', 'دِينَار', 'dīnār', 'dinar', ''],
['lebanon', 'Lebanon', 'لُبْنَان', 'lubnān', 'lev', 'لِيرَة', 'līra', 'pound', ''],
['palestine', 'Palestine', 'فَلَسْطِين', 'falasṭīn', 'lev', 'شِيكِل', 'shēkil', 'shekel', ''],
['syria', 'Syria', 'سُورِيَا', 'sūriya', 'lev', 'لِيرَة', 'līra', 'pound', ''],
['saudi', 'Saudi Arabia', 'السُّعُودِيَّة', 'as-suʿūdiyya', 'fusha', 'رِيَال', 'riyāl', 'riyal', GULF],
['uae', 'United Arab Emirates', 'الْإِمَارَات', 'al-imārāt', 'fusha', 'دِرْهَم', 'dirham', 'dirham', GULF],
['qatar', 'Qatar', 'قَطَر', 'qaṭar', 'fusha', 'رِيَال', 'riyāl', 'riyal', GULF],
['kuwait', 'Kuwait', 'الْكُوَيْت', 'al-kuwayt', 'fusha', 'دِينَار', 'dīnār', 'dinar', GULF],
['bahrain', 'Bahrain', 'الْبَحْرَيْن', 'al-baḥrayn', 'fusha', 'دِينَار', 'dīnār', 'dinar', GULF],
['oman', 'Oman', 'عُمَان', 'ʿumān', 'fusha', 'رِيَال', 'riyāl', 'rial', GULF],
['iraq', 'Iraq', 'الْعِرَاق', 'al-ʿirāq', 'fusha', 'دِينَار', 'dīnār', 'dinar', 'People there speak Iraqi Arabic, which this app doesn’t teach. The plan uses Fuṣḥā: people will understand you, but their answers will sound different.'],
['sudan', 'Sudan', 'السُّودَان', 'as-sūdān', 'egy', 'جِنِيه', 'ginēh', 'pound', 'People there speak Sudanese Arabic, which this app doesn’t teach. The plan uses Egyptian, which is close and widely understood.'],
['morocco', 'Morocco', 'الْمَغْرِب', 'al-maghrib', 'fusha', 'دِرْهَم', 'dirham', 'dirham', WEST],
['algeria', 'Algeria', 'الْجَزَائِر', 'al-jazāʾir', 'fusha', 'دِينَار', 'dīnār', 'dinar', WEST],
['tunisia', 'Tunisia', 'تُونِس', 'tūnis', 'fusha', 'دِينَار', 'dīnār', 'dinar', WEST],
].map(([id, t, ar, tr, tag, mAr, mTr, mEn, warn]) => ({ id, t, ar, tr, tag, money: { ar: mAr, tr: mTr, en: mEn }, warn }));

/* ---------- phrases ---------- */
const COL = { fusha: 1, egy: 3, lev: 5 };
/* One phrase in one kind of Arabic: { ar, tr, en, tag }. Where the dialect has none of its own, the Fuṣḥā one; null if there is none at all. */
X.phrase = (ref, tag) => {
  const t = D.THREE.find(r => r[0] === ref); if (t) return { ar: t[COL[tag]], tr: t[COL[tag] + 1], en: t[0], tag };
  const ids = ref.split('/'), id = ids.length > 1 ? ids[Object.keys(COL).indexOf(tag)] : ids[0], it = E.ITEMS[id === '-' ? ids[0] : id];
  return it ? { id: it.id, ar: it.ar, tr: it.tr, en: it.en, tag: it.tag || 'fusha' } : null;
};
const phrases = (list, tag) => list.map(r => X.phrase(r, tag)).filter(Boolean);
/* The course item a phrase is, if it has one, so it can go on the review schedule. */
let byText = null;
const itemOf = p => { if (p.id) return p.id; if (!byText) { byText = new Map(); Object.values(E.ITEMS).forEach(x => { if (x.kind === 'word') byText.set((x.tag || 'fusha') + E.norm(x.ar), x.id); }); } return byText.get(p.tag + E.norm(p.ar)); };
const fresh = ps => [...new Set(ps.map(itemOf).filter(id => id && !E.seen(id)))];

/* ---------- state ---------- */
let tag = E.S().settings.oneArabic || 'egy', opened = null, hide = false, shown = new Set(), editing = false, step = null;
const box = k => E.S()[k] || {}, isOn = (k, id) => (box(k)[id] || {}).on ? box(k)[id] : null;
const setOn = (k, id, on, how) => { const all = E.S()[k] = E.S()[k] || {}; all[id] = Object.assign({ on: on ? 1 : 0, t: Date.now() }, on && how ? { how } : {}); };
/* Missions done between two times, oldest first: { id, t, how, title }. For the month's recap too. */
X.done = (from = 0, to = Infinity) => X.LIST.filter(m => { const r = isOn('missions', m.id); return r && r.t >= from && r.t <= to; }).map(m => ({ id: m.id, title: m.t, t: box('missions')[m.id].t, how: box('missions')[m.id].how })).sort((a, b) => a.t - b.t);

const kit = ps => {
  if (!ps.length) return ''; const add = fresh(ps);
  return `<div class="ctls"><button class="btn sm${hide ? ' b' : ''}" data-mi="hide" aria-pressed="${hide}">${hide ? 'Show the Arabic' : 'Hide the Arabic and try from memory'}</button>${add.length ? `<button class="btn sm" data-mi="review" data-ids="${esc(add.join(' '))}">Add ${add.length} to my reviews</button>` : ''}</div>
  ${AL.parts.wlist(ps.map((p, i) => AL.parts.wrow({ en: p.en, ar: p.ar, say: p.ar, tr: hide && !shown.has(i) ? '' : p.tr, arHtml: hide && !shown.has(i) ? `<button class="btn sm" data-mi="peek" data-i="${i}">Show</button>` : esc(p.tag === 'fusha' ? E.vow(p.ar, { tag: 'fusha' }) : p.ar), note: p.tag === tagNow() ? '' : NAME[p.tag] })), 'long')}`;
};
const REAL = id => (D.REAL || []).find(r => r.id === id);
const readBtn = id => { const r = REAL(id); return r ? `<button class="btn sm" data-mi="read" data-r="${id}">Practise reading: ${esc(r.t.replace(/^(A|An|The) /, m => m.toLowerCase()))}</button>` : ''; };
const rehearse = m => m.scene && E.canAI() ? `<a class="btn sm" href="#talk" data-a="scen" data-s="${m.scene}">Rehearse with Claude</a>` : '';
const onTrip = () => location.hash.startsWith('#missions/trip');
const trip = () => E.S().settings.trip || null, place = () => { const t = trip(); return t && X.PLACES.find(p => p.id === t.to); };
const tagNow = () => onTrip() && place() ? place().tag : tag;
const head = r => AL.parts.pageHead('<a class="crumb" href="#talk">Talk</a>', [['missions', 'Missions'], ['missions/trip', 'Trip plan']], r, r === 'missions' ? 'Missions' : 'Trip plan', r === 'missions' ? 'Small things to do in Arabic away from the app. Get the phrases ready, do it, then tick it off.' : 'Two weeks of getting ready for a real journey, one step a day.');

/* ---------- missions ---------- */
const list = () => {
  const done = X.done().length;
  const row = m => { const r = isOn('missions', m.id), on = opened === m.id, ps = on ? phrases(m.say, tag) : [];
    return `<li class="msn${r ? ' did' : ''}${on ? ' on' : ''}"><button class="msnh" data-mi="open" data-m="${m.id}" aria-expanded="${on}"><i aria-hidden="true">${r ? '✓' : ''}</i><span><b>${esc(m.t)}</b>${r ? `<small>Done${r.how === 'stuck' ? ', and worth another go' : ''}</small>` : E.passed(m.req) ? '' : `<small>Easier after Unit ${esc(E.unit(m.req).n)}</small>`}</span></button>
      ${on ? `<div class="msnb"><p>${esc(m.about)}</p>${kit(ps)}<div class="row">${rehearse(m)}${readBtn(m.real)}</div><div class="msnend"><b>${r ? 'You’ve done this one.' : 'Did you do it?'}</b><div class="row">${r ? '' : `<button class="btn p" data-mi="done" data-m="${m.id}" data-how="well">Yes, it went well</button>`}${r && r.how === 'stuck' ? `<button class="btn" data-mi="done" data-m="${m.id}" data-how="well">It went well this time</button>` : ''}${r ? '' : `<button class="btn" data-mi="done" data-m="${m.id}" data-how="stuck">Yes, but I got stuck</button>`}${r ? `<button class="btn" data-mi="undo" data-m="${m.id}">Take the tick off</button>` : ''}</div></div></div>` : ''}</li>`; };
  return `${head('missions')}<div class="ctl"><span class="mut">Which Arabic?</span>${AL.parts.seg('Which Arabic', Object.entries(NAME), tag, 'ms-tag', 'v')}<span class="mut hint">${done} of ${X.LIST.length} done</span></div>
  ${GROUPS.map(([g, t]) => `<div class="sec"><h2>${t}</h2><div class="card"><ul class="msns">${X.LIST.filter(m => m.g === g).map(row).join('')}</ul></div></div>`).join('')}`;
};

/* ---------- the trip ----------
   settings.trip is { to, date, from }: the place, the day they leave and the day the plan was made. The steps are shared out over the last two weeks, or over the
   days there are if fewer are left. Nothing is late: the next step is always the first one not ticked. */
const dayNo = k => { const [y, m, d] = k.split('-').map(Number); return Math.round(Date.UTC(y, m - 1, d) / 864e5); };
const nice = k => { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' }); };
X.plan = t => {
  const N = X.STEPS.length, first = dayNo(t.date) - N < dayNo(t.from) ? t.from : E.addDays(t.date, -N), span = Math.min(N, Math.max(1, dayNo(t.date) - dayNo(first)));
  return X.STEPS.map((s, i) => Object.assign({ i, day: E.addDays(first, Math.floor(i * span / N)), key: `${t.date}:${i}` }, s));
};
const setup = () => { const t = trip() || {}, min = E.addDays(E.today(), 1); return `<div class="card tripask"><h2>Where are you going?</h2><form id="tripf"><label>Country<select id="trip-to">${X.PLACES.map(p => `<option value="${p.id}"${t.to === p.id ? ' selected' : ''}>${esc(p.t)}</option>`).join('')}</select></label><label>The day you leave<input type="date" id="trip-date" min="${min}" value="${t.date && t.date >= min ? t.date : E.addDays(E.today(), 14)}" required></label><div class="row"><button class="btn p">Make my plan</button>${trip() ? '<button type="button" class="btn" data-mi="keep">Cancel</button>' : ''}</div></form><p class="mut">Each day takes about ten minutes: a few phrases, something to read, and a mission to look out for when you’re there. With less than two weeks to go, some days hold more than one step.</p></div>`; };
const tripPage = () => {
  const t = trip(), p = place(); if (!t || !p || editing) return head('missions/trip') + setup();
  const plan = X.plan(t), today = E.today(), left = dayNo(t.date) - dayNo(today), did = plan.filter(s => isOn('trip', s.key)).length, next = plan.find(s => !isOn('trip', s.key));
  const cur = step !== null ? plan[step] : next, when = d => d === today ? 'Today' : d === E.addDays(today, 1) ? 'Tomorrow' : nice(d);
  const lead = left > 14 ? `The plan starts on ${nice(plan[0].day)}. You can also start now.` : left > 0 ? '' : left === 0 ? 'Today’s the day. Have a good journey!' : 'You’ve left by now. The phrases are still here if you need them.';
  const m = cur && X.LIST.find(x => x.id === cur.mission);
  return `${head('missions/trip')}<div class="card triphead"><div><p class="over">${left > 0 ? `${left} ${left === 1 ? 'day' : 'days'} to go` : nice(t.date)}</p><h2>${esc(p.t)}</h2><p class="mut">${NAME[p.tag]} phrases · ${did} of ${plan.length} steps done</p>${lead ? `<p>${lead}</p>` : ''}</div><div class="tripar"><span class="ar" lang="ar">${esc(p.ar)}</span><span class="tr">${esc(p.tr)}</span><small>money: <span class="ar" lang="ar">${esc(p.money.ar)}</span> ${esc(p.money.tr)}, ${esc(p.money.en)}</small></div></div>
  ${p.warn ? `<div class="note">${esc(p.warn)}</div>` : ''}
  ${cur ? `<div class="card" id="tripstep"><p class="over">Step ${cur.i + 1} · ${when(cur.day)}</p><h2>${esc(cur.t)}</h2>${kit(phrases(cur.say, p.tag))}<div class="row">${readBtn(cur.real)}${m ? rehearse(m) : ''}</div>${m ? `<p class="mut tripm">Look out for this when you’re there: ${esc(m.t.charAt(0).toLowerCase() + m.t.slice(1).replace(/\.$/, ''))}.</p>` : ''}<button class="btn${isOn('trip', cur.key) ? '' : ' p'}" data-mi="step" data-k="${cur.key}">${isOn('trip', cur.key) ? 'Take the tick off' : 'I’ve done this step'}</button></div>`
    : '<div class="card pxend sage"><b class="num">Ready</b><p>You’ve done every step. Open any of them again below, and try the missions while you’re there.</p></div>'}
  <div class="card"><h3>All the steps</h3><ol class="tripl">${plan.map(s => `<li class="${isOn('trip', s.key) ? 'did' : ''}${cur && cur.i === s.i ? ' on' : ''}"><button data-mi="see" data-i="${s.i}"><i aria-hidden="true">${isOn('trip', s.key) ? '✓' : s.i + 1}</i><b>${esc(s.t)}</b><small>${when(s.day)}</small></button></li>`).join('')}</ol></div>
  <div class="row"><button class="btn sm" data-mi="edit">Change the trip</button><button class="btn sm" data-mi="end">Remove the plan</button></div>`;
};
X.page = () => onTrip() ? tripPage() : list();
/* The one entry on Talk. */
X.entry = () => { const n = X.done().length, t = trip(), left = t ? dayNo(t.date) - dayNo(E.today()) : 0; return `<a class="card trlink" href="#missions${t && left > 0 ? '/trip' : ''}"><div><b>${t && left > 0 && place() ? `Your trip to ${esc(place().t)}` : 'Missions'}</b><span class="mut">${t && left > 0 && place() ? `${left} ${left === 1 ? 'day' : 'days'} to go. See today’s step, or pick a mission.` : n ? `${n} of ${X.LIST.length} done. Pick the next thing to do in Arabic.` : 'Order a drink, ask the way, plan a trip: things to do in Arabic in real life.'}</span></div><span class="ar" aria-hidden="true">هَيَّا</span></a>`; };

document.addEventListener('click', e => {
  const s = e.target.closest('[data-a=ms-tag]'); if (s) { tag = s.dataset.v; shown.clear(); AL.render(); return; }
  const b = e.target.closest('[data-mi]'); if (!b || !location.hash.startsWith('#missions')) return; const a = b.dataset.mi;
  if (a === 'open') { opened = opened === b.dataset.m ? null : b.dataset.m; shown.clear(); }
  else if (a === 'hide') { hide = !hide; shown.clear(); }
  else if (a === 'peek') shown.add(+b.dataset.i);
  else if (a === 'review') { const ids = b.dataset.ids.split(' '); ids.forEach(E.learn); E.save(); AL.toast(`${ids.length === 1 ? 'One phrase' : ids.length + ' phrases'} added. ${ids.length === 1 ? 'It comes' : 'They come'} back in your reviews.`); }
  else if (a === 'read') return AL.realread.open(b.dataset.r);
  else if (a === 'done') { const id = b.dataset.m, was = isOn('missions', id), m = X.LIST.find(x => x.id === id); setOn('missions', id, true, b.dataset.how); if (!was) { E.stepDone('say'); E.award(20, 'Mission: ' + m.t); }
    if (b.dataset.how === 'stuck') { const add = fresh(phrases(m.say, tag)); add.forEach(E.learn); AL.toast(add.length ? 'Well done for trying. Its phrases are now in your reviews.' : 'Well done for trying. Go over the phrases and have another go.'); } else AL.toast('Mission done. That’s real Arabic, used for real.'); E.save(); }
  else if (a === 'undo') { setOn('missions', b.dataset.m, false); E.save(); }
  else if (a === 'step') { const on = !isOn('trip', b.dataset.k); setOn('trip', b.dataset.k, on); if (on) E.stepDone('say'); E.save(); if (on) { step = null; shown.clear(); window.scrollTo(0, 0); } }
  else if (a === 'see') { step = +b.dataset.i; shown.clear(); }
  else if (a === 'edit') editing = true;
  else if (a === 'keep') editing = false;
  else if (a === 'end') { AL.modal('Remove the trip plan?', '<p>The steps you ticked are forgotten. Your missions and reviews stay.</p>', [{ l: 'Cancel' }, { l: 'Remove it', c: 'b', fn: () => { const t = trip(); X.plan(t).forEach(s => { if (isOn('trip', s.key)) setOn('trip', s.key, false); }); E.S().settings.trip = null; step = null; E.save(); AL.render(); } }]); return; }
  AL.render();
  if (a === 'see') document.getElementById('tripstep').scrollIntoView({ block: 'nearest' });
  const to = document.querySelector({ open: `[data-mi=open][data-m="${b.dataset.m}"]`, hide: '[data-mi=hide]', see: `[data-mi=see][data-i="${b.dataset.i}"]`, edit: '#trip-to' }[a] || 'none'); if (to) to.focus({ preventScroll: true });
});
document.addEventListener('submit', e => {
  if (e.target.id !== 'tripf') return; e.preventDefault(); const to = document.getElementById('trip-to').value, date = document.getElementById('trip-date').value; if (!date || date <= E.today()) return;
  const was = trip(); E.S().settings.trip = { to, date, from: was && was.date === date ? was.from : E.today() }; editing = false; step = null; E.save(); AL.render(); window.scrollTo(0, 0);
});
window.addEventListener('hashchange', () => { shown.clear(); hide = false; editing = false; step = null; }, true);
})(window.AL = window.AL || {});
