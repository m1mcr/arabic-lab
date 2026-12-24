/* Arabic lab: course content.
   Every item has an id that never changes (saved progress points at it).
   Tags: fusha = Modern Standard / Classical, quran = Qur'anic text, lev = Levantine, egy = Egyptian. */
(function (AL) {

/* The 28 letters. join:false = never joins to the letter after it. */
const L = (ar, name, tr, sound, tip, join = true) => ({ ar, name, tr, sound, tip, join });
const LETTERS = {
  'ا': L('ا', 'alif', 'ā', 'Long “aa” as in father. At the start of a word it carries a short vowel.', 'Never joins forward. A tall straight stroke.', false),
  'ب': L('ب', 'bāʾ', 'b', 'b as in boy.', 'One dot below.'),
  'ت': L('ت', 'tāʾ', 't', 'A light t, tongue tip on the back of the top teeth.', 'Two dots above.'),
  'ث': L('ث', 'thāʾ', 'th', 'th as in think (not this).', 'Three dots above.'),
  'ج': L('ج', 'jīm', 'j', 'j as in jam.', 'One dot inside the bowl.'),
  'ح': L('ح', 'ḥāʾ', 'ḥ', 'A strong breathy h from the middle of the throat, as if fogging a cold window hard. No scrape.', 'No dot. Not the same as ه.'),
  'خ': L('خ', 'khāʾ', 'kh', 'A scrape at the back of the mouth, like ch in Scottish loch.', 'One dot above.'),
  'د': L('د', 'dāl', 'd', 'A light d, tongue on the back of the top teeth.', 'Never joins forward. Small and angled.', false),
  'ذ': L('ذ', 'dhāl', 'dh', 'th as in this (not think).', 'Never joins forward. dāl with a dot.', false),
  'ر': L('ر', 'rāʾ', 'r', 'A tapped or rolled r, as in Spanish pero.', 'Never joins forward. Sits below the line.', false),
  'ز': L('ز', 'zāy', 'z', 'z as in zoo.', 'Never joins forward. rāʾ with a dot.', false),
  'س': L('س', 'sīn', 's', 'A light s as in see.', 'Three small teeth, no dots.'),
  'ش': L('ش', 'shīn', 'sh', 'sh as in ship.', 'Three teeth, three dots.'),
  'ص': L('ص', 'ṣād', 'ṣ', 'A heavy s: tongue low, back of the tongue raised, lips slightly rounded. Makes nearby vowels sound darker.', 'A loop then a tooth.'),
  'ض': L('ض', 'ḍād', 'ḍ', 'A heavy d. Arabic is called “the language of ḍād” because this sound is so rare.', 'ṣād with a dot.'),
  'ط': L('ط', 'ṭāʾ', 'ṭ', 'A heavy t, tongue pressed flat and high, mouth full.', 'A loop with a tall stem.'),
  'ظ': L('ظ', 'ẓāʾ', 'ẓ', 'A heavy dh (heavy “this”).', 'ṭāʾ with a dot.'),
  'ع': L('ع', 'ʿayn', 'ʿ', 'Squeeze the middle of your throat as if starting to gag, and voice it. There is no English equivalent: listen and copy.', 'An open C shape on top.'),
  'غ': L('غ', 'ghayn', 'gh', 'A gargled sound, like the French r in Paris.', 'ʿayn with a dot.'),
  'ف': L('ف', 'fāʾ', 'f', 'f as in fun.', 'One dot above a small loop.'),
  'ق': L('ق', 'qāf', 'q', 'A k made far back, where the tongue meets the soft palate. Deeper than k.', 'Two dots above; its tail dips below the line.'),
  'ك': L('ك', 'kāf', 'k', 'k as in kite.', 'A small hamza-like mark inside.'),
  'ل': L('ل', 'lām', 'l', 'l as in lemon (light), except in Allāh where it is dark.', 'A tall hook.'),
  'م': L('م', 'mīm', 'm', 'm as in moon.', 'A small round head.'),
  'ن': L('ن', 'nūn', 'n', 'n as in noon.', 'One dot above a bowl.'),
  'ه': L('ه', 'hāʾ', 'h', 'A soft h as in hat, from the bottom of the throat.', 'Changes shape most of all: ه هـ ـهـ ـه.'),
  'و': L('و', 'wāw', 'w / ū', 'w as in wet, or long “oo”.', 'Never joins forward.', false),
  'ي': L('ي', 'yāʾ', 'y / ī', 'y as in yes, or long “ee”.', 'Two dots below.'),
};
/* Extra marks taught in Unit 4 (not counted in the 28). */
const EXTRAS = {
  'ة': { ar: 'ة', name: 'tāʾ marbūṭa', tr: 'a / at', sound: 'Ends feminine words. Said “a” at a pause, “at” when the word continues.', tip: 'A hāʾ with two dots. Only ever at the end of a word.' },
  'ء': { ar: 'ء', name: 'hamza', tr: 'ʾ', sound: 'A glottal stop: the catch in the middle of uh-oh.', tip: 'Sits alone or on a seat: أ إ ؤ ئ.' },
};

const NONJOIN = new Set(['ا', 'د', 'ذ', 'ر', 'ز', 'و', 'ة', 'ء']);
/* Positional forms made with the joining stroke (tatweel ـ). */
const forms = ch => NONJOIN.has(ch)
  ? { iso: ch, ini: ch, med: 'ـ' + ch, fin: 'ـ' + ch }
  : { iso: ch, ini: ch + 'ـ', med: 'ـ' + ch + 'ـ', fin: 'ـ' + ch };

/* Short vowel marks and signs (Unit 5). */
const MARKS = [
  { id: 'm-fatha', ar: 'بَ', name: 'fatḥa', tr: 'ba', meaning: 'Short “a”: a small stroke above.' },
  { id: 'm-kasra', ar: 'بِ', name: 'kasra', tr: 'bi', meaning: 'Short “i”: a small stroke below.' },
  { id: 'm-damma', ar: 'بُ', name: 'ḍamma', tr: 'bu', meaning: 'Short “u”: a small wāw above.' },
  { id: 'm-sukun', ar: 'بْ', name: 'sukūn', tr: 'b (no vowel)', meaning: 'No vowel: a small circle above. The letter closes the syllable.' },
  { id: 'm-shadda', ar: 'بّ', name: 'shadda', tr: 'bb', meaning: 'Doubled letter: hold it twice as long.' },
  { id: 'm-tanwin-a', ar: 'بًا', name: 'tanwīn fatḥ', tr: 'ban', meaning: 'Two fatḥas: “-an” at the end of an indefinite word.' },
  { id: 'm-tanwin-i', ar: 'بٍ', name: 'tanwīn kasr', tr: 'bin', meaning: 'Two kasras: “-in”.' },
  { id: 'm-tanwin-u', ar: 'بٌ', name: 'tanwīn ḍamm', tr: 'bun', meaning: 'Two ḍammas: “-un”, like “a/an” in English.' },
];

/* Words and phrases. w(id, arabic with vowels, translit, meaning, extra) */
const w = (id, ar, tr, en, x = {}) => Object.assign({ id, ar, tr, en, tag: 'fusha' }, x);

const VOCAB = {
  u1: [
    w('bab', 'بَاب', 'bāb', 'door'),
    w('bayt', 'بَيْت', 'bayt', 'house'),
    w('bint', 'بِنْت', 'bint', 'girl, daughter'),
    w('tin', 'تِين', 'tīn', 'figs'),
    w('ibn', 'ابْن', 'ibn', 'son'),
    w('nabi', 'نَبِيّ', 'nabiyy', 'prophet', { root: 'ن ب أ' }),
  ],
  u2: [
    w('jamal', 'جَمَل', 'jamal', 'camel'),
    w('walad', 'وَلَد', 'walad', 'boy', { root: 'و ل د' }),
    w('bahr', 'بَحْر', 'baḥr', 'sea'),
    w('khubz', 'خُبْز', 'khubz', 'bread'),
    w('dar', 'دَار', 'dār', 'home'),
    w('laban', 'لَبَن', 'laban', 'milk, yoghurt'),
    w('ward', 'وَرْد', 'ward', 'roses'),
    w('zayt', 'زَيْت', 'zayt', 'oil'),
    w('halib', 'حَلِيب', 'ḥalīb', 'milk'),
    w('jadid', 'جَدِيد', 'jadīd', 'new'),
  ],
  u3: [
    w('shams', 'شَمْس', 'shams', 'sun'),
    w('sabr', 'صَبْر', 'ṣabr', 'patience', { root: 'ص ب ر' }),
    w('talib', 'طَالِب', 'ṭālib', 'student', { root: 'ط ل ب' }),
    w('ayn', 'عَيْن', 'ʿayn', 'eye; spring'),
    w('gharb', 'غَرْب', 'gharb', 'west'),
    w('zill', 'ظِلّ', 'ẓill', 'shade'),
    w('salam', 'سَلَام', 'salām', 'peace', { root: 'س ل م' }),
    w('marid', 'مَرِيض', 'marīḍ', 'ill, sick'),
    w('arabi', 'عَرَبِيّ', 'ʿarabiyy', 'Arab, Arabic'),
    w('sabah', 'صَبَاح', 'ṣabāḥ', 'morning'),
  ],
  u4: [
    w('qalb', 'قَلْب', 'qalb', 'heart'),
    w('kitab', 'كِتَاب', 'kitāb', 'book', { root: 'ك ت ب' }),
    w('fil', 'فِيل', 'fīl', 'elephant'),
    w('madrasa', 'مَدْرَسَة', 'madrasa', 'school', { root: 'د ر س' }),
    w('wajh', 'وَجْه', 'wajh', 'face'),
    w('maa', 'مَاء', 'māʾ', 'water'),
    w('qamar', 'قَمَر', 'qamar', 'moon'),
    w('samaa', 'سَمَاء', 'samāʾ', 'sky'),
    w('qahwa', 'قَهْوَة', 'qahwa', 'coffee'),
    w('fikra', 'فِكْرَة', 'fikra', 'idea'),
  ],
  u5: [
    w('kataba', 'كَتَبَ', 'kataba', 'he wrote', { root: 'ك ت ب' }),
    w('mudarris', 'مُدَرِّس', 'mudarris', 'teacher', { root: 'د ر س' }),
    w('ash-shams', 'الشَّمْس', 'ash-shams', 'the sun', { note: 'ش is a sun letter: the l of al- is not said, and the ش doubles.' }),
    w('al-qamar', 'الْقَمَر', 'al-qamar', 'the moon', { note: 'ق is a moon letter: the l of al- is said.' }),
    w('kitabun', 'كِتَابٌ', 'kitābun', 'a book', { note: 'Tanwīn -un means “a/an”.' }),
    w('al-kitab', 'الْكِتَاب', 'al-kitāb', 'the book'),
    w('an-nur', 'النُّور', 'an-nūr', 'the light', { note: 'ن is a sun letter.' }),
    w('al-bab', 'الْبَاب', 'al-bāb', 'the door'),
    w('shukran', 'شُكْرًا', 'shukran', 'thank you', { note: 'Tanwīn -an, written on an extra alif.' }),
    w('as-salam', 'السَّلَام', 'as-salām', 'the peace', { note: 'س is a sun letter.' }),
  ],
  u6: [
    w('p-salam', 'السَّلَامُ عَلَيْكُم', 'as-salāmu ʿalaykum', 'peace be upon you (hello)', { speak: true, reply: 'p-wasalam', when: 'The greeting between Muslims everywhere, at any time of day.' }),
    w('p-wasalam', 'وَعَلَيْكُمُ السَّلَام', 'wa ʿalaykumu s-salām', 'and upon you be peace (reply)', { speak: true }),
    w('p-marhaba', 'مَرْحَبًا', 'marḥaban', 'hello', { speak: true }),
    w('p-ahlan', 'أَهْلًا وَسَهْلًا', 'ahlan wa sahlan', 'welcome', { speak: true, reply: 'p-ahlanbik', when: 'Greeting a guest. Literally “(you have come to) family and easy ground”.' }),
    w('p-ahlanbik', 'أَهْلًا بِكَ', 'ahlan bika', 'and welcome to you (reply, to a man; biki to a woman)', { speak: true }),
    w('p-sabah', 'صَبَاحُ الْخَيْر', 'ṣabāḥu l-khayr', 'good morning', { speak: true, reply: 'p-sabahnur', when: 'Until about noon. The reply swaps “goodness” for “light”.' }),
    w('p-sabahnur', 'صَبَاحُ النُّور', 'ṣabāḥu n-nūr', 'good morning (reply: “morning of light”)', { speak: true }),
    w('p-masa', 'مَسَاءُ الْخَيْر', 'masāʾu l-khayr', 'good evening', { speak: true, reply: 'p-masanur' }),
    w('p-masanur', 'مَسَاءُ النُّور', 'masāʾu n-nūr', 'good evening (reply: “evening of light”)', { speak: true }),
    w('p-kayf', 'كَيْفَ حَالُك؟', 'kayfa ḥāluk?', 'how are you?', { speak: true, reply: 'p-bikhayr' }),
    w('p-bikhayr', 'بِخَيْر، الْحَمْدُ لِلّٰهِ', 'bi-khayr, al-ḥamdu lillāh', 'fine, praise be to God', { speak: true }),
    w('p-ismuk', 'مَا اسْمُك؟', 'mā smuk?', 'what is your name?', { speak: true }),
    w('p-ismi', 'اسْمِي مُحَمَّد', 'ismī Muḥammad', 'my name is Muhammad (use your own name)', { speak: true, note: 'Put your own name in Me → Settings and this phrase becomes yours.' }),
    w('p-min', 'أَنَا مِنْ كَنَدَا', 'anā min Kanadā', 'I am from Canada', { speak: true }),
    w('p-tasharrafna', 'تَشَرَّفْنَا', 'tasharrafnā', 'pleased to meet you', { speak: true }),
    w('p-shukran', 'شُكْرًا جَزِيلًا', 'shukran jazīlan', 'thank you very much', { speak: true, reply: 'p-afwan' }),
    w('p-afwan', 'عَفْوًا', 'ʿafwan', 'you’re welcome; excuse me', { speak: true }),
    w('p-fadlak', 'مِنْ فَضْلِك', 'min faḍlik', 'please', { speak: true }),
    w('p-naam', 'نَعَم', 'naʿam', 'yes', { speak: true }),
    w('p-la', 'لَا', 'lā', 'no', { speak: true }),
    w('p-asif', 'آسِف', 'āsif', 'sorry (said by a man; a woman says āsifa)', { speak: true }),
    w('p-afham', 'لَا أَفْهَم', 'lā afham', 'I don’t understand', { speak: true }),
    w('p-butt', 'تَكَلَّمْ بِبُطْء', 'takallam bi-buṭʾ', 'speak slowly', { speak: true }),
    w('p-marra', 'مَرَّةً أُخْرَى', 'marratan ukhrā', 'once more, again', { speak: true }),
    w('p-yani', 'مَاذَا يَعْنِي هٰذَا؟', 'mādhā yaʿnī hādhā?', 'what does this mean?', { speak: true }),
    w('p-qalilan', 'أَتَكَلَّمُ الْعَرَبِيَّةَ قَلِيلًا', 'atakallamu l-ʿarabiyyata qalīlan', 'I speak a little Arabic', { speak: true }),
    w('p-inshaallah', 'إِنْ شَاءَ اللّٰهُ', 'in shāʾa llāh', 'if God wills (about the future)', { speak: true }),
    w('p-mashaallah', 'مَا شَاءَ اللّٰهُ', 'mā shāʾa llāh', 'what God has willed (admiring something)', { speak: true }),
    w('p-ayna', 'أَيْنَ الْمَسْجِد؟', 'ayna l-masjid?', 'where is the mosque?', { speak: true }),
    w('p-kam', 'بِكَمْ هٰذَا؟', 'bikam hādhā?', 'how much is this?', { speak: true }),
    w('p-urid', 'أُرِيدُ قَهْوَة', 'urīdu qahwa', 'I would like a coffee', { speak: true }),
    w('p-maasalama', 'مَعَ السَّلَامَة', 'maʿa s-salāma', 'goodbye (“with safety”)', { speak: true }),
    w('p-liqa', 'إِلَى اللِّقَاء', 'ilā l-liqāʾ', 'see you (“until the meeting”)', { speak: true }),
  ],
  u8: [
    w('ana', 'أَنَا', 'anā', 'I'),
    w('anta', 'أَنْتَ', 'anta', 'you (to a man)'),
    w('anti', 'أَنْتِ', 'anti', 'you (to a woman)'),
    w('huwa', 'هُوَ', 'huwa', 'he, it'),
    w('hiya', 'هِيَ', 'hiya', 'she, it'),
    w('nahnu', 'نَحْنُ', 'naḥnu', 'we'),
    w('hum', 'هُمْ', 'hum', 'they'),
    w('hadha', 'هٰذَا', 'hādhā', 'this (masculine)'),
    w('hadhihi', 'هٰذِهِ', 'hādhihi', 'this (feminine)'),
    w('s-ana-talib', 'أَنَا طَالِب', 'anā ṭālib', 'I am a student (man)', { note: 'No word for “am”: Arabic puts the two words side by side.' }),
    w('s-hiya-taliba', 'هِيَ طَالِبَة', 'hiya ṭāliba', 'she is a student', { note: 'ة makes the feminine.' }),
    w('s-bayt-kabir', 'الْبَيْتُ كَبِير', 'al-baytu kabīr', 'the house is big', { note: '“the house” + “big” = a sentence. Put al- on both and it becomes “the big house”.' }),
    w('kitabi', 'كِتَابِي', 'kitābī', 'my book', { note: 'Ending -ī = my.' }),
    w('kitabuka', 'كِتَابُكَ', 'kitābuka', 'your book (man)', { note: 'Ending -ka = your (m).' }),
    w('kitabuhu', 'كِتَابُهُ', 'kitābuhu', 'his book', { note: 'Ending -hu = his.' }),
    w('kitabuha', 'كِتَابُهَا', 'kitābuhā', 'her book', { note: 'Ending -hā = her.' }),
    w('kitabuna', 'كِتَابُنَا', 'kitābunā', 'our book', { note: 'Ending -nā = our.' }),
  ],
  u9: [
    w('katabtu', 'كَتَبْتُ', 'katabtu', 'I wrote', { note: 'Ending -tu = I.' }),
    w('katabta', 'كَتَبْتَ', 'katabta', 'you wrote (man)', { note: 'Ending -ta = you (m).' }),
    w('katabti', 'كَتَبْتِ', 'katabti', 'you wrote (woman)', { note: 'Ending -ti = you (f).' }),
    w('kataba2', 'كَتَبَ', 'kataba', 'he wrote', { note: 'The base form: no ending.' }),
    w('katabat', 'كَتَبَتْ', 'katabat', 'she wrote', { note: 'Ending -at = she.' }),
    w('katabna', 'كَتَبْنَا', 'katabnā', 'we wrote', { note: 'Ending -nā = we.' }),
    w('katabu', 'كَتَبُوا', 'katabū', 'they wrote', { note: 'Ending -ū = they. The final alif is silent.' }),
    w('darastu', 'دَرَسْتُ', 'darastu', 'I studied', { root: 'د ر س', note: 'Same endings, different root.' }),
    w('dhahaba', 'ذَهَبَ', 'dhahaba', 'he went', { root: 'ذ ه ب' }),
    w('dhahabtu', 'ذَهَبْتُ', 'dhahabtu', 'I went', { root: 'ذ ه ب' }),
    w('aktubu', 'أَكْتُبُ', 'aktubu', 'I write (present)', { note: 'Present: prefix a- = I.' }),
    w('yaktubu', 'يَكْتُبُ', 'yaktubu', 'he writes', { note: 'Prefix ya- = he.' }),
    w('taktubu', 'تَكْتُبُ', 'taktubu', 'she writes; you write', { note: 'Prefix ta- = she, or you.' }),
    w('naktubu', 'نَكْتُبُ', 'naktubu', 'we write', { note: 'Prefix na- = we.' }),
  ],
};

/* Units 10–18 and the body unit: the core syllabus shared by Gateway to Arabic 2–3, Mastering Arabic 1 and Al-Kitaab Part One.
   Words and spellings checked against those books; explanations and examples written for this app. */
Object.assign(VOCAB, {
  u10: [
    w('q-ma-hadha', 'مَا هٰذَا؟', 'mā hādhā?', 'what is this? (masculine thing)', { note: 'mā = what, for things.' }),
    w('q-ma-hadhihi', 'مَا هٰذِهِ؟', 'mā hādhihi?', 'what is this? (feminine thing)'),
    w('q-hadha-qalam', 'هٰذَا قَلَمٌ', 'hādhā qalamun', 'this is a pen', { note: 'Again no “is”: “this a-pen”.' }),
    w('q-hadhihi-haqiba', 'هٰذِهِ حَقِيبَةٌ', 'hādhihi ḥaqībatun', 'this is a bag', { note: 'حَقِيبَة ends in ة, so it takes هٰذِهِ.' }),
    w('q-man-hadha', 'مَنْ هٰذَا؟', 'man hādhā?', 'who is this? (a man)', { note: 'man = who, for people.' }),
    w('q-dhalika', 'ذٰلِكَ', 'dhālika', 'that (masculine)'),
    w('q-tilka', 'تِلْكَ', 'tilka', 'that (feminine)'),
    w('q-hal', 'هَلْ هٰذَا بَيْتٌ؟', 'hal hādhā baytun?', 'is this a house?', { note: 'hal at the front turns a statement into a yes/no question.' }),
    w('q-naam-bayt', 'نَعَمْ، هٰذَا بَيْتٌ', 'naʿam, hādhā baytun', 'yes, this is a house'),
    w('q-ayna', 'أَيْنَ', 'ayna', 'where?'),
    w('q-mata', 'مَتَى', 'matā', 'when?'),
    w('q-kayfa', 'كَيْفَ', 'kayfa', 'how?'),
    w('q-limadha', 'لِمَاذَا', 'limādhā', 'why?'),
    w('q-kam', 'كَمْ', 'kam', 'how many? how much?'),
  ],
  u11: [
    w('adj-kabir', 'كَبِيرٌ', 'kabīrun', 'big; old (of a person)'),
    w('adj-saghir', 'صَغِيرٌ', 'ṣaghīrun', 'small; young'),
    w('adj-jadid', 'جَدِيدٌ', 'jadīdun', 'new'),
    w('adj-qadim', 'قَدِيمٌ', 'qadīmun', 'old (of things)'),
    w('adj-jamil', 'جَمِيلٌ', 'jamīlun', 'beautiful'),
    w('adj-tawil', 'طَوِيلٌ', 'ṭawīlun', 'tall, long'),
    w('adj-qasir', 'قَصِيرٌ', 'qaṣīrun', 'short'),
    w('adj-sahl', 'سَهْلٌ', 'sahlun', 'easy'),
    w('adj-sab', 'صَعْبٌ', 'ṣaʿbun', 'difficult'),
    w('adj-harr', 'حَارٌّ', 'ḥārrun', 'hot'),
    w('adj-barid', 'بَارِدٌ', 'bāridun', 'cold'),
    w('adj-bayt-kabir', 'بَيْتٌ كَبِيرٌ', 'baytun kabīrun', 'a big house', { note: 'The adjective comes after the noun.' }),
    w('adj-albayt-alkabir', 'الْبَيْتُ الْكَبِيرُ', 'al-baytu l-kabīru', 'the big house', { note: 'Both take al-: a phrase. Compare الْبَيْتُ كَبِيرٌ, “the house is big”: a sentence.' }),
    w('adj-sayyara', 'سَيَّارَةٌ جَدِيدَةٌ', 'sayyāratun jadīdatun', 'a new car', { note: 'Feminine noun, so the adjective takes ة too.' }),
  ],
  u12: [
    w('pos-fi', 'فِي', 'fī', 'in'),
    w('pos-ala', 'عَلَى', 'ʿalā', 'on'),
    w('pos-taht', 'تَحْتَ', 'taḥta', 'under'),
    w('pos-fawq', 'فَوْقَ', 'fawqa', 'above, over'),
    w('pos-amam', 'أَمَامَ', 'amāma', 'in front of'),
    w('pos-khalf', 'خَلْفَ', 'khalfa', 'behind'),
    w('pos-bayn', 'بَيْنَ', 'bayna', 'between'),
    w('pos-janib', 'بِجَانِبِ', 'bi-jānibi', 'next to'),
    w('pos-huna', 'هُنَا', 'hunā', 'here'),
    w('pos-hunaka', 'هُنَاكَ', 'hunāka', 'there; there is'),
    w('pos-kitab-ala', 'الْكِتَابُ عَلَى الطَّاوِلَةِ', 'al-kitābu ʿalā ṭ-ṭāwilati', 'the book is on the table', { note: 'After a preposition the noun ends in -i (the genitive).' }),
    w('pos-qitta', 'الْقِطَّةُ تَحْتَ الْكُرْسِيِّ', 'al-qiṭṭatu taḥta l-kursiyyi', 'the cat is under the chair'),
    w('pos-hal-hunaka', 'هَلْ هُنَاكَ مَطْعَمٌ هُنَا؟', 'hal hunāka maṭʿamun hunā?', 'is there a restaurant here?'),
    w('pos-ayna-hammam', 'أَيْنَ الْحَمَّامُ؟', 'ayna l-ḥammāmu?', 'where is the bathroom?', { speak: true }),
  ],
  u13: [
    w('fam-ab', 'أَبٌ', 'abun', 'father'),
    w('fam-umm', 'أُمٌّ', 'ummun', 'mother'),
    w('fam-akh', 'أَخٌ', 'akhun', 'brother'),
    w('fam-ukht', 'أُخْتٌ', 'ukhtun', 'sister'),
    w('fam-jadd', 'جَدٌّ', 'jaddun', 'grandfather'),
    w('fam-jadda', 'جَدَّةٌ', 'jaddatun', 'grandmother'),
    w('fam-zawj', 'زَوْجٌ', 'zawjun', 'husband'),
    w('fam-zawja', 'زَوْجَةٌ', 'zawjatun', 'wife'),
    w('fam-aila', 'عَائِلَةٌ', 'ʿāʾilatun', 'family'),
    w('fam-abi', 'أَبِي طَبِيبٌ', 'abī ṭabībun', 'my father is a doctor'),
    w('fam-mudarrisa', 'أُمِّي مُدَرِّسَةٌ', 'ummī mudarrisatun', 'my mother is a teacher'),
    w('fam-min-ayna', 'مِنْ أَيْنَ أَنْتَ؟', 'min ayna anta?', 'where are you from? (to a man)', { speak: true }),
    w('fam-barit', 'أَنَا كَنَدِيٌّ', 'anā kanadiyyun', 'I am Canadian (man)', { note: 'Add -iyy to a place to make a nationality; -iyya for a woman.', speak: true }),
    w('fam-masri', 'مِصْرِيٌّ', 'miṣriyyun', 'Egyptian (man)', { note: 'مِصْر Egypt + -iyy.' }),
    w('fam-physio', 'أَدْرُسُ الطِّبَّ', 'adrusu ṭ-ṭibba', 'I study medicine', { speak: true }),
  ],
  u14: [
    w('n1', 'وَاحِدٌ', 'wāḥidun', 'one · ١'), w('n2', 'اِثْنَانِ', 'ithnāni', 'two · ٢'), w('n3', 'ثَلَاثَةٌ', 'thalāthatun', 'three · ٣'),
    w('n4', 'أَرْبَعَةٌ', 'arbaʿatun', 'four · ٤'), w('n5', 'خَمْسَةٌ', 'khamsatun', 'five · ٥'), w('n6', 'سِتَّةٌ', 'sittatun', 'six · ٦'),
    w('n7', 'سَبْعَةٌ', 'sabʿatun', 'seven · ٧'), w('n8', 'ثَمَانِيَةٌ', 'thamāniyatun', 'eight · ٨'), w('n9', 'تِسْعَةٌ', 'tisʿatun', 'nine · ٩'),
    w('n10', 'عَشَرَةٌ', 'ʿasharatun', 'ten · ١٠'), w('n20', 'عِشْرُونَ', 'ʿishrūna', 'twenty · ٢٠'), w('n100', 'مِئَةٌ', 'miʾatun', 'a hundred · ١٠٠'),
    w('n-3kutub', 'ثَلَاثَةُ كُتُبٍ', 'thalāthatu kutubin', 'three books', { note: '3–10 take the opposite gender to the noun: كِتَاب is masculine, so ثَلَاثَة has ة.' }),
    w('n-umr', 'كَمْ عُمْرُكَ؟', 'kam ʿumruka?', 'how old are you? (to a man)', { speak: true }),
    w('n-saa', 'كَمِ السَّاعَةُ؟', 'kami s-sāʿatu?', 'what time is it?', { speak: true }),
  ],
  u15: [
    w('pl-kitaban', 'كِتَابَانِ', 'kitābāni', 'two books', { note: 'The dual: add -āni.' }),
    w('pl-muallimun', 'مُعَلِّمُونَ', 'muʿallimūna', 'teachers (men)', { note: 'Sound masculine plural: -ūna.' }),
    w('pl-muallimat', 'مُعَلِّمَاتٌ', 'muʿallimātun', 'teachers (women)', { note: 'Sound feminine plural: ة becomes -āt.' }),
    w('pl-kutub', 'كُتُبٌ', 'kutubun', 'books', { note: 'A broken plural: the vowels inside the word change. ك ت ب stays.' }),
    w('pl-buyut', 'بُيُوتٌ', 'buyūtun', 'houses', { note: 'Pattern fuʿūl.' }),
    w('pl-aqlam', 'أَقْلَامٌ', 'aqlāmun', 'pens', { note: 'Pattern afʿāl.' }),
    w('pl-awlad', 'أَوْلَادٌ', 'awlādun', 'boys, children', { note: 'Pattern afʿāl, from وَلَد.' }),
    w('pl-rijal', 'رِجَالٌ', 'rijālun', 'men', { note: 'Pattern fiʿāl, from رَجُل.' }),
    w('col-ahmar', 'أَحْمَرُ', 'aḥmaru', 'red', { note: 'Colours have their own feminine: حَمْرَاءُ.' }),
    w('col-azraq', 'أَزْرَقُ', 'azraqu', 'blue'),
    w('col-akhdar', 'أَخْضَرُ', 'akhḍaru', 'green'),
    w('col-abyad', 'أَبْيَضُ', 'abyaḍu', 'white'),
    w('col-aswad', 'أَسْوَدُ', 'aswadu', 'black'),
    w('col-asfar', 'أَصْفَرُ', 'aṣfaru', 'yellow'),
  ],
  u16: [
    w('id-bab-bayt', 'بَابُ الْبَيْتِ', 'bābu l-bayti', 'the door of the house', { note: 'The iḍāfa: two nouns side by side mean “the X of the Y”. Only the last one takes al-.' }),
    w('id-kitab-talib', 'كِتَابُ الطَّالِبِ', 'kitābu ṭ-ṭālibi', 'the student’s book'),
    w('id-ism-mudarris', 'اسْمُ الْمُدَرِّسِ', 'ismu l-mudarrisi', 'the teacher’s name'),
    w('id-sayyara-abi', 'سَيَّارَةُ أَبِي', 'sayyāratu abī', 'my father’s car', { note: 'ة is said as t inside an iḍāfa: sayyāra-tu.' }),
    w('id-jamia', 'جَامِعَةُ الْقَاهِرَةِ', 'jāmiʿatu l-qāhirati', 'Cairo University'),
    w('id-indi', 'عِنْدِي', 'ʿindī', 'I have', { note: 'Arabic has no verb “to have”: ʿinda (at) + an ending. ʿindī = “at me”.' }),
    w('id-indaka', 'عِنْدَكَ', 'ʿindaka', 'you have (man)'),
    w('id-indahu', 'عِنْدَهُ', 'ʿindahu', 'he has'),
    w('id-indi-akh', 'عِنْدِي أَخٌ وَأُخْتَانِ', 'ʿindī akhun wa-ukhtāni', 'I have a brother and two sisters'),
    w('id-laysa', 'لَيْسَ عِنْدِي سَيَّارَةٌ', 'laysa ʿindī sayyāratun', 'I don’t have a car', { note: 'laysa = is not.' }),
    w('id-mai', 'مَعِي', 'maʿī', 'with me; I have (on me)'),
  ],
  u17: [
    w('pr-adhhabu', 'أَذْهَبُ', 'adhhabu', 'I go'),
    w('pr-yadhhabu', 'يَذْهَبُ', 'yadhhabu', 'he goes'),
    w('pr-tadhhabina', 'تَذْهَبِينَ', 'tadhhabīna', 'you go (to a woman)', { note: 'ta- … -īna = you (f).' }),
    w('pr-yadhhabuna', 'يَذْهَبُونَ', 'yadhhabūna', 'they go', { note: 'ya- … -ūna = they.' }),
    w('pr-la-arif', 'لَا أَعْرِفُ', 'lā aʿrifu', 'I don’t know', { note: 'lā before a present verb = not.', speak: true }),
    w('pr-lam', 'لَمْ أَذْهَبْ', 'lam adhhab', 'I didn’t go', { note: 'lam + present form (final vowel dropped) = past negative.' }),
    w('pr-sa', 'سَأَذْهَبُ', 'sa-adhhabu', 'I will go', { note: 'sa- in front = future.' }),
    w('pr-uktub', 'اُكْتُبْ', 'uktub', 'write! (to a man)'),
    w('pr-iqra', 'اِقْرَأْ', 'iqraʾ', 'read! (to a man)', { note: 'The first word revealed of the Qur’an.' }),
    w('pr-ijlis', 'اِجْلِسْ', 'ijlis', 'sit down! (to a man)'),
    w('pr-isma', 'اِسْمَعْ', 'ismaʿ', 'listen! (to a man)'),
    w('pr-la-taktub', 'لَا تَكْتُبْ', 'lā taktub', 'don’t write!', { note: 'lā + you-form, last vowel dropped = don’t.' }),
  ],
  u18: [
    w('cmp-akbar', 'أَكْبَرُ', 'akbaru', 'bigger, biggest', { note: 'The pattern afʿal makes comparatives: kabīr → akbar.' }),
    w('cmp-asghar', 'أَصْغَرُ', 'aṣgharu', 'smaller'),
    w('cmp-atwal', 'أَطْوَلُ', 'aṭwalu', 'taller, longer'),
    w('cmp-ahsan', 'أَحْسَنُ', 'aḥsanu', 'better, best'),
    w('cmp-ashal', 'أَسْهَلُ', 'ashalu', 'easier'),
    w('cmp-min', 'الْقَاهِرَةُ أَكْبَرُ مِنْ تُورُنْتُو', 'al-qāhiratu akbaru min tūrūntū', 'Cairo is bigger than Toronto', { note: 'min = than.' }),
    w('cmp-sup', 'أَكْبَرُ مَدِينَةٍ', 'akbaru madīnatin', 'the biggest city', { note: 'afʿal + an indefinite noun = the …-est.' }),
    w('cmp-allahu', 'اللّٰهُ أَكْبَرُ', 'allāhu akbaru', 'God is greatest', { note: 'The same pattern you say in every prayer.' }),
    w('ord-1', 'الْأَوَّلُ', 'al-awwalu', 'the first'),
    w('ord-2', 'الثَّانِي', 'ath-thānī', 'the second'),
    w('ord-3', 'الثَّالِثُ', 'ath-thālithu', 'the third'),
    w('ord-day', 'الْيَوْمُ الْأَوَّلُ', 'al-yawmu l-awwalu', 'the first day'),
  ],
  d1: [
    w('bd-ras', 'رَأْسٌ', 'raʾsun', 'head'), w('bd-yad', 'يَدٌ', 'yadun', 'hand', { note: 'Feminine, though it has no ة: most body parts that come in pairs are.' }),
    w('bd-dhira', 'ذِرَاعٌ', 'dhirāʿun', 'arm'), w('bd-rijl', 'رِجْلٌ', 'rijlun', 'leg', { note: 'Feminine. Not رَجُل (man): same letters, different vowels.' }),
    w('bd-qadam', 'قَدَمٌ', 'qadamun', 'foot'), w('bd-zahr', 'ظَهْرٌ', 'ẓahrun', 'back'), w('bd-unuq', 'عُنُقٌ', 'ʿunuqun', 'neck', { note: 'رَقَبَة is also common.' }),
    w('bd-katif', 'كَتِفٌ', 'katifun', 'shoulder'), w('bd-rukba', 'رُكْبَةٌ', 'rukbatun', 'knee'), w('bd-mirfaq', 'مِرْفَقٌ', 'mirfaqun', 'elbow', { note: 'Also said marfiq.' }),
    w('bd-adala', 'عَضَلَةٌ', 'ʿaḍalatun', 'muscle'), w('bd-azm', 'عَظْمٌ', 'ʿaẓmun', 'bone'), w('bd-alam', 'أَلَمٌ', 'alamun', 'pain'),
    w('bd-ayna-alam', 'أَيْنَ الْأَلَمُ؟', 'ayna l-alamu?', 'where is the pain?', { speak: true }),
    w('bd-yulimuni', 'يُؤْلِمُنِي ظَهْرِي', 'yuʾlimunī ẓahrī', 'my back hurts', { note: '“It pains me, my back.”', speak: true }),
    w('bd-ilaj', 'عِلَاجٌ طَبِيعِيٌّ', 'ʿilājun ṭabīʿiyyun', 'physiotherapy (“natural treatment”)'),
    w('bd-tamrin', 'تَمْرِينٌ', 'tamrīnun', 'exercise (a drill)'),
    w('bd-irfa', 'اِرْفَعْ ذِرَاعَكَ', 'irfaʿ dhirāʿaka', 'raise your arm (to a man)', { speak: true }),
  ],
});

/* Roots (Unit 7 and the root explorer). Each family: pattern meaning shown. */
const ROOTS = [
  { id: 'r-ktb', root: 'ك ت ب', tr: 'k-t-b', core: 'writing', words: [
    w('r-ktb-1', 'كَتَبَ', 'kataba', 'he wrote', { pat: 'faʿala: the base verb' }),
    w('r-ktb-2', 'كِتَاب', 'kitāb', 'book', { pat: 'fiʿāl: a thing' }),
    w('r-ktb-3', 'كَاتِب', 'kātib', 'writer', { pat: 'fāʿil: the one who does it' }),
    w('r-ktb-4', 'مَكْتُوب', 'maktūb', 'written; a letter', { pat: 'mafʿūl: the thing done' }),
    w('r-ktb-5', 'مَكْتَب', 'maktab', 'desk, office', { pat: 'mafʿal: the place of it' }),
    w('r-ktb-6', 'مَكْتَبَة', 'maktaba', 'library, bookshop', { pat: 'mafʿala: the place of it' }),
  ] },
  { id: 'r-drs', root: 'د ر س', tr: 'd-r-s', core: 'studying', words: [
    w('r-drs-1', 'دَرَسَ', 'darasa', 'he studied', { pat: 'faʿala' }),
    w('r-drs-2', 'دَرْس', 'dars', 'lesson', { pat: 'faʿl' }),
    w('r-drs-3', 'مَدْرَسَة', 'madrasa', 'school', { pat: 'mafʿala: the place of it' }),
    w('r-drs-4', 'مُدَرِّس', 'mudarris', 'teacher', { pat: 'mufaʿʿil: the one who makes it happen' }),
    w('r-drs-5', 'دَارِس', 'dāris', 'one who studies', { pat: 'fāʿil' }),
  ] },
  { id: 'r-3lm', root: 'ع ل م', tr: 'ʿ-l-m', core: 'knowing', words: [
    w('r-3lm-1', 'عَلِمَ', 'ʿalima', 'he knew', { pat: 'faʿila' }),
    w('r-3lm-2', 'عِلْم', 'ʿilm', 'knowledge, science', { pat: 'fiʿl' }),
    w('r-3lm-3', 'عَالِم', 'ʿālim', 'scholar', { pat: 'fāʿil: the one who does it' }),
    w('r-3lm-4', 'مُعَلِّم', 'muʿallim', 'teacher', { pat: 'mufaʿʿil' }),
    w('r-3lm-5', 'مَعْلُوم', 'maʿlūm', 'known', { pat: 'mafʿūl: the thing done' }),
    w('r-3lm-6', 'عَلِيم', 'ʿalīm', 'all-knowing', { pat: 'faʿīl: having the quality', tag: 'quran' }),
  ] },
  { id: 'r-slm', root: 'س ل م', tr: 's-l-m', core: 'peace, safety, submission', words: [
    w('r-slm-1', 'سَلَام', 'salām', 'peace', { pat: 'faʿāl' }),
    w('r-slm-2', 'إِسْلَام', 'islām', 'submission (to God)', { pat: 'ifʿāl: the act of it' }),
    w('r-slm-3', 'مُسْلِم', 'muslim', 'one who submits', { pat: 'mufʿil: the one who does it' }),
    w('r-slm-4', 'سَلِيم', 'salīm', 'sound, safe', { pat: 'faʿīl' }),
    w('r-slm-5', 'سَلَامَة', 'salāma', 'safety', { pat: 'faʿāla' }),
  ] },
  { id: 'r-qra', root: 'ق ر أ', tr: 'q-r-ʾ', core: 'reading, reciting', words: [
    w('r-qra-1', 'قَرَأَ', 'qaraʾa', 'he read, recited', { pat: 'faʿala' }),
    w('r-qra-2', 'قُرْآن', 'qurʾān', 'the Qur’an (“the recitation”)', { pat: 'fuʿlān', tag: 'quran' }),
    w('r-qra-3', 'قِرَاءَة', 'qirāʾa', 'reading', { pat: 'fiʿāla: the act of it' }),
    w('r-qra-4', 'قَارِئ', 'qāriʾ', 'reader, reciter', { pat: 'fāʿil' }),
  ] },
  { id: 'r-rhm', root: 'ر ح م', tr: 'r-ḥ-m', core: 'mercy', words: [
    w('r-rhm-1', 'رَحْمَة', 'raḥma', 'mercy', { pat: 'faʿla' }),
    w('r-rhm-2', 'رَحْمٰن', 'raḥmān', 'the Most Merciful', { pat: 'faʿlān: overflowing with it', tag: 'quran' }),
    w('r-rhm-3', 'رَحِيم', 'raḥīm', 'the Especially Merciful', { pat: 'faʿīl: constantly having it', tag: 'quran' }),
    w('r-rhm-4', 'أَرْحَم', 'arḥam', 'most merciful (of all)', { pat: 'afʿal: more, most' }),
  ] },
  { id: 'r-hmd', root: 'ح م د', tr: 'ḥ-m-d', core: 'praise', words: [
    w('r-hmd-1', 'حَمْد', 'ḥamd', 'praise', { pat: 'faʿl' }),
    w('r-hmd-2', 'مُحَمَّد', 'Muḥammad', 'the much-praised', { pat: 'mufaʿʿal' }),
    w('r-hmd-3', 'أَحْمَد', 'Aḥmad', 'most praiseworthy', { pat: 'afʿal: more, most' }),
    w('r-hmd-4', 'مَحْمُود', 'Maḥmūd', 'praised', { pat: 'mafʿūl: the thing done' }),
    w('r-hmd-5', 'حَامِد', 'Ḥāmid', 'one who praises', { pat: 'fāʿil' }),
  ] },
  { id: 'r-jls', root: 'ج ل س', tr: 'j-l-s', core: 'sitting', words: [
    w('r-jls-1', 'جَلَسَ', 'jalasa', 'he sat', { pat: 'faʿala' }),
    w('r-jls-2', 'جَالِس', 'jālis', 'sitting', { pat: 'fāʿil' }),
    w('r-jls-3', 'مَجْلِس', 'majlis', 'sitting room, council', { pat: 'mafʿil: the place of it' }),
  ] },
];
const PATTERNS = [
  { p: 'فَاعِل', tr: 'fāʿil', m: 'the one who does it', ex: 'كَاتِب writer, عَالِم scholar' },
  { p: 'مَفْعُول', tr: 'mafʿūl', m: 'the thing it was done to', ex: 'مَكْتُوب written, مَعْلُوم known' },
  { p: 'مَفْعَل / مَفْعَلَة', tr: 'mafʿal(a)', m: 'the place where it happens', ex: 'مَكْتَب desk, مَدْرَسَة school' },
  { p: 'فَعِيل', tr: 'faʿīl', m: 'having the quality', ex: 'رَحِيم merciful, عَلِيم knowing' },
  { p: 'أَفْعَل', tr: 'afʿal', m: 'more, the most', ex: 'أَكْبَر greater, أَرْحَم most merciful' },
];

/* Minimal pairs for ear training. */
const PAIRS = [
  { id: 'pr-s', a: w('pr-s-a', 'سَيْف', 'sayf', 'sword'), b: w('pr-s-b', 'صَيْف', 'ṣayf', 'summer'), what: 'س light s · ص heavy s' },
  { id: 'pr-t', a: w('pr-t-a', 'تِين', 'tīn', 'figs'), b: w('pr-t-b', 'طِين', 'ṭīn', 'mud, clay'), what: 'ت light t · ط heavy t' },
  { id: 'pr-h', a: w('pr-h-a', 'هَرَم', 'haram', 'pyramid'), b: w('pr-h-b', 'حَرَم', 'ḥaram', 'sanctuary'), what: 'ه soft h · ح throat h' },
  { id: 'pr-k', a: w('pr-k-a', 'كَلْب', 'kalb', 'dog'), b: w('pr-k-b', 'قَلْب', 'qalb', 'heart'), what: 'ك k · ق deep q' },
  { id: 'pr-d', a: w('pr-d-a', 'دَلَّ', 'dalla', 'he guided'), b: w('pr-d-b', 'ضَلَّ', 'ḍalla', 'he went astray'), what: 'د light d · ض heavy d' },
  { id: 'pr-kh', a: w('pr-kh-a', 'خَالِي', 'khālī', 'empty'), b: w('pr-kh-b', 'غَالِي', 'ghālī', 'expensive'), what: 'خ scrape · غ gargle' },
  { id: 'pr-hk', a: w('pr-hk-a', 'حَال', 'ḥāl', 'state, condition'), b: w('pr-hk-b', 'خَال', 'khāl', 'maternal uncle'), what: 'ح breath · خ scrape' },
  { id: 'pr-a', a: w('pr-a-a', 'سَأَلَ', 'saʾala', 'he asked'), b: w('pr-a-b', 'سَعَلَ', 'saʿala', 'he coughed'), what: 'ء catch · ع squeeze' },
  { id: 'pr-dh', a: w('pr-dh-a', 'ذَلَّ', 'dhalla', 'he was humbled'), b: w('pr-dh-b', 'ظَلَّ', 'ẓalla', 'he remained'), what: 'ذ light dh · ظ heavy dh' },
];

/* Branch A: prayer and Qur'an. Check all Qur'anic text against a printed muṣḥaf.
   The tashahhud is Ibn Masʿūd's wording (Ṣaḥīḥ al-Bukhārī 831) and the blessings after it are Ṣaḥīḥ al-Bukhārī 3370. Some schools teach slightly different wordings. */
const PRAYER = [
  w('a-takbir', 'اللّٰهُ أَكْبَر', 'Allāhu akbar', 'God is the greatest', { tag: 'quran', when: 'Opening the prayer and moving between positions', speak: true }),
  w('a-basmala', 'بِسْمِ اللّٰهِ الرَّحْمٰنِ الرَّحِيم', 'bismi llāhi r-raḥmāni r-raḥīm', 'In the name of God, the Most Merciful, the Especially Merciful', { tag: 'quran', when: 'Before al-Fātiḥa', speak: true }),
  w('a-ruku', 'سُبْحَانَ رَبِّيَ الْعَظِيم', 'subḥāna rabbiya l-ʿaẓīm', 'Glory be to my Lord, the Magnificent', { tag: 'quran', when: 'Bowing (rukūʿ)', speak: true }),
  w('a-sami', 'سَمِعَ اللّٰهُ لِمَنْ حَمِدَه', 'samiʿa llāhu liman ḥamidah', 'God hears the one who praises Him', { tag: 'quran', when: 'Rising from the bow', speak: true }),
  w('a-rabbana', 'رَبَّنَا وَلَكَ الْحَمْد', 'rabbanā wa laka l-ḥamd', 'Our Lord, and to You belongs the praise', { tag: 'quran', when: 'Standing after the bow', speak: true }),
  w('a-sujud', 'سُبْحَانَ رَبِّيَ الْأَعْلَى', 'subḥāna rabbiya l-aʿlā', 'Glory be to my Lord, the Most High', { tag: 'quran', when: 'Prostrating (sujūd)', speak: true }),
  w('a-ighfir', 'رَبِّ اغْفِرْ لِي', 'rabbi ghfir lī', 'My Lord, forgive me', { tag: 'quran', when: 'Sitting between the two prostrations', speak: true }),
  w('a-tahiyyat', 'التَّحِيَّاتُ لِلّٰهِ وَالصَّلَوَاتُ وَالطَّيِّبَات', 'at-taḥiyyātu lillāhi wa ṣ-ṣalawātu wa ṭ-ṭayyibāt', 'All greetings, prayers and good things are for God', { tag: 'quran', when: 'The tashahhud, while sitting', speak: true }),
  w('a-salam-nabi', 'السَّلَامُ عَلَيْكَ أَيُّهَا النَّبِيُّ وَرَحْمَةُ اللّٰهِ وَبَرَكَاتُه', 'as-salāmu ʿalayka ayyuhā n-nabiyyu wa raḥmatu llāhi wa barakātuh', 'Peace be upon you, O Prophet, and the mercy of God and His blessings', { tag: 'quran', when: 'The tashahhud, while sitting', speak: true }),
  w('a-salam-alayna', 'السَّلَامُ عَلَيْنَا وَعَلَى عِبَادِ اللّٰهِ الصَّالِحِين', 'as-salāmu ʿalaynā wa ʿalā ʿibādi llāhi ṣ-ṣāliḥīn', 'Peace be upon us, and upon the righteous servants of God', { tag: 'quran', when: 'The tashahhud, while sitting', speak: true }),
  w('a-shahada', 'أَشْهَدُ أَنْ لَا إِلٰهَ إِلَّا اللّٰه', 'ashhadu an lā ilāha illā llāh', 'I bear witness that there is no god but God', { tag: 'quran', when: 'The tashahhud, while sitting', speak: true }),
  w('a-shahada-2', 'وَأَشْهَدُ أَنَّ مُحَمَّدًا عَبْدُهُ وَرَسُولُه', 'wa ashhadu anna Muḥammadan ʿabduhu wa rasūluh', 'and I bear witness that Muhammad is His servant and His messenger', { tag: 'quran', when: 'The tashahhud, while sitting', speak: true }),
  w('a-salli', 'اللّٰهُمَّ صَلِّ عَلَى مُحَمَّدٍ وَعَلَى آلِ مُحَمَّد', 'Allāhumma ṣalli ʿalā Muḥammadin wa ʿalā āli Muḥammad', 'O God, send Your mercy on Muhammad and on the family of Muhammad', { tag: 'quran', when: 'After the tashahhud, in the last sitting', speak: true }),
  w('a-kama-sallayta', 'كَمَا صَلَّيْتَ عَلَى إِبْرَاهِيمَ وَعَلَى آلِ إِبْرَاهِيم', 'kamā ṣallayta ʿalā Ibrāhīma wa ʿalā āli Ibrāhīm', 'as You sent Your mercy on Abraham and on the family of Abraham', { tag: 'quran', when: 'After the tashahhud, in the last sitting', speak: true }),
  w('a-innaka-hamid', 'إِنَّكَ حَمِيدٌ مَجِيد', 'innaka ḥamīdun majīd', 'You are indeed worthy of all praise, full of glory', { tag: 'quran', when: 'After the tashahhud, in the last sitting (said twice: after the line on mercy, and again after the line on blessing)', speak: true }),
  w('a-barik', 'اللّٰهُمَّ بَارِكْ عَلَى مُحَمَّدٍ وَعَلَى آلِ مُحَمَّد', 'Allāhumma bārik ʿalā Muḥammadin wa ʿalā āli Muḥammad', 'O God, bless Muhammad and the family of Muhammad', { tag: 'quran', when: 'After the tashahhud, in the last sitting', speak: true }),
  w('a-kama-barakta', 'كَمَا بَارَكْتَ عَلَى إِبْرَاهِيمَ وَعَلَى آلِ إِبْرَاهِيم', 'kamā bārakta ʿalā Ibrāhīma wa ʿalā āli Ibrāhīm', 'as You blessed Abraham and the family of Abraham', { tag: 'quran', when: 'After the tashahhud, in the last sitting', speak: true }),
  w('a-taslim', 'السَّلَامُ عَلَيْكُمْ وَرَحْمَةُ اللّٰه', 'as-salāmu ʿalaykum wa raḥmatu llāh', 'Peace be upon you, and the mercy of God', { tag: 'quran', when: 'Closing the prayer, turning right then left', speak: true }),
];

/* Sūras word by word: [arabic word, translit, meaning, root] per word, grouped by āya. */
const SURAS = {
  fatiha: { name: 'Al-Fātiḥa', en: 'The Opening', ayat: [
    [['بِسْمِ', 'bismi', 'in the name of', 'س م و'], ['ٱللَّهِ', 'llāhi', 'God', ''], ['ٱلرَّحْمَٰنِ', 'r-raḥmāni', 'the Most Merciful', 'ر ح م'], ['ٱلرَّحِيمِ', 'r-raḥīm', 'the Especially Merciful', 'ر ح م']],
    [['ٱلْحَمْدُ', 'al-ḥamdu', 'all praise', 'ح م د'], ['لِلَّهِ', 'lillāhi', 'is for God', ''], ['رَبِّ', 'rabbi', 'Lord of', 'ر ب ب'], ['ٱلْعَٰلَمِينَ', 'l-ʿālamīn', 'the worlds', 'ع ل م']],
    [['ٱلرَّحْمَٰنِ', 'ar-raḥmāni', 'the Most Merciful', 'ر ح م'], ['ٱلرَّحِيمِ', 'r-raḥīm', 'the Especially Merciful', 'ر ح م']],
    [['مَٰلِكِ', 'māliki', 'Master of', 'م ل ك'], ['يَوْمِ', 'yawmi', 'the Day of', 'ي و م'], ['ٱلدِّينِ', 'd-dīn', 'Judgement', 'د ي ن']],
    [['إِيَّاكَ', 'iyyāka', 'You alone', ''], ['نَعْبُدُ', 'naʿbudu', 'we worship', 'ع ب د'], ['وَإِيَّاكَ', 'wa-iyyāka', 'and You alone', ''], ['نَسْتَعِينُ', 'nastaʿīn', 'we ask for help', 'ع و ن']],
    [['ٱهْدِنَا', 'ihdinā', 'guide us', 'ه د ي'], ['ٱلصِّرَٰطَ', 'ṣ-ṣirāṭa', 'the path', 'ص ر ط'], ['ٱلْمُسْتَقِيمَ', 'l-mustaqīm', 'the straight', 'ق و م']],
    [['صِرَٰطَ', 'ṣirāṭa', 'the path of', 'ص ر ط'], ['ٱلَّذِينَ', 'lladhīna', 'those who', ''], ['أَنْعَمْتَ', 'anʿamta', 'You have blessed', 'ن ع م'], ['عَلَيْهِمْ', 'ʿalayhim', 'upon them', ''], ['غَيْرِ', 'ghayri', 'not (those)', 'غ ي ر'], ['ٱلْمَغْضُوبِ', 'l-maghḍūbi', 'who earned anger', 'غ ض ب'], ['عَلَيْهِمْ', 'ʿalayhim', 'upon them', ''], ['وَلَا', 'wa-lā', 'nor', ''], ['ٱلضَّآلِّينَ', 'ḍ-ḍāllīn', 'those who went astray', 'ض ل ل']],
  ] },
  ikhlas: { name: 'Al-Ikhlāṣ', en: 'Sincerity', ayat: [
    [['قُلْ', 'qul', 'say', 'ق و ل'], ['هُوَ', 'huwa', 'He is', ''], ['ٱللَّهُ', 'llāhu', 'God', ''], ['أَحَدٌ', 'aḥad', 'One', 'أ ح د']],
    [['ٱللَّهُ', 'allāhu', 'God', ''], ['ٱلصَّمَدُ', 'ṣ-ṣamad', 'the Eternal Refuge', 'ص م د']],
    [['لَمْ', 'lam', 'not', ''], ['يَلِدْ', 'yalid', 'He begets', 'و ل د'], ['وَلَمْ', 'wa-lam', 'and not', ''], ['يُولَدْ', 'yūlad', 'was He begotten', 'و ل د']],
    [['وَلَمْ', 'wa-lam', 'and not', ''], ['يَكُن', 'yakun', 'is there', 'ك و ن'], ['لَّهُۥ', 'lahu', 'to Him', ''], ['كُفُوًا', 'kufuwan', 'any equal', 'ك ف أ'], ['أَحَدٌۢ', 'aḥad', 'anyone', 'أ ح د']],
  ] },
};

/* Frequent Qur'anic words (A4). Chosen for how often they appear; no coverage claim. */
const QWORDS = [
  w('q-min', 'مِنْ', 'min', 'from, of'), w('q-fi', 'فِي', 'fī', 'in'), w('q-ma', 'مَا', 'mā', 'what; not'),
  w('q-alladhi', 'الَّذِي', 'alladhī', 'who, which (m)'), w('q-inna', 'إِنَّ', 'inna', 'indeed, truly'),
  w('q-ala', 'عَلَى', 'ʿalā', 'on, upon'), w('q-ila', 'إِلَى', 'ilā', 'to, towards'), w('q-qala', 'قَالَ', 'qāla', 'he said', { root: 'ق و ل' }),
  w('q-rabb', 'رَبّ', 'rabb', 'Lord', { root: 'ر ب ب' }), w('q-kana', 'كَانَ', 'kāna', 'he was', { root: 'ك و ن' }),
  w('q-yawm', 'يَوْم', 'yawm', 'day', { root: 'ي و م' }), w('q-ard', 'أَرْض', 'arḍ', 'earth, land'),
  w('q-qawm', 'قَوْم', 'qawm', 'a people', { root: 'ق و م' }), w('q-amanu', 'آمَنُوا', 'āmanū', 'they believed', { root: 'أ م ن' }),
  w('q-illa', 'إِلَّا', 'illā', 'except'), w('q-shay', 'شَيْء', 'shayʾ', 'thing'), w('q-nafs', 'نَفْس', 'nafs', 'soul, self'),
  w('q-haqq', 'حَقّ', 'ḥaqq', 'truth, right', { root: 'ح ق ق' }), w('q-nas', 'النَّاس', 'an-nās', 'mankind, the people'),
  w('q-ayat', 'آيَات', 'āyāt', 'signs, verses'), w('q-janna', 'جَنَّة', 'janna', 'garden, paradise', { root: 'ج ن ن' }),
  w('q-qalb', 'قُلُوب', 'qulūb', 'hearts', { root: 'ق ل ب' }), w('q-ilm', 'عِلْم', 'ʿilm', 'knowledge', { root: 'ع ل م' }),
  w('q-huda', 'هُدًى', 'hudan', 'guidance', { root: 'ه د ي' }),
].map(x => Object.assign(x, { tag: 'quran' }));

/* Spoken dialects. Egyptian is the main spoken branch (B); Levantine the second (C). Item ids never change. */
const E_ = (id, ar, tr, en, x = {}) => w(id, ar, tr, en, Object.assign({ tag: 'egy', speak: true }, x));
const L_ = (id, ar, tr, en, x = {}) => w(id, ar, tr, en, Object.assign({ tag: 'lev', speak: true }, x));
const DIALECT = {
  egy1: [
    E_('e-izzayak', 'إِزَّيَّك؟', 'izzayyak?', 'how are you? (to a man; izzayyik to a woman)'), E_('e-kwayyis', 'كُوَيِّس', 'kwayyis', 'good, fine'),
    E_('e-3amil', 'عَامِل إِيه؟', 'ʿāmil ēh?', 'how are you doing? (to a man; ʿāmla ēh to a woman)'), E_('e-tamam', 'تَمَام', 'tamām', 'fine, perfect, OK'),
    E_('e-esmak', 'اسْمَك إِيه؟', 'ismak ēh?', 'what’s your name? (to a man; ismik to a woman)'), E_('e-3ayiz', 'عَايِز', 'ʿāyiz', 'I want (man; ʿayza woman)'),
    E_('e-bikam', 'بِكَام؟', 'bikām?', 'how much?'), E_('e-fen', 'فِين؟', 'fēn?', 'where?'), E_('e-dilwa2ti', 'دِلْوَقْتِي', 'dilwaʾti', 'now'),
    E_('e-yalla', 'يَلَّا', 'yalla', 'let’s go'), E_('e-awi', 'أَوِي', 'ʾawi', 'very', { note: 'Written with ق in Fuṣḥā (قوي): Egyptians say ق as a glottal catch.' }),
    E_('e-mafish', 'مَفِيش مُشْكِلَة', 'mafīsh mushkila', 'no problem'), E_('e-aywa', 'أَيْوَه', 'aywa', 'yes'), E_('e-la2', 'لَأ', 'laʾ', 'no'),
    E_('e-gamal', 'جَمَل', 'gamal', 'camel', { note: 'Egyptians say ج as a hard g: Fuṣḥā jamal is gamal in Cairo.' }),
  ],
  egy2: [
    E_('e-3ayiz-aruh', 'عَايِز أَرُوح ...', 'ʿāyiz arūḥ ...', 'I want to go to ...'), E_('e-mahatta', 'المَحَطَّة فِين؟', 'il-maḥaṭṭa fēn?', 'where is the station?'),
    E_('e-3ala-tul', 'عَلَى طُول', 'ʿala ṭūl', 'straight ahead'), E_('e-yimin', 'يِمِين', 'yimīn', 'right'), E_('e-shimal', 'شِمَال', 'shimāl', 'left'),
    E_('e-hina', 'هِنَا', 'hina', 'here'), E_('e-hinak', 'هِنَاك', 'hināk', 'there'), E_('e-wa22af', 'وَقَّف هِنَا', 'waʾʾaf hina', 'stop here'),
    E_('e-ba3id', 'بَعِيد؟', 'baʿīd?', 'far?'), E_('e-urayyib', 'قُرَيِّب', 'ʾurayyib', 'near'), E_('e-mumkin', 'مُمْكِن', 'mumkin', 'possible; could I …?'),
    E_('e-ghali', 'غَالِي أَوِي', 'ghāli ʾawi', 'very expensive'), E_('e-ma3lesh', 'مَعْلِش', 'maʿlesh', 'never mind; sorry'),
  ],
  egy3: [
    E_('e-law-samaht', 'لَوْ سَمَحْت', 'law samaḥt', 'please; excuse me (to a man; law samaḥti to a woman)'), E_('e-menu', 'المِنْيُو لَوْ سَمَحْت', 'il-minyu law samaḥt', 'the menu, please'),
    E_('e-ahwa', 'عَايِز قَهْوَة', 'ʿāyiz ʾahwa', 'I’d like a coffee'), E_('e-shay', 'شَاي بِلَبَن', 'shāy bi-laban', 'tea with milk'),
    E_('e-sukkar', 'مِن غِير سُكَّر', 'min ghēr sukkar', 'without sugar'), E_('e-mayya', 'مَيَّة', 'mayya', 'water'),
    E_('e-3esh', 'عِيش', 'ʿēsh', 'bread', { note: 'Fuṣḥā khubz; in Egypt bread is ʿēsh, “life”.' }), E_('e-ful', 'فُول', 'fūl', 'fava beans (the national breakfast)'),
    E_('e-ta3miyya', 'طَعْمِيَّة', 'ṭaʿmiyya', 'falafel, Egyptian-style'), E_('e-kushari', 'كُشَرِي', 'kushari', 'koshari (rice, lentils, pasta)'),
    E_('e-hilw', 'حِلْو أَوِي', 'ḥilw ʾawi', 'really nice, delicious'), E_('e-hisab', 'الحِسَاب لَوْ سَمَحْت', 'il-ḥisāb law samaḥt', 'the bill, please'),
    E_('e-bilhana', 'بِالهَنَا وِالشِّفَا', 'bi-l-hana wi-sh-shifa', 'enjoy your meal'),
  ],
  egy4: [
    E_('e-ana-min', 'أَنَا مِن كَنَدَا', 'ana min kanada', 'I’m from Canada'), E_('e-badris', 'أَنَا بَدْرِس طِبّ', 'ana badris ṭibb', 'I study medicine', { note: 'The b- prefix marks the present: badris = I study.' }),
    E_('e-bat3allim', 'أَنَا بَتْعَلِّم عَرَبِي', 'ana batʿallim ʿarabi', 'I’m learning Arabic'), E_('e-shwayya', 'شُوَيَّة شُوَيَّة', 'shwayya shwayya', 'little by little'),
    E_('e-mish-fahim', 'مِش فَاهِم', 'mish fāhim', 'I don’t understand (man; mish fahma woman)', { note: 'mish makes it negative.' }),
    E_('e-biraha', 'مُمْكِن تِتْكَلِّم بِرَاحَة؟', 'mumkin titkallim bi-rāḥa?', 'could you speak slowly?'), E_('e-ya3ni', 'يَعْنِي إِيه؟', 'yaʿni ēh?', 'what does it mean?'),
    E_('e-bahibb', 'بَحِبّ ...', 'baḥibb ...', 'I like / love ...'), E_('e-naharda', 'النَّهَارْدَه', 'innahārda', 'today'), E_('e-bukra', 'بُكْرَة', 'bukra', 'tomorrow'),
    E_('e-imbarih', 'إِمْبَارِح', 'imbāriḥ', 'yesterday'), E_('e-insha2allah', 'إِن شَاء الله نِتْقَابِل', 'in shāʾ allāh nitʾābil', 'hope we meet again'),
  ],
  lev1: [
    L_('l-ahlen', 'أَهْلِين', 'ahlēn', 'hi'), L_('l-kifak', 'كِيفَك؟', 'kīfak?', 'how are you? (to a man; kīfik to a woman)'),
    L_('l-mnih', 'مْنِيح', 'mnīḥ', 'good, fine'), L_('l-shu', 'شُو اسْمَك؟', 'shū ismak?', 'what’s your name?'),
    L_('l-baddi', 'بِدِّي', 'biddi', 'I want', { note: 'Your Levantine book (Palestine, Jordan) says biddi; in Lebanon and Syria you will also hear baddi.' }), L_('l-addesh', 'قَدِّيش؟', 'ʾaddēsh?', 'how much?', { note: 'ق is often said as a glottal catch in cities, as in Cairo.' }),
    L_('l-wen', 'وِين؟', 'wēn?', 'where?'), L_('l-halla', 'هَلَّق', 'halla', 'now'), L_('l-yalla', 'يَلَّا', 'yalla', 'let’s go, come on'),
    L_('l-ktir', 'كْتِير', 'ktīr', 'very, a lot'), L_('l-mafi', 'مَا فِي مُشْكِلَة', 'mā fī mushkile', 'no problem'), L_('l-tfaddal', 'تْفَضَّل', 'tfaḍḍal', 'go ahead, please (offering)'),
  ],
  lev2: [
    L_('l-shu-baddak', 'شُو بِدَّك؟', 'shū biddak?', 'what do you want?'), L_('l-ma-ba3ref', 'مَا بَعْرِف', 'mā baʿref', 'I don’t know'),
    L_('l-bahki', 'بَحْكِي عَرَبِي شْوَي', 'baḥki ʿarabi shway', 'I speak a little Arabic'), L_('l-mish-fahem', 'مِش فَاهِم', 'mish fāhem', 'I don’t understand'),
    L_('l-3an-jadd', 'عَن جَدّ؟', 'ʿan jadd?', 'really? seriously?'), L_('l-ahwe', 'قَهْوَة', 'ʾahwe', 'coffee'),
    L_('l-hon', 'هُون', 'hōn', 'here'), L_('l-hnik', 'هُونِيك', 'hunīk', 'there'), L_('l-lesh', 'لِيش؟', 'lēsh?', 'why?'),
    L_('l-emta', 'إِمْتَى؟', 'ēmta?', 'when?'), L_('l-khalas', 'خَلَص', 'khalaṣ', 'enough, done'), L_('l-3ala-mahlak', 'عَلَى مَهْلَك', 'ʿala mahlak', 'slow down, take it easy'),
  ],
  egy5: [
    E_('e-masa', 'مَسَا الْخِير', 'masa l-khēr', 'good evening', { reply: 'e-masanur' }), E_('e-masanur', 'مَسَا النُّور', 'masa n-nūr', 'good evening (reply: “evening of light”)'), E_('e-hamdulla', 'الْحَمْدُ لِلّٰه، تَمَام', 'il-ḥamdu lillāh, tamām', 'thank God, all good'),
    E_('e-shwayya-arabi', 'بَتْكَلِّم عَرَبِي شُوَيَّة', 'batkallim ʿarabi shwayya', 'I speak a little Arabic'), E_('e-tani', 'مُمْكِن تِقُول تَانِي؟', 'mumkin tiʾūl tāni?', 'could you say that again?'),
    E_('e-kilma', 'يَعْنِي إِيه الْكِلْمَة دِي؟', 'yaʿni ēh il-kilma di?', 'what does this word mean?'), E_('e-sual', 'عِنْدِي سُؤَال', 'ʿandi suʾāl', 'I have a question'),
    E_('e-saab', 'دَه صَعْب', 'da ṣaʿb', 'this is hard', { note: 'Easy is sahl: da sahl.' }), E_('e-mabsut', 'أَنَا مَبْسُوط', 'ana mabsūṭ', 'I’m happy (man; mabsūṭa woman)', { note: 'Adjectives add -a for a woman.' }),
    E_('e-taban', 'أَنَا تَعْبَان', 'ana taʿbān', 'I’m tired (man; taʿbāna woman)'), E_('e-shaban', 'أَنَا شَبْعَان', 'ana shabʿān', 'I’m full (man; shabʿāna woman)'),
    E_('e-tohfa', 'الْأَكْل تُحْفَة', 'il-akl tuḥfa', 'the food is amazing'), E_('e-harraq', 'دَه حَرَّاق؟', 'da ḥarrāʾ?', 'is this spicy?'),
    E_('e-izaza', 'إِزَازَة مَيَّة', 'izāzit mayya', 'a bottle of water'), E_('e-funduq', 'الْفُنْدُق فِين؟', 'il-funduʾ fēn?', 'where’s the hotel?'),
    E_('e-shughl', 'بِتِشْتَغَل إِيه؟', 'bitishtaghal ēh?', 'what do you do for work? (to a man)'), E_('e-yimkin', 'يِمْكِن', 'yimkin', 'maybe'),
    E_('e-akid', 'أَكِيد', 'akīd', 'definitely, of course'), E_('e-ashan', 'عَشَان', 'ʿashān', 'because; so that'),
    E_('e-bass', 'بَسّ', 'bass', 'but; only; that’s enough'), E_('e-mashallah', 'مَا شَاء الله', 'māshāʾ allāh', 'how wonderful! (praising something)'),
  ],
};
Object.assign(VOCAB, DIALECT);
const DIALECT_NAMES = { egy: 'Egyptian', lev: 'Levantine (Syria, Lebanon, Jordan, Palestine)' };

/* The verb table the video says to copy into a notebook: دَرَسَ (to study), every common person. */
const CONJ = { verb: 'دَرَسَ', tr: 'darasa', en: 'to study', rows: [
  ['أَنَا', 'I', 'دَرَسْتُ', 'darastu', 'أَدْرُسُ', 'adrusu', 'بَدْرِس', 'badris'],
  ['أَنْتَ', 'you (m)', 'دَرَسْتَ', 'darasta', 'تَدْرُسُ', 'tadrusu', 'بِتِدْرِس', 'bitidris'],
  ['أَنْتِ', 'you (f)', 'دَرَسْتِ', 'darasti', 'تَدْرُسِينَ', 'tadrusīna', 'بِتِدْرِسِي', 'bitidrisi'],
  ['هُوَ', 'he', 'دَرَسَ', 'darasa', 'يَدْرُسُ', 'yadrusu', 'بِيِدْرِس', 'biyidris'],
  ['هِيَ', 'she', 'دَرَسَتْ', 'darasat', 'تَدْرُسُ', 'tadrusu', 'بِتِدْرِس', 'bitidris'],
  ['نَحْنُ', 'we', 'دَرَسْنَا', 'darasnā', 'نَدْرُسُ', 'nadrusu', 'بِنِدْرِس', 'binidris'],
  ['أَنْتُمْ', 'you (pl)', 'دَرَسْتُمْ', 'darastum', 'تَدْرُسُونَ', 'tadrusūna', 'بِتِدْرِسُوا', 'bitidrisu'],
  ['هُمْ', 'they', 'دَرَسُوا', 'darasū', 'يَدْرُسُونَ', 'yadrusūna', 'بِيِدْرِسُوا', 'biyidrisu'],
] };

/* Textbooks, matched to the units they support. Names only: buy them or borrow them from a library. */
const BOOKS = [
  { t: 'Madinah Arabic course (Durūs al-Lugha al-ʿArabiyya), Dr V. Abdur Rahim', what: 'Fuṣḥā grammar, one small step per lesson, with Qur’anic examples. Used in Islamic schools worldwide.', units: 'Units 5–18, Branch A', best: true },
  { t: 'Mastering Arabic 1, Jane Wightwick and Mahmoud Gaafar', what: 'A friendly self-study course with audio; strong on the script and first conversations.', units: 'Units 1–12' },
  { t: 'Al-Kitaab fii Taʿallum al-ʿArabiyya (with Alif Baa for the alphabet), Brustad, Al-Batal and Al-Tonsi', what: 'The standard university course; teaches Fuṣḥā with Egyptian side by side.', units: 'Units 1–18, Branch B' },
  { t: 'Kallimni ʿArabi, American University in Cairo Press', what: 'An Egyptian Colloquial course built around real conversations.', units: 'Branch B (Egyptian)', best: true },
  { t: 'Gateway to Arabic, Books 1–3, Dr Imran Hamza Alawiye', what: 'A gentle UK school course: Book 1 the script, Book 2 gender, colours, family and the dual, Book 3 verbs, the genitive, numbers and comparatives.', units: 'Units 1–18', best: true },
  { t: 'Mastering Arabic 1 Activity Book, Wightwick and Gaafar', what: 'Practice to go with Mastering Arabic 1: 20 units from greetings to future plans.', units: 'Units 1–18' },
  { t: 'Mastering Arabic Vocabulary, Nadia R. Sirhan', what: 'Intermediate topic vocabulary arranged by root. Its Health chapter feeds the body and clinic unit.', units: 'Branch D, and after Unit 18' },
  { t: 'Levantine Arabic for Non-Natives, Lutfi Hussein', what: 'A proficiency-based Levantine course in transliteration.', units: 'Branch C (Levantine)' },
  { t: 'Arabic Through the Qur’an, Alan Jones', what: 'Grammar taught entirely from Qur’anic passages.', units: 'Branch A' },
];

/* Immersion, opened by level. Searches rather than channels, so results stay fresh. */
const IMMERSE = [
  { req: 'u4', t: 'Hear the letters in songs', q: 'Arabic alphabet song for kids', why: 'Children’s alphabet songs repeat every letter with clear audio.' },
  { req: 'u6', t: 'Slow everyday Arabic', q: 'Arabic for beginners slow conversation', why: 'Short scripted dialogues using the greetings you know.' },
  { req: 'b1', t: 'Egyptian street interviews', q: 'Easy Egyptian Arabic street interviews subtitles', why: 'Real Cairenes answering simple questions, with subtitles in Arabic and English.' },
  { req: 'b2', t: 'Egyptian kids’ cartoons', q: 'كرتون اطفال مصري', why: 'Children’s shows speak slowly and repeat everyday words.' },
  { req: 'a1', t: 'Follow a recitation word by word', q: 'surah al-fatiha word by word', why: 'Watch the words light up as they are recited, now that you know them.' },
  { req: 'u13', t: 'Children’s stories in Fuṣḥā', q: 'قصص اطفال بالفصحى', why: 'Simple stories with full vowel marks; the vocabulary is close to Units 7–18.' },
  { req: 'b4', t: 'Your feed in Arabic', q: '#arabic', why: 'The video’s tip. Follow a few Egyptian creators and let the algorithm bring you more.' },
];

/* The pathway. kind: 'letters' units teach letters + words; others teach items. */
const UNITS = [
  { id: 'u1', title: 'First letters', goal: 'Read your first Arabic word', letters: ['ا', 'ب', 'ت', 'ث', 'ن', 'ي'], words: 'u1',
    intro: 'Six letters are enough to read real words. Arabic runs right to left, and most letters join to the next one. By the end of this unit you will read بَاب (door) on your own.' },
  { id: 'u2', title: 'Letter families and joining', goal: 'Read 10 new words', letters: ['ج', 'ح', 'خ', 'د', 'ذ', 'ر', 'ز', 'و', 'ل', 'م'], words: 'u2', req: 'u1',
    intro: 'Letters come in families that share a shape and differ by dots: ج ح خ, د ذ, ر ز. Six letters never join to the letter after them: ا د ذ ر ز و.' },
  { id: 'u3', title: 'The heavy letters and the throat', goal: 'Hear and say the sounds English doesn’t have', letters: ['س', 'ش', 'ص', 'ض', 'ط', 'ظ', 'ع', 'غ'], words: 'u3', pairs: ['pr-d', 'pr-dh', 'pr-t'], req: 'u2',
    intro: 'Four “heavy” letters (ص ض ط ظ) are said with the back of the tongue raised, which darkens the vowels around them. ع and غ come from the throat. Train your ear on pairs before your mouth.' },
  { id: 'u4', title: 'The last letters', goal: 'Read all 28 letters', letters: ['ف', 'ق', 'ك', 'ه'], extras: ['ة', 'ء'], words: 'u4', pairs: ['pr-s', 'pr-a', 'pr-h', 'pr-k', 'pr-kh', 'pr-hk'], req: 'u3',
    intro: 'Four letters left, plus tāʾ marbūṭa (ة), the feminine ending, and hamza (ء), the catch in “uh-oh”. Pass this checkpoint and you can sound out any vowelled Arabic.' },
  { id: 'u5', title: 'Vowel marks, shadda and “the”', goal: 'Read fully vowelled words', marks: true, words: 'u5', req: 'u4', noTranslitAfter: false,
    intro: 'Short vowels are small marks above and below the letters. Most printed Arabic leaves them out, but the Qur’an and beginner texts keep them. “The” is ال (al-); before half the letters (the sun letters) the l disappears into the next sound.' },
  { id: 'u6', title: 'First conversations', goal: 'Greet, introduce yourself and get help', words: 'u6', req: 'u5', speakFocus: true,
    intro: 'Thirty phrases cover greetings, introductions and getting help. These work everywhere in the Arab world. Say every one out loud: this unit scores speaking.' },
  { id: 'u7', title: 'Roots: one root, many words', goal: 'Guess a word from its root and pattern', roots: ['r-ktb', 'r-drs', 'r-3lm', 'r-slm', 'r-rhm', 'r-hmd'], req: 'u6',
    intro: 'Most Arabic words are built from a 3-letter root and a pattern. ك ت ب is about writing: kataba (he wrote), kitāb (book), kātib (writer), maktab (desk). Learn the patterns and every new root gives you a family of words.' },
  { id: 'u8', title: 'Sentences: gender and pronouns', goal: 'Make simple sentences about people and things', words: 'u8', req: 'u7',
    intro: 'Arabic has no word for “is”: أَنَا طَالِب is “I student” = I am a student. Every noun is masculine or feminine, and ة usually marks the feminine. Endings like -ī (my) and -hu (his) stick to the noun.' },
  { id: 'u10', title: 'This, that and questions', goal: 'Ask what, who, where and yes/no questions', words: 'u10', req: 'u8',
    intro: 'Every course starts conversation here. هٰذَا / هٰذِهِ (this), ذٰلِكَ / تِلْكَ (that), and the question words: mā (what), man (who), ayna (where), and hal at the front for yes/no.' },
  { id: 'u11', title: 'Describing things', goal: 'Say what things are like, and make adjectives agree', words: 'u11', req: 'u10',
    intro: 'Adjectives come after the noun and copy it: feminine noun, feminine adjective; al- on the noun, al- on the adjective. Leave al- off the adjective and you have a sentence instead: “the house is big”.' },
  { id: 'u12', title: 'Where is it?', goal: 'Say where things are and ask if there is one', words: 'u12', req: 'u11', speakFocus: true,
    intro: 'Eight position words and هُنَاكَ (there is). After any of them the next noun ends in -i: عَلَى الطَّاوِلَةِ, on the table.' },
  { id: 'u13', title: 'Family, jobs and where you’re from', goal: 'Talk about your family and yourself', words: 'u13', req: 'u12', speakFocus: true,
    intro: 'Family words, jobs, and the -iyy ending that turns a country into a nationality: مِصْر → مِصْرِيّ.' },
  { id: 'u9', title: 'Verbs: the past-tense pattern', goal: 'Say what you and others did', words: 'u9', req: 'u13',
    intro: 'Past-tense verbs change their ending for the person: katab-tu (I wrote), katab-a (he wrote), katab-at (she wrote). Learn the endings once and they work on every regular verb.' },
  { id: 'u14', title: 'Numbers', goal: 'Count, give your age and ask the time', words: 'u14', req: 'u9',
    intro: 'Arabic numerals (١ ٢ ٣) are the ones Arabic speakers write, and numbers 3–10 take the opposite gender to the thing counted.' },
  { id: 'u15', title: 'Plurals, the dual and colours', goal: 'Make plurals and describe colours', words: 'u15', req: 'u14',
    intro: 'Arabic has three numbers: one, two (the dual, -āni) and many. Some plurals add an ending; most change the vowels inside the word, on a handful of patterns.' },
  { id: 'u16', title: 'Possession: “of” and “have”', goal: 'Say whose something is, and what you have', words: 'u16', req: 'u15',
    intro: 'Two structures do the work of “of” and “have”: the iḍāfa (بَابُ الْبَيْتِ, the door of the house) and عِنْدَ + an ending (عِنْدِي, I have).' },
  { id: 'u17', title: 'Present tense, “not” and commands', goal: 'Talk about now, the future, and tell someone what to do', words: 'u17', req: 'u16',
    intro: 'The present tense uses prefixes (a-, ta-, ya-, na-). lā makes it negative, lam makes the past negative, sa- makes the future, and dropping the prefix gives a command.' },
  { id: 'u18', title: 'Comparing and ordering', goal: 'Say bigger, best, first and second', words: 'u18', req: 'u17',
    intro: 'One pattern, afʿal, gives both “bigger” and “biggest”: you already say it in every prayer, اللّٰهُ أَكْبَرُ.' },
  { id: 'a1', n: 'A1', branch: 'A', title: 'The words of the prayer', goal: 'Understand what you say in ṣalāh', items: 'prayer', req: 'u5',
    intro: 'Eighteen phrases take you from the opening takbīr to the closing salām, including the tashahhud and the blessings on the Prophet ﷺ. Al-Fātiḥa has its own unit next. The wording varies a little between schools, so follow your teacher where it differs.' },
  { id: 'a2', n: 'A2', branch: 'A', title: 'Al-Fātiḥa, word by word', goal: 'Understand every word of al-Fātiḥa', sura: 'fatiha', req: 'a1',
    intro: 'Al-Fātiḥa is recited in every unit of every prayer. Its 29 words use roots you have already met: r-ḥ-m (mercy), ḥ-m-d (praise), ʿ-l-m.' },
  { id: 'a3', n: 'A3', branch: 'A', title: 'Short sūras: al-Ikhlāṣ', goal: 'Understand al-Ikhlāṣ', sura: 'ikhlas', req: 'a2',
    intro: 'Four short verses about the oneness of God. Notice lam (not) before a verb, and how one root, w-l-d, gives both “beget” and “begotten”.' },
  { id: 'a4', n: 'A4', branch: 'A', title: 'The most frequent Qur’an words', goal: 'Recognise the words you will meet on every page', items: 'qwords', req: 'a3',
    intro: 'A small set of words (particles like min, fī, inna and common nouns like rabb and yawm) makes up a large share of the text. Learn them and familiar words start jumping out of every page.' },
  { id: 'b1', n: 'B1', branch: 'B', title: 'Egyptian: first words', goal: 'Greet people the way Cairo does', words: 'egy1', req: 'u6', speakFocus: true,
    intro: 'Egyptian is the most widely understood dialect, thanks to Egyptian films and TV. Three sound changes matter most: ج is a hard g (gamal, not jamal), ق is a catch in the throat (ʾahwa, not qahwa), and ث ذ often become t/s and d/z.' },
  { id: 'b2', n: 'B2', branch: 'B', title: 'Egyptian: getting around', goal: 'Ask the way and take a taxi', words: 'egy2', req: 'b1', speakFocus: true,
    intro: 'Directions, distances and prices: enough to get from the airport to your hotel and argue about the fare.' },
  { id: 'b3', n: 'B3', branch: 'B', title: 'Egyptian: food and the café', goal: 'Order breakfast and pay the bill', words: 'egy3', req: 'b2', speakFocus: true,
    intro: 'In Egypt bread is ʿēsh (life), breakfast is fūl and ṭaʿmiyya, and you ask for things with law samaḥt.' },
  { id: 'b4', n: 'B4', branch: 'B', title: 'Egyptian: about you', goal: 'Talk about yourself, your studies and your week', words: 'egy4', req: 'b3', speakFocus: true,
    intro: 'Egyptian present tense adds b- to the verb (badris, I study), and mish makes anything negative (mish fāhim, I don’t understand). That covers most of what you need to talk about yourself.' },
  { id: 'b5', n: 'B5', branch: 'B', title: 'Egyptian: getting by', goal: 'Keep a conversation going when you get stuck', words: 'egy5', req: 'b4', speakFocus: true,
    intro: 'The phrases that rescue a conversation (say that again, what does this word mean, I have a question) and the words for how you feel. Feelings take -a when a woman is speaking: mabsūṭ, mabsūṭa.' },
  { id: 'c1', n: 'C1', branch: 'C', title: 'Levantine: first words', goal: 'Greet people in Damascus, Beirut or Amman', words: 'lev1', req: 'b1',
    intro: 'Once Egyptian basics are in, Levantine is a short step: many words are shared, and the same Fuṣḥā roots sit under both. Notice biddi (I want) against Egyptian ʿāyiz.' },
  { id: 'c2', n: 'C2', branch: 'C', title: 'Levantine: everyday talk', goal: 'Handle the questions people actually ask', words: 'lev2', req: 'c1',
    intro: 'Question words and fillers you will hear constantly: shū, lēsh, ēmta, khalaṣ.' },
  { id: 'd1', n: 'D1', branch: 'D', title: 'The body and the clinic', goal: 'Name the body and talk about pain and treatment', words: 'd1', req: 'u13', speakFocus: true,
    intro: 'Body parts from Gateway to Arabic and clinical words from Mastering Arabic Vocabulary: the joints, the muscles, where it hurts, and what to do about it.' },
];

/* Trunk units are numbered in the order they appear. */
UNITS.filter(u => !u.branch).forEach((u, i) => { u.n = String(i + 1); });

/* Placement levels, easiest first. Five questions per level from these units; four right passes it. */
const PLACEMENT = [
  { id: 'p1', label: 'The first letters', cefr: 'pre-A1', units: ['u1', 'u2'] },
  { id: 'p2', label: 'The whole alphabet', cefr: 'pre-A1', units: ['u3', 'u4'] },
  { id: 'p3', label: 'Reading vowelled words', cefr: 'pre-A1', units: ['u5'] },
  { id: 'p4', label: 'Greetings and survival phrases', cefr: 'A1', units: ['u6'] },
  { id: 'p5', label: 'Roots and simple sentences', cefr: 'A1', units: ['u7', 'u8'] },
  { id: 'p6', label: 'Questions, descriptions and places', cefr: 'A1', units: ['u10', 'u11', 'u12'] },
  { id: 'p7', label: 'People and the past tense', cefr: 'A1+', units: ['u13', 'u9'] },
  { id: 'p8', label: 'Numbers, plurals and possession', cefr: 'A2', units: ['u14', 'u15', 'u16'] },
  { id: 'p9', label: 'Verbs in every tense, comparing', cefr: 'A2', units: ['u17', 'u18'] },
];

/* ===== From Qalam (Gemini's prototype), checked against the textbooks and respelled to match this course ===== */

/* One example word per letter, and what the dialects do to the letters they change. */
const LETTER_EX = {
  'ا': ['أَسَد', 'asad', 'lion'], 'ب': ['بَيْت', 'bayt', 'house'], 'ت': ['تُفَّاح', 'tuffāḥ', 'apples'], 'ث': ['ثَلْج', 'thalj', 'snow, ice'],
  'ج': ['جَمَل', 'jamal', 'camel'], 'ح': ['حَلِيب', 'ḥalīb', 'milk'], 'خ': ['خُبْز', 'khubz', 'bread'], 'د': ['دَرْس', 'dars', 'lesson'],
  'ذ': ['ذَهَب', 'dhahab', 'gold'], 'ر': ['رَجُل', 'rajul', 'man'], 'ز': ['زَيْت', 'zayt', 'oil'], 'س': ['سَمَك', 'samak', 'fish'],
  'ش': ['شَمْس', 'shams', 'sun'], 'ص': ['صَبَاح', 'ṣabāḥ', 'morning'], 'ض': ['ضَوْء', 'ḍawʾ', 'light'], 'ط': ['طَالِب', 'ṭālib', 'student'],
  'ظ': ['ظَرْف', 'ẓarf', 'envelope'], 'ع': ['عَرَبِيّ', 'ʿarabiyy', 'Arab, Arabic'], 'غ': ['غُرْفَة', 'ghurfa', 'room'], 'ف': ['فِنْجَان', 'finjān', 'cup'],
  'ق': ['قَلَم', 'qalam', 'pen'], 'ك': ['كِتَاب', 'kitāb', 'book'], 'ل': ['لُغَة', 'lugha', 'language'], 'م': ['مَاء', 'māʾ', 'water'],
  'ن': ['نُور', 'nūr', 'light'], 'ه': ['هَوَاء', 'hawāʾ', 'air'], 'و': ['وَرْد', 'ward', 'roses'], 'ي': ['يَوْم', 'yawm', 'day'],
};
const LETTER_DIA = {
  'ج': 'Egyptian says a hard g: gamal, not jamal. Levantine often softens it to the “s” in “pleasure”.',
  'ق': 'In Cairo and most Levantine cities it becomes a catch in the throat: ʾalb for qalb (heart). Fuṣḥā and the Qur’an keep the deep q.',
  'ث': 'The dialects usually say t or s: Egyptian talāta for thalātha (three).',
  'ذ': 'The dialects usually say d or z: Egyptian dahab for dhahab (gold).',
  'ظ': 'The dialects usually say a heavy z: Egyptian ẓarf sounds like “zarf”.',
};

/* Six more roots for the Library. Units don't quiz them. */
const R_ = (rid, i, ar, tr, en, pat) => w(rid + '-' + i, ar, tr, en, pat ? { pat } : {});
ROOTS.push(
  { id: 'r-shrb', root: 'ش ر ب', tr: 'sh-r-b', core: 'drinking', words: [R_('r-shrb', 1, 'شَرِبَ', 'shariba', 'he drank', 'faʿila: the base verb'), R_('r-shrb', 2, 'يَشْرَبُ', 'yashrabu', 'he drinks', 'yafʿalu: the present'), R_('r-shrb', 3, 'شَرَاب', 'sharāb', 'a drink; syrup'), R_('r-shrb', 4, 'مَشْرُوب', 'mashrūb', 'a drink', 'mafʿūl: the thing done'), R_('r-shrb', 5, 'مَشْرُوبَات', 'mashrūbāt', 'drinks (the menu heading)', '-āt: plural')] },
  { id: 'r-dhhb', root: 'ذ ه ب', tr: 'dh-h-b', core: 'going', words: [R_('r-dhhb', 1, 'ذَهَبَ', 'dhahaba', 'he went', 'faʿala: the base verb'), R_('r-dhhb', 2, 'يَذْهَبُ', 'yadhhabu', 'he goes', 'yafʿalu: the present'), R_('r-dhhb', 3, 'ذَهَاب', 'dhahāb', 'going, departure', 'faʿāl: the action'), R_('r-dhhb', 4, 'ذَاهِب', 'dhāhib', 'going, on the way', 'fāʿil: the one who does it'), R_('r-dhhb', 5, 'مَذْهَب', 'madhhab', 'school of thought (the way one goes)', 'mafʿal: the place or way')] },
  { id: 'r-skn', root: 'س ك ن', tr: 's-k-n', core: 'living somewhere; being still', words: [R_('r-skn', 1, 'سَكَنَ', 'sakana', 'he lived (in a place)', 'faʿala: the base verb'), R_('r-skn', 2, 'سَكَن', 'sakan', 'housing'), R_('r-skn', 3, 'سَاكِن', 'sākin', 'resident; still', 'fāʿil: the one who does it'), R_('r-skn', 4, 'سُكَّان', 'sukkān', 'residents, population', 'fuʿʿāl: a plural'), R_('r-skn', 5, 'مَسْكَن', 'maskan', 'dwelling, home', 'mafʿal: the place'), R_('r-skn', 6, 'سُكُون', 'sukūn', 'stillness: the name of the ْ mark')] },
  { id: 'r-fhm', root: 'ف ه م', tr: 'f-h-m', core: 'understanding', words: [R_('r-fhm', 1, 'فَهِمَ', 'fahima', 'he understood', 'faʿila: the base verb'), R_('r-fhm', 2, 'يَفْهَمُ', 'yafhamu', 'he understands', 'yafʿalu: the present'), R_('r-fhm', 3, 'فَهْم', 'fahm', 'understanding'), R_('r-fhm', 4, 'فَاهِم', 'fāhim', 'understanding (someone who gets it)', 'fāʿil: the one who does it'), R_('r-fhm', 5, 'مَفْهُوم', 'mafhūm', 'understood; a concept', 'mafʿūl: the thing done')] },
  { id: 'r-khrj', root: 'خ ر ج', tr: 'kh-r-j', core: 'going out', words: [R_('r-khrj', 1, 'خَرَجَ', 'kharaja', 'he went out', 'faʿala: the base verb'), R_('r-khrj', 2, 'يَخْرُجُ', 'yakhruju', 'he goes out', 'yafʿulu: the present'), R_('r-khrj', 3, 'خُرُوج', 'khurūj', 'going out, exit'), R_('r-khrj', 4, 'خَارِج', 'khārij', 'outside', 'fāʿil: the one who does it'), R_('r-khrj', 5, 'مَخْرَج', 'makhraj', 'exit; the point where a sound is made', 'mafʿal: the place')] },
  { id: 'r-aml', root: 'ع م ل', tr: 'ʿ-m-l', core: 'working, doing', words: [R_('r-aml', 1, 'عَمِلَ', 'ʿamila', 'he worked, did', 'faʿila: the base verb'), R_('r-aml', 2, 'عَمَل', 'ʿamal', 'work, job'), R_('r-aml', 3, 'أَعْمَال', 'aʿmāl', 'works; business', 'afʿāl: a plural'), R_('r-aml', 4, 'عَامِل', 'ʿāmil', 'worker', 'fāʿil: the one who does it'), R_('r-aml', 5, 'مَعْمَل', 'maʿmal', 'workshop, laboratory', 'mafʿal: the place')] },
);

/* Root + pattern builder. Only regular (sound) roots: weak letters and hamza change the shapes.
   pv/iv: the verb's past and present middle vowel. Each pattern says what the real word means, or null when Arabic doesn't use it. */
const BUILD_ROOTS = [
  { id: 'ktb', l: ['ك', 'ت', 'ب'], t: ['k', 't', 'b'], core: 'writing', pv: 'a', iv: 'u', real: { past: 'he wrote', pres: 'he writes', fail: 'writer', mafool: 'written; a letter', mafal: 'office, desk' } },
  { id: 'drs', l: ['د', 'ر', 'س'], t: ['d', 'r', 's'], core: 'studying', pv: 'a', iv: 'u', real: { past: 'he studied', pres: 'he studies', fail: 'someone who studies', mafool: 'studied, well thought out', mafal: null }, mafalA: 'school' },
  { id: 'elm', l: ['ع', 'ل', 'م'], t: ['ʿ', 'l', 'm'], core: 'knowing', pv: 'i', iv: 'a', real: { past: 'he knew', pres: 'he knows', fail: 'scholar, scientist', mafool: 'known; information', mafal: 'landmark' } },
  { id: 'jls', l: ['ج', 'ل', 'س'], t: ['j', 'l', 's'], core: 'sitting', pv: 'a', iv: 'i', real: { past: 'he sat', pres: 'he sits', fail: 'sitting', mafool: null, mafal: 'council; sitting room' } },
  { id: 'shrb', l: ['ش', 'ر', 'ب'], t: ['sh', 'r', 'b'], core: 'drinking', pv: 'i', iv: 'a', real: { past: 'he drank', pres: 'he drinks', fail: 'drinker (also: moustache)', mafool: 'a drink', mafal: 'drinking place, fountain' } },
  { id: 'dhhb', l: ['ذ', 'ه', 'ب'], t: ['dh', 'h', 'b'], core: 'going', pv: 'a', iv: 'a', real: { past: 'he went', pres: 'he goes', fail: 'going, on the way', mafool: null, mafal: 'school of thought' } },
  { id: 'skn', l: ['س', 'ك', 'ن'], t: ['s', 'k', 'n'], core: 'living somewhere', pv: 'a', iv: 'u', real: { past: 'he lived (in a place)', pres: 'he lives', fail: 'resident; still', mafool: 'inhabited', mafal: 'dwelling, home' } },
  { id: 'fhm', l: ['ف', 'ه', 'م'], t: ['f', 'h', 'm'], core: 'understanding', pv: 'i', iv: 'a', real: { past: 'he understood', pres: 'he understands', fail: 'someone who gets it', mafool: 'understood; a concept', mafal: null } },
  { id: 'khrj', l: ['خ', 'ر', 'ج'], t: ['kh', 'r', 'j'], core: 'going out', pv: 'a', iv: 'u', real: { past: 'he went out', pres: 'he goes out', fail: 'outside', mafool: null, mafal: 'exit' } },
  { id: 'aml', l: ['ع', 'م', 'ل'], t: ['ʿ', 'm', 'l'], core: 'working', pv: 'i', iv: 'a', real: { past: 'he worked', pres: 'he works', fail: 'worker', mafool: 'in use; made', mafal: 'workshop, laboratory' } },
  { id: 'hmd', l: ['ح', 'م', 'د'], t: ['ḥ', 'm', 'd'], core: 'praising', pv: 'i', iv: 'a', real: { past: 'he praised', pres: 'he praises', fail: 'one who praises', mafool: 'praised (the name Maḥmūd)', mafal: null } },
  { id: 'rhm', l: ['ر', 'ح', 'م'], t: ['r', 'ḥ', 'm'], core: 'mercy', pv: 'i', iv: 'a', real: { past: 'he had mercy', pres: 'he has mercy', fail: 'merciful', mafool: 'the late (someone who has died)', mafal: null } },
];
const V_ = { a: 'َ', i: 'ِ', u: 'ُ' };
const BUILD_PATTERNS = [
  { id: 'past', p: 'فَعَلَ', name: 'Past verb', says: 'he did it', make: (r, l, t) => [l[0] + V_.a + l[1] + V_[r.pv] + l[2] + V_.a, t[0] + 'a' + t[1] + r.pv + t[2] + 'a'] },
  { id: 'pres', p: 'يَفْعَلُ', name: 'Present verb', says: 'he does it', make: (r, l, t) => ['ي' + V_.a + l[0] + 'ْ' + l[1] + V_[r.iv] + l[2] + V_.u, 'ya' + t[0] + t[1] + r.iv + t[2] + 'u'] },
  { id: 'fail', p: 'فَاعِل', name: 'The doer', says: 'the one who does it', make: (r, l, t) => [l[0] + V_.a + 'ا' + l[1] + V_.i + l[2], t[0] + 'ā' + t[1] + 'i' + t[2]] },
  { id: 'mafool', p: 'مَفْعُول', name: 'The thing done', says: 'what it was done to', make: (r, l, t) => ['م' + V_.a + l[0] + 'ْ' + l[1] + V_.u + 'و' + l[2], 'ma' + t[0] + t[1] + 'ū' + t[2]] },
  { id: 'mafal', p: 'مَفْعَل', name: 'The place', says: 'where it happens', make: (r, l, t) => r.mafalA ? ['م' + V_.a + l[0] + 'ْ' + l[1] + V_.a + l[2] + V_.a + 'ة', 'ma' + t[0] + t[1] + 'a' + t[2] + 'a'] : ['م' + V_.a + l[0] + '\u0652' + l[1] + (r.iv === 'i' ? V_.i : V_.a) + l[2], 'ma' + t[0] + t[1] + (r.iv === 'i' ? 'i' : 'a') + t[2]] },
];

/* More verbs for the verb table. Fuṣḥā forms are built from the root (all regular verbs); Egyptian forms are written out. */
const PRON = [['أَنَا', 'I'], ['أَنْتَ', 'you (m)'], ['أَنْتِ', 'you (f)'], ['هُوَ', 'he'], ['هِيَ', 'she'], ['نَحْنُ', 'we'], ['أَنْتُمْ', 'you (pl)'], ['هُمْ', 'they']];
const mkVerb = (l, t, pv, iv, en, egy, note) => {
  const P = V_[pv], I = V_[iv], st = l[0] + V_.a + l[1] + P + l[2], sT = t[0] + 'a' + t[1] + pv + t[2];
  const past = [[st + 'ْتُ', sT + 'tu'], [st + 'ْتَ', sT + 'ta'], [st + 'ْتِ', sT + 'ti'], [st + V_.a, sT + 'a'], [st + V_.a + 'تْ', sT + 'at'], [st + 'ْنَا', sT + 'nā'], [st + 'ْتُمْ', sT + 'tum'], [st + V_.u + 'وا', sT + 'ū']];
  const ps = l[0] + 'ْ' + l[1] + I + l[2], pT = t[0] + t[1] + iv + t[2];
  const pre = [['أَ', 'a'], ['تَ', 'ta'], ['تَ', 'ta'], ['يَ', 'ya'], ['تَ', 'ta'], ['نَ', 'na'], ['تَ', 'ta'], ['يَ', 'ya']];
  const end = [[V_.u, 'u'], [V_.u, 'u'], [V_.i + 'ينَ', 'īna'], [V_.u, 'u'], [V_.u, 'u'], [V_.u, 'u'], [V_.u + 'ونَ', 'ūna'], [V_.u + 'ونَ', 'ūna']];
  const rows = PRON.map((p, i) => [p[0], p[1], past[i][0], past[i][1], pre[i][0] + ps + end[i][0], pre[i][1] + pT + end[i][1], egy[i][0], egy[i][1]]);
  return { verb: past[3][0], tr: past[3][1], en, rows, note };
};
const eg = s => s.split(' | ').map(x => x.split(' ~ '));
const CONJS = [CONJ,
  mkVerb(['ك', 'ت', 'ب'], ['k', 't', 'b'], 'a', 'u', 'to write', eg('بَكْتِب ~ baktib | بِتِكْتِب ~ bitiktib | بِتِكْتِبِي ~ bitiktibi | بِيِكْتِب ~ biyiktib | بِتِكْتِب ~ bitiktib | بِنِكْتِب ~ biniktib | بِتِكْتِبُوا ~ bitiktibu | بِيِكْتِبُوا ~ biyiktibu')),
  mkVerb(['ش', 'ر', 'ب'], ['sh', 'r', 'b'], 'i', 'a', 'to drink', eg('بَشْرَب ~ bashrab | بِتِشْرَب ~ bitishrab | بِتِشْرَبِي ~ bitishrabi | بِيِشْرَب ~ biyishrab | بِتِشْرَب ~ bitishrab | بِنِشْرَب ~ binishrab | بِتِشْرَبُوا ~ bitishrabu | بِيِشْرَبُوا ~ biyishrabu'), 'The past has i in the middle (shariba) and the present a (yashrabu): learn both vowels with the verb.'),
  mkVerb(['ف', 'ه', 'م'], ['f', 'h', 'm'], 'i', 'a', 'to understand', eg('بَفْهَم ~ bafham | بِتِفْهَم ~ bitifham | بِتِفْهَمِي ~ bitifhami | بِيِفْهَم ~ biyifham | بِتِفْهَم ~ bitifham | بِنِفْهَم ~ binifham | بِتِفْهَمُوا ~ bitifhamu | بِيِفْهَمُوا ~ biyifhamu')),
  mkVerb(['ذ', 'ه', 'ب'], ['dh', 'h', 'b'], 'a', 'a', 'to go', eg('بَرُوح ~ barūḥ | بِتْرُوح ~ bitrūḥ | بِتْرُوحِي ~ bitrūḥi | بِيْرُوح ~ biyrūḥ | بِتْرُوح ~ bitrūḥ | بِنْرُوح ~ binrūḥ | بِتْرُوحُوا ~ bitrūḥu | بِيْرُوحُوا ~ biyrūḥu'), 'Egyptians don’t use dhahaba: “go” is rāḥ / yirūḥ, so the Egyptian column comes from a different verb.'),
];

/* Say it three ways: the same everyday phrase in Fuṣḥā, Egyptian and Levantine. [English, fusha, tr, egy, tr, lev, tr] */
const THREE = [
  ['Peace be upon you (hello)', 'السَّلَامُ عَلَيْكُمْ', 'as-salāmu ʿalaykum', 'السَّلَامُ عَلَيْكُم', 'is-salāmu ʿalēkum', 'السَّلَامُ عَلَيْكُم', 'is-salāmu ʿalēkum'],
  ['Good morning', 'صَبَاحُ الْخَيْرِ', 'ṣabāḥu l-khayr', 'صَبَاح الْخِير', 'ṣabāḥ il-khēr', 'صَبَاح الْخِير', 'ṣabāḥ il-khēr'],
  ['Good evening', 'مَسَاءُ الْخَيْرِ', 'masāʾu l-khayr', 'مَسَا الْخِير', 'masa l-khēr', 'مَسَا الْخِير', 'masa l-khēr'],
  ['How are you? (to a man)', 'كَيْفَ حَالُكَ؟', 'kayfa ḥāluka?', 'إِزَّيَّك؟', 'izzayyak?', 'كِيفَك؟', 'kīfak?'],
  ['Thank God, I’m well', 'الْحَمْدُ لِلّٰهِ، بِخَيْرٍ', 'al-ḥamdu lillāh, bi-khayr', 'الْحَمْدُ لِلّٰه، تَمَام', 'il-ḥamdu lillāh, tamām', 'الْحَمْدُ لِلّٰه، مْنِيح', 'il-ḥamdu lillāh, mnīḥ'],
  ['Thank you', 'شُكْرًا', 'shukran', 'شُكْرًا / مُتْشَكِّر', 'shukran / mutshakkir', 'شُكْرًا / يِسْلَمُو', 'shukran / yislamu'],
  ['Please; excuse me (to a man)', 'مِنْ فَضْلِكَ', 'min faḍlika', 'لَوْ سَمَحْت', 'law samaḥt', 'لَوْ سَمَحْت', 'law samaḥt'],
  ['Goodbye', 'مَعَ السَّلَامَةِ', 'maʿa s-salāma', 'مَعَ السَّلَامَة', 'maʿa s-salāma', 'مَعَ السَّلَامِة', 'maʿ is-salāme'],
  ['What’s your name? (to a man)', 'مَا اسْمُكَ؟', 'mā smuka?', 'اسْمَك إِيه؟', 'ismak ēh?', 'شُو اسْمَك؟', 'shū ismak?'],
  ['I speak a little Arabic', 'أَتَكَلَّمُ الْعَرَبِيَّةَ قَلِيلًا', 'atakallamu l-ʿarabiyya qalīlan', 'بَتْكَلِّم عَرَبِي شُوَيَّة', 'batkallim ʿarabi shwayya', 'بَحْكِي عَرَبِي شْوَي', 'baḥki ʿarabi shway'],
  ['I don’t understand (man)', 'لَا أَفْهَمُ', 'lā afhamu', 'مِش فَاهِم', 'mish fāhim', 'مِش فَاهِم', 'mish fāhem'],
  ['Could you say that again?', 'هَلْ يُمْكِنُكَ أَنْ تُعِيدَ؟', 'hal yumkinuka an tuʿīda?', 'مُمْكِن تِقُول تَانِي؟', 'mumkin tiʾūl tāni?', 'مُمْكِن تْعِيد؟', 'mumkin tʿīd?'],
  ['What does this word mean?', 'مَا مَعْنَى هٰذِهِ الْكَلِمَةِ؟', 'mā maʿnā hādhihi l-kalima?', 'يَعْنِي إِيه الْكِلْمَة دِي؟', 'yaʿni ēh il-kilma di?', 'شُو يَعْنِي هَالْكِلْمِة؟', 'shū yaʿni hal-kilme?'],
  ['Yes / no', 'نَعَمْ / لَا', 'naʿam / lā', 'أَيْوَه / لَأ', 'aywa / laʾ', 'إِيه / لَأ', 'ē / laʾ'],
  ['I want coffee (man)', 'أُرِيدُ قَهْوَةً', 'urīdu qahwa', 'عَايِز قَهْوَة', 'ʿāyiz ʾahwa', 'بِدِّي قَهْوِة', 'biddi ʾahwe'],
  ['Without sugar', 'بِدُونِ سُكَّرٍ', 'bi-dūni sukkar', 'مِن غِير سُكَّر', 'min ghēr sukkar', 'بَلَا سُكَّر', 'bala sukkar'],
  ['The bill, please', 'الْحِسَابُ مِنْ فَضْلِكَ', 'al-ḥisābu min faḍlika', 'الْحِسَاب لَوْ سَمَحْت', 'il-ḥisāb law samaḥt', 'الْحِسَاب لَوْ سَمَحْت', 'il-ḥsāb law samaḥt'],
  ['The food is delicious', 'الطَّعَامُ لَذِيذٌ', 'aṭ-ṭaʿāmu ladhīdh', 'الْأَكْل تُحْفَة', 'il-akl tuḥfa', 'الْأَكِل زَاكِي', 'il-akil zāki'],
  ['Where is the station?', 'أَيْنَ الْمَحَطَّةُ؟', 'ayna l-maḥaṭṭa?', 'الْمَحَطَّة فِين؟', 'il-maḥaṭṭa fēn?', 'وِين الْمَحَطَّة؟', 'wēn il-maḥaṭṭa?'],
  ['How much is this?', 'بِكَمْ هٰذَا؟', 'bi-kam hādhā?', 'بِكَام دَه؟', 'bi-kām da?', 'قَدِّيش هَادَا؟', 'ʾaddēsh hāda?'],
  ['On the right / on the left', 'عَلَى الْيَمِينِ / عَلَى الْيَسَارِ', 'ʿala l-yamīn / ʿala l-yasār', 'عَلَى الْيِمِين / عَلَى الشِّمَال', 'ʿal-yimīn / ʿash-shimāl', 'عَالْيَمِين / عَالشِّمَال', 'ʿal-yamīn / ʿash-shmāl'],
  ['Straight ahead', 'إِلَى الْأَمَامِ', 'ilā l-amām', 'عَلَى طُول', 'ʿala ṭūl', 'دُغْرِي', 'dughri'],
  ['Stop here, please', 'قِفْ هُنَا مِنْ فَضْلِكَ', 'qif hunā min faḍlik', 'وَقَّف هِنَا لَوْ سَمَحْت', 'waʾʾaf hina law samaḥt', 'وَقِّف هُون لَوْ سَمَحْت', 'waʾʾif hōn law samaḥt'],
  ['What do you do for work? (to a man)', 'مَا عَمَلُكَ؟', 'mā ʿamaluka?', 'بِتِشْتَغَل إِيه؟', 'bitishtaghal ēh?', 'شُو بْتِشْتِغِل؟', 'shū btishtighil?'],
  ['Today / tomorrow / yesterday', 'الْيَوْمَ / غَدًا / أَمْسِ', 'al-yawm / ghadan / ams', 'النَّهَارْدَه / بُكْرَة / إِمْبَارِح', 'innahārda / bukra / imbāriḥ', 'الْيَوْم / بُكْرَا / مْبَارِح', 'il-yōm / bukra / mbāriḥ'],
  ['Now', 'الْآنَ', 'al-āna', 'دِلْوَقْتِي', 'dilwaʾti', 'هَلَّق', 'halla'],
  ['I have a question', 'عِنْدِي سُؤَالٌ', 'ʿindī suʾāl', 'عِنْدِي سُؤَال', 'ʿandi suʾāl', 'عِنْدِي سُؤَال', 'ʿindi suʾāl'],
  ['I’m tired (man)', 'أَنَا مُتْعَبٌ', 'anā mutʿab', 'أَنَا تَعْبَان', 'ana taʿbān', 'أَنَا تَعْبَان', 'ana taʿbān'],
  ['I’m happy (man)', 'أَنَا سَعِيدٌ', 'anā saʿīd', 'أَنَا مَبْسُوط', 'ana mabsūṭ', 'أَنَا مَبْسُوط', 'ana mabsūṭ'],
  ['I really like this', 'يُعْجِبُنِي هٰذَا كَثِيرًا', 'yuʿjibunī hādhā kathīran', 'بَحِبّ دَه أَوِي', 'baḥibb da ʾawi', 'بَحِبّ هَادَا كْتِير', 'baḥibb hāda ktīr'],
  ['Maybe', 'رُبَّمَا', 'rubbamā', 'يِمْكِن', 'yimkin', 'يِمْكِن', 'yimkin'],
  ['Of course', 'بِالتَّأْكِيدِ', 'bit-taʾkīd', 'أَكِيد', 'akīd', 'أَكِيد', 'akīd'],
  ['Because', 'لِأَنَّ', 'li-anna', 'عَشَان', 'ʿashān', 'لِأَنُّه', 'laʾinnu'],
  ['But', 'لٰكِنْ', 'lākin', 'بَسّ', 'bass', 'بَسّ', 'bass'],
  ['God willing', 'إِنْ شَاءَ اللّٰهُ', 'in shāʾa llāh', 'إِن شَاء الله', 'in shāʾ allāh', 'إِن شَاء الله', 'in shāʾ allāh'],
];

/* Common words the stories use that the units teach only inside phrases. */
const GLOSS = { 'جِدًّا': 'very', 'مَعًا': 'together', 'كَانَتْ': 'she/it was', 'مِائَة': 'a hundred', 'الْعَامَ': 'the year', 'وَ': 'and', 'فِي': 'in', 'مِنْ': 'from', 'مِنَ': 'from', 'مِن': 'from', 'هَلْ': 'question word: is…? does…?', 'مَا': 'what (before a verb: not)', 'مَعَ': 'with', 'إِلَى': 'to', 'لَمْ': 'did not (before a verb)', 'اللّٰهُ': 'God', 'اللّٰهِ': 'God', 'الله': 'God', 'لِلّٰهِ': 'to God', 'لِلّٰه': 'to God', 'شَاءَ': 'willed', 'شَاء': 'willed', 'الْيَوْمُ': 'the day; today', 'الْعَرَبِيَّةَ': 'Arabic (the language)', 'قَلِيلًا': 'a little', 'جَزِيلًا': 'very much (after thank you)', 'اللِّقَاءِ': 'the meeting', 'عَلَيْكُمْ': 'upon you', 'وَعَلَيْكُمُ': 'and upon you', 'أَهْلًا': 'welcome', 'وَسَهْلًا': '(part of “welcome”)', 'بِخَيْرٍ': 'fine, well', 'اسْمِي': 'my name (is)', 'كَنَدَا': 'Canada', 'أَتَكَلَّمُ': 'I speak', 'قَلَمٌ': 'a pen', 'حَقِيبَةٌ': 'a bag', 'الْقِطَّةُ': 'the cat', 'الطَّاوِلَةِ': 'the table', 'الْكُرْسِيِّ': 'the chair', 'الْحَقِيبَةِ': 'the bag', 'طَبِيبٌ': 'a doctor', 'أُمِّي': 'my mother', 'جَمِيلَةٌ': 'beautiful (feminine)', 'جَدَّتِي': 'my grandmother', 'أَدْرُسُ': 'I study', 'الطِّبَّ': 'medicine', 'الْعِلَاجَ': 'the treatment', 'الطَّبِيعِيَّ': 'natural (al-ʿilāj aṭ-ṭabīʿī: physiotherapy)', 'يُؤْلِمُنِي': 'it hurts me', 'ظَهْرِي': 'my back', 'اِرْفَعْ': 'raise! (to a man)', 'فَضْلِكَ': 'your kindness (min faḍlik: please)', 'جَامِعَةِ': 'university of', 'الْقَاهِرَةِ': 'Cairo', 'أَرُوح': 'I go', 'الْمَحَطَّة': 'the station', 'المَحَطَّة': 'the station', 'طُول': 'length (ʿala ṭūl: straight on)', 'وَقَّف': 'stop!', 'غَالِي': 'expensive', 'مَفِيش': 'there isn’t', 'مُشْكِلَة': 'problem', 'الْخِير': 'the good (ṣabāḥ il-khēr: good morning)', 'المِنْيُو': 'the menu', 'لَوْ': 'if', 'سَمَحْت': 'you allow (law samaḥt: please)', 'شَاي': 'tea', 'غِير': 'without', 'سُكَّر': 'sugar', 'بِالهَنَا': 'with enjoyment', 'وِالشِّفَا': 'and good health', 'الحِسَاب': 'the bill', 'مَسَا': 'evening', 'اسْمَك': 'your name (to a man)', 'إِيه': 'what', 'كَنَدَا': 'Canada', 'بِتِشْتَغَل': 'you work (to a man)', 'عِلَاج': 'treatment', 'طَبِيعِي': 'natural (ʿilāg ṭabīʿi: physiotherapy)', 'شُوَيَّة': 'a little', 'تَعْبَان': 'tired (man)', 'إِن': 'if', 'نِتْقَابِل': 'we meet', 'شُو': 'what', 'بِدَّك': 'you want (to a man)', 'مِش': 'not', 'مَهْلَك': 'your slowness (ʿala mahlak: slow down)', 'عَن': 'about (ʿan jadd: seriously)', 'جَدّ': 'seriousness' };


/* Graded stories: written only with words from the units before them. New words are glossed in g. Lines: [speaker, Arabic, transliteration, English]. */
const STORIES = [
  { id: 's-hello', t: 'Hello at the mosque', ar: 'السَّلَامُ عَلَيْكُمْ', tag: 'fusha', req: 'u6',
    g: { 'أَحْمَد': 'Ahmad (a name)', 'سَارَة': 'Sara (a name)', 'بِكِ': 'to you (to a woman)', 'حَالُكِ': 'your state (to a woman): how are you', 'اسْمُكَ': 'your name (to a man)' },
    lines: [
      ['أَحْمَد', 'السَّلَامُ عَلَيْكُمْ.', 'as-salāmu ʿalaykum.', 'Peace be upon you.'],
      ['سَارَة', 'وَعَلَيْكُمُ السَّلَامُ. أَهْلًا وَسَهْلًا.', 'wa-ʿalaykumu s-salām. ahlan wa sahlan.', 'And upon you be peace. Welcome.'],
      ['أَحْمَد', 'أَهْلًا بِكِ. كَيْفَ حَالُكِ؟', 'ahlan biki. kayfa ḥāluki?', 'Welcome to you. How are you?'],
      ['سَارَة', 'بِخَيْرٍ، الْحَمْدُ لِلّٰهِ. مَا اسْمُكَ؟', 'bi-khayr, al-ḥamdu lillāh. mā smuka?', 'Fine, praise be to God. What is your name?'],
      ['أَحْمَد', 'اسْمِي أَحْمَد. أَنَا مِنْ كَنَدَا.', 'ismī aḥmad. anā min kanadā.', 'My name is Ahmad. I am from Canada.'],
      ['سَارَة', 'تَشَرَّفْنَا. اسْمِي سَارَة.', 'tasharrafnā. ismī sāra.', 'Pleased to meet you. My name is Sara.'],
      ['أَحْمَد', 'أَتَكَلَّمُ الْعَرَبِيَّةَ قَلِيلًا.', 'atakallamu l-ʿarabiyyata qalīlan.', 'I speak a little Arabic.'],
      ['سَارَة', 'مَا شَاءَ اللّٰهُ!', 'mā shāʾa llāh!', 'How wonderful!'],
      ['أَحْمَد', 'شُكْرًا جَزِيلًا. مَعَ السَّلَامَةِ.', 'shukran jazīlan. maʿa s-salāma.', 'Thank you very much. Goodbye.'],
      ['سَارَة', 'عَفْوًا. إِلَى اللِّقَاءِ.', 'ʿafwan. ilā l-liqāʾ.', 'You’re welcome. See you.'],
    ],
    qs: [['What is the man’s name?', ['Ahmad', 'Sara', 'Muhammad']], ['Where is Ahmad from?', ['Canada', 'Egypt', 'Jordan']], ['How much Arabic does Ahmad speak?', ['A little', 'A lot', 'None']], ['What does Sara say when she hears him speak Arabic?', ['How wonderful!', 'Goodbye', 'Sorry']]] },

  { id: 's-house', t: 'Layla’s house', ar: 'بَيْتُ لَيْلَى', tag: 'fusha', req: 'u11',
    g: { 'لَيْلَى': 'Layla (a name)', 'عُمَر': 'Omar (a name)', 'بَيْتِي': 'my house', 'لٰكِنَّهُ': 'but it', 'كِتَابُكِ': 'your book (to a woman)', 'صَغِيرَةٌ': 'small (feminine)' },
    lines: [
      ['لَيْلَى', 'هٰذَا بَيْتِي.', 'hādhā baytī.', 'This is my house.'],
      ['عُمَر', 'مَا شَاءَ اللّٰهُ! الْبَيْتُ كَبِيرٌ وَجَمِيلٌ.', 'mā shāʾa llāh! al-baytu kabīrun wa-jamīl.', 'How wonderful! The house is big and beautiful.'],
      ['لَيْلَى', 'نَعَمْ، وَلٰكِنَّهُ قَدِيمٌ.', 'naʿam, wa-lākinnahu qadīm.', 'Yes, but it is old.'],
      ['عُمَر', 'مَا هٰذَا؟', 'mā hādhā?', 'What is this?'],
      ['لَيْلَى', 'هٰذَا قَلَمٌ. هُوَ قَلَمٌ جَدِيدٌ.', 'hādhā qalam. huwa qalamun jadīd.', 'This is a pen. It is a new pen.'],
      ['عُمَر', 'وَمَا هٰذِهِ؟', 'wa-mā hādhihi?', 'And what is this?'],
      ['لَيْلَى', 'هٰذِهِ حَقِيبَةٌ. هِيَ صَغِيرَةٌ.', 'hādhihi ḥaqība. hiya ṣaghīra.', 'This is a bag. It is small.'],
      ['عُمَر', 'هَلْ هٰذَا كِتَابُكِ؟', 'hal hādhā kitābuki?', 'Is this your book?'],
      ['لَيْلَى', 'نَعَمْ، هٰذَا كِتَابِي. هُوَ سَهْلٌ.', 'naʿam, hādhā kitābī. huwa sahl.', 'Yes, this is my book. It is easy.'],
      ['عُمَر', 'كِتَابِي صَعْبٌ!', 'kitābī ṣaʿb!', 'My book is difficult!'],
    ],
    qs: [['What is Layla’s house like?', ['Big and beautiful, but old', 'Small and new', 'Big and new']], ['What is the pen like?', ['New', 'Old', 'Long']], ['Why does Layla say صَغِيرَةٌ, not صَغِيرٌ?', ['حَقِيبَة (bag) is feminine, so the adjective is too', 'There are two bags', 'It is a question']], ['Whose book is difficult?', ['Omar’s', 'Layla’s', 'The teacher’s']]] },

  { id: 's-cat', t: 'Where is the cat?', ar: 'أَيْنَ الْقِطَّةُ؟', tag: 'fusha', req: 'u12',
    g: { 'لَيْلَى': 'Layla (a name)', 'عُمَر': 'Omar (a name)', 'لَيْسَتْ': 'she is not', 'انْظُرْ': 'look! (to a man)', 'حَقِيبَتِي': 'my bag', 'جِدًّا': 'very', 'صَغِيرَةٌ': 'small (feminine)' },
    lines: [
      ['عُمَر', 'أَيْنَ الْقِطَّةُ؟', 'ayna l-qiṭṭa?', 'Where is the cat?'],
      ['لَيْلَى', 'هَلْ هِيَ عَلَى الطَّاوِلَةِ؟', 'hal hiya ʿala ṭ-ṭāwila?', 'Is she on the table?'],
      ['عُمَر', 'لَا. عَلَى الطَّاوِلَةِ كِتَابٌ وَقَلَمٌ.', 'lā. ʿala ṭ-ṭāwilati kitābun wa-qalam.', 'No. On the table there is a book and a pen.'],
      ['لَيْلَى', 'هَلْ هِيَ تَحْتَ الْكُرْسِيِّ؟', 'hal hiya taḥta l-kursiyy?', 'Is she under the chair?'],
      ['عُمَر', 'لَا، لَيْسَتْ هُنَا.', 'lā, laysat hunā.', 'No, she isn’t here.'],
      ['لَيْلَى', 'انْظُرْ! هِيَ هُنَاكَ، أَمَامَ الْبَابِ.', 'unẓur! hiya hunāka, amāma l-bāb.', 'Look! She’s there, in front of the door.'],
      ['عُمَر', 'لَا، هٰذِهِ حَقِيبَتِي!', 'lā, hādhihi ḥaqībatī!', 'No, that’s my bag!'],
      ['لَيْلَى', 'وَمَا هٰذَا بَيْنَ الْحَقِيبَةِ وَالْبَابِ؟', 'wa-mā hādhā bayna l-ḥaqībati wa-l-bāb?', 'And what’s this between the bag and the door?'],
      ['عُمَر', 'هٰذِهِ الْقِطَّةُ! هِيَ صَغِيرَةٌ جِدًّا.', 'hādhihi l-qiṭṭa! hiya ṣaghīratun jiddan.', 'That’s the cat! She is very small.'],
    ],
    qs: [['What is on the table?', ['A book and a pen', 'The cat', 'A bag']], ['Is the cat under the chair?', ['No', 'Yes', 'We aren’t told']], ['Where is the cat in the end?', ['Between the bag and the door', 'On the table', 'Under the chair']], ['What does بَيْنَ mean?', ['between', 'behind', 'next to']]] },

  { id: 's-family', t: 'Sara’s family', ar: 'عَائِلَةُ سَارَة', tag: 'fusha', req: 'u13',
    g: { 'سَارَة': 'Sara (a name)', 'طَالِبَةٌ': 'a student (woman)', 'كَنَدِيَّةٌ': 'Canadian (woman)', 'أَبِي': 'my father', 'أُمِّي': 'my mother', 'أَخِي': 'my brother', 'أُخْتِي': 'my sister', 'جَدِّي': 'my grandfather', 'جَدَّتِي': 'my grandmother', 'أَيْضًا': 'also, too', 'عَائِلَتِي': 'my family', 'صَغِيرَةٌ': 'young (feminine)', 'جَمِيلَةٌ': 'beautiful (feminine)' },
    lines: [
      ['', 'أَنَا سَارَة. أَنَا طَالِبَةٌ.', 'anā sāra. anā ṭāliba.', 'I am Sara. I am a student.'],
      ['', 'أَنَا كَنَدِيَّةٌ، وَأَبِي مِصْرِيٌّ.', 'anā kanadiyya, wa-abī miṣriyy.', 'I am Canadian, and my father is Egyptian.'],
      ['', 'أَبِي طَبِيبٌ، وَأُمِّي مُدَرِّسَةٌ.', 'abī ṭabīb, wa-ummī mudarrisa.', 'My father is a doctor, and my mother is a teacher.'],
      ['', 'أَخِي طَالِبٌ أَيْضًا. هُوَ طَوِيلٌ وَكَبِيرٌ.', 'akhī ṭālibun ayḍan. huwa ṭawīlun wa-kabīr.', 'My brother is a student too. He is tall and older.'],
      ['', 'أُخْتِي صَغِيرَةٌ وَجَمِيلَةٌ.', 'ukhtī ṣaghīratun wa-jamīla.', 'My sister is young and beautiful.'],
      ['', 'جَدِّي وَجَدَّتِي مِنَ الْقَاهِرَةِ.', 'jaddī wa-jaddatī mina l-qāhira.', 'My grandfather and grandmother are from Cairo.'],
      ['', 'أَنَا أَدْرُسُ الطِّبَّ.', 'anā adrusu ṭ-ṭibb.', 'I study medicine.'],
      ['', 'هٰذِهِ عَائِلَتِي!', 'hādhihi ʿāʾilatī!', 'This is my family!'],
    ],
    qs: [['What does Sara’s father do?', ['He’s a doctor', 'He’s a teacher', 'He’s a student']], ['Where is Sara’s father from?', ['Egypt', 'Canada', 'Jordan']], ['What does Sara study?', ['Medicine', 'Engineering', 'Arabic']], ['أُخْتِي صَغِيرَةٌ means…', ['My sister is young', 'My brother is tall', 'My mother is a teacher']]] },

  { id: 's-clinic', t: 'At the physio clinic', ar: 'فِي الْعِيَادَةِ', tag: 'fusha', req: 'd1',
    g: { 'الْمُعَالِجَةُ': 'the therapist (woman)', 'عُمَر': 'Omar (a name)', 'كَتِفِي': 'my shoulder', 'أَيْضًا': 'also, too', 'آه': 'ow!', 'فِيهَا': 'in it (feminine)', 'لِلظَّهْرِ': 'for the back', 'كُلَّ': 'every', 'يَوْمٍ': 'day', 'الْعِيَادَةِ': 'the clinic', 'ذِرَاعَكَ': 'your arm (to a man)' },
    lines: [
      ['الْمُعَالِجَةُ', 'أَهْلًا وَسَهْلًا. أَيْنَ الْأَلَمُ؟', 'ahlan wa sahlan. ayna l-alam?', 'Welcome. Where is the pain?'],
      ['عُمَر', 'يُؤْلِمُنِي ظَهْرِي، وَكَتِفِي أَيْضًا.', 'yuʾlimunī ẓahrī, wa-katifī ayḍan.', 'My back hurts, and my shoulder too.'],
      ['الْمُعَالِجَةُ', 'اِرْفَعْ ذِرَاعَكَ، مِنْ فَضْلِكَ.', 'irfaʿ dhirāʿaka, min faḍlik.', 'Raise your arm, please.'],
      ['عُمَر', 'آه! الْأَلَمُ هُنَا، فِي الْكَتِفِ.', 'āh! al-alamu hunā, fi l-katif.', 'Ow! The pain is here, in the shoulder.'],
      ['الْمُعَالِجَةُ', 'وَالرُّكْبَةُ؟ هَلْ فِيهَا أَلَمٌ؟', 'wa-r-rukba? hal fīhā alam?', 'And the knee? Is there pain in it?'],
      ['عُمَر', 'لَا، الرُّكْبَةُ بِخَيْرٍ، الْحَمْدُ لِلّٰهِ.', 'lā, ar-rukbatu bi-khayr, al-ḥamdu lillāh.', 'No, the knee is fine, thank God.'],
      ['الْمُعَالِجَةُ', 'هٰذَا تَمْرِينٌ سَهْلٌ لِلظَّهْرِ. كُلَّ يَوْمٍ، مِنْ فَضْلِكَ.', 'hādhā tamrīnun sahlun li-ẓ-ẓahr. kulla yawm, min faḍlik.', 'This is an easy exercise for the back. Every day, please.'],
      ['عُمَر', 'شُكْرًا جَزِيلًا. إِلَى اللِّقَاءِ.', 'shukran jazīlan. ilā l-liqāʾ.', 'Thank you very much. See you.'],
    ],
    qs: [['Where does Omar have pain?', ['His back and shoulder', 'His knee', 'His neck']], ['What does the therapist ask him to raise?', ['His arm', 'His leg', 'His head']], ['How is his knee?', ['Fine', 'Painful', 'We aren’t told']], ['How often should he do the exercise?', ['Every day', 'Once', 'Only when it hurts']]] },

  { id: 's-uni', t: 'A day at university', ar: 'يَوْمٌ فِي الْجَامِعَةِ', tag: 'fusha', req: 'u17',
    g: { 'طَالِبٌ': 'a student', 'كُلَّ': 'every', 'يَوْمٍ': 'day', 'يَوْمٌ': 'a day', 'الْجَامِعَةِ': 'the university', 'وَلٰكِنْ': 'but', 'يَقُولُ': 'says', 'أَمْسِ': 'yesterday', 'غَدًا': 'tomorrow', 'أَخِي': 'my brother', 'يَدْرُسُ': 'he studies' },
    lines: [
      ['', 'أَنَا طَالِبٌ فِي جَامِعَةِ الْقَاهِرَةِ.', 'anā ṭālibun fī jāmiʿati l-qāhira.', 'I am a student at Cairo University.'],
      ['', 'كُلَّ يَوْمٍ أَذْهَبُ إِلَى الْجَامِعَةِ.', 'kulla yawmin adhhabu ilā l-jāmiʿa.', 'Every day I go to the university.'],
      ['', 'أَدْرُسُ الطِّبَّ. هُوَ صَعْبٌ، وَلٰكِنْ جَمِيلٌ.', 'adrusu ṭ-ṭibb. huwa ṣaʿbun, wa-lākin jamīl.', 'I study medicine. It’s hard, but beautiful.'],
      ['', 'الْمُدَرِّسُ يَقُولُ: اِجْلِسْ! اِسْمَعْ! اُكْتُبْ!', 'al-mudarrisu yaqūl: ijlis! ismaʿ! uktub!', 'The teacher says: sit down! Listen! Write!'],
      ['', 'أَمْسِ لَمْ أَذْهَبْ إِلَى الْجَامِعَةِ.', 'amsi lam adhhab ilā l-jāmiʿa.', 'Yesterday I didn’t go to the university.'],
      ['', 'كَتَبْتُ فِي الْبَيْتِ.', 'katabtu fi l-bayt.', 'I wrote at home.'],
      ['', 'غَدًا سَأَذْهَبُ مَعَ أَخِي.', 'ghadan sa-adhhabu maʿa akhī.', 'Tomorrow I will go with my brother.'],
      ['', 'أَخِي لَا يَدْرُسُ. هُوَ طَبِيبٌ!', 'akhī lā yadrus. huwa ṭabīb!', 'My brother doesn’t study. He’s a doctor!'],
    ],
    qs: [['Where does he study?', ['Cairo University', 'In Toronto', 'At home']], ['What did he do yesterday?', ['He wrote at home', 'He went to university', 'He went with his brother']], ['سَأَذْهَبُ means…', ['I will go', 'I went', 'I didn’t go']], ['What does his brother do?', ['He’s a doctor', 'He’s a student', 'He’s a teacher']]] },

  { id: 's-cities', t: 'Cairo and Toronto', ar: 'الْقَاهِرَةُ وَتُورُنْتُو', tag: 'fusha', req: 'u18',
    g: { 'مَدِينَةٌ': 'a city', 'كَبِيرَةٌ': 'big (feminine)', 'جِدًّا': 'very', 'الْجَوُّ': 'the weather', 'النِّيلُ': 'the Nile', 'نَهْرٌ': 'a river', 'أُحِبُّ': 'I love', 'لِي': 'for me', 'وَلٰكِنَّ': 'but', 'تُورُنْتُو': 'Toronto', 'الْقَاهِرَةُ': 'Cairo', 'الْقَاهِرَةَ': 'Cairo' },
    lines: [
      ['', 'الْقَاهِرَةُ مَدِينَةٌ كَبِيرَةٌ جِدًّا.', 'al-qāhiratu madīnatun kabīratun jiddan.', 'Cairo is a very big city.'],
      ['', 'هِيَ أَكْبَرُ مِنْ تُورُنْتُو.', 'hiya akbaru min tūrūntū.', 'It is bigger than Toronto.'],
      ['', 'فِي الْقَاهِرَةِ الْجَوُّ حَارٌّ، وَفِي تُورُنْتُو الْجَوُّ بَارِدٌ.', 'fi l-qāhirati l-jawwu ḥārr, wa-fī tūrūntū al-jawwu bārid.', 'In Cairo the weather is hot, and in Toronto the weather is cold.'],
      ['', 'النِّيلُ نَهْرٌ طَوِيلٌ جِدًّا.', 'an-nīlu nahrun ṭawīlun jiddan.', 'The Nile is a very long river.'],
      ['', 'أَنَا أُحِبُّ الْقَاهِرَةَ، وَلٰكِنَّ تُورُنْتُو أَسْهَلُ لِي.', 'anā uḥibbu l-qāhira, wa-lākinna tūrūntū ashalu lī.', 'I love Cairo, but Toronto is easier for me.'],
      ['', 'الْيَوْمُ الْأَوَّلُ فِي الْقَاهِرَةِ صَعْبٌ، وَالثَّانِي أَسْهَلُ، وَالثَّالِثُ أَحْسَنُ!', 'al-yawmu l-awwalu fi l-qāhirati ṣaʿb, wa-th-thānī ashal, wa-th-thālithu aḥsan!', 'The first day in Cairo is hard, the second is easier, and the third is the best!'],
    ],
    qs: [['Which city is bigger?', ['Cairo', 'Toronto', 'They are the same']], ['What is the weather like in Toronto?', ['Cold', 'Hot', 'Beautiful']], ['Which day in Cairo is the best?', ['The third', 'The first', 'The second']], ['أَسْهَلُ means…', ['easier', 'bigger', 'better']]] },

  { id: 's-taxi', t: 'In the taxi', ar: 'فِي التَّاكْسِي', tag: 'egy', req: 'b2',
    g: { 'السَّوَّاق': 'the driver', 'التَّاكْسِي': 'the taxi', 'وِبَعْدِين': 'and then', 'مِيت': 'a hundred', 'جِنِيه': 'pound(s)', 'خَمْسِين': 'fifty', 'أَنَا': 'I, me' },
    lines: [
      ['أَنَا', 'عَايِز أَرُوح المَحَطَّة.', 'ʿāyiz arūḥ il-maḥaṭṭa.', 'I want to go to the station.'],
      ['السَّوَّاق', 'تَمَام. يَلَّا!', 'tamām. yalla!', 'OK. Let’s go!'],
      ['أَنَا', 'بَعِيد؟', 'biʿīd?', 'Is it far?'],
      ['السَّوَّاق', 'لَأ، قُرَيِّب. عَلَى طُول، وِبَعْدِين يِمِين.', 'laʾ, ʾurayyib. ʿala ṭūl, wi-baʿdēn yimīn.', 'No, it’s near. Straight ahead, then right.'],
      ['أَنَا', 'المَحَطَّة فِين؟ هِنَا؟', 'il-maḥaṭṭa fēn? hina?', 'Where’s the station? Here?'],
      ['السَّوَّاق', 'لَأ، هِنَاك، شِمَال.', 'laʾ, hināk, shimāl.', 'No, there, on the left.'],
      ['أَنَا', 'وَقَّف هِنَا. بِكَام؟', 'waʾʾaf hina. bi-kām?', 'Stop here. How much?'],
      ['السَّوَّاق', 'مِيت جِنِيه.', 'mīt ginēh.', 'A hundred pounds.'],
      ['أَنَا', 'غَالِي أَوِي!', 'ghāli ʾawi!', 'That’s very expensive!'],
      ['السَّوَّاق', 'مَعْلِش. خَمْسِين؟', 'maʿlish. khamsīn?', 'Sorry. Fifty?'],
      ['أَنَا', 'تَمَام. مَفِيش مُشْكِلَة.', 'tamām. mafīsh mushkila.', 'OK. No problem.'],
    ],
    qs: [['Where does the passenger want to go?', ['The station', 'The hotel', 'The mosque']], ['Is it far?', ['No, it’s near', 'Yes, very far', 'The driver doesn’t know']], ['What price does the driver ask first?', ['100 pounds', '50 pounds', '20 pounds']], ['What price do they agree on?', ['50 pounds', '100 pounds', 'Nothing']]] },

  { id: 's-breakfast', t: 'Breakfast in Cairo', ar: 'الْفُطَار', tag: 'egy', req: 'b3',
    g: { 'الْجَرْسُون': 'the waiter', 'اتْفَضَّل': 'here you are; please, go ahead', 'إِيه': 'what', 'وِتِشْرَب': 'and you drink', 'حِلْوَة': 'nice, delicious (feminine)', 'الْفُطَار': 'breakfast', 'أَنَا': 'I, me' },
    lines: [
      ['الْجَرْسُون', 'صَبَاح الْخِير! اتْفَضَّل.', 'ṣabāḥ il-khēr! itfaḍḍal.', 'Good morning! Please, come in.'],
      ['أَنَا', 'صَبَاح النُّور. المِنْيُو لَوْ سَمَحْت.', 'ṣabāḥ in-nūr. il-menyu law samaḥt.', 'Good morning. The menu, please.'],
      ['الْجَرْسُون', 'اتْفَضَّل. عَايِز إِيه؟', 'itfaḍḍal. ʿāyiz ēh?', 'Here you are. What would you like?'],
      ['أَنَا', 'عَايِز فُول وِطَعْمِيَّة وِعِيش.', 'ʿāyiz fūl wi-ṭaʿmiyya wi-ʿēsh.', 'I’d like fūl, ṭaʿmiyya and bread.'],
      ['الْجَرْسُون', 'وِتِشْرَب إِيه؟', 'wi-tishrab ēh?', 'And what will you drink?'],
      ['أَنَا', 'شَاي بِلَبَن، مِن غِير سُكَّر.', 'shāy bi-laban, min ghēr sukkar.', 'Tea with milk, without sugar.'],
      ['الْجَرْسُون', 'بِالهَنَا وِالشِّفَا!', 'bi-l-hana wi-sh-shifa!', 'Enjoy your meal!'],
      ['أَنَا', 'الطَّعْمِيَّة حِلْوَة أَوِي!', 'iṭ-ṭaʿmiyya ḥilwa ʾawi!', 'The ṭaʿmiyya is really good!'],
      ['أَنَا', 'الحِسَاب لَوْ سَمَحْت.', 'il-ḥisāb law samaḥt.', 'The bill, please.'],
    ],
    qs: [['What does the customer eat?', ['Fūl, ṭaʿmiyya and bread', 'Koshari', 'Just bread']], ['What does the customer drink?', ['Tea with milk, no sugar', 'Coffee', 'Water']], ['بِالهَنَا وِالشِّفَا means…', ['Enjoy your meal', 'The bill, please', 'No problem']], ['Why is it حِلْوَة and not حِلْو?', ['ṭaʿmiyya is feminine', 'There are two', 'It is a question']]] },

  { id: 's-friend', t: 'A new friend', ar: 'صَاحِب جِدِيد', tag: 'egy', req: 'b5',
    g: { 'عُمَر': 'Omar (a name)', 'سَام': 'Sam (a name)', 'وِإِنْتَ': 'and you? (to a man)', 'صَاحِب': 'friend', 'جِدِيد': 'new', 'الْعَرَبِي': 'Arabic', 'نِتْكَلِّم': 'we speak; shall we speak', 'وِبَتْعَلِّم': 'and I’m learning', 'أَهْلًا': 'welcome, hi', 'أَنَا': 'I, me' },
    lines: [
      ['عُمَر', 'مَسَا الْخِير! إِزَّيَّك؟', 'masa l-khēr! izzayyak?', 'Good evening! How are you?'],
      ['سَام', 'الْحَمْدُ لِلّٰه، تَمَام. وِإِنْتَ؟', 'il-ḥamdu lillāh, tamām. wi-inta?', 'Thank God, all good. And you?'],
      ['عُمَر', 'كُوَيِّس. اسْمَك إِيه؟', 'kwayyis. ismak ēh?', 'Good. What’s your name?'],
      ['سَام', 'اسْمِي سَام. أَنَا مِن كَنَدَا.', 'ismi Sām. ana min kanada.', 'My name is Sam. I’m from Canada.'],
      ['عُمَر', 'أَهْلًا! بِتِشْتَغَل إِيه؟', 'ahlan! bitishtaghal ēh?', 'Welcome! What do you do for work?'],
      ['سَام', 'أَنَا بَدْرِس طِبّ، وِبَتْعَلِّم عَرَبِي.', 'ana badris ṭibb, wi-batʿallim ʿarabi.', 'I study medicine, and I’m learning Arabic.'],
      ['عُمَر', 'مَا شَاء الله! الْعَرَبِي صَعْب؟', 'māshāʾ allāh! il-ʿarabi ṣaʿb?', 'How wonderful! Is Arabic hard?'],
      ['سَام', 'أَيْوَه، صَعْب، بَسّ بَحِبّ الْعَرَبِي. شُوَيَّة شُوَيَّة!', 'aywa, ṣaʿb, bass baḥibb il-ʿarabi. shwayya shwayya!', 'Yes, it’s hard, but I love Arabic. Little by little!'],
      ['عُمَر', 'أَكِيد! نِتْكَلِّم عَرَبِي دِلْوَقْتِي؟', 'akīd! nitkallim ʿarabi dilwaʾti?', 'Definitely! Shall we speak Arabic now?'],
      ['سَام', 'لَأ، أَنَا تَعْبَان النَّهَارْدَه. إِن شَاء الله نِتْقَابِل بُكْرَة!', 'laʾ, ana taʿbān innahārda. in shāʾ allāh nitʾābil bukra!', 'No, I’m tired today. Hope we meet tomorrow!'],
    ],
    qs: [['What does Sam study?', ['Medicine', 'Arabic only', 'Engineering']], ['Where is Sam from?', ['Canada', 'Egypt', 'Jordan']], ['What does Sam think of Arabic?', ['It’s hard, but he loves it', 'It’s easy', 'He doesn’t say']], ['When will they meet?', ['Tomorrow, God willing', 'Now', 'Yesterday']]] },

  { id: 's-amman', t: 'Coffee in Amman', ar: 'قَهْوَة فِي عَمَّان', tag: 'lev', req: 'c2',
    g: { 'الْبَيَّاع': 'the seller', 'لَوْ': 'if', 'سَمَحْت': 'you allow (law samaḥt: please)', 'عَرَبِي': 'Arabic', 'مْنِيحَة': 'good (feminine)', 'دِينَار': 'a dinar (Jordan’s money)', 'بَقْعُد': 'I sit', 'بْجِيبْلَك': 'I’ll bring you', 'عَمَّان': 'Amman', 'أَنَا': 'I, me', 'الْقَهْوَة': 'the coffee' },
    lines: [
      ['الْبَيَّاع', 'أَهْلِين! تْفَضَّل. شُو بِدَّك؟', 'ahlēn! tfaḍḍal. shū biddak?', 'Hi! Come in. What would you like?'],
      ['أَنَا', 'بِدِّي قَهْوَة، لَوْ سَمَحْت.', 'biddi ʾahwe, law samaḥt.', 'I’d like a coffee, please.'],
      ['الْبَيَّاع', 'قَهْوَة عَرَبِي؟', 'ʾahwe ʿarabi?', 'Arabic coffee?'],
      ['أَنَا', 'مِش فَاهِم. عَلَى مَهْلَك!', 'mish fāhem. ʿala mahlak!', 'I don’t understand. Slow down!'],
      ['الْبَيَّاع', 'مَا فِي مُشْكِلَة. الْقَهْوَة الْعَرَبِي كْتِير مْنِيحَة!', 'mā fī mushkile. il-ʾahwe l-ʿarabi ktīr mnīḥa!', 'No problem. Arabic coffee is really good!'],
      ['أَنَا', 'عَن جَدّ؟ يَلَّا! قَدِّيش؟', 'ʿan jadd? yalla! ʾaddēsh?', 'Really? Go on then! How much?'],
      ['الْبَيَّاع', 'دِينَار.', 'dīnār.', 'One dinar.'],
      ['أَنَا', 'وِين بَقْعُد؟ هُون؟', 'wēn baʾʿud? hōn?', 'Where do I sit? Here?'],
      ['الْبَيَّاع', 'لَأ، هُونِيك. هَلَّق بْجِيبْلَك الْقَهْوَة.', 'laʾ, hunīk. halla bjiblak il-ʾahwe.', 'No, over there. I’ll bring you the coffee now.'],
    ],
    qs: [['What does the customer order?', ['A coffee', 'A tea', 'Water']], ['How much is it?', ['One dinar', 'Ten dinars', 'It’s free']], ['Where does the customer sit?', ['Over there', 'Here', 'Outside']], ['عَلَى مَهْلَك means…', ['Slow down', 'Go ahead', 'No problem']]] },
];


/* Split a story line into tappable pieces. Known multi-word phrases win, then single words you know, then common words,
   then the story's glossary (marked as a form of a word you know, or as new). */
const mkLookup = (D, norm) => {
  const items = [].concat(...Object.values(D.VOCAB), D.PRAYER, ...D.ROOTS.map(r => r.words));
  const one = {}, multi = [];
  items.forEach(x => { const k = norm(x.ar); if (!k) return; const ws = k.split(' ').filter(Boolean); if (ws.length === 1) { if (!one[ws[0]]) one[ws[0]] = x; } else multi.push({ ws, x }); });
  multi.sort((a, b) => b.ws.length - a.ws.length);
  const inPhrase = {}; multi.forEach(p => p.ws.forEach(w => { if (!inPhrase[w]) inPhrase[w] = p.x; }));
  const G = {}; Object.entries(D.GLOSS).forEach(([k, v]) => { G[norm(k)] = v; });
  const strips = k => [k, k.replace(/^و/, ''), k.replace(/^وال/, ''), k.replace(/^ال/, ''), k.replace(/^ب/, ''), k.replace(/^بال/, ''), k.replace(/^ل/, ''), k.replace(/^لل/, ''), k.replace(/^ف/, ''), k.replace(/^فال/, ''), k.replace(/^س/, ''), k.replace(/^وس/, '')].filter((t, i, a) => t.length > 1 && a.indexOf(t) === i);
  const NOTFORM = new Set(['مائه']);
  const stem = t => { if (NOTFORM.has(t)) return null; for (const suf of ['تي', 'ي', 'ه', 'ك', 'ها', 'نا', 'ات', 'ت', 'وا', 'ون', 'ين', 'يها', 'يه']) { if (t.length > suf.length + 1 && t.endsWith(suf)) { const r = t.slice(0, -suf.length); const c = [r, r + 'ه'].find(x => one[x]); if (c) return one[c]; } } return null; };
  const word = (tok, g) => {
    const k = norm(tok); if (!k) return null; const ks = strips(k);
    for (const t of ks) {
      if (g[t] && / name\)$/.test(g[t])) return { en: g[t], src: 'name' };
      if (one[t] && g[t]) return { en: g[t], tr: one[t].tr, ar: one[t].ar, id: one[t].id, src: 'known' };
      if (g[t]) { const base = ks.map(x => one[x] || stem(x)).find(x => x && norm(x.ar) !== k); const ph = !base && ks.map(x => inPhrase[x]).find(Boolean); return { en: g[t], src: base ? 'form' : ph ? 'phrase' : 'new', base: base || ph || null }; }
      if (one[t]) return { en: one[t].en, tr: one[t].tr, ar: one[t].ar, id: one[t].id, src: 'known' };
      if (G[t]) return { en: G[t], src: 'common' };
    }
    for (const t of ks) if (inPhrase[t]) return { en: 'part of “' + inPhrase[t].en + '”', ar: inPhrase[t].ar, tr: inPhrase[t].tr, id: inPhrase[t].id, src: 'phrase' };
    return null;
  };
  return (line, gloss) => {
    const g = {}; Object.entries(gloss || {}).forEach(([k, v]) => { g[norm(k)] = v; });
    const toks = line.split(/\s+/).filter(Boolean), ks = toks.map(t => norm(t)); const out = [];
    for (let i = 0; i < toks.length;) {
      const m = multi.find(p => p.ws.every((w, j) => ks[i + j] === w || (j === 0 && ks[i + j] === 'و' + w)));
      if (m) { out.push({ text: toks.slice(i, i + m.ws.length).join(' '), en: m.x.en, tr: m.x.tr, ar: m.x.ar, id: m.x.id, src: 'known', phrase: true }); i += m.ws.length; continue; }
      out.push(Object.assign({ text: toks[i] }, word(toks[i], g) || { en: null, src: 'none' })); i++;
    }
    return out;
  };
};

/* ===== A2–B1: finishing Rihla's 120-lesson map (its Units 2–12), rewritten for this course and checked against the textbooks ===== */
Object.assign(VOCAB, {
  u19: [
    w('dy-ahad', 'الْأَحَدُ', 'al-aḥadu', 'Sunday', { note: 'From aḥad, one: the first day of the week.' }),
    w('dy-ithnayn', 'الِاثْنَيْنِ', 'al-ithnayni', 'Monday', { note: 'From ithnān, two.' }),
    w('dy-thulatha', 'الثُّلَاثَاءُ', 'ath-thulāthāʾu', 'Tuesday', { note: 'From thalātha, three.' }),
    w('dy-arbia', 'الْأَرْبِعَاءُ', 'al-arbiʿāʾu', 'Wednesday', { note: 'From arbaʿa, four.' }),
    w('dy-khamis', 'الْخَمِيسُ', 'al-khamīsu', 'Thursday', { note: 'From khamsa, five.' }),
    w('dy-juma', 'الْجُمُعَةُ', 'al-jumuʿatu', 'Friday', { note: 'The day of gathering (j-m-ʿ), for the Friday prayer.' }),
    w('dy-sabt', 'السَّبْتُ', 'as-sabtu', 'Saturday'),
    w('dy-today-fri', 'الْيَوْمُ يَوْمُ الْجُمُعَةِ', 'al-yawmu yawmu l-jumuʿati', 'Today is Friday', { speak: true }),
    w('tm-3', 'السَّاعَةُ الثَّالِثَةُ', 'as-sāʿatu th-thālithatu', 'It’s three o’clock', { note: 'Hours use the ordinal: the third hour.' }),
    w('tm-half', 'السَّاعَةُ الرَّابِعَةُ وَالنِّصْفُ', 'as-sāʿatu r-rābiʿatu wa-n-niṣfu', 'It’s half past four'),
    w('tm-quarter', 'وَالرُّبْعُ', 'wa-r-rubʿu', 'and a quarter (quarter past)'),
    w('rt-wake', 'أَسْتَيْقِظُ مُبَكِّرًا', 'astayqiẓu mubakkiran', 'I wake up early'),
    w('rt-7', 'فِي السَّاعَةِ السَّابِعَةِ', 'fī s-sāʿati s-sābiʿati', 'at seven o’clock', { note: 'fī makes the next word end in -i.' }),
    w('rt-bus', 'أَذْهَبُ إِلَى الْعَمَلِ بِالْحَافِلَةِ', 'adhhabu ilā l-ʿamali bi-l-ḥāfilati', 'I go to work by bus', { note: 'bi- = by, with.' }),
    w('rt-return', 'أَعُودُ إِلَى الْبَيْتِ مَسَاءً', 'aʿūdu ilā l-bayti masāʾan', 'I come back home in the evening'),
    w('rt-sleep', 'أَنَامُ فِي السَّاعَةِ الْعَاشِرَةِ', 'anāmu fī s-sāʿati l-ʿāshirati', 'I go to sleep at ten'),
    w('rt-everyday', 'كُلَّ يَوْمٍ', 'kulla yawmin', 'every day'),
    w('rt-week', 'أُسْبُوعٌ', 'usbūʿun', 'week'),
    w('rt-month', 'شَهْرٌ', 'shahrun', 'month'),
    w('rt-year', 'سَنَةٌ', 'sanatun', 'year'),
    w('rt-like', 'أُحِبُّ الْقَهْوَةَ', 'uḥibbu l-qahwata', 'I like coffee', { speak: true }),
  ],
  u20: [
    w('fu-tomorrow', 'غَدًا', 'ghadan', 'tomorrow'),
    w('fu-will-go', 'سَأَذْهَبُ غَدًا', 'sa-adhhabu ghadan', 'I will go tomorrow', { note: 'sa- on the front of a present verb = will.' }),
    w('fu-travel', 'سَأُسَافِرُ الشَّهْرَ الْقَادِمَ', 'sa-usāfiru sh-shahra l-qādima', 'I will travel next month', { note: 'usāfiru, not asāfiru: verbs like sāfara start the present with u-.' }),
    w('fu-sawfa', 'سَوْفَ أَتَّصِلُ بِكَ لَاحِقًا', 'sawfa attaṣilu bika lāḥiqan', 'I will call you later', { note: 'sawfa = will, a separate word; a little more formal than sa-.' }),
    w('fu-what', 'مَاذَا سَتَفْعَلُ غَدًا؟', 'mādhā sa-tafʿalu ghadan?', 'What will you do tomorrow?', { speak: true }),
    w('fu-lan', 'لَنْ أَذْهَبَ', 'lan adhhaba', 'I won’t go', { note: 'lan = will not. The verb after it ends in -a.' }),
    w('fu-want-learn', 'أُرِيدُ أَنْ أَتَعَلَّمَ', 'urīdu an ataʿallama', 'I want to learn', { note: 'an + verb ending in -a = to …' }),
    w('fu-can', 'أَسْتَطِيعُ أَنْ أَتَكَلَّمَ بِالْعَرَبِيَّةِ', 'astaṭīʿu an atakallama bi-l-ʿarabiyyati', 'I can speak Arabic', { speak: true }),
    w('fu-cant', 'لَا أَسْتَطِيعُ', 'lā astaṭīʿu', 'I can’t'),
    w('fu-must', 'يَجِبُ أَنْ أَدْرُسَ', 'yajibu an adrusa', 'I have to study'),
    w('fu-invite', 'هَلْ تُرِيدُ أَنْ تَذْهَبَ مَعَنَا؟', 'hal turīdu an tadhhaba maʿanā?', 'Do you want to come with us?', { speak: true }),
    w('fu-pleasure', 'بِكُلِّ سُرُورٍ', 'bi-kulli surūrin', 'with pleasure', { speak: true }),
    w('fu-maybe', 'رُبَّمَا', 'rubbamā', 'maybe'),
    w('fu-ticket', 'تَذْكِرَةٌ إِلَى الْقَاهِرَةِ', 'tadhkiratun ilā l-qāhirati', 'a ticket to Cairo'),
    w('fu-price', 'كَمِ السِّعْرُ؟', 'kami s-siʿru?', 'How much is it?', { speak: true }),
  ],
  u21: [
    w('ps-market', 'ذَهَبْتُ إِلَى السُّوقِ', 'dhahabtu ilā s-sūqi', 'I went to the market'),
    w('ps-visit', 'زُرْتُ صَدِيقِي الْأُسْبُوعَ الْمَاضِيَ', 'zurtu ṣadīqī l-usbūʿa l-māḍiya', 'I visited my friend last week', { note: 'zurtu: verbs with a long ā in the middle (zāra) shorten it before -tu.' }),
    w('ps-finish', 'اِنْتَهَيْتُ مِنَ الْعَمَلِ', 'intahaytu mina l-ʿamali', 'I finished work'),
    w('ps-born', 'وُلِدَ فِي مِصْرَ', 'wulida fī miṣra', 'he was born in Egypt', { note: 'u–i vowels on a past verb make it passive: walada (gave birth) → wulida (was born).' }),
    w('ps-ago', 'قَبْلَ سَنَتَيْنِ', 'qabla sanatayni', 'two years ago'),
    w('ps-since', 'مُنْذُ', 'mundhu', 'since, for (a time)'),
    w('ps-then', 'ثُمَّ', 'thumma', 'then, after that'),
    w('kn-was', 'كَانَ الْجَوُّ جَمِيلًا', 'kāna l-jawwu jamīlan', 'The weather was beautiful', { note: 'After kāna the description ends in -an.' }),
    w('kn-i-was', 'كُنْتُ مَرِيضًا', 'kuntu marīḍan', 'I was ill'),
    w('kn-had', 'كَانَ عِنْدِي وَقْتٌ', 'kāna ʿindī waqtun', 'I had time', { note: 'kāna + ʿindī = had.' }),
    w('kn-hadnt', 'لَمْ يَكُنْ عِنْدِي وَقْتٌ', 'lam yakun ʿindī waqtun', 'I didn’t have time'),
    w('kn-became', 'أَصْبَحْتُ مُسْتَعِدًّا', 'aṣbaḥtu mustaʿiddan', 'I became ready', { note: 'aṣbaḥa (became) works like kāna.' }),
    w('kn-still', 'مَا زِلْتُ أَدْرُسُ', 'mā ziltu adrusu', 'I’m still studying'),
    w('kn-laysa', 'هٰذَا لَيْسَ غَالِيًا', 'hādhā laysa ghāliyan', 'This isn’t expensive', { note: 'laysa = is not. It also takes -an.' }),
    w('kn-layla', 'زَارَتْ لَيْلَى جَدَّتَهَا', 'zārat laylā jaddatahā', 'Layla visited her grandmother'),
  ],
  u22: [
    w('lk-because', 'لِأَنَّ', 'li-anna', 'because'),
    w('lk-because-ill', 'لَا أَذْهَبُ لِأَنَّنِي مَرِيضٌ', 'lā adhhabu li-annanī marīḍun', 'I’m not going because I’m ill', { note: 'li-anna + -nī = because I.' }),
    w('lk-alladhi', 'الَّذِي', 'alladhī', 'who, which (for a masculine noun)'),
    w('lk-allati', 'الَّتِي', 'allatī', 'who, which (for a feminine noun)'),
    w('lk-man-know', 'الرَّجُلُ الَّذِي أَعْرِفُهُ طَبِيبٌ', 'ar-rajulu lladhī aʿrifuhu ṭabībun', 'The man I know is a doctor', { note: 'Arabic repeats the person as -hu (him): the man who I know him.' }),
    w('lk-city-live', 'الْمَدِينَةُ الَّتِي أَسْكُنُ فِيهَا كَبِيرَةٌ', 'al-madīnatu llatī askunu fīhā kabīratun', 'The city I live in is big'),
    w('lk-when', 'عِنْدَمَا كُنْتُ صَغِيرًا', 'ʿindamā kuntu ṣaghīran', 'when I was young', { note: 'ʿindamā is “when” in a statement; matā asks “when?”.' }),
    w('lk-if', 'إِذَا كَانَ عِنْدَكَ وَقْتٌ', 'idhā kāna ʿindaka waqtun', 'if you have time'),
    w('lk-but', 'لٰكِنَّ', 'lākinna', 'but'),
    w('lk-or', 'أَوْ', 'aw', 'or'),
    w('lk-also', 'أَيْضًا', 'ayḍan', 'also, too'),
    w('lk-so', 'لِذٰلِكَ', 'li-dhālika', 'so, that’s why'),
    w('lk-before', 'قَبْلَ أَنْ', 'qabla an', 'before (doing)'),
    w('lk-after', 'بَعْدَ أَنْ', 'baʿda an', 'after (doing)'),
    w('lk-think', 'أَعْتَقِدُ أَنَّ', 'aʿtaqidu anna', 'I think that'),
  ],
  u23: [
    w('vf-allama', 'الْمُعَلِّمُ يُعَلِّمُ الطُّلَّابَ', 'al-muʿallimu yuʿallimu ṭ-ṭullāba', 'The teacher teaches the students', { note: 'Form II doubles the middle letter: ʿalima (knew) → ʿallama (taught, made know).' }),
    w('vf-saada', 'سَاعَدَنِي صَدِيقِي', 'sāʿadanī ṣadīqī', 'My friend helped me', { note: 'Form III adds ā after the first letter: doing something with or to someone.' }),
    w('vf-arsala', 'أَرْسَلْتُ رِسَالَةً', 'arsaltu risālatan', 'I sent a message', { note: 'Form IV adds a- in front: often “make something happen”.' }),
    w('vf-taallama', 'أَتَعَلَّمُ الْعَرَبِيَّةَ', 'ataʿallamu l-ʿarabiyyata', 'I’m learning Arabic', { note: 'Form V = ta- + Form II: ʿallama (taught) → taʿallama (learned, taught oneself).' }),
    w('vf-taawana', 'نَتَعَاوَنُ فِي الْعَمَلِ', 'nataʿāwanu fī l-ʿamali', 'We work together at work', { note: 'Form VI = ta- + Form III: doing something to each other.' }),
    w('vf-inqataa', 'اِنْقَطَعَتِ الْكَهْرَبَاءُ', 'inqaṭaʿati l-kahrabāʾu', 'The electricity went off', { note: 'Form VII adds in-: something happens to the subject.' }),
    w('vf-turn', 'اِنْعَطِفْ يَسَارًا', 'inʿaṭif yasāran', 'Turn left'),
    w('vf-meet', 'نَلْتَقِي كُلَّ أُسْبُوعٍ', 'naltaqī kulla usbūʿin', 'We meet every week', { note: 'Form VIII puts t after the first root letter: l-q-y → iltaqā.' }),
    w('vf-ijtima', 'اِجْتَمَعَ الطُّلَّابُ', 'ijtamaʿa ṭ-ṭullābu', 'The students got together'),
    w('vf-use', 'يَسْتَخْدِمُ الْحَاسُوبَ', 'yastakhdimu l-ḥāsūba', 'He uses the computer', { note: 'Form X adds ista-: often “seek or use”: khadama (served) → istakhdama (used).' }),
    w('vf-muallim', 'مُعَلِّمٌ', 'muʿallimun', 'teacher (one who teaches)', { note: 'mu- + the present stem gives the doer of Forms II–X.' }),
    w('vf-mutaallim', 'مُتَعَلِّمٌ', 'mutaʿallimun', 'learner'),
    w('vf-mustakhdim', 'مُسْتَخْدِمٌ', 'mustakhdimun', 'user'),
  ],
  u24: [
    w('sg-noentry', 'الدُّخُولُ مَمْنُوعٌ', 'ad-dukhūlu mamnūʿun', 'No entry'),
    w('sg-nosmoke', 'مَمْنُوعُ التَّدْخِينِ', 'mamnūʿu t-tadkhīni', 'No smoking'),
    w('sg-open', 'مَفْتُوحٌ', 'maftūḥun', 'open'),
    w('sg-closed', 'مُغْلَقٌ', 'mughlaqun', 'closed'),
    w('sg-entrance', 'مَدْخَلٌ', 'madkhalun', 'entrance'),
    w('sg-push', 'اِدْفَعْ', 'idfaʿ', 'push'),
    w('sg-pull', 'اِسْحَبْ', 'isḥab', 'pull'),
    w('sg-toilets', 'دَوْرَةُ الْمِيَاهِ', 'dawratu l-miyāhi', 'toilets'),
    w('sg-pharmacy', 'صَيْدَلِيَّةٌ', 'ṣaydaliyyatun', 'pharmacy'),
    w('sg-emergency', 'طَوَارِئُ', 'ṭawāriʾu', 'emergency'),
    w('sg-hours', 'الْمَكْتَبُ مَفْتُوحٌ مِنَ التَّاسِعَةِ إِلَى الْخَامِسَةِ', 'al-maktabu maftūḥun mina t-tāsiʿati ilā l-khāmisati', 'The office is open from nine to five'),
    w('sg-opendoor', 'اِفْتَحِ الْبَابَ', 'iftaḥi l-bāba', 'Open the door'),
    w('ms-late', 'سَأَتَأَخَّرُ عَشْرَ دَقَائِقَ', 'sa-ataʾakhkharu ʿashra daqāʾiqa', 'I’ll be ten minutes late'),
    w('ms-arrived', 'وَصَلْتُ', 'waṣaltu', 'I’ve arrived'),
    w('ms-callme', 'اِتَّصِلْ بِي', 'ittaṣil bī', 'call me'),
    w('ms-wrote', 'كَتَبَ الرَّجُلُ رِسَالَةً', 'kataba r-rajulu risālatan', 'The man wrote a letter'),
  ],
  u25: [
    w('wk-company', 'أَعْمَلُ فِي شَرِكَةٍ', 'aʿmalu fī sharikatin', 'I work for a company'),
    w('wk-meeting', 'عِنْدِي اِجْتِمَاعٌ الْيَوْمَ', 'ʿindī ijtimāʿun al-yawma', 'I have a meeting today', { note: 'ijtimāʿ is the verbal noun of ijtamaʿa (Form VIII).' }),
    w('wk-appointment', 'مَوْعِدٌ', 'mawʿidun', 'appointment'),
    w('wk-manager', 'مُدِيرٌ', 'mudīrun', 'manager, director'),
    w('wk-colleague', 'زَمِيلٌ', 'zamīlun', 'colleague, classmate'),
    w('wk-opinion', 'فِي رَأْيِي', 'fī raʾyī', 'in my opinion', { speak: true }),
    w('wk-agree', 'أُوَافِقُ', 'uwāfiqu', 'I agree'),
    w('wk-disagree', 'لَا أُوَافِقُ', 'lā uwāfiqu', 'I don’t agree'),
    w('wk-lecture', 'مُحَاضَرَةٌ', 'muḥāḍaratun', 'lecture'),
    w('wk-exam', 'اِمْتِحَانٌ', 'imtiḥānun', 'exam'),
    w('wk-homework', 'وَاجِبٌ', 'wājibun', 'homework; duty'),
    w('wk-graduated', 'تَخَرَّجْتُ', 'takharrajtu', 'I graduated'),
    w('wk-email-open', 'تَحِيَّةً طَيِّبَةً وَبَعْدُ', 'taḥiyyatan ṭayyibatan wa-baʿdu', 'Greetings (formal opening of a letter)', { note: 'Word for word: a good greeting, and after that. Then the message starts.' }),
    w('wk-email-close', 'مَعَ أَطْيَبِ التَّحِيَّاتِ', 'maʿa aṭyabi t-taḥiyyāti', 'With best wishes (letter ending)'),
    w('wk-please', 'أَرْجُو أَنْ', 'arjū an', 'I would ask you to, please (formal)'),
  ],
  u26: [
    w('nw-gov', 'الْحُكُومَةُ', 'al-ḥukūmatu', 'the government'),
    w('nw-president', 'رَئِيسٌ', 'raʾīsun', 'president, head'),
    w('nw-minister', 'وَزِيرٌ', 'wazīrun', 'minister'),
    w('nw-state', 'دَوْلَةٌ', 'dawlatun', 'state, country'),
    w('nw-world', 'الْعَالَمُ', 'al-ʿālamu', 'the world'),
    w('nw-economy', 'اِقْتِصَادٌ', 'iqtiṣādun', 'economy'),
    w('nw-elections', 'اِنْتِخَابَاتٌ', 'intikhābātun', 'elections'),
    w('nw-conference', 'مُؤْتَمَرٌ', 'muʾtamarun', 'conference'),
    w('nw-said', 'قَالَ', 'qāla', 'he said'),
    w('nw-announced', 'أَعْلَنَتِ الْحُكُومَةُ عَنْ خُطَّةٍ جَدِيدَةٍ', 'aʿlanati l-ḥukūmatu ʿan khuṭṭatin jadīdatin', 'The government announced a new plan', { note: 'News sentences usually start with the verb.' }),
    w('nw-according', 'وَفْقًا لِـ', 'wafqan li-', 'according to'),
    w('nw-addition', 'بِالْإِضَافَةِ إِلَى', 'bi-l-iḍāfati ilā', 'in addition to'),
    w('nw-despite', 'عَلَى الرَّغْمِ مِنْ', 'ʿalā r-raghmi min', 'despite'),
    w('nw-during', 'خِلَالَ', 'khilāla', 'during'),
  ],
  u27: [
    w('rp-didnt', 'عَفْوًا، لَمْ أَفْهَمْ', 'ʿafwan, lam afham', 'Sorry, I didn’t understand', { speak: true }),
    w('rp-repeat', 'هَلْ يُمْكِنُ أَنْ تُعِيدَ؟', 'hal yumkinu an tuʿīda?', 'Could you say that again?', { speak: true }),
    w('rp-slowly', 'تَكَلَّمْ بِبُطْءٍ مِنْ فَضْلِكَ', 'takallam bi-buṭʾin min faḍlika', 'Speak slowly, please', { speak: true }),
    w('rp-notfast', 'لَا تَتَكَلَّمْ بِسُرْعَةٍ', 'lā tatakallam bi-surʿatin', 'Don’t speak quickly'),
    w('rp-mean', 'مَاذَا تَقْصِدُ؟', 'mādhā taqṣidu?', 'What do you mean?'),
    w('rp-howsay', 'كَيْفَ أَقُولُ هٰذَا بِالْعَرَبِيَّةِ؟', 'kayfa aqūlu hādhā bi-l-ʿarabiyyati?', 'How do I say this in Arabic?', { speak: true }),
    w('rp-yani', 'يَعْنِي', 'yaʿnī', 'I mean; that is', { note: 'Heard in every dialect as a filler, like “like” or “you know”.' }),
    w('rp-honestly', 'بِصَرَاحَةٍ', 'bi-ṣarāḥatin', 'honestly'),
    w('rp-btw', 'عَلَى فِكْرَةٍ', 'ʿalā fikratin', 'by the way'),
    w('rp-ofcourse', 'طَبْعًا', 'ṭabʿan', 'of course'),
    w('rp-nobother', 'لَا بَأْسَ', 'lā baʾsa', 'no problem, it’s fine'),
    w('rp-help', 'أَحْتَاجُ إِلَى مُسَاعَدَةٍ', 'aḥtāju ilā musāʿadatin', 'I need help'),
    w('rp-think', 'مَا رَأْيُكَ؟', 'mā raʾyuka?', 'What do you think?', { speak: true }),
    w('rp-right', 'صَحِيحٌ', 'ṣaḥīḥun', 'right, true'),
  ],
  u28: [
    w('md-learning', 'تَعَلُّمٌ', 'taʿallumun', 'learning', { note: 'The verbal noun (maṣdar) of taʿallama.' }),
    w('md-reading', 'قِرَاءَةٌ', 'qirāʾatun', 'reading'),
    w('md-writing', 'كِتَابَةٌ', 'kitābatun', 'writing'),
    w('md-listening', 'اِسْتِمَاعٌ', 'istimāʿun', 'listening'),
    w('md-conversation', 'مُحَادَثَةٌ', 'muḥādathatun', 'conversation'),
    w('md-translation', 'تَرْجَمَةٌ', 'tarjamatun', 'translation'),
    w('md-understanding', 'فَهْمٌ', 'fahmun', 'understanding'),
    w('md-memorising', 'حِفْظٌ', 'ḥifẓun', 'memorising', { note: 'Also used for learning the Qur’an by heart.' }),
    w('md-practice', 'مُمَارَسَةٌ', 'mumārasatun', 'practice'),
    w('md-regularly', 'بِانْتِظَامٍ', 'bi-ntiẓāmin', 'regularly'),
    w('md-needs-time', 'تَعَلُّمُ اللُّغَةِ يَحْتَاجُ إِلَى وَقْتٍ', 'taʿallumu l-lughati yaḥtāju ilā waqtin', 'Learning a language takes time'),
    w('md-useful', 'الْقِرَاءَةُ مُفِيدَةٌ', 'al-qirāʾatu mufīdatun', 'Reading is useful'),
    w('md-important', 'مِنَ الْمُهِمِّ أَنْ', 'mina l-muhimmi an', 'it’s important to'),
    w('md-notonly', 'لَا … فَقَطْ', 'lā … faqaṭ', 'not … only'),
  ],
});

const NEW_UNITS = [
  { id: 'u19', title: 'Days, time and your routine', goal: 'Say what you do each day and when', words: 'u19', req: 'u18', level: 'A2',
    intro: 'The days of the week are mostly numbers (al-aḥad, the first; al-ithnayn, the second) and Friday is the day of gathering. Clock times use ordinals: as-sāʿa ath-thālitha, the third hour.' },
  { id: 'u20', title: 'Plans: will, want, can, must', goal: 'Talk about the future and invite someone', words: 'u20', req: 'u19', level: 'A2',
    intro: 'sa- or sawfa in front of a present verb means “will”; lan means “won’t”. Want, can and must are followed by an + a verb ending in -a: urīdu an ataʿallama, I want to learn.' },
  { id: 'u21', title: 'What happened: kāna, lam and time words', goal: 'Tell a short story in the past', words: 'u21', req: 'u20', level: 'A2',
    intro: 'kāna (was) and laysa (is not) make the description after them end in -an: kāna l-jawwu jamīlan. With ʿindī, kāna gives “had”. Time words fix the story: last week, two years ago, since.' },
  { id: 'u22', title: 'Linking ideas: because, who, when, if', goal: 'Join two ideas into one sentence', words: 'u22', req: 'u21', level: 'A2',
    intro: 'alladhī and allatī join a noun to more information (the man who…), and Arabic repeats the noun as a pronoun inside: the man who I know him. li-anna (because) takes a pronoun ending: li-annanī, because I.' },
  { id: 'u23', title: 'Verb forms II–X', goal: 'Recognise a verb’s form and guess its meaning', words: 'u23', req: 'u22', level: 'B1',
    intro: 'The same root goes through about ten verb patterns, and each one shifts the meaning in a predictable way: ʿalima (knew), ʿallama (taught), taʿallama (learned). The Verb forms page in the Library has the whole table.' },
  { id: 'u24', title: 'Signs, notices and messages', goal: 'Read signs and send a short message', words: 'u24', req: 'u23', level: 'B1',
    intro: 'Signs use the shortest forms of everything: a verbal noun with mamnūʿ (forbidden), single commands (idfaʿ, push), and adjectives with no verb (maftūḥ, open).' },
  { id: 'u25', title: 'Work and study', goal: 'Talk about your studies and write a formal email', words: 'u25', req: 'u24', level: 'B1',
    intro: 'Formal emails open with taḥiyyatan ṭayyibatan wa-baʿdu and close with maʿa aṭyabi t-taḥiyyāt. In meetings and seminars you need fī raʾyī (in my opinion) and uwāfiqu (I agree).' },
  { id: 'u26', title: 'News and society', goal: 'Follow a simple news headline', words: 'u26', req: 'u25', level: 'B1',
    intro: 'These are among the most frequent words in Arabic newspapers. News sentences usually start with the verb (aʿlanati l-ḥukūma, the government announced) and lean on linking phrases like wafqan li- and ʿalā r-raghmi min.' },
  { id: 'u27', title: 'Keeping a conversation going', goal: 'Rescue a conversation when you get lost', words: 'u27', req: 'u26', level: 'B1', speakFocus: true,
    intro: 'Fluent speakers are not people who never get lost: they ask for a repeat, check meaning and fill pauses. yaʿnī, ṭabʿan and lā baʾsa work in Fuṣḥā and every dialect.' },
  { id: 'u28', title: 'Independent Arabic: verbal nouns', goal: 'Read a short opinion text on your own', words: 'u28', req: 'u27', level: 'B1',
    intro: 'Every verb has a noun for the action (the maṣdar): taʿallama → taʿallum, learning. Formal writing is built from them, which is why articles and textbooks feel “noun-heavy”.' },
];

/* Grammar reference: every topic links to the units that teach it. */
const GRAMMAR = [
  { id: 'g-script', level: 'Pre-A1', title: 'The script and its four shapes', units: ['u1', 'u2', 'u4'],
    sum: 'Arabic runs right to left and letters join. Most letters have four shapes (alone, start, middle, end); six never join the letter after them: ا د ذ ر ز و. Short vowels are small marks, and most printed Arabic leaves them out.',
    ex: [['بـ ـبـ ـب ب', 'b', 'one letter, four shapes'], ['بَاب', 'bāb', 'door: ا doesn’t join the next letter']] },
  { id: 'g-marks', level: 'Pre-A1', title: 'Vowel marks, sukūn and shadda', units: ['u5'],
    sum: 'Fatḥa (a), kasra (i) and ḍamma (u) are the short vowels; sukūn means no vowel; shadda doubles the letter. Tanwīn (-an, -in, -un) marks an indefinite noun.',
    ex: [['كَتَبَ', 'kataba', 'he wrote'], ['مُدَرِّس', 'mudarris', 'teacher: shadda doubles r']] },
  { id: 'g-al', level: 'A1', title: '“The” (al-) and sun letters', units: ['u5'],
    sum: 'al- makes a noun definite. Before the 14 “sun letters” (t, th, d, dh, r, z, s, sh, ṣ, ḍ, ṭ, ẓ, l, n) the l is not said and the next letter is doubled.',
    ex: [['الْقَمَر', 'al-qamar', 'the moon: moon letter, l is said'], ['الشَّمْس', 'ash-shams', 'the sun: sun letter, l disappears']] },
  { id: 'g-nominal', level: 'A1', title: 'Sentences with no “is”', units: ['u8', 'u11'],
    sum: 'In the present, Arabic has no word for “is”. Put the subject first, then what you say about it: a definite noun + an indefinite adjective is a full sentence.',
    ex: [['الْبَيْتُ كَبِيرٌ', 'al-baytu kabīrun', 'The house is big'], ['أَنَا طَالِبٌ', 'anā ṭālibun', 'I am a student']] },
  { id: 'g-gender', level: 'A1', title: 'Gender and agreement', units: ['u8', 'u11'],
    sum: 'Every noun is masculine or feminine; most feminine nouns end in ة. Adjectives come after the noun and copy its gender and its al-.',
    ex: [['طَالِبٌ جَدِيدٌ', 'ṭālibun jadīdun', 'a new (male) student'], ['الطَّالِبَةُ الْجَدِيدَةُ', 'aṭ-ṭālibatu l-jadīdatu', 'the new (female) student']] },
  { id: 'g-idafa', level: 'A1', title: 'Iḍāfa: “of” and possession', units: ['u16'],
    sum: 'Put two nouns side by side: the thing first, with no al-, then its owner. Only the last noun can take al- or a pronoun ending.',
    ex: [['بَابُ الْبَيْتِ', 'bābu l-bayti', 'the door of the house'], ['كِتَابُ الطَّالِبِ', 'kitābu ṭ-ṭālibi', 'the student’s book']] },
  { id: 'g-suffix', level: 'A1', title: 'Pronoun endings', units: ['u8', 'u16'],
    sum: 'Short endings attach to nouns (my, your), prepositions (to me, with him) and verbs (helped me). -ī my, -ka/-ki your, -hu his, -hā her, -nā our.',
    ex: [['كِتَابِي', 'kitābī', 'my book'], ['سَاعَدَنِي', 'sāʿadanī', 'he helped me']] },
  { id: 'g-past', level: 'A1', title: 'The past tense', units: ['u9', 'u21'],
    sum: 'Start from the “he” form (kataba) and change the ending for the person: katab-tu I, katab-at she, katab-nā we, katab-ū they.',
    ex: [['كَتَبْتُ', 'katabtu', 'I wrote'], ['كَتَبَتْ', 'katabat', 'she wrote']] },
  { id: 'g-present', level: 'A1', title: 'The present tense', units: ['u17'],
    sum: 'Prefixes show the person: a- I, ta- you or she, ya- he, na- we. Some forms add an ending too: -īna (you, to a woman), -ūna (they).',
    ex: [['أَكْتُبُ', 'aktubu', 'I write'], ['يَكْتُبُونَ', 'yaktubūna', 'they write']] },
  { id: 'g-neg', level: 'A2', title: 'Saying “not”', units: ['u17', 'u20', 'u21'],
    sum: 'Each time has its own “not”: lā + present (don’t), lam + present (didn’t), lan + present (won’t), laysa for “is not”, and mā with the past in speech.',
    ex: [['لَا أَعْرِفُ', 'lā aʿrifu', 'I don’t know'], ['لَمْ أَذْهَبْ', 'lam adhhab', 'I didn’t go'], ['لَنْ أَذْهَبَ', 'lan adhhaba', 'I won’t go']] },
  { id: 'g-future', level: 'A2', title: 'The future, and “want / can / must”', units: ['u17', 'u20'],
    sum: 'sa- (joined) or sawfa (separate) before a present verb means “will”. urīdu (want), astaṭīʿu (can) and yajibu (must) are followed by an + a verb ending in -a.',
    ex: [['سَأُسَافِرُ', 'sa-usāfiru', 'I will travel'], ['أُرِيدُ أَنْ أَتَعَلَّمَ', 'urīdu an ataʿallama', 'I want to learn']] },
  { id: 'g-kana', level: 'A2', title: 'kāna and its sisters', units: ['u21'],
    sum: 'kāna (was), laysa (is not), aṣbaḥa (became) and mā zāla (still) take a subject and a description, and the description ends in -an.',
    ex: [['كَانَ الْجَوُّ جَمِيلًا', 'kāna l-jawwu jamīlan', 'The weather was beautiful'], ['لَيْسَ غَالِيًا', 'laysa ghāliyan', 'It isn’t expensive']] },
  { id: 'g-plural', level: 'A2', title: 'Plurals and the dual', units: ['u15'],
    sum: 'Two of something adds -āni. Some plurals add -ūna (men) or -āt (women, many things); most nouns have a “broken” plural that changes the vowels inside, and must be learned with the noun.',
    ex: [['كِتَابٌ ← كُتُبٌ', 'kitāb → kutub', 'book → books'], ['مُعَلِّمُونَ', 'muʿallimūna', 'teachers (m)']] },
  { id: 'g-compare', level: 'A2', title: 'Comparing: the afʿal pattern', units: ['u18'],
    sum: 'One pattern gives “bigger” and “biggest”: kabīr → akbar. Add min for “than”; put it before an indefinite noun for “the …-est”.',
    ex: [['أَكْبَرُ مِنْ', 'akbaru min', 'bigger than'], ['أَكْبَرُ مَدِينَةٍ', 'akbaru madīnatin', 'the biggest city']] },
  { id: 'g-relative', level: 'A2', title: 'Relative clauses: alladhī, allatī', units: ['u22'],
    sum: 'alladhī (masculine) and allatī (feminine) join a definite noun to more information. Inside, Arabic repeats the noun as a pronoun. An indefinite noun takes no alladhī at all.',
    ex: [['الرَّجُلُ الَّذِي أَعْرِفُهُ', 'ar-rajulu lladhī aʿrifuhu', 'the man (whom) I know'], ['الْمَدِينَةُ الَّتِي أَسْكُنُ فِيهَا', 'al-madīnatu llatī askunu fīhā', 'the city I live in']] },
  { id: 'g-roots', level: 'A1', title: 'Roots and patterns', units: ['u7'],
    sum: 'Most words are a 3-letter root poured into a pattern. The root carries the meaning (k-t-b: writing); the pattern says what kind of word it is (fāʿil: the doer, mafʿal: the place).',
    ex: [['كَاتِب', 'kātib', 'writer'], ['مَكْتَب', 'maktab', 'office, desk']] },
  { id: 'g-forms', level: 'B1', title: 'Verb forms I–X', units: ['u23'],
    sum: 'Each root can take about ten verb patterns, and each pattern shifts the meaning: causing (II, IV), doing with someone (III), to oneself or each other (V, VI), happening to (VII), seeking or using (X). See the Verb forms page.',
    ex: [['عَلِمَ / عَلَّمَ / تَعَلَّمَ', 'ʿalima / ʿallama / taʿallama', 'knew / taught / learned']] },
  { id: 'g-masdar', level: 'B1', title: 'Verbal nouns (maṣdar)', units: ['u25', 'u28'],
    sum: 'Every verb has a noun for the action itself. Forms II–X make it by pattern (taʿlīm, taʿallum, istikhdām); Form I verbs each have their own, to learn with the verb.',
    ex: [['تَعَلُّمُ اللُّغَةِ', 'taʿallumu l-lughati', 'learning the language'], ['اِجْتِمَاعٌ', 'ijtimāʿun', 'a meeting']] },
  { id: 'g-case', level: 'B2', title: 'Case endings and moods', units: [],
    sum: 'Careful Fuṣḥā marks a noun’s role with its last vowel: -u for the subject, -a for the object, -i after a preposition or in an iḍāfa. Verbs end in -u normally, -a after an and lan, and lose the vowel after lam and in commands. Speech mostly drops all of this; reading and the Qur’an keep it.',
    ex: [['فِي الْبَيْتِ', 'fī l-bayti', 'in the house: -i after fī'], ['لَنْ أَذْهَبَ', 'lan adhhaba', 'won’t go: -a after lan']] },
];

/* The ten verb forms with one common verb each: past, present, verbal noun, doer. */
const VFORMS = [
  { n: 'I', p: ['فَعَلَ', 'يَفْعَلُ', '—', 'فَاعِل'], m: 'The basic meaning', ex: ['كَتَبَ', 'يَكْتُبُ', 'كِتَابَة', 'كَاتِب'], tr: 'kataba, yaktubu, kitāba, kātib', en: 'to write' },
  { n: 'II', p: ['فَعَّلَ', 'يُفَعِّلُ', 'تَفْعِيل', 'مُفَعِّل'], m: 'Make someone do it; do it intensely', ex: ['عَلَّمَ', 'يُعَلِّمُ', 'تَعْلِيم', 'مُعَلِّم'], tr: 'ʿallama, yuʿallimu, taʿlīm, muʿallim', en: 'to teach (make know)' },
  { n: 'III', p: ['فَاعَلَ', 'يُفَاعِلُ', 'مُفَاعَلَة', 'مُفَاعِل'], m: 'Do it with or to someone', ex: ['سَاعَدَ', 'يُسَاعِدُ', 'مُسَاعَدَة', 'مُسَاعِد'], tr: 'sāʿada, yusāʿidu, musāʿada, musāʿid', en: 'to help' },
  { n: 'IV', p: ['أَفْعَلَ', 'يُفْعِلُ', 'إِفْعَال', 'مُفْعِل'], m: 'Cause it to happen', ex: ['أَرْسَلَ', 'يُرْسِلُ', 'إِرْسَال', 'مُرْسِل'], tr: 'arsala, yursilu, irsāl, mursil', en: 'to send' },
  { n: 'V', p: ['تَفَعَّلَ', 'يَتَفَعَّلُ', 'تَفَعُّل', 'مُتَفَعِّل'], m: 'Form II done to yourself', ex: ['تَعَلَّمَ', 'يَتَعَلَّمُ', 'تَعَلُّم', 'مُتَعَلِّم'], tr: 'taʿallama, yataʿallamu, taʿallum, mutaʿallim', en: 'to learn' },
  { n: 'VI', p: ['تَفَاعَلَ', 'يَتَفَاعَلُ', 'تَفَاعُل', 'مُتَفَاعِل'], m: 'Do it to each other', ex: ['تَعَاوَنَ', 'يَتَعَاوَنُ', 'تَعَاوُن', 'مُتَعَاوِن'], tr: 'taʿāwana, yataʿāwanu, taʿāwun, mutaʿāwin', en: 'to cooperate' },
  { n: 'VII', p: ['اِنْفَعَلَ', 'يَنْفَعِلُ', 'اِنْفِعَال', 'مُنْفَعِل'], m: 'It happens to the subject', ex: ['اِنْقَطَعَ', 'يَنْقَطِعُ', 'اِنْقِطَاع', 'مُنْقَطِع'], tr: 'inqaṭaʿa, yanqaṭiʿu, inqiṭāʿ, munqaṭiʿ', en: 'to be cut off' },
  { n: 'VIII', p: ['اِفْتَعَلَ', 'يَفْتَعِلُ', 'اِفْتِعَال', 'مُفْتَعِل'], m: 'Often: do it for yourself, or together', ex: ['اِجْتَمَعَ', 'يَجْتَمِعُ', 'اِجْتِمَاع', 'مُجْتَمِع'], tr: 'ijtamaʿa, yajtamiʿu, ijtimāʿ, mujtamiʿ', en: 'to meet, gather' },
  { n: 'IX', p: ['اِفْعَلَّ', 'يَفْعَلُّ', 'اِفْعِلَال', 'مُفْعَلّ'], m: 'Colours and defects only; rare', ex: ['اِحْمَرَّ', 'يَحْمَرُّ', 'اِحْمِرَار', 'مُحْمَرّ'], tr: 'iḥmarra, yaḥmarru, iḥmirār, muḥmarr', en: 'to turn red' },
  { n: 'X', p: ['اِسْتَفْعَلَ', 'يَسْتَفْعِلُ', 'اِسْتِفْعَال', 'مُسْتَفْعِل'], m: 'Seek it, or consider something so', ex: ['اِسْتَخْدَمَ', 'يَسْتَخْدِمُ', 'اِسْتِخْدَام', 'مُسْتَخْدِم'], tr: 'istakhdama, yastakhdimu, istikhdām, mustakhdim', en: 'to use' },
];

/* A2–B1 stories. The first four grow Rihla's short readings into full texts. */
STORIES.push(
  { id: 's-routine', t: 'Sami’s day', ar: 'يَوْمُ سَامِي', tag: 'fusha', req: 'u19',
    g: { 'سَامِي': 'Sami (a name)', 'أُفْطِرُ': 'I have breakfast', 'أَتَغَدَّى': 'I have lunch', 'أَقْرَأُ': 'I read', 'قَلِيلًا': 'a little', 'وَأَشْرَبُ': 'and I drink', 'الْوَاحِدَةِ': 'one (o’clock)', 'لَا أَعْمَلُ': 'I don’t work' },
    lines: [
      ['', 'اسْمِي سَامِي. أَسْتَيْقِظُ فِي السَّاعَةِ السَّابِعَةِ.', 'ismī sāmī. astayqiẓu fī s-sāʿati s-sābiʿati.', 'My name is Sami. I wake up at seven o’clock.'],
      ['', 'أُفْطِرُ وَأَشْرَبُ الْقَهْوَةَ. أُحِبُّ الْقَهْوَةَ!', 'ufṭiru wa-ashrabu l-qahwata. uḥibbu l-qahwata!', 'I have breakfast and drink coffee. I love coffee!'],
      ['', 'أَذْهَبُ إِلَى الْعَمَلِ بِالْحَافِلَةِ.', 'adhhabu ilā l-ʿamali bi-l-ḥāfilati.', 'I go to work by bus.'],
      ['', 'أَتَغَدَّى فِي السَّاعَةِ الْوَاحِدَةِ وَالنِّصْفِ.', 'ataghaddā fī s-sāʿati l-wāḥidati wa-n-niṣfi.', 'I have lunch at half past one.'],
      ['', 'أَعُودُ إِلَى الْبَيْتِ مَسَاءً، وَأَقْرَأُ قَلِيلًا.', 'aʿūdu ilā l-bayti masāʾan, wa-aqraʾu qalīlan.', 'I come home in the evening and read a little.'],
      ['', 'أَنَامُ فِي السَّاعَةِ الْعَاشِرَةِ.', 'anāmu fī s-sāʿati l-ʿāshirati.', 'I go to sleep at ten.'],
      ['', 'يَوْمَ الْجُمُعَةِ لَا أَعْمَلُ.', 'yawma l-jumuʿati lā aʿmalu.', 'On Friday I don’t work.'],
    ],
    qs: [['When does Sami wake up?', ['At seven', 'At ten', 'At half past one']], ['How does he get to work?', ['By bus', 'On foot', 'By car']], ['What does he do in the evening?', ['He reads a little', 'He drinks coffee', 'He goes to work']], ['Which day doesn’t he work?', ['Friday', 'Sunday', 'Monday']]] },
  { id: 's-visit', t: 'A visit to grandmother', ar: 'زِيَارَةُ الْجَدَّةِ', tag: 'fusha', req: 'u21',
    g: { 'لَيْلَى': 'Layla (a name)', 'جَلَسَتِ': 'sat (she/it)', 'الْعَائِلَةُ': 'the family', 'مَعًا': 'together', 'وَتَحَدَّثُوا': 'and they talked', 'عَنِ': 'about', 'طَبَخَتْ': 'she cooked', 'طَعَامًا': 'food', 'لَذِيذًا': 'delicious', 'سَعِيدَةً': 'happy (f)', 'الْمَاضِيَةِ': 'last (f)', 'جَدَّتَهَا': 'her grandmother', 'فَذَهَبَتْ': 'so she went', 'أَخِيهَا': 'her brother', 'تَزُرْ': 'visit (she), after lam', 'كَانَتِ': 'was (she)', 'جِدًّا': 'very', 'زَارَتْ': 'she visited' },
    lines: [
      ['', 'زَارَتْ لَيْلَى جَدَّتَهَا يَوْمَ الْجُمُعَةِ.', 'zārat laylā jaddatahā yawma l-jumuʿati.', 'Layla visited her grandmother on Friday.'],
      ['', 'كَانَ الْجَوُّ جَمِيلًا، فَذَهَبَتْ مَعَ أَخِيهَا.', 'kāna l-jawwu jamīlan, fa-dhahabat maʿa akhīhā.', 'The weather was beautiful, so she went with her brother.'],
      ['', 'طَبَخَتِ الْجَدَّةُ طَعَامًا لَذِيذًا.', 'ṭabakhati l-jaddatu ṭaʿāman ladhīdhan.', 'Grandmother cooked delicious food.'],
      ['', 'جَلَسَتِ الْعَائِلَةُ مَعًا وَتَحَدَّثُوا عَنِ الْأُسْبُوعِ.', 'jalasati l-ʿāʾilatu maʿan wa-taḥaddathū ʿani l-usbūʿi.', 'The family sat together and talked about the week.'],
      ['', 'لَمْ تَزُرْ لَيْلَى جَدَّتَهَا مُنْذُ شَهْرٍ.', 'lam tazur laylā jaddatahā mundhu shahrin.', 'Layla hadn’t visited her grandmother for a month.'],
      ['', 'لِذٰلِكَ كَانَتِ الْجَدَّةُ سَعِيدَةً جِدًّا.', 'li-dhālika kānati l-jaddatu saʿīdatan jiddan.', 'That’s why grandmother was very happy.'],
    ],
    qs: [['When did Layla visit?', ['On Friday', 'Yesterday', 'Last month']], ['Who went with her?', ['Her brother', 'Her mother', 'Her friend']], ['What did the family talk about?', ['The week', 'The food', 'The weather']], ['Why was grandmother so happy?', ['Layla hadn’t visited for a month', 'It was her birthday', 'The food was delicious']]] },
  { id: 's-library', t: 'A new library', ar: 'مَكْتَبَةٌ جَدِيدَةٌ', tag: 'fusha', req: 'u24',
    g: { 'اِفْتَتَحَتِ': 'opened (officially)', 'لِخِدْمَةِ': 'to serve', 'تُقَدِّمُ': 'offers', 'كُتُبًا': 'books', 'وَمَوَادَّ': 'and materials', 'رَقْمِيَّةً': 'digital', 'وَوِرَشَ': 'and workshops', 'عَمَلٍ': 'of work: workshops', 'السَّبْتِ': 'Saturday', 'مَجَّانًا': 'free of charge', 'مَفْتُوحَةٌ': 'open (f)', 'مُغْلَقَةٌ': 'closed (f)', 'يَسْتَطِيعُ': 'can (he)', 'الزُّوَّارُ': 'the visitors', 'يَسْتَخْدِمُوا': 'use (they)' },
    lines: [
      ['', 'اِفْتَتَحَتِ الْمَدِينَةُ مَكْتَبَةً جَدِيدَةً لِخِدْمَةِ الطُّلَّابِ.', 'iftataḥati l-madīnatu maktabatan jadīdatan li-khidmati ṭ-ṭullābi.', 'The city opened a new library to serve students.'],
      ['', 'تُقَدِّمُ الْمَكْتَبَةُ كُتُبًا وَمَوَادَّ رَقْمِيَّةً وَوِرَشَ عَمَلٍ.', 'tuqaddimu l-maktabatu kutuban wa-mawādda raqmiyyatan wa-wirasha ʿamalin.', 'The library offers books, digital materials and workshops.'],
      ['', 'الْمَكْتَبَةُ مَفْتُوحَةٌ مِنَ التَّاسِعَةِ إِلَى الْخَامِسَةِ.', 'al-maktabatu maftūḥatun mina t-tāsiʿati ilā l-khāmisati.', 'The library is open from nine to five.'],
      ['', 'يَوْمَ السَّبْتِ هِيَ مُغْلَقَةٌ.', 'yawma s-sabti hiya mughlaqatun.', 'On Saturday it is closed.'],
      ['', 'يَسْتَطِيعُ الزُّوَّارُ أَنْ يَسْتَخْدِمُوا الْحَاسُوبَ مَجَّانًا.', 'yastaṭīʿu z-zuwwāru an yastakhdimū l-ḥāsūba majjānan.', 'Visitors can use the computers for free.'],
      ['', 'عَلَى الْبَابِ: مَمْنُوعُ التَّدْخِينِ.', 'ʿalā l-bābi: mamnūʿu t-tadkhīni.', 'On the door: No smoking.'],
    ],
    qs: [['Who is the library for?', ['Students', 'Doctors', 'Tourists']], ['When does it close each day?', ['At five', 'At nine', 'At seven']], ['Which day is it closed?', ['Saturday', 'Friday', 'Sunday']], ['What can visitors do for free?', ['Use the computers', 'Buy books', 'Smoke outside']]] },
  { id: 's-email', t: 'An email to the teacher', ar: 'رِسَالَةٌ إِلَى الْأُسْتَاذِ', tag: 'fusha', req: 'u25',
    g: { 'الْأُسْتَاذُ': 'professor, teacher', 'الْعَزِيزُ': 'dear', 'أَحْمَدُ': 'Ahmad (a name)', 'غَدًا': 'tomorrow', 'الْمُحَاضَرَةَ': 'the lecture', 'أَحْضُرَ': 'attend', 'تُرْسِلَ': 'you send', 'لِي': 'to me', 'الْوَاجِبَ': 'the homework', 'وَشُكْرًا': 'and thank you', 'الطَّالِبُ': 'the student', 'مَعَ': 'with', 'سَأَدْرُسُ': 'I will study' },
    lines: [
      ['', 'الْأُسْتَاذُ الْعَزِيزُ،', 'al-ustādhu l-ʿazīzu,', 'Dear Professor,'],
      ['', 'تَحِيَّةً طَيِّبَةً وَبَعْدُ،', 'taḥiyyatan ṭayyibatan wa-baʿdu,', 'Greetings,'],
      ['', 'لَنْ أَحْضُرَ الْمُحَاضَرَةَ غَدًا لِأَنَّنِي مَرِيضٌ.', 'lan aḥḍura l-muḥāḍarata ghadan li-annanī marīḍun.', 'I won’t attend the lecture tomorrow because I am ill.'],
      ['', 'أَرْجُو أَنْ تُرْسِلَ لِي الْوَاجِبَ.', 'arjū an tursila lī l-wājiba.', 'Could you please send me the homework?'],
      ['', 'سَأَدْرُسُ فِي الْبَيْتِ، وَعِنْدِي اِمْتِحَانٌ الْأُسْبُوعَ الْقَادِمَ.', 'sa-adrusu fī l-bayti, wa-ʿindī imtiḥānun al-usbūʿa l-qādima.', 'I will study at home, and I have an exam next week.'],
      ['', 'مَعَ أَطْيَبِ التَّحِيَّاتِ، الطَّالِبُ أَحْمَدُ', 'maʿa aṭyabi t-taḥiyyāti, aṭ-ṭālibu aḥmadu', 'With best wishes, your student Ahmad'],
    ],
    qs: [['Why is Ahmad writing?', ['He will miss the lecture', 'He passed his exam', 'He wants a meeting']], ['Why will he be absent?', ['He is ill', 'He is travelling', 'He has work']], ['What does he ask for?', ['The homework', 'A new book', 'A meeting time']], ['What does he have next week?', ['An exam', 'A holiday', 'A lecture']]] },
  { id: 's-news', t: 'Today’s news', ar: 'أَخْبَارُ الْيَوْمِ', tag: 'fusha', req: 'u26',
    g: { 'أَخْبَارُ': 'the news', 'لِلتَّعْلِيمِ': 'for education', 'مَدَارِسَ': 'schools', 'مِائَةِ': 'a hundred', 'مَدْرَسَةٍ': 'school', 'وَقَالَ': 'and he said', 'التَّعْلِيمِ': 'education', 'إِنَّ': 'that (after “said”)', 'الْخُطَّةَ': 'the plan', 'سَتَبْدَأُ': 'will start', 'الْعَامَ': 'the year', 'الْقَادِمَ': 'next', 'وَزِيرُ': 'minister of', 'بِنَاءِ': 'building', 'الطَّلَبَةِ': 'students', 'عَدَدِ': 'the number of', 'زِيَادَةِ': 'increase', 'الْمُعَلِّمِينَ': 'teachers', 'الِاقْتِصَادِيَّةِ': 'economic', 'الْمَشَاكِلِ': 'the problems', 'سَيَتِمُّ': 'will be (done)', 'أَوَّلًا': 'first' },
    lines: [
      ['', 'أَعْلَنَتِ الْحُكُومَةُ عَنْ خُطَّةٍ جَدِيدَةٍ لِلتَّعْلِيمِ.', 'aʿlanati l-ḥukūmatu ʿan khuṭṭatin jadīdatin li-t-taʿlīmi.', 'The government announced a new plan for education.'],
      ['', 'وَقَالَ وَزِيرُ التَّعْلِيمِ إِنَّ الْخُطَّةَ سَتَبْدَأُ الْعَامَ الْقَادِمَ.', 'wa-qāla wazīru t-taʿlīmi inna l-khuṭṭata sa-tabdaʾu l-ʿāma l-qādima.', 'The minister of education said the plan will start next year.'],
      ['', 'وَفْقًا لِلْخُطَّةِ، سَيَتِمُّ بِنَاءُ مِائَةِ مَدْرَسَةٍ.', 'wafqan li-l-khuṭṭati, sa-yatimmu bināʾu miʾati madrasatin.', 'According to the plan, a hundred schools will be built.'],
      ['', 'بِالْإِضَافَةِ إِلَى زِيَادَةِ عَدَدِ الْمُعَلِّمِينَ.', 'bi-l-iḍāfati ilā ziyādati ʿadadi l-muʿallimīna.', 'In addition to increasing the number of teachers.'],
      ['', 'عَلَى الرَّغْمِ مِنَ الْمَشَاكِلِ الِاقْتِصَادِيَّةِ، قَالَ الرَّئِيسُ: «التَّعْلِيمُ أَوَّلًا».', 'ʿalā r-raghmi mina l-mashākili l-iqtiṣādiyyati, qāla r-raʾīsu: at-taʿlīmu awwalan.', 'Despite the economic problems, the president said: “Education first.”'],
    ],
    qs: [['What is the plan about?', ['Education', 'Elections', 'Health']], ['When will it start?', ['Next year', 'Next week', 'Today']], ['How many schools will be built?', ['A hundred', 'Ten', 'A thousand']], ['What else does the plan do?', ['Increase the number of teachers', 'Close old schools', 'Lower prices']]] },
  { id: 's-repair', t: 'Sorry, I didn’t understand', ar: 'عَفْوًا، لَمْ أَفْهَمْ', tag: 'fusha', req: 'u27',
    g: { 'سَام': 'Sam (a name)', 'هُدَى': 'Huda (a name)', 'الْمُعَلِّمَةُ': 'the (female) teacher', 'نَلْتَقِيَ': 'we meet', 'الْمَقْهَى': 'the café', 'وَالنِّصْفِ': 'and a half', 'لَيْسَ': 'not', 'مُشْكِلَةً': 'a problem', 'أَعْنِي': 'I mean', 'بَعْدَ': 'after', 'الدَّرْسِ': 'the lesson', 'أَتَكَلَّمُ': 'I speak', 'تُعِيدِي': 'repeat (to a woman)', 'مَعْنَى': 'meaning', 'نَجْلِسُ': 'we sit', 'مَعًا': 'together', 'وَنَتَكَلَّمُ': 'and we talk', 'آه': 'ah', 'فَهِمْتُ': 'I understood', 'عَرَبِيَّتُكَ': 'your Arabic', 'جَيِّدَةٌ': 'good (f)' },
    lines: [
      ['هُدَى', 'هَلْ تُرِيدُ أَنْ نَلْتَقِيَ فِي الْمَقْهَى بَعْدَ الدَّرْسِ؟', 'hal turīdu an naltaqiya fī l-maqhā baʿda d-darsi?', 'Do you want to meet at the café after the lesson?'],
      ['سَام', 'عَفْوًا، لَمْ أَفْهَمْ. هَلْ يُمْكِنُ أَنْ تُعِيدِي؟', 'ʿafwan, lam afham. hal yumkinu an tuʿīdī?', 'Sorry, I didn’t understand. Could you say it again?'],
      ['هُدَى', 'طَبْعًا. نَلْتَقِي فِي الْمَقْهَى، بَعْدَ الدَّرْسِ.', 'ṭabʿan. naltaqī fī l-maqhā, baʿda d-darsi.', 'Of course. We meet at the café, after the lesson.'],
      ['سَام', 'مَا مَعْنَى «نَلْتَقِي»؟', 'mā maʿnā naltaqī?', 'What does “naltaqī” mean?'],
      ['هُدَى', 'يَعْنِي… نَجْلِسُ مَعًا وَنَتَكَلَّمُ.', 'yaʿnī… najlisu maʿan wa-natakallamu.', 'It means… we sit together and talk.'],
      ['سَام', 'آه، فَهِمْتُ! بِكُلِّ سُرُورٍ. فِي السَّاعَةِ الرَّابِعَةِ؟', 'āh, fahimtu! bi-kulli surūrin. fī s-sāʿati r-rābiʿati?', 'Ah, I understand! With pleasure. At four o’clock?'],
      ['هُدَى', 'لَا بَأْسَ. وَعَلَى فِكْرَةٍ، عَرَبِيَّتُكَ جَيِّدَةٌ!', 'lā baʾsa. wa-ʿalā fikratin, ʿarabiyyatuka jayyidatun!', 'That’s fine. And by the way, your Arabic is good!'],
    ],
    qs: [['What does Huda suggest?', ['Meeting at the café', 'Studying at home', 'Going to the market']], ['What does Sam ask first?', ['For her to repeat it', 'What time it is', 'Where the café is']], ['Which word didn’t Sam know?', ['naltaqī (we meet)', 'maqhā (café)', 'dars (lesson)']], ['What time do they agree on?', ['Four o’clock', 'After dinner', 'Ten o’clock']]] },
  { id: 's-language', t: 'How do you learn a language?', ar: 'كَيْفَ نَتَعَلَّمُ لُغَةً؟', tag: 'fusha', req: 'u28',
    g: { 'يَعْتَمِدُ': 'depends', 'عَلَى': 'on', 'يَحْتَاجُ': 'needs', 'الْمُتَعَلِّمُ': 'the learner', 'وَالْمُحَادَثَةِ': 'and conversation', 'وَالِاسْتِمَاعِ': 'and listening', 'الْقِرَاءَةِ': 'reading', 'الْحِفْظِ': 'memorising', 'تُسَاعِدُ': 'helps', 'الْكَلِمَاتِ': 'the words', 'الْجَدِيدَةِ': 'new', 'أَنْ': 'to', 'نَتَكَلَّمَ': 'we speak', 'أَخْطَاءٌ': 'mistakes', 'الْأَوَّلِ': 'the first', 'فِي': 'in', 'تَخَفْ': 'be afraid', 'وَلَا': 'and don’t', 'دَقِيقَةً': 'minutes', 'عِشْرُونَ': 'twenty', 'الْبِدَايَةِ': 'the beginning', 'سَتَكُونُ': 'there will be', 'أَفْضَلُ': 'better', 'ثَلَاثِ': 'three', 'سَاعَاتٍ': 'hours' },
    lines: [
      ['', 'تَعَلُّمُ اللُّغَةِ لَا يَعْتَمِدُ عَلَى الْحِفْظِ فَقَطْ.', 'taʿallumu l-lughati lā yaʿtamidu ʿalā l-ḥifẓi faqaṭ.', 'Learning a language doesn’t depend on memorising alone.'],
      ['', 'يَحْتَاجُ الْمُتَعَلِّمُ إِلَى الْقِرَاءَةِ وَالِاسْتِمَاعِ وَالْمُحَادَثَةِ بِانْتِظَامٍ.', 'yaḥtāju l-mutaʿallimu ilā l-qirāʾati wa-l-istimāʿi wa-l-muḥādathati bi-ntiẓāmin.', 'A learner needs reading, listening and conversation, regularly.'],
      ['', 'الْقِرَاءَةُ تُسَاعِدُ عَلَى فَهْمِ الْكَلِمَاتِ الْجَدِيدَةِ.', 'al-qirāʾatu tusāʿidu ʿalā fahmi l-kalimāti l-jadīdati.', 'Reading helps you understand new words.'],
      ['', 'وَمِنَ الْمُهِمِّ أَنْ نَتَكَلَّمَ مِنَ الْيَوْمِ الْأَوَّلِ.', 'wa-mina l-muhimmi an natakallama mina l-yawmi l-awwali.', 'And it’s important to speak from the first day.'],
      ['', 'فِي الْبِدَايَةِ سَتَكُونُ هُنَاكَ أَخْطَاءٌ، وَلَا بَأْسَ.', 'fī l-bidāyati sa-takūnu hunāka akhṭāʾun, wa-lā baʾsa.', 'At the start there will be mistakes, and that’s fine.'],
      ['', 'عِشْرُونَ دَقِيقَةً كُلَّ يَوْمٍ أَفْضَلُ مِنْ ثَلَاثِ سَاعَاتٍ مَرَّةً فِي الْأُسْبُوعِ.', 'ʿishrūna daqīqatan kulla yawmin afḍalu min thalāthi sāʿātin marratan fī l-usbūʿi.', 'Twenty minutes every day is better than three hours once a week.'],
    ],
    qs: [['Is memorising enough, according to the text?', ['No, not on its own', 'Yes, it is the most important', 'Only for grammar']], ['What does reading help with?', ['Understanding new words', 'Pronunciation', 'Writing letters']], ['When should you start speaking?', ['From the first day', 'After a year', 'After learning the grammar']], ['What is better than three hours once a week?', ['Twenty minutes every day', 'One hour on Friday', 'Memorising lists']]] },
);

UNITS.splice(UNITS.findIndex(u => u.id === 'u18') + 1, 0, ...NEW_UNITS);
UNITS.filter(u => !u.branch).forEach((u, i) => { u.n = String(i + 1); });
PLACEMENT.push({ id: 'p10', label: 'Plans, past stories and linking ideas', cefr: 'A2+', units: ['u19', 'u20', 'u21', 'u22'] });

/* ===== From Qalam 8.5 (Gemini), rewritten and checked ===== */

/* Weak verbs: one of the root letters is و, ي, a hamza, or the last two are the same. */
const WEAKV = [
  { t: 'Hollow verbs', ar: 'أَجْوَف', root: 'ق و ل', en: 'to say', rule: 'The middle root letter is و or ي and turns into a long vowel. It shortens whenever the last letter has no vowel: before -tu, after lam, and in commands.',
    f: [['he said', 'قَالَ', 'qāla'], ['I said', 'قُلْتُ', 'qultu'], ['he says', 'يَقُولُ', 'yaqūlu'], ['he didn’t say', 'لَمْ يَقُلْ', 'lam yaqul'], ['say!', 'قُلْ', 'qul']] },
  { t: 'Defective verbs', ar: 'نَاقِص', root: 'م ش ي', en: 'to walk', rule: 'The last root letter is و or ي. It shows as -ā in the past and -ī in the present, and shortens to a plain vowel after lam and in commands.',
    f: [['he walked', 'مَشَى', 'mashā'], ['I walked', 'مَشَيْتُ', 'mashaytu'], ['he walks', 'يَمْشِي', 'yamshī'], ['he didn’t walk', 'لَمْ يَمْشِ', 'lam yamshi'], ['walk!', 'اِمْشِ', 'imshi']] },
  { t: 'Assimilated verbs', ar: 'مِثَال', root: 'و ص ل', en: 'to arrive', rule: 'The first root letter is و. It stays in the past but disappears in the present and the command.',
    f: [['he arrived', 'وَصَلَ', 'waṣala'], ['I arrived', 'وَصَلْتُ', 'waṣaltu'], ['he arrives', 'يَصِلُ', 'yaṣilu'], ['he didn’t arrive', 'لَمْ يَصِلْ', 'lam yaṣil'], ['arrive!', 'صِلْ', 'ṣil']] },
  { t: 'Doubled verbs', ar: 'مُضَاعَف', root: 'ر د د', en: 'to reply, give back', rule: 'The last two root letters are the same, so they merge under a shadda. They split again when an ending with no vowel follows: radda but radadtu.',
    f: [['he replied', 'رَدَّ', 'radda'], ['I replied', 'رَدَدْتُ', 'radadtu'], ['he replies', 'يَرُدُّ', 'yaruddu'], ['he didn’t reply', 'لَمْ يَرُدَّ', 'lam yarudda'], ['reply!', 'رُدَّ', 'rudda']] },
  { t: 'Verbs with a hamza', ar: 'مَهْمُوز', root: 'أ ك ل', en: 'to eat', rule: 'A hamza behaves like any other letter, but its seat (ا و ي) changes with the vowels around it, and a few common verbs drop it in the command.',
    f: [['he ate', 'أَكَلَ', 'akala'], ['I ate', 'أَكَلْتُ', 'akaltu'], ['he eats', 'يَأْكُلُ', 'yaʾkulu'], ['he didn’t eat', 'لَمْ يَأْكُلْ', 'lam yaʾkul'], ['eat!', 'كُلْ', 'kul']] },
];

/* The five persons the main table leaves out: duals and feminine plurals. The dialects use the plural for all of them. */
const PRON_EXTRA = [['أَنْتُمَا', 'you two', 'ْتُمَا', 'tumā', 'تَ', 'ta', 'َانِ', 'āni'], ['هُمَا', 'they two (m)', 'َا', 'ā', 'يَ', 'ya', 'َانِ', 'āni'], ['هُمَا', 'they two (f)', 'َتَا', 'atā', 'تَ', 'ta', 'َانِ', 'āni'], ['أَنْتُنَّ', 'you (f pl)', 'ْتُنَّ', 'tunna', 'تَ', 'ta', 'ْنَ', 'na'], ['هُنَّ', 'they (f)', 'ْنَ', 'na', 'يَ', 'ya', 'ْنَ', 'na']];

/* How to make the sounds English doesn't have. */
const ARTIC = [
  { l: 'ع', name: 'ʿayn', how: 'Squeeze your throat as if lifting something heavy, and keep your voice going. It is not a vowel and not a catch: say a long “aaa” and tighten the throat in the middle of it.', ex: ['عَرَبِيّ', 'ʿarabiyy'] },
  { l: 'ح', name: 'ḥāʾ', how: 'From the same squeezed spot, whisper a strong h, like fogging a cold window or reacting to very spicy food. No voice, and no scrape.', ex: ['حَلِيب', 'ḥalīb'] },
  { l: 'خ غ', name: 'khāʾ and ghayn', how: 'Scrape the back of your tongue against the soft palate: the ch in Scottish “loch” or German “Bach”. Turn your voice on and the same scrape becomes غ, close to a gargle or a French r.', ex: ['خُبْز · غُرْفَة', 'khubz · ghurfa'] },
  { l: 'ق', name: 'qāf', how: 'Like k, but further back: the back of the tongue touches the uvula, the soft flap at the back of your mouth. The vowel after it sounds darker, like the vowel in “caught”.', ex: ['قَلَم', 'qalam'] },
  { l: 'ص ض ط ظ', name: 'the heavy letters', how: 'Say s, d, t or dh as usual, but at the same time pull the back of the tongue up and back. You don’t need to aim for the vowels: they darken by themselves.', ex: ['صَبَاح · طَالِب', 'ṣabāḥ · ṭālib'] },
  { l: 'ّ', name: 'shadda', how: 'Hold the letter for twice as long, with nothing in between: darasa (he studied) against darrasa (he taught).', ex: ['دَرَسَ · دَرَّسَ', 'darasa · darrasa'] },
];

PAIRS.push(
  { id: 'pr-al', a: w('pr-al-a', 'أَلَم', 'alam', 'pain'), b: w('pr-al-b', 'عَلَم', 'ʿalam', 'flag'), what: 'ء catch · ع squeeze' },
  { id: 'pr-db', a: w('pr-db-a', 'دَرْب', 'darb', 'path'), b: w('pr-db-b', 'ضَرْب', 'ḍarb', 'hitting; multiplying'), what: 'د light d · ض heavy d' },
  { id: 'pr-sd', a: w('pr-sd-a', 'دَرَسَ', 'darasa', 'he studied'), b: w('pr-sd-b', 'دَرَّسَ', 'darrasa', 'he taught'), what: 'single · doubled (shadda)' },
);

/* One thing said three ways, from formal to the street. The dialect lines should be checked by a native speaker. */
const REGISTER = [
  { t: 'Suggesting coffee', why: 'Formal Fuṣḥā keeps every ending (an naltaqiya). Spoken Fuṣḥā drops them. Cairo street speech swaps in its own verbs (nitʾābil, meet) and turns q into a catch: qahwa → ʾahwa, which also means “café”.',
    rows: [['Formal Fuṣḥā', 'هَلْ يُمْكِنُنَا أَنْ نَلْتَقِيَ فِي الْمَقْهَى بَعْدَ الظُّهْرِ؟', 'hal yumkinunā an naltaqiya fī l-maqhā baʿda ẓ-ẓuhri?'], ['Spoken Fuṣḥā', 'مُمْكِن نَلْتَقِي فِي الْمَقْهَى بَعْدَ الظُّهْر؟', 'mumkin naltaqī fī l-maqhā baʿda ẓ-ẓuhr?'], ['Cairo street', 'إِيه رَأْيَك نِتْقَابِل عَلَى الْقَهْوَة الْعَصْر؟', 'ēh raʾyak nitʾābil ʿala l-ʾahwa l-ʿaṣr?']],
    en: 'Shall we meet at the café this afternoon?' },
  { t: 'Sorry I’m late', why: 'Formal Arabic apologises with aʿtadhiru. Everyday speech uses āsif, and Cairo reaches for maʿlesh (never mind, sorry), which works in every dialect.',
    rows: [['Formal Fuṣḥā', 'أَعْتَذِرُ عَنِ التَّأَخُّرِ بِسَبَبِ ازْدِحَامِ الْمُرُورِ.', 'aʿtadhiru ʿani t-taʾakhkhuri bi-sababi zdiḥāmi l-murūri.'], ['Spoken Fuṣḥā', 'آسِف عَلَى التَّأْخِير، الطَّرِيق كَانَ مُزْدَحِمًا.', 'āsif ʿalā t-taʾkhīr, aṭ-ṭarīq kāna muzdaḥiman.'], ['Cairo street', 'مَعْلِش اتْأَخَّرْت شُوَيَّة، الدُّنْيَا كَانِت زَحْمَة خَالِص.', 'maʿlesh itʾakhkhart shwayya, id-dunya kānit zaḥma khāliṣ.']],
    en: 'Sorry I’m late: the traffic was terrible.' },
  { t: 'Great idea', why: 'The formal line praises the suggestion; the street line just says “great, let’s go”. yalla (come on, let’s) is understood everywhere.',
    rows: [['Formal Fuṣḥā', 'هٰذَا اقْتِرَاحٌ مُمْتَازٌ.', 'hādhā qtirāḥun mumtāzun.'], ['Spoken Fuṣḥā', 'فِكْرَة مُمْتَازَة، يَلَّا نَبْدَأ.', 'fikra mumtāza, yallā nabdaʾ.'], ['Cairo street', 'تَمَام أَوِي، يَلَّا بِينَا!', 'tamām awi, yalla bīna!']],
    en: 'That’s a great idea, let’s start.' },
  { t: 'The same news, retold', why: 'News uses full Fuṣḥā. When people retell it, they keep the key nouns (wizāra, manaṣṣa) and switch the grammar and small words to their dialect.',
    rows: [['News Fuṣḥā', 'أَعْلَنَتْ وِزَارَةُ التَّعْلِيمِ عَنْ مَنَصَّةٍ رَقْمِيَّةٍ جَدِيدَةٍ لِتَعْلِيمِ الْعَرَبِيَّةِ لِلْأَجَانِبِ.', 'aʿlanat wizāratu t-taʿlīmi ʿan manaṣṣatin raqmiyyatin jadīdatin li-taʿlīmi l-ʿarabiyyati li-l-ajānibi.'], ['Egyptian', 'وِزَارِة التَّعْلِيم عَمَلِت مَنَصَّة جْدِيدَة بِتْعَلِّم الْعَرَبِي لِلْأَجَانِب.', 'wizārit it-taʿlīm ʿamalit manaṣṣa gdīda bitʿallim il-ʿarabi lil-agānib.'], ['Levantine', 'وِزَارِة التَّعْلِيم عِمْلِت مَنَصَّة جْدِيدِة بِتْعَلِّم الْعَرَبِي لَلْأَجَانِب.', 'wizārit it-taʿlīm ʿimlit manaṣṣa jdīde btʿallim il-ʿarabi lal-ajānib.']],
    en: 'The Ministry of Education announced a new online platform to teach Arabic to foreigners.' },
  { t: 'A podcast tip', why: 'Egyptian says ḥāga (thing) where Levantine says shi and Fuṣḥā shayʾ, and both dialects end with bass (only).',
    rows: [['Fuṣḥā', 'بِصَرَاحَةٍ، أَهَمُّ شَيْءٍ فِي تَعَلُّمِ أَيِّ لُغَةٍ هُوَ الِاسْتِمْرَارُ، وَلَوْ عَشْرَ دَقَائِقَ فَقَطْ.', 'bi-ṣarāḥatin, ahammu shayʾin fī taʿallumi ayyi lughatin huwa l-istimrāru, wa-law ʿashra daqāʾiqa faqaṭ.'], ['Egyptian', 'بِصَرَاحَة، أَهَمّ حَاجَة فِي أَيّ لُغَة إِنَّك تِذَاكِر كُلّ يُوم، وَلَوْ عَشَر دَقَايِق بَسّ.', 'bi-ṣarāḥa, ahamm ḥāga fi ayy lugha innak tizākir kull yōm, wi-law ʿashar daʾāyiʾ bass.'], ['Levantine', 'بِصَرَاحَة، أَهَمّ شِي بِأَيّ لُغَة إِنَّك تْضَلّ تِدْرُس كِلّ يُوم، وَلَوْ عَشْر دْقَايِق بَسّ.', 'bi-ṣarāḥa, ahamm shi b-ayy lugha innak tḍall tidros kill yōm, w-law ʿashr dʾāyiʾ bass.']],
    en: 'Honestly, the most important thing in learning any language is keeping at it, even ten minutes a day.' },
];

THREE.push(
  ['I have a headache', 'عِنْدِي صُدَاعٌ', 'ʿindī ṣudāʿun', 'عَنْدِي صُدَاع', 'ʿandi ṣudāʿ', 'عِنْدِي وَجَع رَاس', 'ʿindi wajaʿ rās'],
  ['I want to learn Arabic (man)', 'أُرِيدُ أَنْ أَتَعَلَّمَ الْعَرَبِيَّةَ', 'urīdu an ataʿallama l-ʿarabiyya', 'عَايِز أَتْعَلِّم عَرَبِي', 'ʿāyiz atʿallim ʿarabi', 'بِدِّي أَتْعَلَّم عَرَبِي', 'biddi atʿallam ʿarabi'],
  ['Sorry I’m late (man)', 'أَعْتَذِرُ عَنِ التَّأَخُّرِ', 'aʿtadhiru ʿani t-taʾakhkhur', 'آسِف عَلَى التَّأْخِير', 'āsif ʿala t-taʾkhīr', 'آسِف، تْأَخَّرِت', 'āsif, tʾakhkharit'],
  ['Never mind; sorry', 'لَا بَأْسَ', 'lā baʾsa', 'مَعْلِش', 'maʿlesh', 'مَعْلِيش', 'maʿlēsh'],
  ['Great idea!', 'فِكْرَةٌ مُمْتَازَةٌ!', 'fikratun mumtāza!', 'فِكْرَة حِلْوَة أَوِي!', 'fikra ḥilwa awi!', 'فِكْرَة كْتِير حِلْوِة!', 'fikra ktīr ḥilwe!'],
);

/* One quick check per grammar topic: [question, options, index of the right one, why]. */
const GCHECK = {
  'g-script': ['Which letter never joins the letter after it?', ['ب', 'د', 'س'], 1, 'ا د ذ ر ز و never join forward.'],
  'g-marks': ['Which word has a shadda?', ['دَرَسَ', 'دَرَّسَ', 'دَرْس'], 1, 'The small w-shaped mark doubles the letter: darrasa, he taught.'],
  'g-al': ['Why isn’t the l of al- said in الشَّمْس?', ['ش is a sun letter', 'The word is plural', 'It has a sukūn'], 0, 'Before a sun letter the l blends into it: ash-shams.'],
  'g-nominal': ['The house is big: الْبَيْتُ ___', ['كَبِيرٌ', 'الْكَبِيرُ', 'كَبِيرًا'], 0, 'Definite noun + indefinite adjective is a sentence. al-kabīr would make it “the big house”.'],
  'g-gender': ['This is a very beautiful city: هٰذِهِ مَدِينَةٌ ___ جِدًّا', ['جَمِيلٌ', 'جَمِيلَةٌ', 'جَمِيلُونَ'], 1, 'madīna is feminine, so its adjective takes ة.'],
  'g-idafa': ['I read the teacher’s book: قَرَأْتُ ___ الْمُعَلِّمِ', ['الْكِتَابَ', 'كِتَابَ', 'كِتَابًا'], 1, 'The first noun of an iḍāfa never takes al- or -an.'],
  'g-suffix': ['my book', ['كِتَابِي', 'كِتَابُكَ', 'كِتَابُهُ'], 0, '-ī is my, -ka your, -hu his.'],
  'g-past': ['she wrote', ['كَتَبْتُ', 'كَتَبَتْ', 'كَتَبُوا'], 1, '-at is she; -tu is I; -ū is they.'],
  'g-present': ['The students study the lesson: الطُّلَّابُ ___ الدَّرْسَ', ['يَدْرُسُ', 'يَدْرُسُونَ', 'تَدْرُسِينَ'], 1, 'After a plural subject, the verb is plural too.'],
  'g-neg': ['The train hasn’t arrived yet: لَمْ ___ الْقِطَارُ بَعْدُ', ['يَصِلُ', 'يَصِلْ', 'وَصَلَ'], 1, 'lam takes the present form with no final vowel.'],
  'g-future': ['I want to drink coffee: أُرِيدُ أَنْ ___ قَهْوَةً', ['أَشْرَبُ', 'أَشْرَبَ', 'شَرِبْتُ'], 1, 'After an, the verb ends in -a.'],
  'g-kana': ['The weather was beautiful: كَانَ الْجَوُّ ___', ['جَمِيلٌ', 'جَمِيلًا', 'جَمِيلَةٌ'], 1, 'The description after kāna ends in -an.'],
  'g-plural': ['two books', ['كِتَابَانِ', 'كُتُبٌ', 'كِتَابٌ'], 0, 'The dual adds -āni; kutub is three or more.'],
  'g-compare': ['Cairo is bigger than Toronto: الْقَاهِرَةُ ___ مِنْ تُورُنْتُو', ['كَبِيرَةٌ', 'أَكْبَرُ', 'الْكُبْرَى'], 1, 'afʿal + min = …-er than. It doesn’t change for feminine.'],
  'g-relative': ['the city I live in: الْمَدِينَةُ ___ أَسْكُنُ فِيهَا', ['الَّذِي', 'الَّتِي', 'الَّذِينَ'], 1, 'madīna is feminine, so allatī.'],
  'g-roots': ['What is the root of مَكْتَبَة (library)?', ['م ك ت', 'ك ت ب', 'ت ب ة'], 1, 'ma- and -a are the pattern; k-t-b is writing.'],
  'g-forms': ['Which form is يُعَلِّمُ (he teaches)?', ['Form I', 'Form II', 'Form X'], 1, 'The doubled middle letter and yu- mark Form II.'],
  'g-masdar': ['The verbal noun of اِسْتَخْدَمَ (to use)', ['اِسْتِخْدَام', 'مُسْتَخْدِم', 'يَسْتَخْدِمُ'], 0, 'Form X verbal nouns follow istifʿāl. mustakhdim is the user.'],
  'g-case': ['in the house: فِي ___', ['الْبَيْتُ', 'الْبَيْتَ', 'الْبَيْتِ'], 2, 'After a preposition the noun ends in -i.'],
};

/* Say it aloud: which items from Unit 7 on are also asked as speaking questions (Unit 6 and the branches mark their own).
   Whole phrases first, then words long enough for speech recognition to catch. Left out: phrases that stop halfway ("before …")
   and very short words. */
const SAY = {
  u7: 'r-ktb-2 r-ktb-3 r-ktb-4 r-ktb-6 r-drs-3 r-drs-4 r-3lm-4 r-slm-1 r-slm-2 r-slm-3 r-hmd-2',
  u8: 'nahnu s-ana-talib s-hiya-taliba s-bayt-kabir kitabi kitabuka kitabuhu kitabuha kitabuna',
  u10: 'q-ma-hadha q-ma-hadhihi q-hadha-qalam q-hadhihi-haqiba q-man-hadha q-hal q-naam-bayt q-kayfa q-limadha',
  u11: 'adj-kabir adj-saghir adj-jadid adj-jamil adj-tawil adj-barid adj-bayt-kabir adj-albayt-alkabir adj-sayyara',
  u12: 'pos-amam pos-janib pos-huna pos-hunaka pos-kitab-ala pos-qitta pos-hal-hunaka',
  u13: 'fam-jadda fam-zawja fam-aila fam-abi fam-mudarrisa fam-masri',
  u9: 'katabtu katabna katabu darastu dhahabtu aktubu yaktubu taktubu naktubu',
  u14: 'n1 n2 n3 n4 n5 n6 n7 n8 n9 n10 n20 n100 n-3kutub',
  u15: 'pl-kitaban pl-muallimun pl-muallimat pl-buyut pl-aqlam pl-awlad col-ahmar col-azraq col-akhdar col-abyad col-aswad col-asfar',
  u16: 'id-bab-bayt id-kitab-talib id-ism-mudarris id-sayyara-abi id-jamia id-indi id-indaka id-indahu id-indi-akh id-laysa',
  u17: 'pr-adhhabu pr-yadhhabuna pr-lam pr-sa pr-uktub pr-ijlis pr-isma pr-la-taktub',
  u18: 'cmp-ahsan cmp-min cmp-sup cmp-allahu ord-1 ord-2 ord-3 ord-day',
  u19: 'dy-ahad dy-ithnayn dy-thulatha dy-arbia dy-khamis dy-juma dy-sabt tm-3 tm-half rt-wake rt-7 rt-bus rt-return rt-sleep rt-everyday',
  u20: 'fu-will-go fu-travel fu-sawfa fu-lan fu-want-learn fu-cant fu-must fu-maybe fu-ticket',
  u21: 'ps-market ps-visit ps-finish ps-born ps-ago kn-was kn-i-was kn-had kn-hadnt kn-became kn-still kn-laysa kn-layla',
  u22: 'lk-because-ill lk-man-know lk-city-live lk-when lk-if lk-also lk-so',
  u23: 'vf-allama vf-saada vf-arsala vf-taallama vf-taawana vf-inqataa vf-turn vf-meet vf-ijtima vf-use',
  u24: 'sg-noentry sg-nosmoke sg-toilets sg-pharmacy sg-hours sg-opendoor ms-late ms-arrived ms-callme ms-wrote',
  u25: 'wk-company wk-meeting wk-appointment wk-agree wk-disagree wk-lecture wk-exam wk-graduated',
  u26: 'nw-gov nw-president nw-world nw-economy nw-elections nw-conference nw-announced',
  u27: 'rp-notfast rp-mean rp-yani rp-honestly rp-btw rp-ofcourse rp-nobother rp-help rp-right',
  u28: 'md-learning md-reading md-writing md-conversation md-translation md-regularly md-needs-time md-useful',
};
{
  const say = new Set(Object.values(SAY).join(' ').split(' '));
  [...Object.values(VOCAB).flat(), ...ROOTS.flatMap(r => r.words)].forEach(x => { if (say.has(x.id)) x.speak = true; });
}

AL.D = { SAY, GLOSS, STORIES, mkLookup, GRAMMAR, VFORMS, WEAKV, PRON_EXTRA, ARTIC, REGISTER, GCHECK, LETTER_EX, LETTER_DIA, BUILD_ROOTS, BUILD_PATTERNS, CONJS, THREE, LETTERS, EXTRAS, NONJOIN, forms, MARKS, VOCAB, ROOTS, PATTERNS, PAIRS, PRAYER, SURAS, QWORDS, DIALECT, DIALECT_NAMES, CONJ, BOOKS, IMMERSE, UNITS, PLACEMENT };
})(window.AL = window.AL || {});
