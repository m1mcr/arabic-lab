/* Arabic lab: numbers in words, for Number sprints (js/realears.js). Prices, times and digits in Fuṣḥā and Egyptian, as { ar, tr }.
   The pieces are ours and unchecked. Fuṣḥā: 3 to 10 take the plural, 11 to 99 the singular in -an, whole hundreds the singular in -in.
   Egyptian: money stays singular after every number. */
(function (AL) {
const X = AL.numbers = {};
const T = (ar, tr) => ({ ar, tr }), join = (a, sep = ' ') => T(a.map(x => x.ar).join(sep), a.map(x => x.tr).join(sep));

/* ---------- Fuṣḥā ---------- */
const DIG = [T('صِفْر', 'ṣifr'), T('وَاحِد', 'wāḥid'), T('اِثْنَان', 'ithnān'), T('ثَلَاثَة', 'thalātha'), T('أَرْبَعَة', 'arbaʿa'), T('خَمْسَة', 'khamsa'), T('سِتَّة', 'sitta'), T('سَبْعَة', 'sabʿa'), T('ثَمَانِيَة', 'thamāniya'), T('تِسْعَة', 'tisʿa')];
/* 3 to 10 without their last vowel: -un when counting on, -u before the thing counted, -a in 13 to 19. */
const STEM = { 3: T('ثَلَاثَة', 'thalāthat'), 4: T('أَرْبَعَة', 'arbaʿat'), 5: T('خَمْسَة', 'khamsat'), 6: T('سِتَّة', 'sittat'), 7: T('سَبْعَة', 'sabʿat'), 8: T('ثَمَانِيَة', 'thamāniyat'), 9: T('تِسْعَة', 'tisʿat'), 10: T('عَشَرَة', 'ʿasharat') };
const end = (n, v) => T(STEM[n].ar + { un: 'ٌ', u: 'ُ', a: 'َ' }[v], STEM[n].tr + v);
const TENS = { 20: T('عِشْرُونَ', 'ʿishrūna'), 30: T('ثَلَاثُونَ', 'thalāthūna'), 40: T('أَرْبَعُونَ', 'arbaʿūna'), 50: T('خَمْسُونَ', 'khamsūna'), 60: T('سِتُّونَ', 'sittūna'), 70: T('سَبْعُونَ', 'sabʿūna'), 80: T('ثَمَانُونَ', 'thamānūna'), 90: T('تِسْعُونَ', 'tisʿūna') };
/* Hundreds without their last vowel. Two hundred is miʾatāni, and miʾatā before the thing counted. */
const HUN = { 1: T('مِئَة', 'miʾat'), 3: T('ثَلَاثُمِئَة', 'thalāthumiʾat'), 4: T('أَرْبَعُمِئَة', 'arbaʿumiʾat'), 5: T('خَمْسُمِئَة', 'khamsumiʾat'), 6: T('سِتُّمِئَة', 'sittumiʾat'), 7: T('سَبْعُمِئَة', 'sabʿumiʾat'), 8: T('ثَمَانِمِئَة', 'thamānimiʾat'), 9: T('تِسْعُمِئَة', 'tisʿumiʾat') };
const hundred = (h, last) => h === 2 ? (last ? T('مِئَتَا', 'miʾatā') : T('مِئَتَانِ', 'miʾatāni')) : T(HUN[h].ar + (last ? 'ُ' : 'ٌ'), HUN[h].tr + (last ? 'u' : 'un'));
/* few: after 3 to 10. many: after 11 to 99. of: after whole hundreds. */
const MONEY = X.MONEY = {
  riyal: { few: T('رِيَالَاتٍ', 'riyālātin'), many: T('رِيَالًا', 'riyālan'), of: T('رِيَالٍ', 'riyālin') },
  dinar: { few: T('دَنَانِيرَ', 'danānīra'), many: T('دِينَارًا', 'dīnāran'), of: T('دِينَارٍ', 'dīnārin') },
  dirham: { few: T('دَرَاهِمَ', 'darāhima'), many: T('دِرْهَمًا', 'dirhaman'), of: T('دِرْهَمٍ', 'dirhamin') },
  pound: { few: T('جُنَيْهَاتٍ', 'junayhātin'), many: T('جُنَيْهًا', 'junayhan'), of: T('جُنَيْهٍ', 'junayhin') },
};
const wa = x => T('وَ' + x.ar, 'wa-' + x.tr);
/* 3 to 999, but not one or two of anything (101, 202), which go another way. */
const fushaPrice = (n, cur) => {
  const h = Math.floor(n / 100), r = n % 100, m = MONEY[cur], parts = [];
  if (h) parts.push(hundred(h, !r));
  if (!r) return join([...parts, m.of]);
  const rest = x => parts.push(parts.length ? wa(x) : x), u = r % 10;
  if (r <= 10) { rest(end(r, 'u')); return join([...parts, m.few]); }
  if (r === 11) rest(T('أَحَدَ عَشَرَ', 'aḥada ʿashara')); else if (r === 12) rest(T('اِثْنَا عَشَرَ', 'ithnā ʿashara'));
  else if (r < 20) rest(join([end(u, 'a'), T('عَشَرَ', 'ʿashara')]));
  else { if (u) rest(u === 1 ? T('وَاحِدٌ', 'wāḥidun') : u === 2 ? T('اِثْنَانِ', 'ithnāni') : end(u, 'un')); rest(TENS[r - u]); }
  return join([...parts, m.many]);
};
/* The hour is an ordinal: the third hour. */
const HOURS = [null, T('الْوَاحِدَةُ', 'l-wāḥidatu'), T('الثَّانِيَةُ', 'th-thāniyatu'), T('الثَّالِثَةُ', 'th-thālithatu'), T('الرَّابِعَةُ', 'r-rābiʿatu'), T('الْخَامِسَةُ', 'l-khāmisatu'), T('السَّادِسَةُ', 's-sādisatu'), T('السَّابِعَةُ', 's-sābiʿatu'), T('الثَّامِنَةُ', 'th-thāminatu'), T('التَّاسِعَةُ', 't-tāsiʿatu'), T('الْعَاشِرَةُ', 'l-ʿāshiratu'), T('الْحَادِيَةَ عَشْرَةَ', 'l-ḥādiyata ʿashrata'), T('الثَّانِيَةَ عَشْرَةَ', 'th-thāniyata ʿashrata')];
const PAST = { 5: T('وَخَمْسُ دَقَائِقَ', 'wa-khamsu daqāʾiqa'), 10: T('وَعَشْرُ دَقَائِقَ', 'wa-ʿashru daqāʾiqa'), 15: T('وَالرُّبْعُ', 'wa-r-rubʿu'), 20: T('وَالثُّلُثُ', 'wa-th-thuluthu'), 30: T('وَالنِّصْفُ', 'wa-n-niṣfu') };
const TO = { 40: T('إِلَّا الثُّلُثَ', 'illā th-thulutha'), 45: T('إِلَّا الرُّبْعَ', 'illā r-rubʿa'), 50: T('إِلَّا عَشْرَ دَقَائِقَ', 'illā ʿashra daqāʾiqa'), 55: T('إِلَّا خَمْسَ دَقَائِقَ', 'illā khamsa daqāʾiqa') };

/* ---------- Egyptian ---------- */
const EDIG = [T('صِفْر', 'ṣifr'), T('وَاحِد', 'wāḥid'), T('اِتْنِين', 'itnēn'), T('تَلَاتَة', 'talāta'), T('أَرْبَعَة', 'arbaʿa'), T('خَمْسَة', 'khamsa'), T('سِتَّة', 'sitta'), T('سَبْعَة', 'sabʿa'), T('تَمَانْيَة', 'tamanya'), T('تِسْعَة', 'tisʿa'), T('عَشَرَة', 'ʿashara')];
const ETEEN = { 11: T('حِدَاشَر', 'ḥidāshar'), 12: T('اِتْنَاشَر', 'itnāshar'), 13: T('تَلَتَّاشَر', 'talattāshar'), 14: T('أَرْبَعْتَاشَر', 'arbaʿtāshar'), 15: T('خَمَسْتَاشَر', 'khamastāshar'), 16: T('سِتَّاشَر', 'sittāshar'), 17: T('سَبَعْتَاشَر', 'sabaʿtāshar'), 18: T('تَمَنْتَاشَر', 'tamantāshar'), 19: T('تِسَعْتَاشَر', 'tisaʿtāshar') };
const ETENS = { 20: T('عِشْرِين', 'ʿishrīn'), 30: T('تَلَاتِين', 'talatīn'), 40: T('أَرْبِعِين', 'arbiʿīn'), 50: T('خَمْسِين', 'khamsīn'), 60: T('سِتِّين', 'sittīn'), 70: T('سَبْعِين', 'sabʿīn'), 80: T('تَمَانِين', 'tamanīn'), 90: T('تِسْعِين', 'tisʿīn') };
const EHUN = { 1: T('مِيَّة', 'miyya'), 2: T('مِيتِين', 'mitēn'), 3: T('تُلْتُمِيَّة', 'tultumiyya'), 4: T('رُبْعُمِيَّة', 'rubʿumiyya'), 5: T('خُمْسُمِيَّة', 'khumsumiyya'), 6: T('سُتُّمِيَّة', 'suttumiyya'), 7: T('سُبْعُمِيَّة', 'subʿumiyya'), 8: T('تُمْنُمِيَّة', 'tumnumiyya'), 9: T('تُسْعُمِيَّة', 'tusʿumiyya') };
const wi = x => T('وِ' + x.ar, 'wi-' + x.tr), GINEH = T('جِنِيه', 'ginēh');
const egyPrice = n => {
  const h = Math.floor(n / 100), r = n % 100, u = r % 10, parts = [];
  if (h) parts.push(EHUN[h]);
  if (r > 0) { if (r <= 10) parts.push(EDIG[r]); else if (r < 20) parts.push(ETEEN[r]); else { if (u) parts.push(EDIG[u]); parts.push(ETENS[r - u]); } }
  /* A whole number of hundreds is joined to the pound with a t: mīt ginēh, tultumīt ginēh. */
  const whole = !r && h !== 2 ? [T(EHUN[h].ar.replace('مِيَّة', 'مِيت'), EHUN[h].tr.replace('miyya', 'mīt'))] : parts;
  return join([...whole.map((x, i) => i ? wi(x) : x), GINEH]);
};
const EHOUR = [null, T('وَاحْدَة', 'waḥda'), ...EDIG.slice(2), ETEEN[11], ETEEN[12]];
const EPAST = { 5: T('وِخَمْسَة', 'wi-khamsa'), 10: T('وِعَشَرَة', 'wi-ʿashara'), 15: T('وِرُبْع', 'wi-rubʿ'), 20: T('وِتِلْت', 'wi-tilt'), 30: T('وِنُصّ', 'wi-nuṣṣ') };
const ETO = { 40: T('إِلَّا تِلْت', 'illa tilt'), 45: T('إِلَّا رُبْع', 'illa rubʿ'), 50: T('إِلَّا عَشَرَة', 'illa ʿashara'), 55: T('إِلَّا خَمْسَة', 'illa khamsa') };

/* ---------- what the page asks for ---------- */
X.price = (kind, n, cur) => kind === 'egy' ? egyPrice(n) : fushaPrice(n, cur);
X.time = (kind, h, m) => {
  const e = kind === 'egy', past = e ? EPAST : PAST, to = e ? ETO : TO, hour = e ? EHOUR : HOURS, next = to[m] ? h % 12 + 1 : h;
  return join([e ? T('السَّاعَة', 'is-sāʿa') : T('السَّاعَةُ', 'as-sāʿatu'), hour[next], to[m] || past[m]].filter(Boolean));
};
/* Digits in twos, with a comma, so the voice leaves a breath between them. */
X.digits = (kind, s) => { const d = kind === 'egy' ? EDIG : DIG, two = s.match(/..?/g).map(p => join([...p].map(c => d[+c]))); return T(two.map(x => x.ar).join('، '), two.map(x => x.tr).join(', ')); };

const int = (a, b) => a + Math.floor(Math.random() * (b - a + 1)), pick = a => a[int(0, a.length - 1)];
/* level 0 to 2. Prices skip numbers ending in 01 and 02. Phone numbers are made up, and shorter than real ones. */
X.LEVELS = { price: ['Up to 20', 'Up to 99', 'Up to 999'], time: ['Hours and halves', 'With quarters', 'To five minutes'], phone: ['4 digits', '6 digits', '8 digits'] };
X.ask = (type, kind, level) => {
  if (type === 'time') { const h = int(1, 12), m = pick([[0, 30], [0, 15, 30, 45], [0, 5, 10, 15, 20, 30, 40, 45, 50, 55]][level]); return Object.assign(X.time(kind, h, m), { is: `${h}:${String(m).padStart(2, '0')}` }); }
  if (type === 'phone') { const s = Array.from({ length: [4, 6, 8][level] }, () => int(0, 9)).join(''); return Object.assign(X.digits(kind, s), { is: s }); }
  let n; do n = level === 0 ? int(3, 20) : level === 1 ? int(21, 99) : int(100, 999); while (n > 100 && [1, 2].includes(n % 100));
  const cur = kind === 'egy' ? 'pound' : pick(Object.keys(MONEY)); return Object.assign(X.price(kind, n, cur), { is: String(n), cur });
};
/* What was typed, with Arabic digits turned into ours. A time can be 3:30, 3.30, 330 or, on the hour, 3. */
const plain = s => String(s).replace(/[٠-٩]/g, c => c.charCodeAt(0) - 0x660).replace(/[۰-۹]/g, c => c.charCodeAt(0) - 0x6f0).trim();
X.same = (type, typed, is) => {
  const s = plain(typed); if (!/\d/.test(s)) return false;
  if (type !== 'time') return s.replace(/\D/g, '') === is;
  const p = s.split(/\D+/).filter(Boolean), [h, m] = p.length > 1 ? p : s.length <= 2 ? [s, '0'] : [s.slice(0, -2), s.slice(-2)];
  return `${+h}:${String(+m).padStart(2, '0')}` === is;
};
X.arabicDigits = s => String(s).replace(/\d/g, d => '٠١٢٣٤٥٦٧٨٩'[d]);

/* Every piece once, for a teacher to check (tests/data.test.js and the review sheet use it). */
X.samples = kind => {
  const e = kind === 'egy', out = [], add = (x, en) => out.push({ ar: x.ar, tr: x.tr, en });
  add(X.digits(kind, '0123456789'), 'the digits 0 to 9, as in a phone number');
  const nums = e ? [5, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 32, 43, 54, 65, 76, 87, 98, 100, 200, 300, 400, 500, 600, 700, 800, 900, 125, 217, 350] : [4, 10, 11, 12, 18, 20, 21, 32, 43, 54, 65, 76, 87, 98, 100, 200, 300, 400, 500, 600, 700, 800, 900, 104, 125, 217, 350];
  nums.forEach(n => add(X.price(kind, n, 'pound'), `${n} pounds`));
  if (!e) for (const [cur, en] of [['riyal', 'riyals'], ['dinar', 'dinars'], ['dirham', 'dirhams']]) [5, 25, 300].forEach(n => add(X.price(kind, n, cur), `${n} ${en}`));
  for (let h = 1; h <= 12; h++) add(X.time(kind, h, 0), `${h} o’clock`);
  [5, 10, 15, 20, 30, 40, 45, 50, 55].forEach(m => add(X.time(kind, 3, m), `3:${String(m).padStart(2, '0')}`));
  return out;
};
})(window.AL = window.AL || {});
