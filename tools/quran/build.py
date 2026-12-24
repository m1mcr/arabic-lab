#!/usr/bin/env python3
"""Makes js/quran/*.js, the Qur'an reader's texts, from the files fetch.py downloaded. Text is copied, never changed:
   check.py reads the result back and compares every verse with its source.
   python3 tools/quran/build.py /tmp/quran-raw"""
import html, json, re, sqlite3, sys
import xml.etree.ElementTree as ET
from pathlib import Path

RAW, OUT = Path(sys.argv[1]), Path(__file__).resolve().parents[2] / 'js' / 'quran'
TRANS = {'english_saheeh': 'Saheeh International', 'english_rwwad': 'Rowwad'}
LETTER = re.compile('[ء-يٱ]')
# Written as two words by Tanzil and counted as one by the corpus (baʿda mā three times, and il yāsīn): the position of that word.
PAIRS = {(2, 181): 2, (8, 6): 3, (13, 37): 7, (37, 130): 2}
NOTICE = """/* Qur'an text: Tanzil Quran Text (Uthmani, Version 1.1), Copyright (C) 2007-2026 Tanzil Project, tanzil.net.
   License: Creative Commons Attribution 3.0. Verbatim copies may be shared; changing the text is not allowed.
   Translations: QuranEnc.com. Words: Quranic Arabic Corpus, corpus.quran.com. Tafsir: Tafsir Center for Quranic Studies, tafsir.net.
   Made by tools/quran/build.py; terms and versions are in QURAN-SOURCES.md. Do not edit by hand. */
"""


def sources():
    """Everything as {(surah, verse): text}, straight from the downloaded files."""
    arabic = {}
    for line in (RAW / 'tanzil.txt').read_text('utf8').splitlines():
        if line and line[0] != '#':
            s, a, t = line.split('|'); arabic[int(s), int(a)] = t
    trans = {k: {(int(v['sura']), int(v['aya'])): (v['translation'], v['footnotes'] or '') for s in range(1, 115)
                 for v in json.loads((RAW / f'quranenc/{k}/{s}.json').read_text('utf8'))['result']} for k in TRANS}
    words = {}
    for f in (RAW / 'corpus').glob('*.html'):
        for s, a, w, tr, en in re.findall(r'<span class="location">\((\d+):(\d+):(\d+)\)</span><br/>((?:<span class="phonetic">|<a ).*?</(?:span|a)>)<br/>(.*?)</td>', f.read_text('utf8'), re.S):
            words.setdefault((int(s), int(a)), {})[int(w)] = tuple(html.unescape(re.sub('<[^>]+>', '', x)).strip() for x in (en, tr))
    words = {k: [v[i] for i in sorted(v)] for k, v in words.items()}
    tafsir = {(s, a): t for s, a, t in sqlite3.connect(RAW / 'quran.db').execute('select surahNo, ayahNo, Mukhtasaren from QuranTafseer')}
    surahs = [x.attrib for x in ET.parse(RAW / 'quran-data.xml').getroot().find('suras')]
    return arabic, trans, words, tafsir, surahs


def count(k, t):
    return sum(1 for w in t.split(' ') if LETTER.search(w)) - (k in PAIRS)


def main():
    arabic, trans, words, tafsir, surahs = sources()
    OUT.mkdir(parents=True, exist_ok=True)
    js = lambda x: json.dumps(x, ensure_ascii=False, separators=(',', ':'))
    opening = arabic[1, 1]; bare = lambda t: re.sub('[^ء-يٱ ]', '', t)
    for s, x in enumerate(surahs, 1):
        keys = [(s, a) for a in range(1, int(x['ayas']) + 1)]; T = {}; ar = [arabic[k] for k in keys]
        # Tanzil puts the opening line in front of verse 1. It is not part of the verse, so it has a line of its own here.
        if s not in (1, 9):
            head = ' '.join(ar[0].split(' ')[:4]); assert bare(head) == bare(opening), s
            T['basmala'] = head; ar[0] = ar[0][len(head) + 1:]
        T['ar'] = ar
        for k, t in zip(keys, ar):
            assert count(k, t) == len(words[k]), k
        T['pairs'] = {k[1]: i for k, i in PAIRS.items() if k[0] == s}
        T['wen'] = [[w[0] for w in words[k]] for k in keys]; T['wtr'] = [[w[1] for w in words[k]] for k in keys]
        for t in TRANS: T[t] = [trans[t][k][0] for k in keys]; T[t + 'Notes'] = [trans[t][k][1] for k in keys]
        T['tafsir'] = [tafsir[k] for k in keys]
        (OUT / f's{s:03d}.js').write_text(f'{NOTICE}window.AL_QURAN.text[{s}]={js(T)};\n', 'utf8')
    listed = {x['key']: x for x in json.loads((RAW / 'quranenc/list.json').read_text('utf8'))['translations']}
    src = {
        'arabic': {'title': 'Tanzil Quran Text, Uthmani, version 1.1', 'site': 'tanzil.net', 'url': 'https://tanzil.net/', 'licence': 'Creative Commons Attribution 3.0.'},
        'words': {'title': 'Quranic Arabic Corpus', 'site': 'corpus.quran.com', 'url': 'https://corpus.quran.com/', 'licence': 'GNU General Public License.'},
        'tafsir': {'title': 'Al-Mukhtasar in English', 'by': 'Tafsir Center for Quranic Studies', 'site': 'tafsir.net', 'url': 'https://tafsir.net/', 'licence': 'Creative Commons Attribution 4.0.'},
    }
    for k, name in TRANS.items(): src[k] = {'title': name, 'by': listed[k]['description'], 'version': listed[k]['version'], 'site': 'QuranEnc.com', 'url': f'https://quranenc.com/en/browse/{k}'}
    index = {'surahs': [{'id': int(x['index']), 'ar': x['name'], 'tr': x['tname'], 'en': x['ename'], 'n': int(x['ayas']), 'place': {'Meccan': 'Mecca', 'Medinan': 'Medina'}[x['type']]} for x in surahs],
             'basmala': {'en': [w[0] for w in words[1, 1]], 'tr': [w[1] for w in words[1, 1]]}, 'trans': TRANS, 'sources': src, 'text': {}}
    (OUT / 'index.js').write_text(f'{NOTICE}window.AL_QURAN={js(index)};\n', 'utf8')


if __name__ == '__main__': main()
