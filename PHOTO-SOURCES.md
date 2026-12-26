# Photo reader sources

Read a photo works out the Arabic in a picture on the device. The Mac app uses the text recognition built into macOS 14 and later. Everywhere else, and on older Macs, it uses the parts below. Checked on 25 December 2026.

| Part | What it is | Licence | Where from |
|---|---|---|---|
| Engine | `tesseract.js-core` 7.0.0, which is Tesseract compiled for browsers, unchanged | Apache License 2.0 | [npm](https://www.npmjs.com/package/tesseract.js-core), source at [naptha/tesseract.js-core](https://github.com/naptha/tesseract.js-core) and [tesseract-ocr/tesseract](https://github.com/tesseract-ocr/tesseract) |
| Arabic model | `ara` from Tesseract's `tessdata_best`, in its smaller whole-number form | Apache License 2.0 | [@tesseract.js-data/ara](https://www.npmjs.com/package/@tesseract.js-data/ara) 1.0.0, from [tesseract-ocr/tessdata_best](https://github.com/tesseract-ocr/tessdata_best) |

`tools/photo/build.py` fetches both packages, checks them against their SHA-256 and packs them into `js/photo-engine.js`. The page loads that file the first time someone reads a photo.

It reads plain printed letters well. It is weaker with full vowel marks, handwriting, decorated lettering and photos taken at an angle, so the page marks words it is unsure of and lets the learner correct them. Claude can read the photo instead when the learner asks, which sends the photo to Claude.
