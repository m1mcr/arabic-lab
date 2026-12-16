#!/bin/zsh
# Packs the built app into a drag-to-install disk image: macapp/build/Arabic-lab.dmg
# Run ./macapp/build.sh first.
set -e
HERE="${0:A:h}"; OUT="$HERE/build"; APP="$OUT/Arabic lab.app"
[[ -d "$APP" ]] || { echo "Build the app first: ./macapp/build.sh"; exit 1; }
STAGE="$OUT/dmg"; rm -rf "$STAGE" "$OUT/Arabic-lab.dmg"; mkdir -p "$STAGE"
cp -R "$APP" "$STAGE/"
ln -s /Applications "$STAGE/Applications"
cat > "$STAGE/First time opening.txt" <<'TXT'
1. Drag "Arabic lab" onto the Applications folder.
2. Open it from Applications or Launchpad.

The first time, macOS may say it can't check the app for malicious software, because it isn't
signed with a paid Apple developer certificate. To open it anyway:
  System Settings > Privacy & Security > scroll down > "Open Anyway" next to Arabic lab.
You only need to do this once per new version.

Your progress is kept when you replace the app with a newer version.
TXT
hdiutil create -volname "Arabic lab" -srcfolder "$STAGE" -ov -format UDZO "$OUT/Arabic-lab.dmg" >/dev/null
rm -rf "$STAGE"
echo "Built: $OUT/Arabic-lab.dmg"
