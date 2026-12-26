#!/bin/sh
# Copies the web app into the folder given: what goes inside the Mac app, for both ways of making it (build.sh and repack.sh).
set -e
ROOT="$(cd "$(dirname "$0")/.." && pwd)"; TO="$1"
rm -rf "$TO"; mkdir -p "$TO/js/quran"
cp "$ROOT/index.html" "$TO/"
cp "$ROOT"/js/*.js "$TO/js/"; cp "$ROOT"/js/quran/*.js "$TO/js/quran/"
cp "$ROOT/FREQUENCY-SOURCES.md" "$ROOT/PHOTO-SOURCES.md" "$ROOT/QURAN-SOURCES.md" "$ROOT/VOICE-SOURCES.md" "$TO/"
