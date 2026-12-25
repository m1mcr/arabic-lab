#!/usr/bin/env python3
"""Makes js/quran/goals.js: for each surah, the Tafsir Center's one-line statement of its aim, in Arabic exactly as published, and its
   place in the traditional order of revelation. js/intros.js holds our translation of each line, so check that again if a line changes.
   python3 tools/quran/fetch.py /tmp/quran-raw, then python3 tools/quran/goals.py /tmp/quran-raw (only quran.db is needed)."""
import json, sqlite3, sys
from pathlib import Path

RAW, OUT = Path(sys.argv[1]), Path(__file__).resolve().parents[2] / 'js/quran/goals.js'
db = sqlite3.connect(f'file:{RAW / "quran.db"}?mode=ro', uri=True)
goals = [' '.join(g.split()) for (g,) in db.execute('select surahGoals from surah_content order by surahNo')]
order = [n for (n,) in db.execute('select revelationSeq from surah_stats order by surahNo')]
assert len(goals) == 114 and all(goals) and sorted(order) == list(range(1, 115))
OUT.write_text(f"""/* The aim of each surah and the traditional order of revelation: Tafsir Center for Quranic Studies, tafsir.net (CC BY 4.0).
   Made by tools/quran/goals.py; terms are in QURAN-SOURCES.md. Do not edit by hand. */
window.AL_QURAN.goals={json.dumps(goals, ensure_ascii=False, separators=(',', ':'))};
window.AL_QURAN.order={json.dumps(order, separators=(',', ':'))};
""", 'utf8')
