#!/usr/bin/env python3
"""Makes js/quran/reciters.js (who recites, and how big each file is) and js/quran/t-<reciter>.js (when each word is said).

  python3 tools/reciters/times.py <folder>

<folder> holds what was downloaded (see QURAN-SOURCES.md for the sources and their licences):
  tawqit/words/<name>.jsonl, tawqit/surahs/<name>.jsonl   https://huggingface.co/datasets/kkamranxyz/tawqit-quran-timings (CC0)
  voltaro/<name>/001.json ...                             https://huggingface.co/datasets/voltarostudio/quran-word-timings-mp3quran (CC BY 4.0)
  alafasy.json                                            made by alafasy.py
  sizes.json                                              {reciter: [bytes of each surah's file]}

A surah's times are [starts, ends]. starts has one number for each word heard, in hundredths of a second since the word before; a
number below 0 comes first when the next word heard isn't the next one in the text (-n means word n of the surah). ends has the
end of each verse, counted from the end before it. 0 in place of a surah: not offered from this reciter. Words are counted as the reader draws them."""
import json, re, sys
from collections import defaultdict
from pathlib import Path

HERE, DATA = Path(__file__).resolve().parent, Path(sys.argv[1])
OUT = HERE.parents[1] / 'js' / 'quran'
QDC = 'https://download.quranicaudio.com/qdc/'
WHO = [   # id, name, Arabic name, style, where from, folder or Quran Foundation's number, name in the timings
    ('husary', 'Mahmoud Khalil al-Husary', 'محمود خليل الحصري', 'qf', 'khalil_al_husary/murattal', 6, 'al-husary'),
    ('alafasy', 'Mishary Alafasy', 'مشاري العفاسي', 'qf', 'mishari_al_afasy/murattal', 7, None),
    ('minshawi', 'Muhammad Siddiq al-Minshawi', 'محمد صديق المنشاوي', 'qf', 'siddiq_minshawi/murattal', 9, 'al-minshawi'),
    ('abdulbasit', 'Abdul Basit Abdus-Samad', 'عبد الباسط عبد الصمد', 'qf', 'abdul_baset/murattal', 2, 'abdul-basit'),
    ('sudais', 'Abdur-Rahman as-Sudais', 'عبد الرحمن السديس', 'qf', 'abdurrahmaan_as_sudais/murattal', 3, 'as-sudais'),
    ('shuraym', 'Saud ash-Shuraym', 'سعود الشريم', 'qf', 'saud_ash-shuraym/murattal', 10, 'ash-shuraym'),
    ('muaiqly', 'Maher al-Muaiqly', 'ماهر المعيقلي', 'kfc', None, None, 'maher-muaiqly-mujawwad'),
    ('ayyub', 'Muhammad Ayyub', 'محمد أيوب', 'kfc', None, None, 'ayyub'),
]


def text(s):
    t = (OUT / f's{s:03d}.js').read_text('utf8')
    return json.loads(t[t.index(f'.text[{s}]=') + len(f'.text[{s}]='):].rstrip().rstrip(';'))


T = {s: text(s) for s in range(1, 115)}
COUNT = {s: [len(w) for w in T[s]['wen']] for s in T}


def place(s, a, w, joined):
    """Word w of a verse, counted from 1 by the timings, as the reader counts it from 0. They write a few words together or apart:
    the Complex writes لَّوْمَا (15:7) as one word, the reader draws four pairs such as بَعْدَ مَا as one, and tawqit joins مَالِيَ in two verses."""
    i = w - 1
    if (s, a) == (15, 7) and w > 1: i += 1
    if joined and ((s, a) == (27, 20) and w > 4 or (s, a) == (36, 22) and w > 1): i += 1
    p = T[s]['pairs'].get(str(a))
    if p is not None and i > p: i -= 1
    assert 0 <= i < COUNT[s][a - 1], (s, a, w)
    return i


def tawqit(name):
    ev, end = defaultdict(list), defaultdict(dict)
    pick = re.compile(r'"surah": (\d+), "ayah": (\d+), "word": (\d+),.*?"start_ms": (\d+), "end_ms": (\d+)')
    for line in (DATA / 'tawqit' / 'words' / f'{name}.jsonl').open(encoding='utf8'):
        s, a, w, t0, t1 = map(int, pick.search(line).groups())
        ev[s].append((t0, a, place(s, a, w, True))); end[s][a] = max(end[s].get(a, 0), t1)
    return ev, end


def heard(by_surah):
    ev, end = defaultdict(list), defaultdict(dict)
    for s, verses in by_surah.items():
        for a, words in verses.items():
            a = int(a)
            for w, t0, t1, *_ in words: ev[s].append((t0, a, place(s, a, w, False))); end[s][a] = max(end[s].get(a, 0), t1)
    return ev, end


