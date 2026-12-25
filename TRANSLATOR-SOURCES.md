# Translator sources

The Translate page can work on the device, with the same kind of engine and models that Firefox uses to translate web pages. Checked on 25 December 2026.

| Part | What it is | Licence | Where from |
|---|---|---|---|
| Engine | `@browsermt/bergamot-translator` 0.4.9, unchanged, packed into `js/translate-engine.js` by `tools/translate/build.py` | Mozilla Public License 2.0 | [npm](https://www.npmjs.com/package/@browsermt/bergamot-translator), source at [browsermt/bergamot-translator](https://github.com/browsermt/bergamot-translator) |
| Models | English to Arabic and Arabic to English, architecture `base-memory`, marked `Release` in Mozilla's list | Mozilla Public License 2.0 ([mozilla/firefox-translations-models](https://github.com/mozilla/firefox-translations-models)) | [Mozilla's list of models](https://storage.googleapis.com/moz-fx-translations-data--303e-prod-translations-data/db/models.json), fetched as [@langle/mt-en-ar](https://www.npmjs.com/package/@langle/mt-en-ar) 2026.1125.0 and [@langle/mt-ar-en](https://www.npmjs.com/package/@langle/mt-ar-en) 2026.1211.0 |

The models are not in this repository or in the apps. The app fetches them (two archives, 50 MB) when the learner presses Download, checks each against its SHA-256, and keeps them in its own storage.

Mozilla's storage lets only a few sites fetch from it, so a page in the apps can't. The two npm packages, published by another open-source project, hold the same files: on 25 December 2026 every file in them was compared with Mozilla's own by SHA-256 and was identical. The pinned hashes mean that nothing else can be put in their place. If the packages ever go, put the same files anywhere that sends `Access-Control-Allow-Origin: *` to every site.

Mozilla's own scores for these two models on the FLORES-200 test (COMET-22, where higher is better and 1 is the top): 0.860 in each direction.

## Moving to newer models

1. In Mozilla's list, find `en-ar` and `ar-en` and take the entry whose `releaseStatus` is `Release`.
2. Find or make a gzipped tar of its three files (names starting `model.`, `lex.` and `vocab.`), compare them with Mozilla's, and put the archive's address, size and SHA-256 into `MODELS` in `js/translate.js`.
3. If the model's file name ends in `intgemm8.bin` instead of `intgemm.alphas.bin`, set `gemm-precision` to `int8shiftAll`.
4. Try it both ways in the real apps, not only in a browser at `localhost`, which Mozilla's storage does allow.
