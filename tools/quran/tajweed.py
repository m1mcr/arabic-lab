#!/usr/bin/env python3
"""Makes js/quran/tajweed.js: where eight tajweed rules apply in every verse, as places in the reader's own text. No Qur'an text is written or changed.

The places come from Quranpedia's Tajweed Annotations (npm: @quran.ws/tajweed-annotations, CC BY 4.0). They are counted in the King Fahd Complex's
spelling, and the reader shows Tanzil's, which writes the same letters with other signs. So each place is carried over letter by letter, and the
script stops if a letter doesn't match.

  mkdir /tmp/tajweed && cd /tmp/tajweed
  curl -s $(curl -s https://registry.npmjs.org/@quran.ws%2ftajweed-annotations/latest | python3 -c "import json,sys;print(json.load(sys.stdin)['dist']['tarball'])") | tar xz
  curl -s https://quranpedia.net/dumps/mushafs-1.json.gz | gunzip > mushafs-1.json
  python3 tools/quran/tajweed.py /tmp/tajweed/package/uthmani-hafs.json /tmp/tajweed/mushafs-1.json"""
import collections, difflib, json, re, sys
from pathlib import Path

OUT = Path(__file__).resolve().parents[2] / 'js' / 'quran'
# Our letter for each group, and the names of the rules in it. Where two meet on a letter, the group listed first is shown.
GROUPS = [
    ('l', ['madd-lazim-kalimi-muthaqqal', 'madd-lazim-kalimi-mukhaffaf', 'madd-lazim-harfi']),
    ('m', ['madd-muttasil', 'madd-munfasil', 'madd-silah-kubra']),
    ('b', ['iqlab-noon', 'iqlab-tanween']),
    ('k', ['ikhfa-haqiqi-noon', 'ikhfa-haqiqi-tanween', 'ikhfa-shafawi-meem']),
    ('d', ['idgham-bi-ghunnah-noon', 'idgham-bi-ghunnah-tanween', 'idgham-bila-ghunnah-noon', 'idgham-bila-ghunnah-tanween', 'idgham-shafawi-meem']),
    ('g', ['noon-mushaddadah', 'meem-mushaddadah']),
    ('q', ['qalqalah-sughra', 'qalqalah-mutatarrifa', 'qalqalah-kubra']),
    ('s', ['laam-shamsiyyah', 'silent-letter', 'suqut-hamzat-al-wasl.1']),
]
GROUP = {name: g for g, names in GROUPS for name in names}
RANK = [g for g, _ in GROUPS]
# The rules' own notes say a reader disagrees with these: qalqalah on the qāf of 42:2, and six counts on the ʿayn of 19:1 and 42:2. Left out.
DISPUTED = {('42:2', 'qalqalah-kubra', 'ق'), ('19:1', 'madd-lazim-harfi', 'ع'), ('42:2', 'madd-lazim-harfi', 'ع')}
# The data stretches the small alif of 2:72, but it only shows where the hamza sits: the word is said without it. Left out until its makers have looked at it.
NOT = {('2:72', 'madd-muttasil')}
# In these two verses the text the places were counted in has one sign fewer than the one published now, so later places move along by one.
SHORT = {'27:20', '35:43'}

LETTER = re.compile('[ء-غف-يٱ]')
WAQF = set('ۖۗۘۙۚۛۜ۞۩')
SAME = str.maketrans({'ى': 'ي', 'ۡ': 'ْ', 'ࣰ': 'ً', 'ࣱ': 'ٌ', 'ࣲ': 'ٍ'})   # one letter or sign, written two ways
SKIP = WAQF | set(' ـٔ')


def tanzil():
    out = {}
    for f in sorted(OUT.glob('s[0-9][0-9][0-9].js')):
        s = int(f.stem[1:]); t = f.read_text(encoding='utf-8'); t = t[t.index(f'.text[{s}]='):]
        for a, text in enumerate(json.loads(t[t.index('=') + 1:].rstrip().rstrip(';'))['ar'], 1): out[f'{s}:{a}'] = text
    return out


