/* Arabic lab: what the Practice page uses besides the course itself.
   NOT YET CHECKED BY A NATIVE SPEAKER: the vowelled words and meanings in TOP, the wrong answers in GAPS, and the four
   passages in GAPS that have their own lines (g-message, g-sister, g-sea, g-mona). The other passages are stories from data.js. */
(function (AL) {
const D = AL.D;

/* The commonest news words (js/freq.js) with their vowels and usual meaning, by rank. The dictionary's first meaning is often a rare one
   ("to cut into strips" for قد), so these are written by hand. Left out: names, repeats and pieces of words that can't stand alone. */
D.TOP = Object.fromEntries(`1 فِي in
2 مِنْ from, of
3 عَلَى on
4 أَنْ that, to (before a verb)
5 إِلَى to, towards
6 هٰذَا this (masculine)
7 كَانَ he was, it was
8 الَّتِي who, which (feminine)
9 عَنْ about, away from
10 مَعَ with
11 مَا what; not (before a past verb)
12 يَوْم day
13 رَئِيس president, head
14 لَا no, not
15 حَال state, condition
16 عَام year; general, public
17 الَّذِي who, which (masculine)
18 إِنَّ indeed; that (after “he said”)
19 ذٰلِكَ that (masculine)
20 بَعْدَ after
21 تَامّ complete, full
22 قَالَ he said
23 بَيْنَ between
24 خِلَالَ during
25 لَمْ did not
26 عَمَل work
27 أَنَّهُ that he, that it
28 هُوَ he, it
29 وَزِير minister (in a government)
30 أَوْ or
31 عَدَا except
32 قَدْ already (before a past verb); might
33 كُلّ all, every
34 كَمَا as, just as
35 أَوَّل first
36 قَبْلَ before
37 مِنْطَقَة area, region
38 فَيْرُوس virus
39 جَدِيد new
40 حُكُومَة government
41 وِزَارَة ministry
43 غَيْر other than; un-, non-
44 عَالَم world
45 وَ and
46 مَدِينَة city
47 أَكَّدَ he confirmed, he stressed
48 شَكْل shape, form
49 سَبَب reason, cause
50 عَدَد number, amount
51 مَجْلِس council
52 أَكْثَر more, most
53 وَفْقَ according to
54 كُورُونَا coronavirus
55 وِلَايَة state, province
56 أَضَافَ he added
57 لٰكِنْ but
58 حَيْثُ where; since
60 الْمُتَّحِدَة united (as in United Nations)
61 أَمْرِيكِيّ American
62 طَلَب request, demand
63 خَاصّ special, private
64 خَارِج outside
65 حَتَّى until; even
66 بَيَان statement
67 نِظَام system, regime
68 دُوَل countries, states
69 وَقْت time
70 شَرِكَة company
71 إِصَابَة injury; case (of an illness)
73 مُنْذُ since, ago
74 شَخْص person
75 عَبْرَ across, via
76 حَدّ limit, edge
77 دَوْلَة country, state
78 بَعْض some
79 جَمِيع all of
80 دَفَعَ he paid; he pushed
81 بَاعَ he sold
82 أَحَد one of; anyone
83 مِثْلَ like, such as
84 إِجْرَاء measure, procedure
85 جَرَى it took place; he ran
86 حَقّ right, truth
87 حَالَة case, situation
88 فِلَسْطِينِيّ Palestinian
89 أُمّ mother
90 حَدَثَ it happened
91 أَلْف thousand
92 هُنَاكَ there; there is
94 عَرْض offer, show
95 شَهْر month
96 عَمَلِيَّة operation, process
97 أَمْر matter; order
99 هِيَ she, it
100 وَطَن homeland
101 عَسْكَرِيّ military
102 مُحَافِظ governor; conservative
103 مَوْقِع site, location
104 ظَهَرَ he appeared, it appeared
105 اللّٰه God
106 سَنَة year
107 حَانَ the time came
108 نَقْل transport, transfer
109 سُلْطَة authority, power
110 ذَكَرَ he mentioned
111 سَابِق previous, former
112 مِصْر Egypt
114 وَضْع situation, position
115 أَشَارَ he pointed out
116 مَرْكَز centre
117 نِسْبَة percentage, rate
118 آخَر other, another (masculine)
119 دَعْم support
120 قَرَار decision
121 الَّذِينَ who (plural)
122 مَشْرُوع project
123 أَيْضًا also
124 وَقْف stopping, halt
125 حِزْب party (in politics)
126 عَدَم lack of, not (doing)
127 مَصْدَر source
128 شَعْب people, nation
129 إِسْرَائِيل Israel
130 أَطْلَقَ he launched, he released
131 جَيْش army
132 رَسْم drawing; fee
133 حَيّ neighbourhood; alive
134 لَجْنَة committee
135 مَسْؤُول official; responsible
136 تَحْقِيق investigation; achieving
137 أَجْل sake (min ajl: for the sake of)
138 مِلْيُون million
139 إِذَا if, when
140 الصِّحَّة health
141 أَوْضَحَ he explained, he made clear
142 ثَانٍ second
143 اِرْتَفَعَ it rose
144 عَرَبِيَّة Arab, Arabic (feminine)
146 بَنَى he built
147 قَدَّمَ he presented, he offered
148 وَرَدَ it was mentioned; it arrived
149 لَهُ to him; he has
150 وَاجَهَ he faced
151 لُبْنَان Lebanon
152 شُرْطَة police
153 نَحْوَ towards; about
154 سُورِيّ Syrian
155 هَدَف goal, target
156 غَرْب west
157 قِطَاع sector; strip (of land)
158 دُولَار dollar
159 مُسْتَوَى level
160 قَانُون law
161 سِعْر price
162 مُنَظَّمَة organisation
163 بَلَغَ it reached
164 عَلَاقَة relationship
165 ضِدّ against
166 فِيمَا while
167 مُؤَسِّس founder
168 فِيهَا in it (feminine)
169 عَامَّة general, public (feminine)
170 اِتَّفَقَ he agreed
172 رُوسِيَا Russia
173 نَتِيجَة result
174 اِتِّحَاد union
175 حُكْم rule; verdict
176 كَشَفَ he revealed
177 فَتْرَة period (of time)
178 حَرْب war
179 دُونَ without
180 كَثِير many, much
181 أَكْبَر bigger, biggest
182 اِسْتَمَرَّ it continued
183 لَنْ will not
184 إِدَارَة administration, management
185 بِحَسَبِ according to
186 أَزْمَة crisis
187 مَحَلّ shop; place
188 ضِمْنَ within, among
189 بِهَا with it, in it (feminine)
190 لَهَا to her; she has
191 جَانِب side
192 قَضِيَّة case, issue
193 مَالِيّ financial
194 شَأْن matter, affair
195 جُمْهُورِيّ republican
196 اِنْتِخَاب election
197 أَثَارَ he stirred up, it provoked
198 الْبِلَاد the country
199 زَالَ it ended (mā zāla: still)
200 عَقْد contract; decade
201 لُبْنَانِيّ Lebanese
203 صَدَرَ it was issued, it came out
204 وَقَالَتْ and she said
205 وَسَط middle, centre
206 مُخْتَلِف different, various
207 أُسْبُوع week
208 قَوْل saying, statement
209 أَنَّهَا that she, that it
211 رَغْمَ despite
212 رُوس Russians
213 مِئَة hundred
214 أَعْلَنَ he announced
215 إِنَّهُ he is, it is (stressed)
216 دَوْلِيّ international
217 مَاضٍ past, last
218 أُخْرَى other, another (feminine)
219 تَقْرِير report
220 دَار house, home; institution
221 أَمْسِ yesterday
222 بَاتَ it has become
223 وَاحِد one
224 عُضْو member
225 عَامِل worker; factor
226 طَائِر bird; flying
227 تَعَاوُن cooperation
228 تَوَاصُل communication, contact
229 فِيهِ in it (masculine)
230 يَجِبُ it is necessary, must
231 وَصَلَ he arrived
232 كَبِير big
233 مُشَارِك participant
234 الِاحْتِلَال the occupation
235 أَعْلَنَتْ she announced
236 أَمَامَ in front of
237 عَدِيد numerous
238 مَرَض illness
239 بَلْ rather, but in fact
240 صَلَّى he prayed
241 مُسَاعِد assistant
242 إِلَّا except, but
243 بِهِ with it, in it (masculine)
244 عِدَّة several
245 خِدْمَة service
247 جَادّ serious
248 وَجْه face
249 سِيَاسِيَّة political (feminine)
250 عِنْدَمَا when (not a question)
252 هَيْئَة authority, body, commission
253 سَلَام peace
254 سِيَاسِيّ political; politician
256 فِعْل action; verb
257 دَاخِل inside
258 مُدِير manager, director
259 وَقَعَ it happened; it fell
260 أَفَادَ he reported; it was useful
261 أُورُوبِّيّ European
262 فَقَدَ he lost
263 غَرْبِيّ western
264 نَفْس same; self
265 نَظَر sight, view
266 رُوسِيَّة Russian (feminine)
267 نَشَرَ he published
268 مُجْتَمَع society
269 مَجَال field, area (of work)
270 أَسَاس basis, foundation
271 رَفَعَ he raised
272 جِهَاز device; agency
273 حَسَبَ according to
274 أُوكْرَانِيَا Ukraine
275 شَابّ young man
276 ظَلَّ he remained, he kept on
277 سَجَّلَ he recorded, he scored
278 فَرِيق team
279 بِنَاء building
280 مَجْمُوعَة group
281 الْقُوَّات the forces (army)
282 بَحْث research, search
283 عَاصِمَة capital city
284 حَرَكَة movement
285 عَلَّقَ he commented; he suspended
286 مُسْتَشْفَى hospital
287 الْوَطَنِيَّة national (feminine)
288 هُمْ they
289 مَدَى extent, range
290 إِضَافَة addition
291 لَدَى at, with (someone has)
292 عِنْدَ at, with; when
293 وَسِيلَة means, way
294 شَرْق east
295 مَال money
296 وَصَفَ he described
297 سَمَحَ he allowed
298 كَفَى it was enough
299 أُمَم nations
300 دِين religion
301 كَبِيرَة big (feminine)
302 اِنْتَشَرَ it spread
303 مُقْبِل coming, next
304 جَوِّيّ air (as in air force)
305 اِجْتَمَعَ he met (with)
306 طِفْل child
307 طَرِيق road, way
308 مِنْهَا from it (feminine)
309 سَاعَة hour; clock
310 دِرَاسَة study, studies
311 فَتَحَ he opened
312 وُجُود existence, presence
313 نَائِب deputy; member of parliament
314 عَدْل justice
315 تَصْرِيح declaration; permit
316 مَنَعَ he prevented, he banned
317 شِعَار slogan
318 بَرْنَامَج programme
319 إِيرَان Iran
320 مَادَّة material; school subject
321 قُرْبَ near
322 قِيمَة value
323 مُدَّة length of time
324 اِتَّخَذَ he took (a decision)
325 صَحِيفَة newspaper
327 زِيَادَة increase
328 تَحْتَ under
329 عَرَبِيّ Arab, Arabic (masculine)
330 تَنْفِيذ carrying out
331 مَاء water
332 مَرْحَلَة stage, phase
333 مُؤَكَّد certain, confirmed
334 نِهَايَة end
335 اِسْتِخْدَام use
337 قُوًى powers, forces
338 مَكَان place
339 خَرَجَ he went out
341 وِكَالَة agency
342 سَيِّد Mr, sir
343 جَاءَ he came
344 فَقَطْ only
345 أَنْهَى he finished (something)
347 ذَات having, with (feminine)
348 بِاسْمِ in the name of
349 الدَّوْلِيَّة international (feminine)
350 وَفَاة death
351 مُقَابِل in return for; opposite
352 تَقْدِيم presenting, offering
353 ضَرُورَة necessity
354 السُّعُودِيَّة Saudi Arabia
356 حَفِظَ he memorised, he kept
357 تَسْجِيل recording, registration
359 تَقَدُّم progress
360 نَادِي club
362 شَهِدَ he witnessed
363 فَرَنْسِيّ French
365 لَاعِب player
366 عَالَمِيَّة worldwide (feminine)
367 مَرَّة once, one time
368 قُوَّة strength, force
369 وَاقِع reality
370 الْإِسْرَائِيلِيّ the Israeli
371 وَبَاء epidemic
372 عَمَلِيّ practical
373 رَفَضَ he refused
374 دَاخِلِيّ internal
375 مِمَّا from what, which
376 كَامِل whole
377 قَتَلَ he killed
378 أَرَادَ he wanted
379 قَائِم existing, standing
380 شَمَال north
381 كَتَبَ he wrote
382 عَانَى he suffered
383 جُزْء part
384 حَصَلَ he got (with عَلَى); it happened
385 مَسَاء evening
386 مَمْلَكَة kingdom
387 مُشْتَرَك shared, joint
388 عِلْم knowledge, science
389 فَرَضَ he imposed
390 نَوْع type, kind
391 عَوْدَة return
392 اِمْرَأَة woman
393 إِطَار frame, framework
394 خُطْوَة step
395 جَزِيرَة island
396 غَلْق closing
398 عُقُوبَة punishment, sanction
399 مَقْطَع clip, section
400 إِعْلَان announcement, advert
401 مُبَارَاة match (in sport)
403 تَعْزِيز strengthening
404 بَيْنَمَا whereas, while
405 إِعْلَام the media
406 طِبِّيّ medical
407 هَلْ (starts a yes or no question)
408 صَارُوخ rocket, missile
409 كُرَة ball
410 الْأَخِيرَة the last, recent (feminine)
411 أُوكْرَانِيّ Ukrainian
412 تَارِيخ history; date
413 أَقَلّ less, least
414 تَرَكَ he left (something)
415 اِنْتَهَى it ended, it finished
416 جَرِيمَة crime
417 مُحَاوَلَة attempt
418 خُطَّة plan
419 مُؤْتَمَر conference
420 مُصَاب injured, infected
421 تَمَكَّنَ he managed (to)
422 ثُمَّ then
423 مَوْقِف attitude, stance
424 إِنْتَاج production
425 وَدَّعَ he said goodbye to
426 مُنْتَخَب national team
427 عُمْر age; life
428 مُسَلَّح armed
429 الْإِمَارَات the Emirates
430 اِقْتِصَاد economy
431 الصِّين China
432 مَكْتَب office, desk
434 سُكَّان inhabitants
435 خَطَر danger
437 مُتَحَدِّث spokesman, speaker
438 مِلْيَار billion
439 أَفْضَل better, best
440 طَوَّرَ he developed
441 مَعْلُومَات information
442 حَاجّ pilgrim
443 عِرَاقِيّ Iraqi
444 النَّفْط oil (petroleum)
445 حَسَن good
446 مَعْرِض exhibition
447 الْمُوَاطِنِينَ the citizens
448 قَرْيَة village
449 حَدِيث conversation; modern
450 قَاعِدَة rule; base
451 رَئِيسِيّ main
452 مُهِمَّة task, mission
453 بَنْك bank
454 سَدّ dam
455 الِاجْتِمَاعِيّ social
456 عَقِبَ right after
457 اِعْتَقَدَ he believed, he thought
458 الطَّاقَة energy
459 أَرْض land, earth
460 اِسْتَهْدَفَ he targeted
461 مَنْزِل house, residence
462 الِاقْتِصَادِيَّة economic (feminine)
463 بِدَايَة beginning
464 يَوْمِيّ daily
465 ثَالِث third
466 ضَمَّ it included
467 لِقَاء meeting
468 فِلَسْطِين Palestine
469 أَصَابَ it hit, it affected
470 قَالَتْ she said
471 مُدَرِّس teacher
472 إِذْ since, as
473 مَزِيد more, extra
474 حُصُول getting, obtaining
475 بَحْر sea
476 قَرَّرَ he decided
477 النَّاس people
478 مُبَاشِر direct; live (on air)
480 صُورَة picture
481 قَنَاة channel; canal
482 لِقَاح vaccine
483 نُقْطَة point, dot
484 دُكْتُور doctor (title)
485 شَدَّدَ he emphasised
486 دَخَلَ he entered
487 الْعِرَاق Iraq
488 الْإِسْرَائِيلِيَّة the Israeli (feminine)
489 نَوَوِيّ nuclear
490 رِسَالَة letter, message
491 أَمْنِيَّة security (feminine, as in security forces)
492 قَيْد restriction
493 صَحَفِيّ journalist
494 نَبَأ news item
495 لَفَتَ it drew (attention)
496 تَلَقَّى he received
497 نَشَاط activity
498 جُمُعَة Friday
499 ضَغْط pressure
500 سِيَاسَة politics, policy`.split('\n').map(l => { const m = l.match(/^(\d+) (\S+) (.+)$/); return [m[1], { ar: m[2], en: m[3] }]; }));

/* The Top 10,000 page and the meanings shown on hover use these too, in place of the dictionary's. */
(window.AL_FREQ || []).forEach((r, i) => { if (D.TOP[i + 1]) r[1] = D.TOP[i + 1].en; });

/* Paragraphs with gaps. One list of gaps serves all three levels, because each gap is known in both languages.
   story: takes its lines from that story; otherwise lines are [speaker, Arabic, English].
   gaps: [line, Arabic, English, wrong Arabic forms, wrong English, why]. The right word must be the only one that fits. */
D.GAP_LEVELS = [['1', 'Arabic into English', 'An English text. Choose the Arabic word for each gap.'], ['2', 'English into Arabic', 'An Arabic text. Choose the English meaning for each gap.'], ['3', 'All Arabic', 'An Arabic text with Arabic gaps, and no English until you check.']];
D.GAP_NAMES = { 'أَحْمَد': 'Ahmad', 'سَارَة': 'Sara', 'لَيْلَى': 'Layla', 'عُمَر': 'Omar', 'سَام': 'Sam', 'الْمُعَالِجَةُ': 'Therapist' };
D.GAPS = [
  { id: 'g-hello', story: 's-hello', gaps: [
    [2, 'حَالُكِ', 'are you', 'حَالُكَ|حَالِي', 'am I|is he', 'Ahmad is asking a woman, so “your” is -ki. To a man it is -ka.'],
    [3, 'اسْمُكَ', 'your name', 'اسْمُكِ|اسْمِي', 'my name|his name', 'Sara is asking a man, so “your” is -ka.'],
    [4, 'مِنْ', 'from', 'إِلَى|مَعَ', 'to|with', 'min is “from”. ilā is “to” and maʿa is “with”.'],
    [5, 'اسْمِي', 'My name', 'اسْمُكِ|اسْمُهُ', 'Your name|His name', 'Sara is giving her own name: the ending -ī means “my”.'],
    [6, 'أَتَكَلَّمُ', 'I speak', 'يَتَكَلَّمُ|نَتَكَلَّمُ', 'he speaks|we speak', 'a- at the front of a present verb means “I”.']] },
  { id: 'g-house', story: 's-house', gaps: [
    [1, 'كَبِيرٌ', 'big', 'كَبِيرَةٌ|الْكَبِيرُ', 'difficult|easy', 'bayt (house) is masculine. With al- on the adjective it would mean “the big house”, not “the house is big”.'],
    [2, 'قَدِيمٌ', 'old', 'قَدِيمَةٌ|الْقَدِيمَةُ', 'easy|cold', 'Still the house, so the adjective is masculine.'],
    [6, 'هٰذِهِ', 'This', 'هٰذَا|هُوَ', 'Who|Where', 'ḥaqība (bag) ends in ة, so it is feminine and takes hādhihi.'],
    [6, 'صَغِيرَةٌ', 'small', 'صَغِيرٌ|الصَّغِيرُ', 'difficult|hot', 'The bag is feminine, so the adjective is too.'],
    [7, 'كِتَابُكِ', 'your book', 'كِتَابُكَ|كِتَابِي', 'my book|his book', 'Omar is asking a woman, so “your” is -ki.'],
    [9, 'صَعْبٌ', 'difficult', 'صَعْبَةٌ|الصَّعْبُ', 'cold|hot', 'kitāb (book) is masculine, and the adjective has no al- because this is a whole sentence.']] },
  { id: 'g-cat', story: 's-cat', gaps: [
    [1, 'عَلَى', 'on', 'تَحْتَ|فِي', 'under|in', 'The answer tells you: “on the table there is a book and a pen”.'],
    [3, 'الْكُرْسِيِّ', 'the chair', 'الْكُرْسِيُّ|كُرْسِيٌّ', 'the pen|the door', 'After a position word like taḥta, the noun ends in -i.'],
    [4, 'لَيْسَتْ', 'she isn’t', 'لَيْسَ|لَسْتُ', 'he isn’t|I’m not', 'The cat (al-qiṭṭa) is feminine: laysat, “she is not”.'],
    [5, 'هِيَ', 'She’s', 'هُوَ|أَنَا', 'He’s|I’m', 'The cat is feminine, so it is hiya.'],
    [7, 'بَيْنَ', 'between', 'عَلَى|فِي', 'on|in', 'bayna goes with two things: the bag and the door.'],
    [8, 'صَغِيرَةٌ', 'small', 'صَغِيرٌ|أَصْغَرُ', 'difficult|easy', 'Feminine again. aṣghar means “smaller”, which doesn’t go with “very”.']] },
  { id: 'g-family', story: 's-family', gaps: [
    [0, 'طَالِبَةٌ', 'a student', 'طَالِبٌ|طَالِبَاتٌ', 'a teacher|a doctor', 'Sara is one woman: ṭāliba. Later she says her brother is a student too.'],
    [2, 'طَبِيبٌ', 'a doctor', 'طَبِيبَةٌ|الطَّبِيبَةُ', 'a sister|a house', 'Her father is a man, so there is no ة.'],
    [2, 'مُدَرِّسَةٌ', 'a teacher', 'مُدَرِّسٌ|مُدَرِّسُونَ', 'a brother|a book', 'Her mother is one woman, so the job ends in ة.'],
    [3, 'طَوِيلٌ', 'tall', 'طَوِيلَةٌ|الطَّوِيلَةُ', 'easy|new', 'It describes her brother, so it is masculine.'],
    [4, 'أُخْتِي', 'My sister', 'أَخِي|أَبِي', 'My brother|My father', 'The adjectives are feminine, and her brother is older, not young.'],
    [6, 'أَدْرُسُ', 'study', 'يَدْرُسُ|دَرَسَتْ', 'drink|hear', 'After anā (I), the present verb starts with a-.']] },
  { id: 'g-clinic', story: 's-clinic', gaps: [
    [1, 'ظَهْرِي', 'My back', 'ظَهْرُكَ|ظَهْرُهُ', 'Your back|His back', 'Omar is talking about himself: -ī means “my”.'],
    [2, 'اِرْفَعْ', 'Raise', 'اِرْفَعِي|يَرْفَعُ', 'He raises|I raise', 'A command to a man. To a woman it ends in -ī.'],
    [2, 'ذِرَاعَكَ', 'your arm', 'ذِرَاعِي|ذِرَاعُهُ', 'my arm|his arm', 'She is telling Omar to raise his own arm: -ka, “your”.'],
    [4, 'فِيهَا', 'in it', 'فِيهِ|فِيكُمْ', 'under it|from you', 'rukba (knee) is feminine, so “in it” is fīhā.'],
    [6, 'سَهْلٌ', 'easy', 'سَهْلَةٌ|السَّهْلُ', 'cold|tired', 'tamrīn (exercise) is masculine and has no al-, so the adjective matches.']] },
  { id: 'g-uni', story: 's-uni', gaps: [
    [1, 'أَذْهَبُ', 'I go', 'ذَهَبْتُ|يَذْهَبُ|يَذْهَبُونَ', 'I went|he goes|they go', '“Every day” needs the present, and a- means “I”.'],
    [2, 'أَدْرُسُ', 'I study', 'يَدْرُسُ|دَرَسُوا', 'he studies|they studied', 'He is still talking about himself: a- for “I”.'],
    [3, 'يَقُولُ', 'says', 'أَقُولُ|تَقُولُ', 'drinks|goes', 'The teacher is “he”, so the verb starts with ya-.'],
    [4, 'لَمْ أَذْهَبْ', 'I didn’t go', 'لَا أَذْهَبُ|سَأَذْهَبُ', 'I don’t go|I will go', '“Yesterday” is past. lam with the short present means “did not”.'],
    [5, 'كَتَبْتُ', 'I wrote', 'سَأَكْتُبُ|يَكْتُبُ', 'I will write|he writes', 'Still yesterday, so the past: -tu means “I did”.'],
    [6, 'سَأَذْهَبُ', 'I will go', 'ذَهَبْتُ|لَمْ أَذْهَبْ', 'I went|I didn’t go', '“Tomorrow” is future: sa- in front of the present.']] },
  { id: 'g-cities', story: 's-cities', gaps: [
    [0, 'كَبِيرَةٌ', 'big', 'كَبِيرٌ|أَكْبَرُ', 'easy|short', 'madīna (city) is feminine. akbar means “bigger”, which doesn’t go with “very”.'],
    [1, 'أَكْبَرُ', 'bigger', 'كَبِيرَةٌ|كَبِيرٌ', 'big|small', 'Before min (than), use the comparing form: akbar.'],
    [2, 'حَارٌّ', 'hot', 'حَارَّةٌ|الْحَارَّةُ', 'easy|long', 'al-jaww (the weather) is masculine.'],
    [3, 'طَوِيلٌ', 'long', 'طَوِيلَةٌ|أَطْوَلُ', 'easy|new', 'nahr (river) is masculine, and “very” goes with the plain adjective.'],
    [5, 'الْأَوَّلُ', 'first', 'الْأُولَى|أَوَّلُ', 'second|third', 'al-yawm (the day) is masculine and has al-, so “first” is al-awwal.'],
    [5, 'أَسْهَلُ', 'easier', 'سَهْلَةٌ|السَّهْلَةُ', 'colder|longer', 'It compares the second day with the first, so it needs the comparing form.']] },
  { id: 'g-friend', story: 's-friend', gaps: [
    [1, 'وِإِنْتَ', 'And you', 'وِإِنْتِ|وِأَنَا', 'And me|And him', 'Sam is speaking to a man: inta. To a woman it is inti.'],
    [2, 'اسْمَك', 'your name', 'اسْمِك|اسْمِي', 'my name|his name', '-ak is “your” to a man, -ik to a woman.'],
    [4, 'بِتِشْتَغَل', 'do you do', 'بَشْتَغَل|بِيِشْتَغَل', 'do I do|does he do', 'bit- at the front is “you” (to a man). ba- is “I” and biy- is “he”.'],
    [5, 'بَدْرِس', 'study', 'بِتِدْرِس|بِيِدْرِس', 'drink|go', 'After ana (I), the verb starts with ba-.'],
    [7, 'بَحِبّ', 'I love', 'بِتْحِبّ|بِيْحِبّ', 'you love|he loves', 'Sam is talking about himself: ba-.'],
    [9, 'تَعْبَان', 'tired', 'تَعْبَانَة|تَعْبَانِين', 'near|expensive', 'Sam is one man. A woman says taʿbāna.']] },

  { id: 'g-message', t: 'A message to my grandfather', ar: 'رِسَالَةٌ إِلَى جَدِّي', tag: 'fusha', req: 'u9', lines: [
      ['', 'أَمْسِ ذَهَبْتُ إِلَى الْمَكْتَبَةِ مَعَ أُخْتِي لَيْلَى.', 'Yesterday I went to the library with my sister Layla.'],
      ['', 'دَرَسَتْ لَيْلَى الطِّبَّ، وَأَنَا كَتَبْتُ رِسَالَةً إِلَى جَدِّي.', 'Layla studied medicine, and I wrote a message to my grandfather.'],
      ['', 'ثُمَّ شَرِبْنَا الْقَهْوَةَ فِي مَطْعَمٍ صَغِيرٍ.', 'Then we drank coffee in a small restaurant.'],
      ['', 'وَالْيَوْمَ كَتَبَ جَدِّي رِسَالَةً إِلَيَّ.', 'And today my grandfather wrote a message to me.'],
      ['', 'قَرَأْتُهَا وَفَهِمْتُ كُلَّ كَلِمَةٍ!', 'I read it and understood every word!']],
    gaps: [
    [0, 'ذَهَبْتُ', 'I went', 'ذَهَبَتْ|أَذْهَبُ', 'she went|I go', '“Yesterday” is past, and -tu means “I did”. -at means “she did”.'],
    [1, 'دَرَسَتْ', 'studied', 'دَرَسَ|دَرَسُوا', 'drank|went', 'Layla is “she”, so the past ends in -at.'],
    [1, 'كَتَبْتُ', 'wrote', 'كَتَبَ|كَتَبَتْ', 'drank|studied', 'After anā (I), the past ends in -tu.'],
    [2, 'شَرِبْنَا', 'we drank', 'نَشْرَبُ|أَشْرَبُ', 'we drink|I drink', 'Still yesterday, so the past: -nā means “we did”.'],
    [3, 'كَتَبَ', 'wrote', 'كَتَبَتْ|كَتَبُوا', 'drank|studied', 'His grandfather is “he”: the plain past, kataba (he wrote).'],
    [4, 'وَفَهِمْتُ', 'and understood', 'وَفَهِمَ|وَفَهِمُوا', 'and drank|and went', 'The same person read it and understood it: “I”, so -tu again.']] },
  { id: 'g-sister', t: 'My sister and I', ar: 'أَنَا وَأُخْتِي', tag: 'fusha', req: 'u22', lines: [
      ['', 'أَنَا طَالِبٌ، وَأُخْتِي مُهَنْدِسَةٌ.', 'I am a student, and my sister is an engineer.'],
      ['', 'كُلَّ يَوْمٍ نَشْرَبُ الْقَهْوَةَ مَعًا، ثُمَّ تَذْهَبُ أُخْتِي إِلَى الْعَمَلِ.', 'Every day we drink coffee together, then my sister goes to work.'],
      ['', 'أَمْسِ لَمْ أَذْهَبْ إِلَى الْجَامِعَةِ لِأَنَّنِي كُنْتُ مَرِيضًا.', 'Yesterday I didn’t go to the university because I was ill.'],
      ['', 'غَدًا سَنَذْهَبُ إِلَى السُّوقِ.', 'Tomorrow we will go to the market.'],
      ['', 'أُخْتِي تُرِيدُ أَنْ تَشْرَبَ الشَّايَ هُنَاكَ.', 'My sister wants to drink tea there.']],
    gaps: [
    [0, 'مُهَنْدِسَةٌ', 'an engineer', 'مُهَنْدِسٌ|مُهَنْدِسُونَ', 'a brother|a market', 'His sister is one woman, so the job ends in ة.'],
    [1, 'نَشْرَبُ', 'we drink', 'أَشْرَبُ|شَرِبْنَا', 'I drink|we drank', '“Every day” needs the present, and “together” needs “we”: na-.'],
    [1, 'تَذْهَبُ', 'goes', 'يَذْهَبُ|أَذْهَبُ', 'writes|drinks', 'His sister is “she”, so the present starts with ta-.'],
    [2, 'لَمْ أَذْهَبْ', 'I didn’t go', 'لَنْ أَذْهَبَ|لَا أَذْهَبُ', 'I won’t go|I don’t go', '“Yesterday” is past: lam means “did not”. lan is “will not”.'],
    [3, 'سَنَذْهَبُ', 'we will go', 'ذَهَبْنَا|لَمْ نَذْهَبْ', 'we went|we didn’t go', '“Tomorrow” is future: sa- in front of the present.'],
    [4, 'تَشْرَبَ', 'to drink', 'تَشْرَبُ|شَرِبَتْ', 'to write|to read', 'After an (to), the present verb ends in -a, not -u.']] },
  { id: 'g-sea', t: 'The house by the sea', ar: 'الْبَيْتُ وَالْبَحْرُ', tag: 'fusha', req: 'u23', lines: [
      ['', 'عِنْدَمَا كُنْتُ صَغِيرًا، كَانَ بَيْتُنَا قَرِيبًا مِنَ الْبَحْرِ.', 'When I was young, our house was close to the sea.'],
      ['', 'كَانَ أَبِي يَعْمَلُ فِي مُسْتَشْفًى، وَكَانَتْ أُمِّي تُدَرِّسُ اللُّغَةَ الْعَرَبِيَّةَ.', 'My father used to work in a hospital, and my mother used to teach Arabic.'],
      ['', 'الْبَيْتُ الَّذِي سَكَنَّا فِيهِ كَانَ جَمِيلًا جِدًّا.', 'The house that we lived in was very beautiful.'],
      ['', 'الْآنَ أَسْكُنُ فِي مَدِينَةٍ كَبِيرَةٍ، وَلٰكِنَّنِي أُحِبُّ الْبَحْرَ.', 'Now I live in a big city, but I love the sea.']],
    gaps: [
    [0, 'كُنْتُ', 'I was', 'كَانَ|أَكُونُ', 'he was|I will be', 'He is talking about himself in the past: kuntu, “I was”.'],
    [0, 'قَرِيبًا', 'close', 'قَرِيبٌ|قَرِيبَةً', 'easy|tired', 'After kāna (was), the description ends in -an. bayt is masculine.'],
    [1, 'يَعْمَلُ', 'work', 'تَعْمَلُ|عَمِلْتُ', 'drink|understand', 'kāna with a present verb means “used to”. His father is “he”: ya-.'],
    [1, 'تُدَرِّسُ', 'teach', 'يُدَرِّسُ|أُدَرِّسُ', 'drink|visit', 'His mother is “she”, so the verb starts with tu-.'],
    [2, 'الَّذِي', 'that', 'الَّتِي|الَّذِينَ', 'because|if', 'bayt (house) is one masculine thing, so “that” is alladhī.'],
    [3, 'أَسْكُنُ', 'I live', 'سَكَنْتُ|يَسْكُنُ', 'I lived|he lives', '“Now” needs the present, and a- means “I”.'],
    [3, 'كَبِيرَةٍ', 'big', 'كَبِيرٍ|الْكَبِيرَةِ', 'easy|tired', 'madīna (city) is feminine and has no al-, so the adjective matches.']] },
  { id: 'g-mona', t: 'Mona and I', ar: 'أَنَا وِمُنَى', tag: 'egy', req: 'b5', lines: [
      ['', 'أَنَا بَدْرِس طِبّ، وِأُخْتِي مُنَى بِتِشْتَغَل فِي بَنْك.', 'I study medicine, and my sister Mona works in a bank.'],
      ['', 'كُلّ يُوم بِنِشْرَب شَاي مَعَ بَعْض.', 'Every day we drink tea together.'],
      ['', 'مُنَى بِتْرُوح الشُّغْل، وِأَنَا بَرُوح الْجَامْعَة.', 'Mona goes to work, and I go to the university.'],
      ['', 'أَصْحَابْنَا بِيِكْتِبُوا عَرَبِي كُوَيِّس أَوِي.', 'Our friends write Arabic very well.']],
    gaps: [
    [0, 'بَدْرِس', 'study', 'بِتِدْرِس|بِيِدْرِس', 'drink|go', 'After ana (I), the verb starts with ba-.'],
    [0, 'بِتِشْتَغَل', 'works', 'بِيِشْتَغَل|بَشْتَغَل', 'drinks|understands', 'Mona is “she”, so the verb starts with bit-.'],
    [1, 'بِنِشْرَب', 'we drink', 'بَشْرَب|بِيِشْرَب', 'I drink|he drinks', '“Together” needs “we”: bin-.'],
    [2, 'بِتْرُوح', 'goes', 'بِيْرُوح|بَرُوح', 'drinks|writes', 'Mona is “she” again: bit-.'],
    [2, 'بَرُوح', 'go', 'بِنْرُوح|بِيْرُوح', 'drink|write', 'After ana (I): ba-.'],
    [3, 'بِيِكْتِبُوا', 'write', 'بِيِكْتِب|بَكْتِب', 'drink|go', '“Our friends” are “they”: biy- at the front and -u at the end.']] },
];
/* Case endings practice (#endings). In each sentence * marks the word whose ending is asked for and ^ the word that causes it.
   A group has one rule. Written for this course and not yet checked by a teacher: rows P202 onwards of the review sheet. */
D.ENDINGS = [
  { id: 'prep', t: 'After a preposition', ar: 'فِي', rule: 'A noun straight after a preposition (in, on, to, from) ends in -i. Without “the” it is -in.', s: [
    ['الْقَلَمُ ^عَلَى *الْمَكْتَبِ', 'al-qalamu ʿalā l-maktabi', 'The pen is on the desk.'],
    ['الْوَلَدُ ^فِي *الْبَيْتِ', 'al-waladu fī l-bayti', 'The boy is in the house.'],
    ['ذَهَبْتُ ^إِلَى *الْمَدْرَسَةِ أَمْسِ', 'dhahabtu ilā l-madrasati amsi', 'I went to the school yesterday.'],
    ['خَرَجَ الرَّجُلُ ^مِنَ *الْمَسْجِدِ', 'kharaja r-rajulu mina l-masjidi', 'The man came out of the mosque.'],
    ['هَذِهِ رِسَالَةٌ ^مِنْ *صَدِيقٍ', 'hādhihi risālatun min ṣadīqin', 'This is a letter from a friend.'],
    ['سَأَلْتُ الْمُعَلِّمَ ^عَنِ *الدَّرْسِ', 'saʾaltu l-muʿallima ʿani d-darsi', 'I asked the teacher about the lesson.']] },
  { id: 'owner', t: 'The owner', ar: 'كِتَابُ', rule: 'When two nouns sit together to say “the door of the house”, the second one, the owner, ends in -i. The noun before it causes this.', s: [
    ['^بَابُ *الْبَيْتِ كَبِيرٌ', 'bābu l-bayti kabīrun', 'The door of the house is big.'],
    ['هَذَا ^كِتَابُ *الطَّالِبِ', 'hādhā kitābu ṭ-ṭālibi', 'This is the student’s book.'],
    ['قَرَأْتُ ^رِسَالَةَ *الْأُمِّ', 'qaraʾtu risālata l-ummi', 'I read the mother’s letter.'],
    ['^سَيَّارَةُ *الطَّبِيبِ جَدِيدَةٌ', 'sayyāratu ṭ-ṭabībi jadīdatun', 'The doctor’s car is new.'],
    ['هُوَ ^مُدِيرُ *مَدْرَسَةٍ', 'huwa mudīru madrasatin', 'He is the head of a school.'],
    ['أَيْنَ ^مِفْتَاحُ *الْغُرْفَةِ؟', 'ayna miftāḥu l-ghurfati?', 'Where is the key to the room?']] },
  { id: 'verb', t: 'Who does it, and what it is done to', ar: 'كَتَبَ', rule: 'The verb decides both. The one who does it ends in -u, and the thing it is done to ends in -a. Without “the” they are -un and -an.', s: [
    ['^كَتَبَ *الطَّالِبُ الدَّرْسَ', 'kataba ṭ-ṭālibu d-darsa', 'The student wrote the lesson.', 'The student does it, so -u.'],
    ['^شَرِبَ الْوَلَدُ *الْمَاءَ', 'shariba l-waladu l-māʾa', 'The boy drank the water.', 'The water is what was drunk, so -a.'],
    ['^قَرَأَتِ الْبِنْتُ *كِتَابًا', 'qaraʾati l-bintu kitāban', 'The girl read a book.', 'A book is what was read, so -an.'],
    ['^وَصَلَ *الْقِطَارُ أَمْسِ', 'waṣala l-qiṭāru amsi', 'The train arrived yesterday.', 'The train does it, so -u.'],
    ['^يَفْتَحُ الرَّجُلُ *الْبَابَ', 'yaftaḥu r-rajulu l-bāba', 'The man opens the door.', 'The door is what is opened, so -a.'],
    ['^جَاءَ *رَجُلٌ إِلَى الْبَيْتِ', 'jāʾa rajulun ilā l-bayti', 'A man came to the house.', 'A man does it, so -un.']] },
  { id: 'inna', t: 'After inna and kāna', ar: 'إِنَّ', rule: 'A sentence like “the house is big” has -u on both words. After inna (indeed) or anna (that), the first becomes -a. After kāna (was) or laysa (is not), the second becomes -a.', s: [
    ['^إِنَّ *الْبَيْتَ كَبِيرٌ', 'inna l-bayta kabīrun', 'Indeed, the house is big.', 'Inna changes the word after it, so -a.'],
    ['^إِنَّ *الدَّرْسَ سَهْلٌ', 'inna d-darsa sahlun', 'Indeed, the lesson is easy.', 'Inna changes the word after it, so -a.'],
    ['أَعْرِفُ ^أَنَّ *الطَّرِيقَ طَوِيلٌ', 'aʿrifu anna ṭ-ṭarīqa ṭawīlun', 'I know that the road is long.', 'Anna works like inna, so -a.'],
    ['^كَانَ الْجَوُّ *بَارِدًا', 'kāna l-jawwu bāridan', 'The weather was cold.', 'Kāna changes what is said about the weather, so -an.'],
    ['^كَانَ الْبَيْتُ *صَغِيرًا', 'kāna l-baytu ṣaghīran', 'The house was small.', 'Kāna changes what is said about the house, so -an.'],
    ['^لَيْسَ الدَّرْسُ *صَعْبًا', 'laysa d-darsu ṣaʿban', 'The lesson is not hard.', 'Laysa works like kāna, so -an.']] },
  { id: 'mood', t: 'Verbs after lan, an and lam', ar: 'لَنْ', verb: true, rule: 'A present verb normally ends in -u. After lan (will not) and an (to) it ends in -a. After lam (did not) it has no vowel at all.', s: [
    ['^لَنْ *أَذْهَبَ إِلَى السُّوقِ', 'lan adhhaba ilā s-sūqi', 'I won’t go to the market.', 'Lan makes it -a.'],
    ['أُرِيدُ ^أَنْ *أَشْرَبَ الْمَاءَ', 'urīdu an ashraba l-māʾa', 'I want to drink the water.', 'An makes it -a.'],
    ['^لَمْ *يَكْتُبْ رِسَالَةً', 'lam yaktub risālatan', 'He did not write a letter.', 'Lam takes the vowel away.'],
    ['^لَمْ *أَفْهَمْ هَذَا الدَّرْسَ', 'lam afham hādhā d-darsa', 'I did not understand this lesson.', 'Lam takes the vowel away.'],
    ['يُحِبُّ ^أَنْ *يَقْرَأَ كُلَّ يَوْمٍ', 'yuḥibbu an yaqraʾa kulla yawmin', 'He likes to read every day.', 'An makes it -a.'],
    ['^لَنْ *يَدْرُسَ الْيَوْمَ', 'lan yadrusa l-yawma', 'He won’t study today.', 'Lan makes it -a.']] },
];
/* The three endings a word could have, its own among them. */
D.endingsOf = (w, verb) => {
  const word = w.replace(/[؟.،]/g, '');
  if (verb) return ['ُ', 'َ', 'ْ'].map(v => word.replace(/[ً-ْ]$/, v));
  if (!/^ال/.test(word)) { const base = word.replace(/ًا$|[ٌٍ]$|ً$/, ''); return [base + 'ٌ', base + (base.endsWith('ة') ? 'ً' : 'ًا'), base + 'ٍ']; }
  return ['ُ', 'َ', 'ِ'].map(v => word.replace(/[َ-ِ](ّ?)$/, v + '$1'));
};
/* Fill in what comes from a story, and mark the passages whose sentences are new. */
D.GAPS.forEach(p => {
  const s = p.story && D.STORIES.find(x => x.id === p.story);
  if (s) Object.assign(p, { t: s.t, ar: s.ar, tag: s.tag, req: s.req, lines: s.lines.map(l => [l[0], l[1], l[3]]) }); else p.fresh = true;
});
/* Words with several meanings (#many): the word, how it is said, and for each meaning a sentence that shows it, with * before the word.
   Written for this app and unchecked: review rows P232 onwards. Add new words and meanings at the end, so the references stay right. */
D.MANY = [
  ['عَيْن', 'ʿayn', [
    ['eye', 'فِي *عَيْنِي غُبَارٌ', 'fī ʿaynī ghubārun', 'There is dust in my eye.'],
    ['spring of water', 'شَرِبْنَا مِنْ *عَيْنٍ فِي الْجَبَلِ', 'sharibnā min ʿaynin fī l-jabali', 'We drank from a spring in the mountain.']]],
  ['بَيْت', 'bayt', [
    ['house, home', 'رَجَعَ أَبِي إِلَى *الْبَيْتِ', 'rajaʿa abī ilā l-bayti', 'My father came back home.'],
    ['line of poetry', 'حَفِظَ الطَّالِبُ *بَيْتًا مِنَ الشِّعْرِ', 'ḥafiẓa ṭ-ṭālibu baytan mina sh-shiʿri', 'The student memorised a line of poetry.']]],
  ['فَصْل', 'faṣl', [
    ['season', 'الرَّبِيعُ *فَصْلٌ جَمِيلٌ', 'ar-rabīʿu faṣlun jamīlun', 'Spring is a beautiful season.'],
    ['classroom, class', 'فِي *الْفَصْلِ عِشْرُونَ طَالِبًا', 'fī l-faṣli ʿishrūna ṭāliban', 'There are twenty students in the class.'],
    ['chapter', 'قَرَأْتُ *الْفَصْلَ الْأَوَّلَ مِنَ الْكِتَابِ', 'qaraʾtu l-faṣla l-awwala mina l-kitābi', 'I read the first chapter of the book.']]],
  ['ضَرَبَ', 'ḍaraba', [
    ['he hit', '*ضَرَبَ الْوَلَدُ الْكُرَةَ', 'ḍaraba l-waladu l-kurata', 'The boy hit the ball.'],
    ['he gave (an example)', '*ضَرَبَ الْمُعَلِّمُ مَثَلًا', 'ḍaraba l-muʿallimu mathalan', 'The teacher gave an example.'],
    ['he multiplied', '*ضَرَبَ الطَّالِبُ خَمْسَةً فِي ثَلَاثَةٍ', 'ḍaraba ṭ-ṭālibu khamsatan fī thalāthatin', 'The student multiplied five by three.']]],
  ['سَاعَة', 'sāʿa', [
    ['hour', 'انْتَظَرْتُ الْحَافِلَةَ *سَاعَةً', 'intaẓartu l-ḥāfilata sāʿatan', 'I waited an hour for the bus.'],
    ['watch, clock', 'اشْتَرَى أَخِي *سَاعَةً جَدِيدَةً', 'ishtarā akhī sāʿatan jadīdatan', 'My brother bought a new watch.']]],
  ['لِسَان', 'lisān', [
    ['tongue', 'الشَّايُ حَارٌّ عَلَى *لِسَانِي', 'ash-shāyu ḥārrun ʿalā lisānī', 'The tea is hot on my tongue.'],
    ['language', 'الْعَرَبِيَّةُ *لِسَانُ الْقُرْآنِ', 'al-ʿarabiyyatu lisānu l-qurʾāni', 'Arabic is the language of the Qur’an.']]],
  ['وَجْه', 'wajh', [
    ['face', 'غَسَلَ الطِّفْلُ *وَجْهَهُ', 'ghasala ṭ-ṭiflu wajhahu', 'The child washed his face.'],
    ['side of a question', 'لِلْمُشْكِلَةِ *وَجْهٌ آخَرُ', 'li-l-mushkilati wajhun ākharu', 'The problem has another side.']]],
  ['رَأْس', 'raʾs', [
    ['head', 'عَلَى *رَأْسِهِ قُبَّعَةٌ', 'ʿalā raʾsihi qubbaʿatun', 'There is a hat on his head.'],
    ['top', 'وَصَلْنَا إِلَى *رَأْسِ الْجَبَلِ', 'waṣalnā ilā raʾsi l-jabali', 'We reached the top of the mountain.']]],
  ['يَد', 'yad', [
    ['hand', 'الْكِتَابُ فِي *يَدِي', 'al-kitābu fī yadī', 'The book is in my hand.'],
    ['handle', '*يَدُ الْبَابِ مَكْسُورَةٌ', 'yadu l-bābi maksūratun', 'The door handle is broken.']]],
  ['خَال', 'khāl', [
    ['mother’s brother', '*خَالِي طَبِيبٌ فِي الْمَدِينَةِ', 'khālī ṭabībun fī l-madīnati', 'My uncle is a doctor in the city.'],
    ['mole on the skin', 'عَلَى خَدِّهَا *خَالٌ صَغِيرٌ', 'ʿalā khaddihā khālun ṣaghīrun', 'There is a small mole on her cheek.']]],
  ['قَلْب', 'qalb', [
    ['heart', '*قَلْبُ الْمَرِيضِ ضَعِيفٌ', 'qalbu l-marīḍi ḍaʿīfun', 'The patient’s heart is weak.'],
    ['middle', 'السُّوقُ فِي *قَلْبِ الْمَدِينَةِ', 'as-sūqu fī qalbi l-madīnati', 'The market is in the middle of the city.']]],
  ['نَفْس', 'nafs', [
    ['self', 'هُوَ يَسْأَلُ *نَفْسَهُ', 'huwa yasʾalu nafsahu', 'He is asking himself.'],
    ['same', 'نَسْكُنُ فِي *نَفْسِ الشَّارِعِ', 'naskunu fī nafsi sh-shāriʿi', 'We live in the same street.']]],
  ['مَكْتَب', 'maktab', [
    ['desk', 'الْقَلَمُ تَحْتَ *الْمَكْتَبِ', 'al-qalamu taḥta l-maktabi', 'The pen is under the desk.'],
    ['office', 'الْمُدِيرُ فِي *مَكْتَبِهِ الْآنَ', 'al-mudīru fī maktabihi l-āna', 'The manager is in his office now.']]],
  ['دَرَجَة', 'daraja', [
    ['degree (temperature)', 'الْحَرَارَةُ الْيَوْمَ ثَلَاثُونَ *دَرَجَةً', 'al-ḥarāratu l-yawma thalāthūna darajatan', 'Today’s temperature is thirty degrees.'],
    ['mark in a test', 'أَخَذَتِ الْبِنْتُ *دَرَجَةً عَالِيَةً فِي الِامْتِحَانِ', 'akhadhati l-bintu darajatan ʿāliyatan fī l-imtiḥāni', 'The girl got a high mark in the exam.']]],
  ['سِنّ', 'sinn', [
    ['tooth', 'سَقَطَتْ *سِنُّ الطِّفْلِ', 'saqaṭat sinnu ṭ-ṭifli', 'The child’s tooth fell out.'],
    ['age', 'تَعَلَّمَ جَدِّي السِّبَاحَةَ فِي *سِنِّ السِّتِّينَ', 'taʿallama jaddī s-sibāḥata fī sinni s-sittīna', 'My grandfather learned to swim at the age of sixty.']]],
  ['جَوّ', 'jaww', [
    ['weather', '*الْجَوُّ حَارٌّ الْيَوْمَ', 'al-jawwu ḥārrun al-yawma', 'The weather is hot today.'],
    ['mood, atmosphere', 'كَانَ *جَوُّ الْحَفْلَةِ سَعِيدًا', 'kāna jawwu l-ḥaflati saʿīdan', 'The mood of the party was happy.']]],
  ['عَمَل', 'ʿamal', [
    ['work, job', 'يَذْهَبُ أَبِي إِلَى *الْعَمَلِ صَبَاحًا', 'yadhhabu abī ilā l-ʿamali ṣabāḥan', 'My father goes to work in the morning.'],
    ['deed, act', 'مُسَاعَدَةُ النَّاسِ *عَمَلٌ صَالِحٌ', 'musāʿadatu n-nāsi ʿamalun ṣāliḥun', 'Helping people is a good deed.']]],
  ['أَخَذَ', 'akhadha', [
    ['he took', '*أَخَذَ الْوَلَدُ الْكِتَابَ', 'akhadha l-waladu l-kitāba', 'The boy took the book.'],
    ['he began to', '*أَخَذَ الطِّفْلُ يَبْكِي', 'akhadha ṭ-ṭiflu yabkī', 'The child began to cry.']]],
  ['مَا', 'mā', [
    ['what?', '*مَا اسْمُكَ؟', 'mā smuka?', 'What is your name?'],
    ['not', '*مَا شَرِبْتُ الْقَهْوَةَ', 'mā sharibtu l-qahwata', 'I did not drink the coffee.'],
    ['what, the thing that', 'أَكَلْتُ *مَا طَبَخَتْ أُمِّي', 'akaltu mā ṭabakhat ummī', 'I ate what my mother cooked.']]],
  ['حَتَّى', 'ḥattā', [
    ['until', 'عَمِلَ أَبِي *حَتَّى الْمَسَاءِ', 'ʿamila abī ḥattā l-masāʾi', 'My father worked until the evening.'],
    ['even', 'جَاءَ الْجَمِيعُ *حَتَّى جَدِّي', 'jāʾa l-jamīʿu ḥattā jaddī', 'Everyone came, even my grandfather.'],
    ['so that', 'أَدْرُسُ كُلَّ يَوْمٍ *حَتَّى أَنْجَحَ', 'adrusu kulla yawmin ḥattā anjaḥa', 'I study every day so that I pass.']]],
  ['مِنْ', 'min', [
    ['from', 'هَذَا الرَّجُلُ *مِنْ مِصْرَ', 'hādhā r-rajulu min miṣra', 'This man is from Egypt.'],
    ['some of', 'شَرِبَ الْوَلَدُ *مِنَ الْحَلِيبِ', 'shariba l-waladu mina l-ḥalībi', 'The boy drank some of the milk.'],
    ['than', 'الْجَمَلُ أَكْبَرُ *مِنَ الْحِصَانِ', 'al-jamalu akbaru mina l-ḥiṣāni', 'The camel is bigger than the horse.']]]
];
})(window.AL = window.AL || {});
