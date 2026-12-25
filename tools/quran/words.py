#!/usr/bin/env python3
"""Makes js/quran/words.js: the 500 written words that appear most often in the Qur'an, for the "Qur'an's commonest words" page.
   python3 tools/quran/words.py
   Everything comes from js/quran/s*.js, so run build.py first if those need updating. Nothing here is written by hand:
   the Arabic is one of the published spellings, and the meanings are the Quranic Arabic Corpus's own, commonest first,
   without its brackets and punctuation."""
import json, re, unicodedata
from collections import Counter, defaultdict
from pathlib import Path

OUT = Path(__file__).resolve().parents[2] / 'js' / 'quran'
LETTER = re.compile('[ء-يٱ]')

TOP, MEANINGS, SHARE = 500, 2, .12
PAUSES = re.compile('[ۖ-ۜ]+$')
# Small words that don't make two meanings different, so "he said" and "said" are one.
SMALL = set('a an the is are was were he she it they you we i to of be will do does did have has had that your his their our my'.split())


def load(s): t = (OUT / f's{s:03d}.js').read_text('utf8'); return json.loads(t[t.index('=', t.index('*/')) + 1:].rstrip().rstrip(';'))


def key(w):
    """Spellings that count as the same word: the last vowel, pause signs and the way it joins the word before don't matter, but the other vowels do,
    so مِن (from) and مَن (who) stay apart."""
    w = unicodedata.normalize('NFD', w).replace('ٰ', 'ا' if not re.search('[ىو]ٰ', w) else '')
    w = re.sub('[^ء-غف-يٱً-ِّٔ]', '', w).replace('ٱ', 'ا')
    w = re.sub('^(.[ً-ِ]?)ّ', r'\1', re.sub('ّ([ً-ِ])', r'\1ّ', w))
    return re.sub('[ً-ِ]+(ّ?)$', r'\1', w)


def clean(en):
    en = re.sub(r'\s+', ' ', re.sub(r'\([^)]*\)|\[[^\]]*\]', ' ', en)); en = re.sub(r'[.,;:!?"“”]', '', en).strip(' -–')
    first, *rest = en.split(' ')
    return en if first in ('I', 'O', 'Allah') or first in NAMES or (first == 'Most' and rest and rest[0][0].isupper()) else en[:1].lower() + en[1:]


words, verses = defaultdict(list), {}
for s in range(1, 115):
    T = load(s)
    for i, text in enumerate(T['ar']):
        out, pair = [], T['pairs'].get(str(i + 1))
        for t in text.split(' '):
            if not LETTER.search(t): continue
            if pair is not None and len(out) - 1 == pair: out[-1] += ' ' + t; pair = None
            else: out.append(t)
        verses[s, i + 1] = len(out)
        for w, t in enumerate(out): words[key(t)].append((PAUSES.sub('', t), T['wen'][i][w], T['wtr'][i][w], s, i + 1, w))
total = sum(verses.values())
# Names and titles keep their capital: words the source writes with one where nothing begins.
upper, lower = Counter(), Counter()
for uses in words.values():
    for _, en, *_ in uses:
        for m in re.finditer(r"[A-Za-z][\w'’-]*", en):
            if m.start(): (upper if m[0][0].isupper() else lower)[m[0].lower()] += 1
NAMES = {x[0].upper() + x[1:] for x in upper if upper[x] > lower[x] and len(x) > 2} | {x.title() for x in upper if '-' in x and upper[x] > lower[x]}
NAMES -= set('Nay Then Why Yes So Our Gardens Mercy Children Command'.split())   # ordinary words the source likes to begin a speech with

rows = []
for uses in sorted(words.values(), key=len, reverse=True)[:TOP]:
    ar = Counter(u[0] for u in uses).most_common(1)[0][0]
    en, kept = Counter(e for e in (clean(u[1]) for u in uses) if e), []
    for e, n in en.most_common(8):
        core = set(e.lower().split()) - SMALL or set(e.lower().split())
        if len(kept) < MEANINGS and (not kept or n >= SHARE * len(uses)) and not any(core & c for _, c in kept): kept.append((e, core))
    first = kept[0][0]
    tr = Counter(u[2] for u in uses if u[0] == ar and u[2]).most_common(1)[0][0]
    # The example is a short verse that uses this spelling with its commonest meaning.
    egs = [u for u in uses if u[0] == ar and clean(u[1]) == first] or [u for u in uses if u[0] == ar]
    eg = min(egs, key=lambda u: (abs(verses[u[3], u[4]] - 6), -u[3], u[4]))
    rows.append([ar, tr, ', '.join(e for e, _ in kept), len(uses), *eg[3:]])
assert len({r[0] for r in rows}) == TOP
notice = (OUT / 'index.js').read_text('utf8').split('*/')[0].replace('build.py', 'words.py') + '*/\n'
(OUT / 'words.js').write_text(notice + 'window.AL_QURAN.words=' + json.dumps({'total': total, 'list': rows}, ensure_ascii=False, separators=(',', ':')) + ';\n', 'utf8')
known = 0
for i, r in enumerate(rows, 1):
    known += r[3]
    if i in (50, 100, 200, 300, 500): print(f'{i} words: {100 * known / total:.1f}% of {total}')