def whole(text, i):
    """The letter that the sign at i belongs to, with every mark on it: (from, to). A small alif can stand on a tatweel instead of a letter."""
    a = i
    while a and not LETTER.match(text[a]) and text[a] != 'ـ': a -= 1
    b = max(a, i) + 1
    while b < len(text) and not LETTER.match(text[b]) and text[b] not in SKIP: b += 1
    return a, b


def carry(old, new):
    """The place in new of every letter and mark in old that is also there."""
    a, b = ([(c.translate(SAME), i) for i, c in enumerate(t) if c not in SKIP] for t in (old, new)); at = {}
    for i, j, n in difflib.SequenceMatcher(None, [c for c, _ in a], [c for c, _ in b], autojunk=False).get_matching_blocks():
        for k in range(n): at[a[i + k][1]] = b[j + k][1]
    return at


def rules(key, spans, ids):
    """(from, to, group, rule) for the rules shown here, in the old text."""
    out = []
    for start, end, rule, *focus in spans:
        name = ids[rule].rsplit('.', 1)[0]; g = GROUP.get(ids[rule]) or GROUP.get(name)
        if g: out.append((*(focus or (start, end)), g, name))
    return out


def main(annotations, mushaf):
    data = json.loads(Path(annotations).read_text(encoding='utf-8')); ids = data['ruleIds']
    old = {f"{s['id']}:{a['number']}": a['text'] for s in json.loads(Path(mushaf).read_text(encoding='utf-8'))['data']['surahs'] for a in s['ayahs']}
    new, out, count = tanzil(), {}, collections.Counter()
    if old.keys() != new.keys(): raise SystemExit('the two texts have different verses')
    for key, text in new.items():
        o, at = old[key], carry(old[key], text); found = rules(key, data['spans'].get(key, []), ids)
        if key in SHORT:
            wrong = min(p for p, _, _, name in found if o[p] in 'َُِ' and not name.startswith('iqlab'))   # the first place that starts on a vowel
            found = [(p + 1, q + 1, g, name) if p >= wrong else (p, q, g, name) for p, q, g, name in found]
        shown = {}
        for p, q, g, name in found:
            if (key, name, o[p]) in DISPUTED or (key, name) in NOT: continue
            count[g] += 1
            ends = [p, max(i for i in range(p, q) if o[i] not in SKIP)] if q - p > 1 and g in 'dl' else [p]
            for i in ends:
                # Tanzil writes an iqlab tanween with other vowel signs, so there the small meem beside it gives the place.
                j = next((at[x] for x in range(i, q) if x in at), None)
                if j is None: raise SystemExit(f'{key}: {name} at {i} ({o[i]!r}) has no place\n{o}\n{text}')
                # Always a letter with all its marks: a browser may leave out a letter that is painted without them.
                for x in range(*whole(text, j)):
                    if x not in shown or RANK.index(g) < RANK.index(shown[x]): shown[x] = g
        line, last, xs = '', 0, sorted(shown)
        while xs:
            n = 1
            while n < len(xs) and xs[n] == xs[0] + n and shown[xs[n]] == shown[xs[0]]: n += 1
            line += f'{shown[xs[0]]}{xs[0] - last}' + (f'+{n}' if n > 1 else ''); last = xs[0] + n; xs = xs[n:]
        s, a = map(int, key.split(':')); out.setdefault(s, []).append(line)
    (OUT / 'tajweed.js').write_text(f"""/* Where tajweed rules apply in the reader's text. From Tajweed Annotations (rules version {data['corpusVersion']}), Copyright (c) 2026 Quranpedia,
   https://github.com/quranpedia/tajweed-engine, CC BY 4.0 (https://creativecommons.org/licenses/by/4.0/). Changed: eight groups of rules are kept, and
   the places were moved to Tanzil's spelling. For each verse, "q3+2" is a group's letter, how many signs to pass over since the last place, and how many
   to colour (one if not given). Made by tools/quran/tajweed.py; see QURAN-SOURCES.md. Do not edit by hand. */
window.AL_QURAN.tajweed=""" + json.dumps(out, separators=(',', ':')) + ';\n', encoding='utf-8')
    print(dict(count), (OUT / 'tajweed.js').stat().st_size)


if __name__ == '__main__': main(*sys.argv[1:])
