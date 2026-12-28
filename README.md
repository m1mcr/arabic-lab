# Arabic lab

An Arabic course for English speakers that goes from the alphabet to early B1. You learn a unit to unlock the next one. Plain HTML and JavaScript, no build step.

## Run it

- **In a browser:** `python3 -m http.server 8765` in this folder, then open http://localhost:8765. Progress is kept in the browser (localStorage).
- **Mac app (easiest):** download `Arabic-lab.dmg` from the [Releases page](https://github.com/m1mcr/arabic-lab/releases/latest). Open the DMG and drag the app into Applications (replacing the old one keeps your progress). The first time each version opens, macOS may block it because it isn't signed with a paid Apple developer certificate: System Settings → Privacy & Security → Open Anyway.
  - **Talk partner:** runs on Claude with your own Anthropic API key (AI menu → Set Anthropic API Key; stored in Keychain), or with no key on Apple's on-device model (macOS 26+ with Apple Intelligence on). The on-device model's Arabic is noticeably weaker.
  - **Speaking:** macOS Arabic speech recognition (asks for microphone and speech permission the first time). After each try, Hear yourself plays your last attempt back; it is a temporary file on the Mac, replaced each time. Audio uses real recordings where there are some, and the Mac's Arabic voice for the rest.
  - **Where progress is saved:** Me → Settings → Choose where to save (also on the welcome screen). Stay a guest and keep it only on this Mac, or pick iCloud Drive or Google Drive and choose the same one on each Mac. The app uses the drives already signed in on the Mac, so it has no sign-in of its own. It keeps `Arabic lab progress.json` in an `Arabic lab` folder there and merges it when it opens or comes to the front. Sync → Choose Sync Folder… picks any other folder.
  - **Releasing:** a merge to `main` publishes the next version by itself (`.github/workflows/release.yml`), unless the Mac app's own Swift code has changed. Then the workflow says so, and `./macapp/release.sh` has to be run on a Mac: it builds the app and DMG on a Mac, publishes the next `build-N` release and installs it locally (needs Apple's command line tools and the `gh` CLI). GitHub Actions doesn't start Mac runners for this account, so `.github/workflows/mac-app.yml` only runs when started by hand.
  - **Build it yourself:** `./macapp/build.sh`, then `./macapp/dmg.sh` for a disk image.

### Windows and Android

