# Translator sources

The Translate page can work on the device, with the same kind of engine and models that Firefox uses to translate web pages. Checked on 25 December 2026.

| Part | What it is | Licence | Where from |
|---|---|---|---|
| Engine | `@browsermt/bergamot-translator` 0.4.9, unchanged, packed into `js/translate-engine.js` by `tools/translate/build.py` | Mozilla Public License 2.0 | [npm](https://www.npmjs.com/package/@browsermt/bergamot-translator), source at [browsermt/bergamot-translator](https://github.com/browsermt/bergamot-translator) |
| Models | English to Arabic and Arabic to English, architecture `base-memory`, marked `Release` in Mozilla's list | Mozilla Public License 2.0 ([mozilla/firefox-translations-models](https://github.com/mozilla/firefox-translations-models)) | [Mozilla's list of models](https://storage.googleapis.com/moz-fx-translations-data--303e-prod-translations-data/db/models.json) |

The models are not in this repository or in the apps. The app fetches them from Mozilla (six files, 51 MB) when the learner presses Download, checks each against its SHA-256, and keeps them in its own storage.

Mozilla's own scores for these two models on the FLORES-200 test (COMET-22, where higher is better and 1 is the top): 0.860 in each direction.

## Moving to newer models

1. In Mozilla's list, find `en-ar` and `ar-en` and take the entry whose `releaseStatus` is `Release`.
2. Download its three files (model, lexicalShortlist, vocab) and put their paths, sizes and SHA-256 into `MODELS` in `js/translate.js`. The hashes are of the `.gz` files as downloaded.
3. If the model's file name ends in `intgemm8.bin` instead of `intgemm.alphas.bin`, set `gemm-precision` to `int8shiftAll`.
4. Try it both ways on the page. Files kept from the old models are left behind until the learner removes the translator.
