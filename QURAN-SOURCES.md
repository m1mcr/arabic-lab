# Sources for the Qur'an reader

The reader (`#surah`, `js/quran.js`) shows published texts word for word. They are in `js/quran/`, one file for each of the 114 surahs, and are made by the scripts in `tools/quran/`. Nothing in them was written or changed for this app. (The introductions to the surahs, in `js/intros.js`, are ours: see below.) Everything was downloaded from the publishers on 24 December 2026.

## Arabic: Tanzil (CC BY 3.0)

Tanzil Quran Text (Uthmani, Version 1.1), Copyright (C) 2007-2026 Tanzil Project, https://tanzil.net/ . Licence: Creative Commons Attribution 3.0.

> Permission is granted to copy and distribute verbatim copies of this text, but CHANGING IT IS NOT ALLOWED. This Quran text can be used in any website or application, provided that its source (Tanzil Project) is clearly indicated, and a link is made to tanzil.net to enable users to keep track of changes. This copyright notice shall be included in all verbatim copies of the text, and shall be reproduced appropriately in all files derived from or containing substantial portion of this text.

Updates: http://tanzil.net/updates/ . The opening “In the name of God” line, which Tanzil keeps in front of verse 1, is shown on a line of its own. Surah names, their English meanings and places of revelation are from Tanzil's `quran-data.xml` (CC BY).

## Translations: QuranEnc.com

- **Saheeh International**, version 1.1.2. QuranEnc lists it as “English Translation - Noor International Center” (`english_saheeh`), https://quranenc.com/en/browse/english_saheeh
- **Rowwad Translation Center**, version 1.0.22 (`english_rwwad`), https://quranenc.com/en/browse/english_rwwad

QuranEnc lets anyone download and republish these if the content is not modified, the publisher and QuranEnc.com are named, the version number is shown, QuranEnc is told of any note on the translation, the translation is updated to its latest version, and no inappropriate advertisements appear with it. **So check for new versions now and then**: run `tools/quran/fetch.py` into an empty folder, then `build.py` and `check.py`.

## Word meanings and transliteration: Quranic Arabic Corpus (GNU GPL)

Quranic Arabic Corpus, Kais Dukes, University of Leeds, https://corpus.quran.com/ . Available under the GNU General Public License with its terms of use (https://corpus.quran.com/download/): it can be used in any website or application provided its source is clearly indicated, with a link. The word-by-word English is derived from work by Shehnaz Shaikh and Kausar Khatri. The files in `js/quran/` that contain it are shared under the same licence, for that part. Its FAQ describes the data as free for non-commercial use, so ask first if this app is ever sold.

**Words of a surah** (`js/quran/surah-words.js`, made by `tools/quran/surah_words.py`): counted from the texts above and the root pages of the corpus's dictionary (https://corpus.quran.com/qurandictionary.jsp), read 25 December 2026. Every word listed in the dictionary was matched to the same place in the reader by its transliteration. Word counts were compared with those printed in The Qur'an Companion (see “Not included”): 108 of the 110 read from it agree. Same licence as the corpus.

**Lists for searching** (`js/quran/find-*.js`, made by `tools/quran/search-index.js`): which verses each word of the Arabic and of each translation is in, counted from the texts above. The app uses them only to find a verse and never shows them; the verse itself always comes, unchanged, from its surah's file.

## Tafsir: Al-Mukhtasar in English (CC BY 4.0)

Tafsir Center for Quranic Studies (Markaz Tafsir), https://tafsir.net/ , from the centre's own data set https://huggingface.co/datasets/tafsircenter/tafsir-mcp-data . Licence: https://creativecommons.org/licenses/by/4.0/ . No changes were made.

## Introductions to the surahs: ours, with one line from the Tafsir Center

“About this surah” is made of two files:

- `js/quran/goals.js`: one line in Arabic on the aim of each surah, exactly as published, and the traditional order of revelation. From the same Tafsir Center data set as the tafsir, CC BY 4.0, made by `tools/quran/goals.py`. Read 25 December 2026.
- `js/intros.js`: written for this app by Claude. The main idea is a translation of the Tafsir Center's line, so it is a changed version of their work. Which surahs scholars place differently, Mecca or Medina, is taken from the notes in the same data set. The link to the surah before, name, passages (also shown as headings between verses) and what to look out for are from general knowledge; the verse numbers were compared with the Saheeh International translation. **Nobody with knowledge of the Qur'an has checked any of it yet**, and the app says so. Reported virtues of surahs are left out on purpose. The layout (where it was revealed, how it follows on, its theme, then verses under short headings) is like that of many printed translations; no book's introductions or headings were copied or reworded.