Both are on the same [Releases page](https://github.com/m1mcr/arabic-lab/releases/latest) as the Mac app, under Assets, and show the same pages.

- **Windows 10 or 11:** download `Arabic-lab-Windows-Setup.exe` and open it. Windows may say it protected your PC, because the app isn't signed with a paid certificate: choose More info, then Run anyway. To hear Arabic, add an Arabic voice: Me → Settings → This app shows how.
- **Android 8 or later** (Samsung, Oppo, Pixel and others): open the Releases page on the phone, download `Arabic-lab-Android.apk` and open it. Android asks you to allow installs from your browser the first time.
- **Updates:** Me → Settings → Check for updates, or the message the app shows when it opens. Install the new file over the old one; progress is kept.
- **Progress on every device:** Me → Settings → Choose where to save. Google Drive works on Mac, Windows and Android. iCloud Drive works on Mac and Windows only.

| | Mac | Windows | Android |
|---|---|---|---|
| Speaking practice scores you | Yes | No: Windows has no Arabic speech recognition, so you record and compare | Yes, if the phone's speech recognition has Arabic |
| Hear yourself | Plays the scored try | Yes | A separate Record yourself button |
| Arabic voice | Built in | Add it in Windows Settings | The phone's own, or Google's |
| Talk partner | Your API key, or Apple's on-device AI | Your API key | Your API key |
| Saves to | iCloud Drive, Google Drive, any folder | iCloud Drive, Google Drive, OneDrive, Dropbox, any folder | A file in Google Drive or on the phone |

**How they are released:** together with the Mac app, by the same merge or the same `./macapp/release.sh`. Either one starts `.github/workflows/apps.yml`, which builds the other two from the same commit and adds them to that release. If one fails, run that workflow by hand with the release's tag. Android updates must all be signed with one key: `./androidapp/make-key.sh` makes it once on the Mac and stores it in `~/Documents/Arabic lab Android key` and in GitHub's secrets, never in this repository.

## What's in it

- **Placement test** (10 levels) or start from zero.
- **Trunk, 28 units (Fuṣḥā):** script and sounds (1–5), first conversations, roots, the order the textbooks share (6–18), then A2–B1 (19–28: time, plans, kāna/lam, linking, verb forms II–X, signs, work and study, news, conversation, verbal nouns).
- **Branches:** A prayer and Qur'an, B Egyptian (main dialect, 5 units), C Levantine (2 units), D the body and the clinic.
- **Question types:** read, listen, letter shapes, spell with tiles, build the sentence, dictation (on-screen Arabic keyboard), say it aloud (in every unit from Unit 6; `SAY` in `js/data.js` lists which items, and new ones go there), checkpoints at 80%.
- **Start today** (on Home): one button runs the day's plan, one task after another. A lesson or review left halfway goes on from the same question, a wrong tap can be undone, and focus mode (F) leaves only the question on the screen. Soft sounds and small animations can be turned off in Settings.
- **Three steps** (in the main menu): a short daily round of common words, easy Arabic and speaking, set to your own pace: what you are learning for (the Qur’an, conversation or both), minutes a day, what you like most, a word goal and a deadline, with the words a day worked out from them. Work done elsewhere in the app counts towards it. The plan and what to do alongside it have their own pages, and the Qur'an round is in the Qur'an section. Once a week it looks back and offers to keep the plan, make it lighter or do more.
- **Learning engine:** works out how many new words a day fit your time and memory from your own answers, plans each day, shares it between everyday and Qur'anic Arabic as you choose, and adjusts once a week (by itself, only when you agree, or not at all). It is statistics that run on the device, not a neural network, and it shows how close its guesses came.
- **Review:** one schedule for every kind of word (1, 3, 7, 16, 35, 90 days, fitted to your own memory after 300 reviews), questions that move from choices to typing and saying and follow how you are doing, Daily 5, dictation drill, speaking practice, ear training on sound pairs. Its second tab is the teacher review sheet (fill it in on the page, or in a downloaded PDF or Excel file that can be loaded back; the Mac app can also update the loaded file).
- **Search everything** (⌘K or Ctrl K): one box, in English or Arabic, for a word's meaning, root, verb table, stories and Qur'an verses.
- **Arabic around you:** photograph a sign or a menu and tap its words, or on the Mac select Arabic in any app and press ⇧⌘E. Either way, a word can go straight into your reviews.
- **Your month in Arabic** (from Me): hours, words that stuck, what you finished and what to do next.
- **Library:** my words, practice (flashcards, matching pairs, gap-fill paragraphs), reading your own text, a translator for Arabic and English, 67 graded texts (tap any word, listen-first mode, how many of the words you know), 39 of them five lines long and ten built around common words the units leave out, telling a story back three times, letters with tracing, writing letters and short words from memory, ear training on the hardest sounds with recordings of real people, word builder, sounds with how-to-say guides, roots (practice for 14 word families) and root builder, grammar (19 topics with quick checks), verb table (13 persons) with a quiz, case endings practice, verb forms I–X and weak verbs, top 10,000 news words, a page to paste your own Arabic and point at its words, phrasebook (three varieties, formal-to-street ladder), books and online courses. Its first page is a list of all of these.
- **Qur'an:** its own section. Every surah with translations, word meanings and tafsir, reciters, verses marked as read and a daily goal; 81 topics in nine themes, such as marriage and family or the prophets, with the verses about each; prayer and two surahs word by word; the Qur'an's 500 commonest words; the words that stand out in each surah; and short surahs to learn by heart by hiding the words.
- **Talk:** Claude as a conversation partner in Fuṣḥā, Egyptian or Levantine, 30 scenes (everyday, healthcare, university, longer stories), using only words you've unlocked. As a phone call, where you speak, Claude answers aloud and the corrections come at the end, or typed. Also 60-second answers: a surprise question to answer aloud before the time runs out.
- **Monthly level check** (from Me, Skills): reading, listening, writing and speaking on things you haven't seen, marked on the same six levels every month, with your recordings kept on the device so you can hear yourself change.
- **Why?** After a wrong answer, Claude explains that exact mistake in plain English, and you can ask more about it.
- **Check my handwriting** (in the Library): write on paper, take a photo, and Claude says which letters to shape or join differently, beside the printed shape to aim for.
- **Shadowing** (in the Library): speak along with a line, then hear both voices together.
- **Me:** skills dashboard (script, vocabulary, reading, listening, speaking, writing), CEFR band, can-do list, appearance (eight themes, light or dark, your own colours, fonts for English, Arabic and the Qur'an), settings.
- **Learn from a video** (in the Library): paste the transcript of a video you like, learn its key words, watch it, then answer questions. Claude picks the words and writes the questions, or the app does it on the device.
- **Timed rereading** (from Stories): read against the clock, then answer five questions about details that change every time. A speed counts only with four right.
- **Real-world reading:** menus, forms, tickets, signs and messages, with something to find in each. **One idea, three ways:** the same sentence in Fuṣḥā, Egyptian and Levantine, part by part, with a quiz.
- **Missions and trip plan** (from Talk): 20 things to do in Arabic away from the app, and a two-week plan for a country and a date.
- Similar verses side by side with a quiz, tajweed colours in the Qur'an reader, and the prayer line by line with a test

## Layout

| File | What it holds |
|---|---|
| `index.html` | Page shell and all CSS (cream hybrid theme, dark mode) |
| `js/data.js` | All course content: letters, vocab by unit (`VOCAB`), `UNITS`, `PLACEMENT`, stories, grammar, verb tables, roots, sound pairs, phrasebook, register ladder, weak verbs |
| `js/load.js` | Loads the big files the app can open without (`js/review.js`, `js/freq-rest.js`), and what a link needs before it is pressed |
| `js/front.js` | The Library's two views, the Qur'an as one picture, how faded a word is, and the small movements |
| `js/ink.js` | Ink, loaded when it is opened: the learner's words on pages, one word close up, and the practice line |
| `js/draw.js` | `AL.draw`: draws a page again by changing only what differs |
| `js/freq.js`, `js/freq-rest.js` | `AL_FREQ`: 10,000 news words by frequency, the first 2,000 and the rest (see `FREQUENCY-SOURCES.md` for licences) |
| `js/review.js` | `AL_REVIEW`: the native-speaker review sheet, as rows to read and as the Excel file to download; loaded when Teacher review or Talk opens |
| `js/review-pdf.js` | The same sheet as a fillable PDF; loaded only when it is downloaded |
| `js/review-files.js` | Puts review answers into the PDF and Excel files, and reads them back |
| `js/pdf-lib.min.js`, `js/fflate.min.js` | Outside libraries (MIT) for those files; loaded only when needed |
| `js/engine.js` | State, storage and sync, the one review schedule and its timing, points, skills, audio and speech helpers |
| `js/coach.js` | The learning engine: the pace, the weekly check-in and today's plan |
| `js/day.js` | The Start button: running today's plan from the first task to the last, and the bar at the top while it does |
| `js/feel.js` | Soft sounds, small animations and focus mode |
| `js/store.js` | Writes progress to this device in small pieces, only the ones that changed |
| `js/saving.js` | Choosing where progress is saved (this device, a cloud drive or the Claude account) |
| `js/meaning.js` | The English for an Arabic word you point at, or a phrase or verses you select. Words that only appear inside phrases are in `WORDS` in `js/data.js` |
| `js/quran.js`, `js/quran/` | The Qur'an reader, and its texts: one file for each surah, loaded when it is opened. Made by `tools/quran/` from published sources (see `QURAN-SOURCES.md`); not to be edited by hand |
| `js/quran/topics.js`, `js/topics.js` | Which verses belong to each topic, made by `tools/quran/topics.py` (see `QURAN-SOURCES.md`), and the Qur'an by topic page |
| `js/quran/words.js`, `js/qwords.js` | The 500 words the Qur'an uses most, made by `tools/quran/words.py`, and the page that teaches them and shows how much of the Qur'an they cover |
| `js/own.js` | Read your own: paste any Arabic text and point at its words |
| `js/video.js` | Learn from a video: reading a pasted transcript, its key words, and the questions. Loaded when the page opens |
| `js/verbquiz.js`, `js/endings.js` | The quiz on the Verb table page, and the Case endings page (sentences: `ENDINGS` in `js/practice-data.js`) |
| `js/voices.js` | Words said by people instead of the computer voice, loaded on the first sound. Made by `tools/voices/words.py` (see `VOICE-SOURCES.md`); not to be edited by hand |
| `js/recite.js` | Reciters of the whole Qur'an: choosing one, lighting up each word, and surahs kept for offline use. Its data, `js/quran/reciters.js` and `js/quran/t-*.js`, is made by `tools/reciters/times.py` |
| `site/` | The public pages (privacy, terms). Published with the King Fahd Complex recitations by `.github/workflows/recitation.yml` |
| `js/quran/r*.js` | The recitation of al-Fātiḥa and surahs 99 to 114, one MP3 for each verse. Made by `tools/voices/recite.py` |
| `js/translate.js` | The Translate page: on the device, or with Claude |
| `js/translate-engine.js` | The engine for translating on the device (Mozilla Public License 2.0), loaded when it is first used. Made by `tools/translate/build.py` (see `TRANSLATOR-SOURCES.md`); not to be edited by hand |
| `js/practice.js` | The Practice page: flashcards, matching pairs, gap-fill paragraphs at three levels |
| `js/senses.js` | Words with several meanings: the page and quiz, and other meanings of a word in the Qur'an reader (`js/quran/senses.js`, made by `tools/quran/senses.py`) |
| `js/steps.js` | The Three steps pages: this week and today's steps, your plan, what to do alongside, and the Qur'an round |
| `js/practice-data.js` | Its words (`TOP`, the 500 commonest news words with vowels and usual meanings) and passages (`GAPS`). Not yet checked by a native speaker |
| `js/look.js` | How the app looks: themes, your own colours, light or dark, fonts, and the Appearance page. Runs before anything is drawn |
| `js/font-*.js` | The fonts to choose from, kept in the app and loaded only when needed. Made by `tools/fonts/build.js`, unchanged, each with its licence (SIL Open Font License); not to be edited by hand |
| `js/lesson.js` | Lessons, practice, checkpoints, placement test, every question type and grading |
| `js/reads-data.js` | The 39 short texts; loaded after `js/data.js` |
| `js/reads.js` | How much of a text the learner knows, and words from stories in the review schedule |
| `js/ears.js` | Ear training with the recordings in `js/voices.js` |
| `js/write.js` | Writing letters and short words from memory |
| `js/retell.js` | Telling a story back three times |
| `js/timed-data.js`, `js/timed.js` | Timed rereading: 12 texts whose details change, and the page |
| `js/realread-data.js`, `js/realread.js` | Real-world reading: 12 menus, forms, tickets, signs and messages |
| `js/ideas-data.js`, `js/ideas.js` | One idea, three ways: 20 sentences in three kinds of Arabic, and the quiz |
| `js/missions.js` | Missions and the trip plan |
| `js/mystery-data.js`, `js/verbs-data.js` | The missing mapmaker's papers and words, the labels, and 51 more verbs. Made by `tools/mystery/build.js` from the texts in `tools/mystery/content/`; not to be edited by hand. Unchecked by a teacher |
| `js/cases-data.js` | The 17 shorter mystery cases, with the words and pictures only they use. Made by the same script; unchecked by a teacher |
| `js/mystery.js` | The mysteries: 18 cases in six stages, opened by passing units and read from their papers |
| `js/lines.js` | Lines the learner has read, for “More about this word”, meanings under words, the missing-word question and reading aloud |
| `js/labels.js`, `js/hands.js` | Words you already know, and Lettering (six styles of writing) |
| `js/call.js` | Phone calls with Claude, and asking Claude for corrections (also for the 60-second answers) |
| `js/minute.js`, `js/minute-data.js` | 60-second answers, and their questions. Unchecked by a teacher |
| `js/shadow.js` | Shadowing: speaking along with a line, and hearing both voices |
| `js/diary.js` | The Arabic diary: writing, corrections from Claude, and past entries |
| `js/mistakes.js`, `js/mistakes-data.js` | The mistake notebook, its short lessons, and words that get mixed up side by side. The lessons are unchecked by a teacher |
| `js/level.js`, `js/level-run.js`, `js/level-data.js` | The monthly level check: when it is due and what it found, the check itself, and its texts (loaded with its page). The texts are unchecked by a teacher |
| `js/why.js` | “Why?”: Claude's explanation of a wrong answer, and follow-up questions |
| `js/handcheck.js` | Check my handwriting: a photo of writing on paper, looked at by Claude. Loaded with its page |
| `js/hooks.js` | Memory hooks: the learner's own picture or phrase for a word that keeps slipping |
| `js/partners.js`, `js/partners-data.js` | Word partners: words that go together, opposites and near-twins. Unchecked by a teacher |
| `js/app.js` | Views (Path, Review, Library and Qur'an pages, Talk, Me) and actions; boots the app |
| `js/listen.js` | Listen on the go: hands-free practice, and marking what you knew afterwards |
| `js/realears.js`, `js/numbers.js`, `js/noise.js` | Real-life listening: fast speech, numbers in words (unchecked by a teacher) and the background noise, made in the browser |
| `tests/` | Automatic checks (see Tests) |
| `windowsapp/` | Windows app: `Program.cs` (C#, .NET Framework 4.8 and WebView2, both part of Windows), installer script, icon |
| `androidapp/` | Android app: `src/MainActivity.java` (plain Android, no libraries), `src/Listen.java` (Listen on the go with the screen off), build and signing-key scripts |
| `shared/shim.js` | The page's side of the Windows and Android apps: `window.claude`, as the Mac app's `Shared.swift` gives it |
| `macapp/` | Mac app: `main.swift` (window, menus, sync folder), `Update.swift` (one-click updates), `Backups.swift` (copies of the progress), `Shared.swift` (Claude or on-device AI, Arabic speech, the `window.claude` shim), build and DMG scripts, icon |
| `js/similar.js`, `js/tajweed.js`, `js/pray.js` | Similar verses, tajweed colours in the reader, and the prayer line by line; the data is in `js/quran/similar.js` and `js/quran/tajweed.js` |

## Tests

GitHub runs these after every push (`.github/workflows/checks.yml`): the course data has no gaps, every page, story and question opens, and progress sync keeps everything. To run them here, with Node 22 or later: `npm ci` once, then `npm test`. The page checks use Chrome. When `windowsapp/`, `androidapp/` or `shared/` change, GitHub also installs both apps on Windows and an Android emulator and uses them (`tests/apps/`).

## Content checks

Standard Arabic was checked against nine textbooks (Gateway to Arabic 1–3, Alif Baa, Al-Kitaab 1, Mastering Arabic 1 activity book, Mastering Arabic Vocabulary ×2, Levantine Arabic for Non-Natives) by OCR. The books themselves are not in this repo. Egyptian has no book to check against, and Qur'anic text was typed by hand: both need a native speaker or teacher to review.
