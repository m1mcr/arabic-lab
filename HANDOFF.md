# Handoff

For the next Claude session. Read README.md first.

## Who it's for
An English speaker learning Arabic from zero.

## Decisions already made
- Trunk is Fuṣḥā; Egyptian is the main dialect, Levantine second. Follow the textbooks listed in README.md where they disagree with other sources (for example Levantine *biddi*).
- Content from other AIs (ChatGPT "Rihla", Gemini "Qalam" up to 8.5) was merged only after checking. Not taken: Qalam's 13k generated lexicon (non-words), picture scenes, offline service worker.
- Explanations and exercises are original; words, spellings and topic order follow the books.

## Open items
- Native audio: all audio is synthetic. Recordings by native speakers would be the biggest upgrade.
- Review by a native speaker: Egyptian units and phrases, the register ladder's dialect lines, Qur'anic text against a printed muṣḥaf, and ~110 Fuṣḥā forms not printed in any of the books.
- The numbers 11 to 19 in Unit 14 (`n11` to `n19`) are unchecked: review sheet refs F138 to F146. So are three root words (`r-qra-5`, `r-jls-4`, `r-jls-5`): F147 to F149.
- Also unchecked: `js/practice-data.js` (vowels and meanings of the 500 commonest news words, the wrong answers in the gap passages, four new passages) and the single-word meanings in `WORDS` in `js/data.js`. They are in the teacher review sheet: refs P and W, and at the end of E, L and Q. The ten common-word stories (`COMMON_STORIES` in `js/data.js`) are unchecked too: refs P74 to P201. Refs never change and are never reused; new rows go at the end of their part.
- Mac app: built and released locally with `./macapp/release.sh` after each change (GitHub never assigns Mac runners to this account; Linux works). The page uses the same `window.claude.use()` capabilities in the app (shimmed natively) as on claude.ai, so web code needs no app-specific branches beyond `E.sync.mode === 'folder'`.

- Windows and Android apps: built by GitHub when a release is published, and added to it. They use `shared/shim.js`, which must offer the same `window.claude` as `macapp/Shared.swift`: change both together, and the request to Claude in all three. `E.app()` says which app the page is in. Not yet tried on a real PC or phone: saving through Google Drive, and Android's Arabic speech recognition.
- The page's address inside each app (`appassets.androidplatform.net`, `arabiclab.example`) and the Android package name hold people's saved progress. Never change them. The Android app must always be signed with the same key.

