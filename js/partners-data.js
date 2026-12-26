/* Arabic lab: words that go together, opposites and near-twins (js/partners.js).
   NOT YET CHECKED BY A TEACHER: all of it. In the review sheet as PARTNERS.<key>, TWINS.<key> and TWINS.<key>.1 and .2.
   Keys never change, because progress (partner:<key>, twin:<key>) and the review sheet point at them. Add new ones at the end. */
(function (AL) {
/* key, meaning, phrase with the partner between *stars*, how it is said, word for word, three words that don't go there. */
AL.D.PARTNERS = [
  ['decision', 'he made a decision', '*اِتَّخَذَ* قَرَارًا', 'ittakhadha qarāran', 'he took a decision', ['صَنَعَ', 'فَعَلَ', 'فَتَحَ']],
  ['question', 'he asked a question', '*طَرَحَ* سُؤَالًا', 'ṭaraḥa suʾālan', 'he put forward a question', ['طَلَبَ', 'قَالَ', 'دَفَعَ']],
  ['photo', 'he took a photo', '*اِلْتَقَطَ* صُورَةً', 'iltaqaṭa ṣūratan', 'he picked up a picture', ['لَعِبَ', 'قَطَعَ', 'قَالَ']],
  ['breakfast', 'he had breakfast', '*تَنَاوَلَ* الْفَطُورَ', 'tanāwala l-faṭūra', 'he reached for breakfast', ['شَرِبَ', 'مَلَكَ', 'لَبِسَ']],
  ['time', 'he spent time', '*قَضَى* وَقْتًا', 'qaḍā waqtan', 'he completed time', ['دَفَعَ', 'اِشْتَرَى', 'بَاعَ']],
  ['problem', 'he solved the problem', '*حَلَّ* الْمُشْكِلَةَ', 'ḥalla l-mushkilata', 'he untied the problem', ['فَتَحَ', 'كَسَرَ', 'كَتَبَ']],
  ['appointment', 'he made an appointment', '*حَدَّدَ* مَوْعِدًا', 'ḥaddada mawʿidan', 'he fixed an appointment', ['صَنَعَ', 'بَنَى', 'رَسَمَ']],
  ['call', 'he made a phone call', '*أَجْرَى* مُكَالَمَةً', 'ajrā mukālamatan', 'he ran a call', ['صَنَعَ', 'بَنَى', 'لَعِبَ']],
  ['luck', 'good luck!', 'حَظًّا *سَعِيدًا*', 'ḥaẓẓan saʿīdan', 'happy luck', ['كَبِيرًا', 'جَدِيدًا', 'طَوِيلًا']],
  ['wishes', 'best wishes', '*أَطْيَبُ* التَّمَنِّيَاتِ', 'aṭyabu t-tamanniyāti', 'the kindest of wishes', ['أَكْبَرُ', 'أَسْهَلُ', 'أَطْوَلُ']],
  ['rain', 'heavy rain', 'مَطَرٌ *غَزِيرٌ*', 'maṭarun ghazīrun', 'abundant rain', ['ثَقِيلٌ', 'سَمِينٌ', 'طَوِيلٌ']],
  ['tea', 'strong tea', 'شَايٌ *ثَقِيلٌ*', 'shāyun thaqīlun', 'heavy tea', ['غَزِيرٌ', 'صَعْبٌ', 'طَوِيلٌ']],
  ['coffee', 'coffee without sugar', 'قَهْوَةٌ *سَادَةٌ*', 'qahwatun sādatun', 'plain coffee', ['فَارِغَةٌ', 'وَحِيدَةٌ', 'بَعِيدَةٌ']],
  ['medicine', 'he took the medicine', '*تَنَاوَلَ* الدَّوَاءَ', 'tanāwala d-dawāʾa', 'he reached for the medicine', ['لَبِسَ', 'سَكَنَ', 'زَارَ']],
  ['shower', 'he took a shower', '*أَخَذَ* حَمَّامًا', 'akhadha ḥammāman', 'he took a bath', ['لَبِسَ', 'غَسَلَ', 'شَرِبَ']],
  ['mistake', 'he made a mistake', '*اِرْتَكَبَ* خَطَأً', 'irtakaba khaṭaʾan', 'he committed a mistake', ['صَنَعَ', 'أَخَذَ', 'بَنَى']],
  ['progress', 'he made progress', '*أَحْرَزَ* تَقَدُّمًا', 'aḥraza taqadduman', 'he gained progress', ['صَنَعَ', 'فَتَحَ', 'دَفَعَ']],
  ['role', 'he played a role', '*لَعِبَ* دَوْرًا', 'laʿiba dawran', 'he played a role, as in English', ['عَزَفَ', 'رَمَى', 'غَنَّى']],
  ['piano', 'he played the piano', '*عَزَفَ* عَلَى الْبِيَانُو', 'ʿazafa ʿalā l-biyānū', 'he performed on the piano', ['لَعِبَ', 'غَنَّى', 'كَتَبَ']],
  ['pass', 'he passed the exam', '*نَجَحَ* فِي الِامْتِحَانِ', 'najaḥa fī l-imtiḥāni', 'he succeeded in the exam', ['مَرَّ', 'عَبَرَ', 'سَكَنَ']],
  ['fail', 'he failed the exam', '*رَسَبَ* فِي الِامْتِحَانِ', 'rasaba fī l-imtiḥāni', 'he sank in the exam', ['نَزَلَ', 'نَامَ', 'كَسَرَ']],
  ['part', 'he took part in the match', '*شَارَكَ* فِي الْمُبَارَاةِ', 'shāraka fī l-mubārāti', 'he shared in the match', ['أَخَذَ', 'قَسَمَ', 'دَفَعَ']],
  ['visit', 'he paid a visit', '*قَامَ* بِزِيَارَةٍ', 'qāma bi-ziyāratin', 'he rose with a visit', ['دَفَعَ', 'جَلَسَ', 'ذَهَبَ']],
  ['lecture', 'he gave a lecture', '*أَلْقَى* مُحَاضَرَةً', 'alqā muḥāḍaratan', 'he threw a lecture', ['رَفَعَ', 'لَعِبَ', 'طَبَخَ']],
  ['money', 'he spent the money', '*أَنْفَقَ* الْمَالَ', 'anfaqa l-māla', 'he spent the money, a different verb from spending time', ['قَضَى', 'سَكَنَ', 'زَارَ']],
  ['waste', 'he wasted time', '*أَضَاعَ* الْوَقْتَ', 'aḍāʿa l-waqta', 'he lost the time', ['رَمَى', 'كَسَرَ', 'أَكَلَ']],
  ['truth', 'he told the truth', '*قَالَ* الْحَقِيقَةَ', 'qāla l-ḥaqīqata', 'he said the truth', ['طَرَحَ', 'حَلَّ', 'رَسَمَ']],
  ['promise', 'he kept his promise', '*وَفَى* بِوَعْدِهِ', 'wafā bi-waʿdihi', 'he was faithful to his promise', ['أَمْسَكَ', 'سَكَنَ', 'جَلَسَ']],
  ['care', 'he took care of his mother', '*اِعْتَنَى* بِأُمِّهِ', 'iʿtanā bi-ummihi', 'he was careful with his mother', ['أَخَذَ', 'حَمَلَ', 'مَشَى']],
  ['children', 'he raised the children', '*رَبَّى* الْأَطْفَالَ', 'rabbā l-aṭfāla', 'he made the children grow', ['رَفَعَ', 'زَرَعَ', 'بَنَى']],
  ['kind', 'kind-hearted', '*طَيِّبُ* الْقَلْبِ', 'ṭayyibu l-qalbi', 'good of heart', ['سَهْلُ', 'جَدِيدُ', 'طَوِيلُ']],
  ['tongue', 'the mother tongue', 'اللُّغَةُ *الْأُمُّ*', 'al-lughatu l-ummu', 'the language, the mother', ['الْبِنْتُ', 'الْبَيْتُ', 'الْقَدِيمَةُ']],
  ['asleep', 'fast asleep', '*غَارِقٌ* فِي النَّوْمِ', 'ghāriqun fī n-nawmi', 'drowned in sleep', ['سَرِيعٌ', 'بَعِيدٌ', 'مَكْتُوبٌ']],
  ['cold', 'bitter cold', 'بَرْدٌ *قَارِسٌ*', 'bardun qārisun', 'biting cold', ['مُرٌّ', 'حَزِينٌ', 'غَزِيرٌ']],
  ['traffic', 'heavy traffic', 'اِزْدِحَامٌ *شَدِيدٌ*', 'izdiḥāmun shadīdun', 'severe crowding', ['ثَقِيلٌ', 'سَمِينٌ', 'طَوِيلٌ']],
  ['rush', 'the rush hour', 'سَاعَةُ *الذُّرْوَةِ*', 'sāʿatu dh-dhurwati', 'the hour of the peak', ['السُّرْعَةِ', 'السَّيَّارَةِ', 'الشَّارِعِ']],
  ['flu', 'he caught a cold', '*أُصِيبَ* بِالزُّكَامِ', 'uṣība bi-z-zukāmi', 'he was struck by a cold', ['أَمْسَكَ', 'أَخَذَ', 'لَعِبَ']],
  ['law', 'he broke the law', '*خَالَفَ* الْقَانُونَ', 'khālafa l-qānūna', 'he went against the law', ['كَسَرَ', 'رَمَى', 'غَسَلَ']],
  ['conference', 'he held a conference', '*عَقَدَ* مُؤْتَمَرًا', 'ʿaqada muʾtamaran', 'he tied a conference', ['حَمَلَ', 'أَمْسَكَ', 'رَفَعَ']],
  ['government', 'he formed the government', '*شَكَّلَ* الْحُكُومَةَ', 'shakkala l-ḥukūmata', 'he shaped the government', ['رَسَمَ', 'كَتَبَ', 'طَبَخَ']],
];
/* base: the course or news word that has to be learned first (its id). a and b: [Arabic, how it is said, meaning]. b is the word that joins it.
   Opposites have only that, with g, the kind of word, for choosing rivals. Near-twins also have why, and two sentences: the first needs a and the second b,
   each [meaning, sentence with ___, the form that fits, the form that doesn't, how the sentence is said]. */
const opp = (k, base, g, a, b, not) => ({ k, base, g, a, b, not }), near = (k, base, a, b, why, q) => ({ k, base, a, b, why, q });
AL.D.TWINS = [
  opp('big', 'adj-kabir', 'adj', ['كَبِيرٌ', 'kabīrun', 'big'], ['صَغِيرٌ', 'ṣaghīrun', 'small']),
  opp('new', 'adj-jadid', 'adj', ['جَدِيدٌ', 'jadīdun', 'new'], ['قَدِيمٌ', 'qadīmun', 'old']),
  opp('tall', 'adj-tawil', 'adj', ['طَوِيلٌ', 'ṭawīlun', 'long, tall'], ['قَصِيرٌ', 'qaṣīrun', 'short'], ['صَغِيرٌ']),
  opp('easy', 'adj-sahl', 'adj', ['سَهْلٌ', 'sahlun', 'easy'], ['صَعْبٌ', 'ṣaʿbun', 'difficult']),
  opp('hot', 'adj-harr', 'adj', ['حَارٌّ', 'ḥārrun', 'hot'], ['بَارِدٌ', 'bāridun', 'cold']),
  opp('beautiful', 'adj-jamil', 'adj', ['جَمِيلٌ', 'jamīlun', 'beautiful'], ['قَبِيحٌ', 'qabīḥun', 'ugly']),
  opp('open', 'sg-open', 'adj', ['مَفْتُوحٌ', 'maftūḥun', 'open'], ['مُغْلَقٌ', 'mughlaqun', 'closed']),
  opp('white', 'col-abyad', 'adj', ['أَبْيَضُ', 'abyaḍu', 'white'], ['أَسْوَدُ', 'aswadu', 'black']),
  opp('many', 'news:كثير', 'adj', ['كَثِيرٌ', 'kathīrun', 'many, much'], ['قَلِيلٌ', 'qalīlun', 'few, little'], ['صَغِيرٌ']),
  opp('right', 'rp-right', 'adj', ['صَحِيحٌ', 'ṣaḥīḥun', 'right, correct'], ['خَاطِئٌ', 'khāṭiʾun', 'wrong']),
  opp('above', 'pos-fawq', 'place', ['فَوْقَ', 'fawqa', 'above'], ['تَحْتَ', 'taḥta', 'under']),
  opp('front', 'pos-amam', 'place', ['أَمَامَ', 'amāma', 'in front of'], ['خَلْفَ', 'khalfa', 'behind']),
  opp('here', 'pos-huna', 'place', ['هُنَا', 'hunā', 'here'], ['هُنَاكَ', 'hunāka', 'there']),
  opp('outside', 'r-khrj-4', 'place', ['خَارِجَ', 'khārija', 'outside'], ['دَاخِلَ', 'dākhila', 'inside']),
  opp('after', 'news:بعد', 'place', ['بَعْدَ', 'baʿda', 'after'], ['قَبْلَ', 'qabla', 'before'], ['خَلْفَ']),
  opp('with', 'news:مع', 'place', ['مَعَ', 'maʿa', 'with'], ['بِدُونِ', 'bidūni', 'without']),
  opp('went', 'dhahaba', 'verb', ['ذَهَبَ', 'dhahaba', 'he went'], ['رَجَعَ', 'rajaʿa', 'he came back']),
  opp('wentout', 'r-khrj-1', 'verb', ['خَرَجَ', 'kharaja', 'he went out'], ['دَخَلَ', 'dakhala', 'he went in'], ['رَجَعَ']),
  opp('sat', 'r-jls-1', 'verb', ['جَلَسَ', 'jalasa', 'he sat down'], ['وَقَفَ', 'waqafa', 'he stood up']),
  opp('push', 'sg-push', 'verb', ['اِدْفَعْ', 'idfaʿ', 'push'], ['اِسْحَبْ', 'isḥab', 'pull']),
  opp('agree', 'wk-agree', 'verb', ['أُوَافِقُ', 'uwāfiqu', 'I agree'], ['أَرْفُضُ', 'arfuḍu', 'I refuse']),
  opp('morning', 'sabah', 'noun', ['صَبَاح', 'ṣabāḥ', 'morning'], ['مَسَاء', 'masāʾ', 'evening']),
  opp('peace', 'salam', 'noun', ['سَلَام', 'salām', 'peace'], ['حَرْب', 'ḥarb', 'war']),
  opp('west', 'gharb', 'noun', ['غَرْب', 'gharb', 'west'], ['شَرْق', 'sharq', 'east']),
  opp('light', 'an-nur', 'noun', ['النُّور', 'an-nūr', 'the light'], ['الظَّلَام', 'aẓ-ẓalām', 'the dark']),
  opp('entrance', 'sg-entrance', 'noun', ['مَدْخَلٌ', 'madkhalun', 'entrance'], ['مَخْرَجٌ', 'makhrajun', 'exit']),
  opp('tomorrow', 'fu-tomorrow', 'noun', ['غَدًا', 'ghadan', 'tomorrow'], ['أَمْسِ', 'amsi', 'yesterday']),
  opp('first', 'ord-1', 'noun', ['الْأَوَّلُ', 'al-awwalu', 'the first'], ['الْأَخِيرُ', 'al-akhīru', 'the last']),
  near('go', 'dhahaba', ['ذَهَبَ', 'dhahaba', 'he went'], ['مَشَى', 'mashā', 'he walked'], 'dhahaba says someone went somewhere, by any means. mashā is going on foot.', [
    ['He went to Cairo by plane.', '___ إِلَى الْقَاهِرَةِ بِالطَّائِرَةِ.', 'ذَهَبَ', 'مَشَى', 'dhahaba ilā l-qāhirati bi-ṭ-ṭāʾirati'], ['He walked for an hour on foot.', '___ سَاعَةً عَلَى قَدَمَيْهِ.', 'مَشَى', 'ذَهَبَ', 'mashā sāʿatan ʿalā qadamayhi']]),
  near('say', 'nw-said', ['قَالَ', 'qāla', 'he said'], ['أَخْبَرَ', 'akhbara', 'he told (someone)'], 'qāla comes before the words said. akhbara needs the person who is told, joined straight to it: akhbaranī, “he told me”.', [
    ['He said to me: “Come in.”', '___ لِي: اُدْخُلْ.', 'قَالَ', 'أَخْبَرَ', 'qāla lī: udkhul'], ['My brother told me about the exam.', '___ أَخِي عَنِ الِامْتِحَانِ.', 'أَخْبَرَنِي', 'قَالَنِي', 'akhbaranī akhī ʿani l-imtiḥāni']]),
  near('study', 'r-drs-1', ['دَرَسَ', 'darasa', 'he studied'], ['تَعَلَّمَ', 'taʿallama', 'he learned'], 'darasa is the work: lessons and books. taʿallama is the result: now he can do it.', [
    ['He studied for two hours for the exam.', '___ سَاعَتَيْنِ لِلِامْتِحَانِ.', 'دَرَسَ', 'تَعَلَّمَ', 'darasa sāʿatayni li-l-imtiḥāni'], ['He learned to swim from his father.', '___ السِّبَاحَةَ مِنْ أَبِيهِ.', 'تَعَلَّمَ', 'دَرَسَ', 'taʿallama s-sibāḥata min abīhi']]),
  near('know', 'r-3lm-1', ['عَلِمَ', 'ʿalima', 'he knew, he found out'], ['عَرَفَ', 'ʿarafa', 'he knew, he recognised'], 'ʿalima is for facts and news. ʿarafa is for people, places and things you recognise.', [
    ['He found out that the exam is tomorrow.', '___ بِأَنَّ الِامْتِحَانَ غَدًا.', 'عَلِمَ', 'جَلَسَ', 'ʿalima bi-anna l-imtiḥāna ghadan'], ['He recognised me by my voice.', '___ مِنْ صَوْتِي.', 'عَرَفَنِي', 'عَلِمَنِي', 'ʿarafanī min ṣawtī']]),
  near('teacher', 'mudarris', ['مُدَرِّس', 'mudarris', 'teacher'], ['أُسْتَاذ', 'ustādh', 'professor'], 'mudarris teaches in a school. ustādh is a university professor, and also a polite way to address a teacher or any educated man.', [
    ['My brother is a teacher in a primary school.', 'أَخِي ___ فِي مَدْرَسَةٍ اِبْتِدَائِيَّةٍ.', 'مُدَرِّسٌ', 'طَالِبٌ', 'akhī mudarrisun fī madrasatin ibtidāʾiyyatin'], ['She is a student of a famous university professor.', 'هِيَ طَالِبَةُ ___ جَامِعِيٍّ مَشْهُورٍ.', 'أُسْتَاذٍ', 'وَلَدٍ', 'hiya ṭālibatu ustādhin jāmiʿiyyin mashhūrin']]),
  near('child', 'walad', ['وَلَد', 'walad', 'boy'], ['طِفْل', 'ṭifl', 'small child'], 'walad is a boy, and sometimes a son. ṭifl is a small child, about age and not about being a boy.', [
    ['I have a boy and a girl.', 'عِنْدِي ___ وَبِنْتٌ.', 'وَلَدٌ', 'طِفْلٌ', 'ʿindī waladun wa-bintun'], ['The baby is one year old: he is still a small child.', 'عُمْرُهُ سَنَةٌ وَاحِدَةٌ، هُوَ ___.', 'طِفْلٌ', 'رَجُلٌ', 'ʿumruhu sanatun wāḥidatun, huwa ṭiflun']]),
  near('office', 'r-ktb-5', ['مَكْتَب', 'maktab', 'office, desk'], ['مَكْتَبَة', 'maktaba', 'library, bookshop'], 'Both come from “write”. maktab is where you write, an office or a desk. maktaba is where the books are.', [
    ['The manager is in his office.', 'الْمُدِيرُ فِي ___.', 'مَكْتَبِهِ', 'مَكْتَبَتِهِ', 'al-mudīru fī maktabihi'], ['I borrowed a book from the library.', 'اِسْتَعَرْتُ كِتَابًا مِنَ ___.', 'الْمَكْتَبَةِ', 'الْمَكْتَبِ', 'istaʿartu kitāban mina l-maktabati']]),
  near('modern', 'adj-jadid', ['جَدِيدٌ', 'jadīdun', 'new'], ['حَدِيثٌ', 'ḥadīthun', 'modern, recent'], 'jadīd is something you didn’t have before. ḥadīth is of our own time, as in modern history.', [
    ['I bought a new shirt.', 'اِشْتَرَيْتُ قَمِيصًا ___.', 'جَدِيدًا', 'حَدِيثًا', 'ishtaraytu qamīṣan jadīdan'], ['He studies modern history.', 'يَدْرُسُ التَّارِيخَ ___.', 'الْحَدِيثَ', 'الْجَدِيدَ', 'yadrusu t-tārīkha l-ḥadītha']]),
  near('old', 'adj-qadim', ['قَدِيمٌ', 'qadīmun', 'old (a thing)'], ['كَبِيرٌ', 'kabīrun', 'old (a person)'], 'Things get qadīm. People get kabīr, or kabīr fī s-sinn, “big in age”.', [
    ['This is an old book.', 'هٰذَا كِتَابٌ ___ مِنْ سَنَةِ أَلْفٍ.', 'قَدِيمٌ', 'جَدِيدٌ', 'hādhā kitābun qadīmun min sanati alfin'], ['My grandfather is old.', 'جَدِّي ___ فِي السِّنِّ.', 'كَبِيرٌ', 'قَدِيمٌ', 'jaddī kabīrun fī s-sinni']]),
  near('have', 'id-indi', ['عِنْدِي', 'ʿindī', 'I have, I own'], ['مَعِي', 'maʿī', 'I have on me'], 'ʿindī is what you own or have at home. maʿī is what you have with you at this moment.', [
    ['I have a house in Cairo.', '___ بَيْتٌ فِي الْقَاهِرَةِ.', 'عِنْدِي', 'مَعِي', 'ʿindī baytun fī l-qāhirati'], ['Come with me to the market.', 'تَعَالَ ___ إِلَى السُّوقِ.', 'مَعِي', 'عِنْدِي', 'taʿāla maʿī ilā s-sūqi']]),
  near('friend', 'wk-colleague', ['زَمِيلٌ', 'zamīlun', 'colleague, classmate'], ['صَدِيقٌ', 'ṣadīqun', 'friend'], 'zamīl works or studies where you do. ṣadīq is someone you chose.', [
    ['My colleague at work', '___ فِي الْعَمَلِ', 'زَمِيلِي', 'وَلَدِي', 'zamīlī fī l-ʿamali'], ['He is my friend since childhood.', 'هُوَ ___ مُنْذُ الطُّفُولَةِ.', 'صَدِيقِي', 'مُدِيرِي', 'huwa ṣadīqī mundhu ṭ-ṭufūlati']]),
  near('live', 'r-skn-1', ['سَكَنَ', 'sakana', 'he lived (in a place)'], ['عَاشَ', 'ʿāsha', 'he lived (was alive)'], 'sakana is about an address. ʿāsha is about life itself: how long and how.', [
    ['He lived in a small flat.', '___ فِي شَقَّةٍ صَغِيرَةٍ.', 'سَكَنَ', 'خَرَجَ', 'sakana fī shaqqatin ṣaghīratin'], ['He lived for ninety years.', '___ تِسْعِينَ سَنَةً.', 'عَاشَ', 'جَلَسَ', 'ʿāsha tisʿīna sanatan']]),
  near('door', 'bab', ['بَاب', 'bāb', 'door'], ['مَدْخَل', 'madkhal', 'entrance'], 'bāb is the door that opens and shuts. madkhal is the way in to a building.', [
    ['Close the door, please.', 'أَغْلِقِ ___ مِنْ فَضْلِكَ.', 'الْبَابَ', 'الْمَدْخَلَ', 'aghliqi l-bāba min faḍlika'], ['The hotel has a main entrance.', 'لِلْفُنْدُقِ ___ رَئِيسِيٌّ.', 'مَدْخَلٌ', 'كِتَابٌ', 'li-l-funduqi madkhalun raʾīsiyyun']]),
  near('hard', 'adj-sab', ['صَعْبٌ', 'ṣaʿbun', 'difficult'], ['ثَقِيلٌ', 'thaqīlun', 'heavy'], 'ṣaʿb is hard to do. thaqīl is hard to lift.', [
    ['This lesson is difficult.', 'هٰذَا الدَّرْسُ ___.', 'صَعْبٌ', 'حَارٌّ', 'hādhā d-darsu ṣaʿbun'], ['I can’t carry the bag. It’s heavy.', 'لَا أَسْتَطِيعُ حَمْلَ الْكِيسِ، هُوَ ___.', 'ثَقِيلٌ', 'صَعْبٌ', 'lā astaṭīʿu ḥamla l-kīsi, huwa thaqīlun']]),
  near('school', 'madrasa', ['مَدْرَسَة', 'madrasa', 'school'], ['جَامِعَة', 'jāmiʿa', 'university'], 'madrasa is a school, for children and teenagers. jāmiʿa, from “gather”, is a university.', [
    ['The children go to school.', 'يَذْهَبُ الْأَطْفَالُ إِلَى ___.', 'الْمَدْرَسَةِ', 'الْجَامِعَةِ', 'yadhhabu l-aṭfālu ilā l-madrasati'], ['He is a professor at the university.', 'هُوَ أُسْتَاذٌ فِي ___.', 'الْجَامِعَةِ', 'الصَّيْدَلِيَّةِ', 'huwa ustādhun fī l-jāmiʿati']]),
];
})(window.AL = window.AL || {});
