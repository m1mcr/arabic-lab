#!/usr/bin/env python3
"""Makes js/quran/t-inside.js: when each word is said in the recitation inside the app (js/quran/r*.js, one MP3 for each verse).
   python3 tools/reciters/inside.py
   It is the same recitation as the "ayyub" files of complex.py, so the times come from js/quran/t-ayyub.js, moved from the surah's file
   to the verse's own MP3 with the cuts complex.py made. Hundredths of a second from the start of the verse's MP3."""
import json
from pathlib import Path
from complex import AFTER, BEFORE, GAP, HERE, opened

JS = HERE.parents[1] / 'js' / 'quran'
SURAHS = [1, *range(99, 115)]
load = lambda f, mark: json.loads((t := (JS / f).read_text('utf8'))[t.index(mark, t.index('*/')) + len(mark):].rstrip().rstrip(';'))
cuts, times, out = json.loads((HERE / 'cuts-ayyub.json').read_text()), load('t-ayyub.js', '.ayyub='), {}
size = lambda c: min(c[2], c[1] + AFTER) - max(0, c[0] - BEFORE) + GAP
for s in SURAHS:
    text, at, t, rows = load(f's{s:03d}.js', f'[{s}]='), size(cuts[0][0]) if opened(s) else 0, 0, []
    words, w, heard = [(v, j) for v, x in enumerate(text['wen']) for j in range(len(x))], -1, []
    for n in times[s - 1][0]:   # as js/recite.js reads them: a negative number goes back to a word said again
        if n < 0: w = -n - 2; continue
        t += n; w += 1; heard.append((t, *words[w]))
    for v, c in enumerate(cuts[s - 1]):
        rows.append([[j, max(0, t - at + max(0, c[0] - BEFORE))] for t, x, j in heard if x == v]); at += size(c)
        assert [r[1] for r in rows[-1]] == sorted(r[1] for r in rows[-1]) and rows[-1][-1][1] < c[2], (s, v)
    out[s] = rows
(JS / 't-inside.js').write_text((JS / 't-ayyub.js').read_text('utf8').split('*/')[0].replace('times.py', 'inside.py') + '*/\nwindow.AL_QURAN.insideTimes=' + json.dumps(out, separators=(',', ':')) + ';\n', 'utf8')
print(len(out), 'surahs')
