#!/usr/bin/env python3
"""Reads js/quran/*.js back and compares every verse, word, note and tafsir entry with the downloaded sources.
   The Arabic is also compared, letter by letter, with QuranEnc's own copy of the Qur'an.
   python3 tools/quran/check.py /tmp/quran-raw"""
import json, re, sys
from build import OUT, PAIRS, RAW, TRANS, count as words_in, sources


def load(name): t = (OUT / name).read_text('utf8'); return json.loads(t[t.index('=', t.index('*/')) + 1:].rstrip().rstrip(';'))


arabic, trans, words, tafsir, surahs = sources()
wrong, n = [], 0
def same(where, a, b):
    global n; n += 1
    if a != b: wrong.append(f'{where}: {a!r} is not {b!r}')


assert len(load('index.js')['surahs']) == 114
# Two editions spell a few things differently (small signs, silent alifs), so compare the consonants alone.
skeleton = lambda t: re.sub('[^ب-ي]', '', re.sub('[ىئ]', 'ي', t).replace('ـ', ''))
differ = []
for s, x in enumerate(surahs, 1):
    T = load(f's{s:03d}.js'); count = int(x['ayas'])
    enc = json.loads((RAW / f'quranenc/english_rwwad/{s}.json').read_text('utf8'))['result']
    for k, v in T.items():
        if k not in ('basmala', 'pairs'): same(f'{s} {k}', len(v), count)
    for a in range(1, count + 1):
        k, i = (s, a), a - 1
        same(k, (T['basmala'] + ' ' if a == 1 and 'basmala' in T else '') + T['ar'][i], arabic[k])
        same(k, list(zip(T['wen'][i], T['wtr'][i])), words[k]); same(k, len(words[k]), words_in(k, T['ar'][i]))
        for t in TRANS: same((k, t), (T[t][i], T[t + 'Notes'][i]), trans[t][k])
        same(k, T['tafsir'][i], tafsir[k])
        if skeleton(T['ar'][i]) != skeleton(enc[i]['arabic_text']): differ.append((k, T['ar'][i], enc[i]['arabic_text']))
for (s, a), i in PAIRS.items(): print('Two words shown as one:', (s, a), [w for w in arabic[s, a].split(' ') if re.search('[ء-ي]', w)][i:i + 2], words[s, a][i])
same('verses', len(arabic), 6236)
print(f'{n} comparisons, {len(wrong)} wrong; {len(differ)} verses differ in spelling from the second Arabic copy')
print('\n'.join(wrong[:20])); print(*differ[:12], sep='\n')
print('Words with no meaning:', sum(1 for v in words.values() for w in v if not w[0]), 'or transliteration:', sum(1 for v in words.values() for w in v if not w[1]))
sys.exit(bool(wrong))
