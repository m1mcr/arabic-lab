#!/usr/bin/env python3
"""Downloads the Qur'an reader's sources into a folder, for build.py to read. Files already there are kept.
   python3 tools/quran/fetch.py /tmp/quran-raw"""
import re, subprocess, sys
from concurrent.futures import ThreadPoolExecutor
from html import unescape
from pathlib import Path
from urllib.parse import quote, unquote

RAW = Path(sys.argv[1]); RAW.mkdir(parents=True, exist_ok=True)
ENC = 'https://quranenc.com/api/v1'
ONE = {
    'tanzil.txt': 'https://tanzil.net/pub/download/index.php?marks=true&sajdah=true&rub=true&tatweel=true&quranType=uthmani&outType=txt-2&agree=true',
    'quran-data.xml': 'https://tanzil.net/res/text/metadata/quran-data.xml',
    'quranenc/list.json': f'{ENC}/translations/list/en/?localization=en',
    'quran.db': 'https://huggingface.co/datasets/tafsircenter/tafsir-mcp-data/resolve/main/quran.db',
}
WORDS = 'https://corpus.quran.com/wordbyword.jsp?chapter=%d&verse=%d'


def get(name, url):
    f = RAW / name
    if not f.exists():
        f.parent.mkdir(parents=True, exist_ok=True); part = f.with_name(f.name + '.part')
        subprocess.run(['curl', '-fsSL', '--retry', '4', '--retry-all-errors', '-m', '600', '-o', str(part), url], check=True); part.rename(f)
    return f


for name, url in ONE.items(): get(name, url)
with ThreadPoolExecutor(5) as pool:
    list(pool.map(lambda x: get(*x), [(f'quranenc/{k}/{s}.json', f'{ENC}/translation/sura/{k}/{s}') for k in ('english_rwwad', 'english_saheeh') for s in range(1, 115)]))
    # The corpus shows a few verses to a page and links to the next ten pages, so follow the links until there are no new ones.
    seen, todo = set(), {(s, 1) for s in range(1, 115)}
    while todo:
        found = pool.map(lambda p: (p[0], get('corpus/%d-%d.html' % p, WORDS % p).read_text('utf8')), sorted(todo)); seen |= todo
        todo = {(s, int(v)) for s, h in found for c, v in re.findall(r'\?chapter=(\d+)&verse=(\d+)"', h) if int(c) == s} - seen
    # The corpus's dictionary: a page for each letter lists its roots, and each root's page lists every place it is used (for surah_words.py).
    entry = lambda q: get('roots/%s.html' % q.encode().hex(), 'https://corpus.quran.com/qurandictionary.jsp?q=' + quote(q)).read_text('utf8')
    roots = {unquote(unescape(q)) for h in pool.map(entry, 'AbtvjHxd*rzs$SDTZEgfqklmnhwy') for q in re.findall(r'<option value="([^"]+)"', h)}
    list(pool.map(entry, sorted(roots)))
print('Done:', len(list((RAW / 'corpus').glob('*.html'))), 'corpus pages')
