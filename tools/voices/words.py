#!/usr/bin/env python3
"""Makes js/voices.js, the words said by people, and the list in VOICE-SOURCES.md, from words.json.
   words.json has one row for each recording: the file in the speaker's pack, and the words in the app it says.
   Each recording is trimmed to the word, set to an even loudness and made into a small MP3.
   First download and unpack both packs, each into a folder with its name (the links are in words.json), then:
   python3 tools/voices/words.py /tmp/packs     Needs ffmpeg and numpy."""
import base64, json, subprocess, sys
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
import numpy as np

RAW, HERE = Path(sys.argv[1]), Path(__file__).resolve().parent
ROOT, RATE = HERE.parents[1], 24000
data = json.loads((HERE / 'words.json').read_text('utf8'))


def clip(path):
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', path, '-ac', '1', '-ar', str(RATE), '-af', 'highpass=f=70', '-f', 'f32le', '-'], capture_output=True, check=True).stdout
    x = np.frombuffer(raw, np.float32); n = RATE // 100
    level = np.sqrt(np.mean(x[:len(x) // n * n].reshape(-1, n) ** 2, axis=1) + 1e-12)
    floor = max(np.percentile(level, 10) * 3, level.max() * 0.015)   # quieter than this is room noise
    loud = np.flatnonzero(level > floor)
    x = x[max(0, (loud[0] - 8) * n):(loud[-1] + 13) * n].copy()
    speech = level[loud[0]:loud[-1] + 1]; x *= min(0.1 / np.sqrt(np.mean(speech ** 2)), 0.89 / np.abs(x).max())
    fade = n * 3; x[:fade] *= np.linspace(0, 1, fade); x[-fade:] *= np.linspace(1, 0, fade)
    mp3 = subprocess.run(['ffmpeg', '-v', 'error', '-f', 'f32le', '-ar', str(RATE), '-ac', '1', '-i', '-', '-c:a', 'libmp3lame', '-b:a', '32k', '-write_xing', '0', '-id3v2_version', '0', '-f', 'mp3', '-'],
                         input=x.tobytes(), capture_output=True, check=True).stdout
    return base64.b64encode(mp3).decode()


def main():
    paths = [RAW / r['by'] / 'flac' / r['file'] for r in data['clips']]
    with ThreadPoolExecutor() as pool: clips = list(pool.map(clip, paths))
    ids = list(data['people']); js = lambda x: json.dumps(x, ensure_ascii=False, separators=(',', ':'))
    out = {'people': [{f: data['people'][k][f] for f in ('name', 'about', 'licence', 'licenceUrl')} for k in ids], 'say': {w: i for i, r in enumerate(data['clips']) for w in r['says']},
           'clips': [[ids.index(r['by']), b] for r, b in zip(data['clips'], clips)]}
    assert len(out['say']) == sum(len(r['says']) for r in data['clips']), 'a word has two recordings'
    (ROOT / 'js/voices.js').write_text('/* Words said by people, from the Shtooka project. Who recorded each one, and its licence, is in VOICE-SOURCES.md.\n'
                                       '   Made by tools/voices/words.py from words.json. Do not edit by hand. */\nwindow.AL_VOICES=' + js(out) + ';\n', 'utf8')
    md = ROOT / 'VOICE-SOURCES.md'; head = md.read_text('utf8').split('<!-- list -->')[0]; rows = []
    for k in ids:
        p = data['people'][k]; rows += [f"\n### {p['name']}\n", f"{p['about']} Licence: [{p['licence']}]({p['licenceUrl']}). Pack: {p['pack']} .\n"]
        rows += [f"- {' · '.join(r['says'])}: `{r['file']}`" for r in data['clips'] if r['by'] == k]
    md.write_text(head + '<!-- list -->\n' + '\n'.join(rows) + '\n', 'utf8')
    print(len(clips), 'recordings for', len(out['say']), 'words')


if __name__ == '__main__':
    main()
