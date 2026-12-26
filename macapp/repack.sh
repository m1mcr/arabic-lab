#!/bin/bash
# Makes a new Arabic-lab.dmg without a Mac, on GitHub's Linux machines (.github/workflows/release.yml): takes the app out of the last
# release, puts today's web app in it, and signs it again the way build.sh does (no Apple account, so an "ad-hoc" signature).
# Only right when nothing in the app's own Swift code has changed since that release: native-files.sh says which files those are.
# Use: BUILD_NUM=31 repack.sh last.dmg   Needs 7z, genisoimage and rcodesign.
set -euo pipefail
HERE="$(cd "$(dirname "$0")" && pwd)"; OLD="$(realpath "$1")"; OUT="$HERE/build"; STAGE="$OUT/dmg"; APP="$STAGE/Arabic lab.app"
rm -rf "$OUT"; mkdir -p "$STAGE"
7z x -y -o"$STAGE" "$OLD" > /dev/null
# 7z writes the Mac's extra labels as files of their own ("name:com.apple…"). They aren't part of the app.
find "$STAGE" -name '*:com.apple*' -delete
rm -rf "$STAGE/Applications" "$APP/Contents/_CodeSignature"
[ -f "$APP/Contents/MacOS/ArabicLab" ] || { echo "The last release doesn’t hold the app."; exit 1; }
sh "$HERE/web.sh" "$APP/Contents/Resources/web"
python3 - "$APP/Contents/Info.plist" "$BUILD_NUM" <<'PY'
import plistlib, sys
path, n = sys.argv[1:]
with open(path, 'rb') as f: d = plistlib.load(f)
d['CFBundleVersion'], d['CFBundleShortVersionString'] = n, '1.' + n
with open(path, 'wb') as f: plistlib.dump(d, f, sort_keys=False)
PY
chmod -R u+rwX,go+rX "$STAGE"; chmod 755 "$APP/Contents/MacOS/ArabicLab"
rcodesign sign "$APP"
ln -s /Applications "$STAGE/Applications"
genisoimage -quiet -V "Arabic lab" -D -R -apple -no-pad -o "$OUT/Arabic-lab.dmg" "$STAGE"
echo "Made: $OUT/Arabic-lab.dmg (build $BUILD_NUM)"
