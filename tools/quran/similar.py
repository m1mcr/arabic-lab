#!/usr/bin/env python3
"""Makes js/quran/similar.js: sets of verses that people mix up because their wording is nearly the same.
Get https://quranpedia.net/dumps/similar.json.gz, then: python3 tools/quran/similar.py similar.json.gz

Which verses are in a set is Quranpedia's choice. Only the verse numbers are taken: its notes, pictures and videos are not. Some of its sets compare
subjects or single words rather than wording, so a verse stays only if it shares a run of wording with another in the set (score 6 in `alike`: about
three words in a row), and a list about two passages is split. The words that differ are worked out in js/similar.js from the reader's own text."""
import gzip, hashlib, json, re, sys
from tajweed import OUT, tanzil

LEAST = 6
LETTER = re.compile('[ء-غف-يٱ]')
OFF = re.compile('[\u0652\u0653\u0640\u06d6-\u06dc\u06de\u06df\u06e0\u06e2\u06e5\u06e6\u06e9\u06ed]')


def plain(w):
    """A word as compared: without pause signs and what only the next word changes. js/similar.js has the same rule (a check covers this)."""
    w = OFF.sub('', w); w = re.sub('^([ء-غف-يٱ])([\u064b-\u0650]?)\u0651', r'\1\2', w)
    w = re.sub('([هكت][\u064e-\u0650]م)[\u064f\u0650]$', r'\1', w)
    return {'مِنَ': 'مِن', 'عَنِ': 'عَن'}.get(w, w)


def alike(x, y):
    """The best run of shared wording: 2 for a word in both, less 1 for each that is changed, added or missing."""
    best, row = 0, [0] * (len(y) + 1)
    for a in x:
        new = [0]
        for j, b in enumerate(y, 1): new.append(max(0, row[j - 1] + (2 if a == b else -1), row[j] - 1, new[j - 1] - 1))
        row = new; best = max(best, *row)
    return best


if __name__ == '__main__':
    raw = json.load(gzip.open(sys.argv[1])); text = tanzil(); order = {k: i for i, k in enumerate(text)}
    words = {k: [plain(w) for w in t.split(' ') if LETTER.search(w)] for k, t in text.items()}
    seen, out, short = set(), [], 0
    for row in raw['data']:
        for s in row['similar']:
            if any(a.get('ayah_to_number') or len(a['ayah_ids']) > 1 for a in s['ayahs']): continue   # a few compare whole passages
            refs = sorted({f"{a['info']['surah_id']}:{a['info']['number']}" for a in s['ayahs']}, key=order.get)
            left, parts = list(refs), []
            while left:   # verses joined by shared wording, directly or through another, stay together; a list about two passages becomes two sets
                part = [left.pop(0)]
                for r in part:
                    more = [o for o in left if alike(words[r], words[o]) >= LEAST]; part += more; left = [o for o in left if o not in more]
                if len(part) > 1: parts.append(tuple(sorted(part, key=order.get)))
            seen.update(parts); short += not parts
    # A set that sits inside a larger one adds nothing.
    sets = [s for s in seen if not any(s != o and set(s) < set(o) for o in seen)]
    sets.sort(key=lambda s: [order[r] for r in s])
    for s in sets: out.append(['v' + hashlib.sha256(' '.join(s).encode()).hexdigest()[:7], ' '.join(s)])
    if len({i for i, _ in out}) != len(out): raise SystemExit('two sets have the same id')
    version = raw['license']['version']
    (OUT / 'similar.js').write_text(f"""/* Sets of verses with nearly the same wording: Quranpedia.net (https://quranpedia.net/), version {version}, part of its data on similar verses. Free to
   use in apps; anyone sharing this data must name Quranpedia.net, link to it and give this version. Only verse numbers are here.
   Made by tools/quran/similar.py; see QURAN-SOURCES.md. Do not edit by hand. */
window.AL_QURAN.similar={json.dumps({'version': version, 'sets': out}, separators=(',', ':'))};
""", encoding='utf-8')
    print(len(out), 'sets,', len({r for _, s in out for r in s.split()}), 'verses,', short, 'lists left out,', (OUT / 'similar.js').stat().st_size, 'bytes')
