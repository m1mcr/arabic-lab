# Sources for the Qur'an reader

The reader (`#surah`, `js/quran.js`) shows published texts word for word. They are in `js/quran/`, one file for each of the 114 surahs, and are made by the scripts in `tools/quran/`. Nothing in them was written or changed for this app. Everything was downloaded from the publishers on 24 December 2026.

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

## Tafsir: Al-Mukhtasar in English (CC BY 4.0)

Tafsir Center for Quranic Studies (Markaz Tafsir), https://tafsir.net/ , from the centre's own data set https://huggingface.co/datasets/tafsircenter/tafsir-mcp-data . Licence: https://creativecommons.org/licenses/by/4.0/ . No changes were made.

## Not included

- Tafsir Ibn Kathir in English: no licence to include it was found, so each verse links to it on Quran.com.
- Texts from Quran.com's own service: its terms do not allow them in a public repository.
