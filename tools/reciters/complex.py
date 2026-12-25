#!/usr/bin/env python3
"""The King Fahd Complex's recitations, one MP3 for each surah, from its own files (one MP3 for each verse, 001001.mp3).
Its site can't always be reached, so they come from the copy at https://huggingface.co/datasets/fawazahmed0/quran-audio.
Only the silence before and after each verse is shortened, and the sound is made smaller (mono, 32 kbps). Each surah but 1 and 9
starts with the reciter's own “In the name of God” (verse 1:1). See QURAN-SOURCES.md.

  cuts <reciter> <shards>          where each verse's voice starts and ends -> cuts-<reciter>.json (done once, kept in this folder)
  build <reciter> <shards> <out>   makes <out>/<reciter>/001.mp3 to 114.mp3 from the cuts (.github/workflows/recitation.yml)
Needs ffmpeg, numpy and pyarrow. <shards> is a folder of the data set's train-*.parquet files that hold the reciter."""
import json, subprocess, sys
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path
import numpy as np
import pyarrow.parquet as pq

HERE, RATE, HOP = Path(__file__).resolve().parent, 24000, 240   # 10 ms steps
WHO = {'muaiqly': 'ayat-12-1-2020', 'ayyub': 'ayyoub-ayat'}
BEFORE, AFTER, GAP = 12, 25, 45   # steps of quiet kept before and after a verse, and put between verses


def verses(who, folder):
    """The MP3 of every verse, as {(surah, verse): bytes}."""
    out = {}
    for f in sorted(Path(folder).glob('*.parquet')):
        p = pq.ParquetFile(f)
        for g in range(p.metadata.num_row_groups):
            names = p.read_row_group(g, columns=['reciter']).column(0).to_pylist()
            if WHO[who] in names:
                for r in p.read_row_group(g, columns=['reciter', 'audio', 'chapter', 'verse']).to_pylist():
                    if r['reciter'] == WHO[who]: out[r['chapter'], r['verse']] = r['audio']['bytes']
    assert len(out) == 6236, len(out)
    return out


def sound(mp3):
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', 'pipe:0', '-ac', '1', '-ar', str(RATE), '-f', 's16le', '-'], input=mp3, capture_output=True, check=True).stdout
    return np.frombuffer(raw, dtype='<i2')


def voice(mp3):
    """Steps at which the voice starts and ends."""
    x = sound(mp3); n = len(x) // HOP
    e = np.sqrt((x[:n * HOP].reshape(n, HOP).astype(np.float32) ** 2).mean(1))
    on = np.flatnonzero(e > max(np.percentile(e, 95) * .035, 12))
    return [int(on[0]), int(on[-1]) + 1, n]


def surah(job):
    n, clips, cuts, out = job
    parts = []
    for mp3, (a, b, end) in zip(clips, cuts):
        x = sound(mp3); lo, hi = max(0, a - BEFORE), min(end, b + AFTER); y = x[lo * HOP:hi * HOP].astype(np.float32)
        k = min(len(y) // 2, HOP * 3); y[:k] *= np.linspace(0, 1, k); y[-k:] *= np.linspace(1, 0, k)   # no click where the quiet was cut
        parts += [y.astype('<i2'), np.zeros(GAP * HOP, '<i2')]
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 's16le', '-ar', str(RATE), '-ac', '1', '-i', 'pipe:0', '-c:a', 'libmp3lame', '-b:a', '32k',
                    '-metadata', 'copyright=King Fahd Glorious Quran Printing Complex, qurancomplex.gov.sa. Free for general use.', str(out)], input=b''.join(p.tobytes() for p in parts), check=True)
    return n


def opened(n): return n not in (1, 9)


if __name__ == '__main__':
    what, who, folder = sys.argv[1:4]
    clips, file = verses(who, folder), HERE / f'cuts-{who}.json'
    keys = sorted(clips)
    with ProcessPoolExecutor() as pool:
        if what == 'cuts':
            by = {}
            for (s, _), c in zip(keys, pool.map(voice, [clips[k] for k in keys], chunksize=20)): by.setdefault(s, []).append(c)
            file.write_text(json.dumps([by[s] for s in range(1, 115)], separators=(',', ':')) + '\n')
        else:
            cuts, out = json.loads(file.read_text()), Path(sys.argv[4]) / who; out.mkdir(parents=True, exist_ok=True); jobs = []
            for s in range(1, 115):
                mine, where = [clips[k] for k in keys if k[0] == s], cuts[s - 1]
                if opened(s): mine, where = [clips[1, 1], *mine], [cuts[0][0], *where]
                jobs.append((s, mine, where, out / f'{s:03d}.mp3'))
            if len(sys.argv) > 5: jobs = [j for j in jobs if str(j[0]) in sys.argv[5:]]
            for n in pool.map(surah, sorted(jobs, key=lambda j: -len(j[1]))): print(who, n, flush=True)
