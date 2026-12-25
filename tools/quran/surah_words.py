#!/usr/bin/env python3
"""Makes js/quran/surah-words.js: for each surah, the words that stand out in it, the roots found nowhere else in the Qur'an,
   the prophets it names, and how many words and roots it has.
   python3 tools/quran/surah_words.py /tmp/quran-raw
   Everything is counted from js/quran/s*.js and the root pages of the Quranic Arabic Corpus that fetch.py downloads. Nothing here is
   written by hand but the English names of the prophets: the Arabic is as published and the meanings are the corpus's own."""
import json, math, re, sys
from collections import Counter, defaultdict
from pathlib import Path
from words import OUT, PAUSES, clean, key, load, rows as common, words, verses   # words.py also writes words.js again, unchanged

RAW, KEEP = Path(sys.argv[1]) / 'roots', 12
# Each prophet's name as the text spells it, without vowels, and how often the Qur'an names him, to check the count against.
# Dhul-Kifl is two words, so his second is counted. Yūnus is also called Dhun-Nūn (21:87) and "the companion of the fish" (68:48): names only here.
PROPHETS = [('Ādam', 'Adam', 'ءادم|ادم', 25), ('Idrīs', '', 'إدريس', 2), ('Nūḥ', 'Noah', 'نوح', 43), ('Hūd', '', 'هود', 7), ('Ṣāliḥ', '', 'صلح', 9),
            ('Ibrāhīm', 'Abraham', 'إبرهيم|إبرهم', 69), ('Lūṭ', 'Lot', 'لوط', 27), ('Ismāʿīl', 'Ishmael', 'إسمعيل', 12), ('Isḥāq', 'Isaac', 'إسحق', 17),
            ('Yaʿqūb', 'Jacob', 'يعقوب', 16), ('Yūsuf', 'Joseph', 'يوسف', 27), ('Ayyūb', 'Job', 'أيوب', 4), ('Shuʿayb', '', 'شعيب', 11),
            ('Mūsā', 'Moses', 'موسى', 136), ('Hārūn', 'Aaron', 'هرون', 20), ('Dhul-Kifl', '', 'ٱلكفل', 2), ('Dāwūd', 'David', 'داود|داوۥد', 16),
            ('Sulaymān', 'Solomon', 'سليمن', 17), ('Ilyās', 'Elijah', 'إلياس', 2), ('al-Yasaʿ', 'Elisha', 'ٱليسع', 2), ('Yūnus', 'Jonah', 'يونس', 4),
            ('Zakariyyā', 'Zechariah', 'زكريا', 7), ('Yaḥyā', 'John', 'يحيى', 5), ('ʿĪsā', 'Jesus', 'عيسى', 25), ('Muḥammad', '', 'محمد|أحمد', 5)]

text = {(s, a, w): (ar, en, tr) for uses in words.values() for ar, en, tr, s, a, w in uses}
size = Counter(k[0] for k in text); total = len(text)

# ---------- roots ----------
where, letters = defaultdict(list), {}
for f in RAW.glob('*.html'):
    q, h = bytes.fromhex(f.stem).decode(), f.read_text('utf8')
    if len(q) < 2: continue   # a letter's page, not a root's
    letters[q] = re.search(r'<h2.*?<span class="ax">(.*?)</span>', h, re.S)[1].replace(' ', '')
    for s, a, w, tr in set(re.findall(r'<span class="l">\((\d+):(\d+):(\d+)\)</span> <i class="ab">(.*?)</i>', h)):
        k = int(s), int(a), int(w) - 1
        assert re.sub('<[^>]+>', '', tr) == text[k][2], (q, k, tr, text[k])   # the place in the dictionary is the same word in the reader
        where[q].append(k)
here = defaultdict(lambda: defaultdict(list))
for q, uses in where.items():
    for k in uses: here[k[0]][q].append(k)