## Recitation: King Fahd Glorious Qur'an Printing Complex

Shaikh Muhammad Ayyub, Ḥafṣ from ʿĀṣim, recorded in 1410 AH, in `js/quran/r001.js` and `r099.js` to `r114.js`: al-Fātiḥa and the 16 short surahs the reader offers to learn by heart. The Complex, https://qurancomplex.gov.sa/ , offers its recitations free for general use, naming computer apps and websites, to government and private users inside and outside Saudi Arabia (https://qurancomplex.gov.sa/en/?p=3979 , read 24 December 2026). Each file also carries this note: “The recitation recording is free and is available on the Complex's website”.

The Complex's own files, one for each verse, were taken from the copy at https://huggingface.co/datasets/fawazahmed0/quran-audio (reciter `ayyoub-ayat`), because the Complex's site couldn't be reached from where this was built. They were made smaller (mono, 32 kbps) by `tools/voices/recite.py` and are otherwise as published. The opening “In the name of God” before surahs 99 to 114 plays verse 1:1. The whole Qur'an would add about 400 MB, so the other surahs are played or downloaded from outside the app, as below.

## Reciters of the whole Qur'an

None of these recordings are in this repository or the app. `js/recite.js` plays them from the address in `js/quran/reciters.js`, or downloads a surah into the app's own storage when the learner asks. A reciter shows only while `status.json` on the `recitation-status` branch says yes (made every three days by `.github/workflows/reciters.yml`).

**King Fahd Glorious Qur'an Printing Complex:** Maher al-Muaiqly (recorded 1430 to 1440 AH) and Muhammad Ayyub (1410 AH). Terms as above: free for general use, apps included. `.github/workflows/recitation.yml` takes the Complex's own files (one for each verse, reciters `ayat-12-1-2020` and `ayyoub-ayat` in the same Hugging Face copy) and makes one MP3 for each surah with `tools/reciters/complex.py`: mono, 32 kbps, with the silence between verses shortened and verse 1:1 as the opening line. They are published on this repository's GitHub Pages site. The same copy also has Ibrahim al-Akhdar, Ali al-Hudhaifi and Khalid al-Muhanna, left out because a Pages site may hold only 1 GB.