def complex_times(who, name):
    """The timings are for the same recording, whole surahs at a time. Each verse is moved to where its voice starts in our file."""
    sys.path.insert(0, str(HERE)); from complex import AFTER, BEFORE, GAP, opened
    cuts, out, length, off = json.loads((HERE / f'cuts-{who}.json').read_text()), {}, {}, []
    size = lambda c: min(c[2], c[1] + AFTER) - max(0, c[0] - BEFORE) + GAP
    for s in range(1, 115):
        verses, at, mine = json.loads((DATA / 'voltaro' / name / f'{s:03d}.json').read_text()), size(cuts[0][0]) if opened(s) else 0, {}
        for a, c in enumerate(cuts[s - 1], 1):
            w = verses[str(a)]; voice, said = c[1] - c[0], (w[-1][2] - w[0][1]) / 10; off.append((round((said - voice) / 100, 2), s, a))
            start = at + c[0] - max(0, c[0] - BEFORE); when = lambda ms: round((start + min((ms - w[0][1]) / 10, voice)) * 10)
            # In a few verses the timings go on after the verse has ended, with words read "again" that aren't there.
            mine[a] = [[x[0], when(x[1]), when(x[2])] for x in w if (x[1] - w[0][1]) / 10 < voice]
            at += size(c)
        out[s], length[s] = mine, at / 100
    off.sort(); print(f'  {who}: our voice against the timings, seconds: middle {off[len(off) // 2][0]}, ends {off[:4]} {off[-4:]}; {sum(abs(o[0]) > 1.5 for o in off)} verses differ by over 1.5 s')
    return heard(out), length


def pack(s, ev, end):
    n, first, k = COUNT[s], [], 0
    for c in n: first.append(k); k += c
    got = {a for _, a, _ in ev}
    for a in range(1, len(n) + 1):   # a few verses weren't found: they run from the verse before to the one after
        if a not in got:
            t0 = end.get(a - 1, 0); later = [t for t, b, _ in ev if b > a]; ev.append((t0, a, 0)); end[a] = max(t0 + 10, min(later, default=t0 + 5000))
    out, was, t = [], -1, 0
    for ms, a, w in sorted(ev):
        g, cs = first[a - 1] + w, round(ms / 10)
        if g == was: continue
        if g != was + 1: out.append(-(g + 1))
        out.append(max(0, cs - t)); t = max(t, cs); was = g
    ends, e = [], 0
    for a in range(1, len(n) + 1): x = round(end[a] / 10); ends.append(x - e); e = x
    return [out, ends]


HEAD = '/* Made by tools/reciters/times.py; sources and licences are in QURAN-SOURCES.md. Do not edit by hand. */\n'
sizes, people = json.loads((DATA / 'sizes.json').read_text()), []
for who, name, ar, frm, folder, qf, key in WHO:
    if frm == 'kfc':
        if not (HERE / f'cuts-{who}.json').exists(): print('no cuts yet for', who); continue
        (ev, end), secs = complex_times(who, key); secs = [round(secs[s]) for s in range(1, 115)]
    elif who == 'alafasy':
        # A surah is left out if any verse of it didn't fit: the word times would be wrong there.
        d = {int(s): v for s, v in json.loads((DATA / 'alafasy.json').read_text()).items()}; d = {s: v for s, v in d.items() if all(x[0] and x[1] <= 2.3 for x in v[0].values())}
        ev, end = heard({s: {a: x[0] for a, x in v[0].items()} for s, v in d.items()}); secs = [round(d[s][1] / 1000) if s in d else 0 for s in range(1, 115)]
        sizes[who] = [n if s in d else 0 for s, n in enumerate(sizes[who], 1)]; print('  alafasy: left out', [s for s in range(1, 115) if s not in d])
    else:
        ev, end = tawqit(key); secs = [round(json.loads(l)['duration_ms'] / 1000) for l in (DATA / 'tawqit' / 'surahs' / f'{key}.jsonl').open()]
    js = {s: pack(s, ev[s], end[s]) if secs[s - 1] else 0 for s in range(1, 115)}
    (OUT / f't-{who}.js').write_text(f'{HEAD}(window.AL_QURAN.times=window.AL_QURAN.times||{{}}).{who}={json.dumps([js[s] for s in range(1, 115)], separators=(",", ":"))};\n', 'utf8')
    p = {'id': who, 'name': name, 'ar': ar, 'from': frm, 'secs': secs}
    p |= {'url': f'{QDC}{folder}/{{{"sss" if who == "shuraym" else "s"}}}.mp3', 'qf': qf, 'bytes': sizes[who]} if frm == 'qf' else {'url': f'https://m1mcr.github.io/arabic-lab/recitation/{who}/{{sss}}.mp3', 'bytes': [round(x * 4000) for x in secs]}
    people.append(p); print(who, (OUT / f't-{who}.js').stat().st_size // 1000, 'KB', round(sum(secs) / 3600, 1), 'hours', round(sum(p['bytes']) / 1e6), 'MB')
(OUT / 'reciters.js').write_text(f'{HEAD}window.AL_QURAN.reciters={json.dumps(people, ensure_ascii=False, separators=(",", ":"))};\n', 'utf8')