# A word that is on the list of the 500 commonest keeps its spelling there, so that knowing it on one page counts on the other.
listed = {key(r[0]): r for r in common}


def row(s, q):
    """[root, word, transliteration, meaning, times here, times in all, verse, place]: the written word this surah uses most from the root."""
    uses = sorted(here[s][q]); forms = Counter(key(text[k][0]) for k in uses if clean(text[k][1]))
    if not forms: return None
    form = min(forms, key=lambda f: (-forms[f], len(f))); mine = [k for k in uses if key(text[k][0]) == form and clean(text[k][1])]
    en = Counter(clean(text[k][1]) for k in mine).most_common(1)[0][0]; k = next(k for k in mine if clean(text[k][1]) == en); ar, _, tr = text[k]
    if form in listed and any(text[m][0] == listed[form][0] for m in mine): k = next((m for m in mine if text[m][0] == listed[form][0] and clean(text[m][1]) == en), k); ar, _, tr = text[k]
    return [letters[q], ar, tr, en, len(uses), len(where[q]), k[1], k[2]]


def names(s):
    out = []
    for i, (_, _, ar, _) in enumerate(PROPHETS):
        at = found[i].get(s)
        if at: out.append([i, len(at), min(at)])
    return out


bare = lambda t: re.sub('[^ء-يٱۥ]', '', t).replace('ـ', '')
found = []
for name, _, ar, n in PROPHETS:
    hits = defaultdict(list)
    for (s, a, w), (t, en, tr) in text.items():
        # Hūd, Ṣāliḥ and Yaḥyā are also ordinary words (Jews, righteous, he lives), so there the meaning has to be the name.
        if re.fullmatch(f'(?:[وفبلي]|أ)*(?:{ar})ا?', bare(t)) and (name not in ('Hūd', 'Ṣāliḥ', 'Yaḥyā') or re.search(r'\b(Hud|Salih|Yahya)\b', en)): hits[s].append(a)
    got = sum(map(len, hits.values())); found.append(hits)
    if got != n: print(f'{name}: found {got}, expected {n}', sorted((s, a) for s, l in hits.items() for a in l))

out = {}
for s in range(1, 115):
    roots = here[s]; score = lambda q: len(roots[q]) * math.log(len(roots[q]) / size[s] / (len(where[q]) / total))
    alone = {q for q in roots if len(roots[q]) == len(where[q])}
    # First what is said more than once and more than elsewhere, then, in short surahs, the rest, rarest first.
    pick = sorted((q for q in roots if len(roots[q]) > 1 and score(q) > 0), key=score, reverse=True); pick += sorted(set(roots) - set(pick) - alone, key=lambda q: (len(where[q]), q))
    # Shown with the words most special to this surah first, so names and stories come before "he said".
    main = [r for r in (row(s, q) for q in pick) if r][:KEEP]; shown = {r[0] for r in main}
    only = sorted((r for r in (row(s, q) for q in alone if letters[q] not in shown) if r), key=lambda r: r[6:])
    out[s] = {'words': size[s], 'roots': len(roots), 'alone': len(alone), 'main': sorted(main, key=lambda r: (-r[4] / r[5], r[6:])), 'only': only, 'names': names(s)}
notice = (OUT / 'index.js').read_text('utf8').split('*/')[0].replace('build.py', 'surah_words.py') + '*/\n'
data = {'prophets': [p[:2] for p in PROPHETS], 'surahs': out}
(OUT / 'surah-words.js').write_text(notice + 'window.AL_QURAN.surahWords=' + json.dumps(data, ensure_ascii=False, separators=(',', ':')) + ';\n', 'utf8')
print(len(where), 'roots,', sum(map(len, where.values())), 'places')
for s in (1, 2, 12, 55, 105, 112): print(s, {k: v for k, v in out[s].items() if k not in ('main', 'only')}, [(r[0], r[1], r[3], r[4], r[5]) for r in out[s]['main']], [(r[1], r[3]) for r in out[s]['only']][:12])