**Quran Foundation:** al-Ḥuṣarī, al-ʿAfāsī, al-Minshāwī, ʿAbd al-Bāsiṭ, as-Sudays and ash-Shuraym, from download.quranicaudio.com. Its developer terms (https://api-docs.quran.foundation/legal/developer-terms/ , updated 20 November 2026, read 25 December 2026) let people keep recitations offline for as long as they want if they ask for the download, the files stay in the app's private storage, Quran Foundation and the reciter are credited, and the app stays in step with its Content Sync service at least every seven days, deleting what is withdrawn. They must not be rehosted, and nothing from its service may go in a public repository. So `tools/reciters/check.mjs` asks Content Sync with the keys in this repository's secrets (`QF_CLIENT_ID`, `QF_CLIENT_SECRET`) and publishes only a 1 or 0 for each surah. If access ends, everything turns to 0 and the apps delete those downloads. The privacy page and terms it requires are in `site/`.

**When each word is said** (`js/quran/t-*.js`, made by `tools/reciters/times.py`, and `t-inside.js` by `tools/reciters/inside.py` from Ayyub's, timed by computers and not checked by ear):
- Tawqit Quran Timings, https://huggingface.co/datasets/kkamranxyz/tawqit-quran-timings , CC0: al-Ḥuṣarī, al-Minshāwī, ʿAbd al-Bāsiṭ, as-Sudays, ash-Shuraym. Made for these same files.
- Quran word timings on mp3quran.net recordings, Voltaro Studio, https://huggingface.co/datasets/voltarostudio/quran-word-timings-mp3quran , CC BY 4.0 (https://creativecommons.org/licenses/by/4.0/). Changed: moved to fit our files, for al-Muʿayqilī and Ayyūb verse by verse, and for al-ʿAfāsī by matching the sound of two releases (`tools/reciters/alafasy.py`). Twelve of his surahs (3, 5, 7, 11, 14, 17, 26, 28, 37, 45, 74, 81) didn't fit and aren't offered.

## Topics: Quranpedia.net

Which verses belong to a topic (`js/quran/topics.js`, shown on `#topics`) comes from the topics index of Quranpedia.net (الموسوعة القرآنية), https://quranpedia.net/ , version 2026-12-25, https://quranpedia.net/dumps/topics-index.json.gz . Its licence (https://quranpedia.net/dumps/LICENSE.md , read 25 December 2026) makes the data free to use inside apps, and asks anyone republishing it, in full or in part, as downloadable data to credit Quranpedia.net with a link and state the version. It is corrected continuously, so **get the new file now and then** and run `tools/quran/topics.py`.

Ours, made with AI and not checked by anyone with knowledge of the Qur'an: which of its topics are shown and how they are joined and grouped, their English names, and leaving out 13 references that didn't match their topic (listed as `OUT` in the script). The verses around a listed verse are added by the app and marked "Around it". The verses themselves are the reader's own texts, above.

## Tajweed colours: Quranpedia (CC BY 4.0)

Where each recitation rule applies (`js/quran/tajweed.js`) comes from the npm package `@quran.ws/tajweed-annotations` 0.3.0 (corpus 0.5.0), © 2026 Quranpedia, licensed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/): https://github.com/quranpedia/tajweed-engine . Changes: `tools/quran/tajweed.py` carries its places from the King Fahd Complex's spelling to Tanzil's, joins its rules into eight groups, colours each letter together with its marks, leaves out places where reciters differ (42:2 and 19:1) and one that looks like a mistake (the small alif of 2:72, marked as a long madd), and moves two verses (27:20 and 35:43) by one sign, because the published text differs there.

The names of the rules are the usual ones. The short English explanations in `js/tajweed.js` are ours and nobody has checked them. The verses are not altered: the colours are painted over the text.

## Similar verses: Quranpedia.net

Which verses are alike (`js/quran/similar.js`, shown on `#similar`) comes from Quranpedia.net's similar verses, https://quranpedia.net/ , version 2026-12-25, https://quranpedia.net/dumps/similar.json.gz , on the same terms as the topics above. Only the verse numbers are used, not its notes, pictures or videos. `tools/quran/similar.py` keeps the lists whose verses share a run of wording, and splits a list that covers two passages; both are our choice. What differs is worked out in the app from the reader's own text.

## Prayer line by line

Al-Fātiḥa on `#quran/line` is the reader's own text, translation and word meanings. The other lines are `PRAYER` in `js/data.js`, compared with hadiths on HadeethEnc.com, which the page links to; no text is taken from it. Their English and the word meanings (`GLOSS` in `js/pray.js`) are ours and nobody has checked them.

## Not included

- The recordings of Quran Foundation's reciters: they may be played and kept by the learner, but not shared from here (see above).
- Mawdudi's introductions to the surahs, in the abridged English of The Qur'an Project (2013): its notice says no rights are reserved, but the text comes from “Towards Understanding the Qur'an”, published by the Islamic Foundation (now an imprint of Kube Publishing), and nothing was found that shows it may be passed on. Both were asked by email on 2026-12-25; the reader shows a locked section without the text, and the text must not be added to this public repository unless they agree. Each introduction links to Quran.com's instead.
- The text of The Qur'an Companion (A.B. al-Mehri, Qur'an Wiki, 2021, https://www.quranproject.org/go_files/pdf/913524-The-Quran-Companion-Quran-Wiki.pdf ): its notice says no rights are reserved if nothing is changed and the publisher is told. But its introduction says the background to each surah comes mainly from Mawdudi's “Tafheem al-Qur'an”, and other parts name no source, so it isn't clear the publisher can pass them on. Only its idea of key words for each surah is used.
- The Majestic Quran's introductions and headings: copyrighted, and no permission was found.
- Tafsir Ibn Kathir in English: no licence to include it was found, so each verse links to it on Quran.com.
- Texts from Quran.com's own service: its terms do not allow them in a public repository.
