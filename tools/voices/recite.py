#!/usr/bin/env python3
"""Makes js/quran/r*.js, the recitation of the short surahs, from the King Fahd Complex's own MP3 files, one for each verse
   (001001.mp3 is surah 1, verse 1). They are only made smaller (mono, 32 kbps): nothing is cut or changed. See QURAN-SOURCES.md.
   Needs ffmpeg.  python3 tools/voices/recite.py /tmp/ayyub"""
import base64, json, subprocess, sys
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

RAW, OUT = Path(sys.argv[1]), Path(__file__).resolve().parents[2] / 'js' / 'quran'
SURAHS = [1, *range(99, 115)]   # the ones the reader offers to learn by heart (SHORT in js/quran.js)
NOTICE = """/* Recitation: Shaikh Muhammad Ayyub, recorded in 1410 AH. King Fahd Glorious Qur'an Printing Complex, qurancomplex.gov.sa,
   which offers it free for general use, apps included. Made by tools/voices/recite.py; see QURAN-SOURCES.md. */
"""


def mp3(f):
    out = subprocess.run(['ffmpeg', '-v', 'error', '-i', f, '-map', 'a', '-ac', '1', '-ar', '24000', '-c:a', 'libmp3lame', '-b:a', '32k',
                          '-map_metadata', '-1', '-write_xing', '0', '-id3v2_version', '0', '-f', 'mp3', '-'], capture_output=True, check=True).stdout
    return base64.b64encode(out).decode()


for s in SURAHS:
    files = sorted(RAW.glob(f'{s:03d}[0-9][0-9][0-9].mp3'))
    assert [int(f.stem[3:]) for f in files] == list(range(1, len(files) + 1)) and files, s
    with ThreadPoolExecutor() as pool: verses = list(pool.map(mp3, files))
    (OUT / f'r{s:03d}.js').write_text(f'{NOTICE}(window.AL_QURAN.voice=window.AL_QURAN.voice||{{}})[{s}]={json.dumps(verses, separators=(",", ":"))};\n', 'utf8')