## Conventions
- Page parts: Review, Library and Talk are built from `pageHead`, `seg` (a choice of one from a few), `wrow`/`wlist` (word rows: English left, Arabic right, play) and `mix` (Arabic inside English text) in `js/app.js`; their CSS is the last block in `index.html`. Use these for new pages. Path and Me are the look the others follow: Mohid likes them as they are.
- Path shows one track, the stage you are on; every stage and branch is on `#course` (Your course). Mohid asked for this split on 24 December 2026.
- Me is split into Overview, Skills, Badges and Settings (`#me`, `#skills`, `#badges`, `#settings`). "Choose where to save" is in Settings.
- Pointing at Arabic shows its meaning and selecting it shows the English (`js/meaning.js`), everywhere except inside lessons, where it would give answers away. Put Arabic in an element with class `ar`, `ayah` or `stext` and it works; a page can give its own meanings with `data-en`, `data-tr`, `data-line-en`, `data-line-tr` and `data-source`. The transliteration choice is `settings.hoverTr`. The meanings in `WORDS` and the word meanings in `SURAS` were written for study and still need a teacher's check.
- Real voices: `E.say()` plays the recording in `js/voices.js` when the vowelled text matches one exactly, and otherwise the device's voice. So when a word's vowels change in `js/data.js`, check its row in `tools/voices/words.json` too (a check fails if it no longer matches). Recordings were matched by a speech recogniser, not by a person. No letters are recorded yet.
- The Qur'an reader (`#surah`, `js/quran.js`) shows published texts exactly as they are: Tanzil, QuranEnc, Quranic Arabic Corpus and the Tafsir Center. `QURAN-SOURCES.md` has the terms. Never write, shorten or correct any of it by hand. To update, run `tools/quran/fetch.py`, `build.py` and `check.py`. All of it is bundled, because the claude.ai page can't load from other sites.
- Text people may want to select must not sit in a `<button>`: use `<span role="button" tabindex="0">`.
- Roots page: any of the 14 families can be learnt and practised there (`L.family`, and `L.families` for a mix) once Unit 7 is open. Unit 7 still teaches six; the other eight are items marked `extra`, which come back in review but don't count towards the unit or its checkpoint. Words of one family that mean nearly the same never share a question (`alike` in `js/lesson.js`).
- Verb forms has a switch for each section, all on to begin with (`settings.formsHide` lists the ones turned off).
- Three steps (`#steps`, `js/steps.js`) comes from a method in a video Mohid shared on 24 December 2026: common words first, then Arabic you mostly understand, then speaking, repeated daily. It adds no content of its own: the steps open flashcards, stories, gap passages, lessons and speaking practice. Call `E.stepDone('words' | 'read' | 'say')` from any new activity that should count. New flashcard words mark `words` by themselves. Its plan (minutes a day, what they like most, a word goal, a deadline) is `settings.plan`; `pace()` works out the words a day and says when the deadline can’t be met. A minute a word is a guess, to be corrected if it proves wrong.
- `settings.plan.why` (`both`, `quran` or `talk`) decides what step 2 offers and which branch the page points to; `plan.look` is the day of the last weekly look back. Older plans have neither. The Qur’an reader counts as step 2 when the learner presses the button to say so, or marks enough verses to reach the daily goal.
- Learning by heart in the Qur’an reader hides words with CSS alone, so the published text is never changed. Surahs known are in `hifz` in the progress (`E.hifz`, `E.hifzSet`).
- Online courses are `COURSES` in `js/data.js`, checked in December 2026. Link only to official sites: free PDFs of the Madinah books were left out because no permission for them was found.
- Common-word stories: ten stories in `COMMON_STORIES` that open in order, each with four or five `words` the units leave out and an example for each. A word is brought in once and used again later, so add a new story at the end and keep the order (a check covers this). After changing a line, change its row in the review sheet too.
- Qur'an words (`#qwords`): `js/quran/words.js` is generated, so change `tools/quran/words.py` and run it, never the list. Meanings are the Quranic Arabic Corpus's, commonest first. Progress is `qwords`, kept apart from `cards` so that these words don't count as news words in Three steps. The computer voice gets everyday spelling (`voiced` in `js/practice.js`); the page always shows the published one.
- Verses read: `qread` in the progress, four characters a verse (see `mergeRead` in `js/engine.js`). The learner marks verses; scrolling never does. Reaching the daily goal (`settings.quranGoal`) counts as step 2 of Three steps.
- Read your own (`#own`): the pasted text stays in this device's storage (`arabic-lab-own`), outside the progress, so it is never synced. A word with no meaning is left blank, never guessed.
- Verb quiz: made from `CONJS`, with progress in `conj`. Two people who share a form (taktubu) never appear as rival answers.
- Practice page: `js/practice.js`, with its words and passages in `js/practice-data.js`. Each gap needs one right answer that the text around it decides, in Arabic and in English, because the same gaps serve all three levels.
- Plain UK English, sentence case. Arabic fully vowelled in Fuṣḥā; the vowel setting (`E.vow`) thins marks after Unit 13.
- New progress fields must be added to the merge in `engine.js` and to the sample progress in `tests/sync.test.js`. Run `npm test` before releasing (`npm ci` first, once), or check that GitHub’s Checks passed on `main`.
- A synced copy is only written after it has been read and merged (`connect` in `engine.js`). Keep it that way: a copy that can’t be read must raise an error, never look like “no copy yet”, or a new device wipes it.
- After changing Standard Arabic, check it against the books' OCR before publishing.
