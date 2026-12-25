#!/usr/bin/env python3
"""Makes js/quran/senses.js: for each written word of the Qur'an that its word-by-word translation puts in more than one way,
   those meanings, how often each is used, and a verse for each. The reader shows them when a word is clicked.
   python3 tools/quran/senses.py
   Everything comes from js/quran/s*.js, so run build.py first if those need updating. Nothing here is written by hand: the meanings
   are the Quranic Arabic Corpus's own, without its brackets and punctuation. Two that share a main word (sign, signs) count as one."""
import json, re
from collections import Counter
from words import OUT, SMALL, clean, key, words, verses   # words.py also writes words.js again, unchanged

SMALL = SMALL | set('and so then but or by with in on for from at who whom which those these this them him her us me my not no when indeed surely any all as if o upon than there you ones one'.split())
MOST = 6


def core(en):
    """The words that carry the meaning, cut to a rough stem."""
    ws = [w for w in re.findall(r"[a-z'’-]+", en.lower())]; big = [w for w in ws if w not in SMALL] or ws
    return {re.sub(r"(ing|ers|er|ed|es|s|ly|d|e|y|ies|ied|n)$", '', w) if len(w) > 4 else w for w in big}


out = {}
for k, uses in words.items():
    groups = []   # [stems, Counter of wordings, uses]
    for en, n in Counter(clean(u[1]) for u in uses if clean(u[1])).most_common():
        c = core(en); g = next((g for g in groups if g[0] & c), None)
        if not g: groups.append(g := [set(c), Counter(), []])
        elif len(g[1]) < 3: g[0] |= c
        g[1][en] += n; g[2] += [u for u in uses if clean(u[1]) == en]
    if len(groups) < 2: continue
    groups.sort(key=lambda g: -len(g[2])); rows = []
    groups = [g for g in groups if len(g[2]) * 100 >= len(uses)]   # one odd use of a very common word is a slip in the source more often than a meaning
    if len(groups) < 2: continue
    for _, names, us in groups[:MOST]:
        best = names.most_common(1)[0][0]; eg = min((u for u in us if clean(u[1]) == best), key=lambda u: (abs(verses[u[3], u[4]] - 8), u[3], u[4]))
        rows.append([best, len(us), *eg[3:]])
    out[k] = [len(uses), *rows]
notice = (OUT / 'index.js').read_text('utf8').split('*/')[0].replace('build.py', 'senses.py') + '*/\n'
(OUT / 'senses.js').write_text(notice + 'window.AL_QURAN.senses=' + json.dumps(out, ensure_ascii=False, separators=(',', ':')) + ';\n', 'utf8')
print(len(out), 'words with more than one meaning')
