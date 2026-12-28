#!/bin/zsh
# Builds the Mac app and DMG on this Mac and publishes it as the next "build-N" release on GitHub.
# GitHub doesn't start Mac runners for this account, so releases are made locally. Needs the gh CLI, signed in.
set -e
cd "${0:A:h}/.."
REPO=m1mcr/arabic-lab
LAST=$(gh release list --repo $REPO --limit 100 --json tagName --jq '.[].tagName' | grep '^build-' | sed 's/build-//' | sort -n | tail -1)
N=$(( ${LAST:-0} + 1 ))
git diff --quiet HEAD -- index.html js macapp windowsapp androidapp shared || { echo "Commit your changes first, so the release matches main."; exit 1; }
BUILD_NUM=$N ./macapp/build.sh
./macapp/dmg.sh
MSG=$(git log -1 --pretty=%s)
gh release create "build-$N" macapp/build/Arabic-lab.dmg --repo $REPO --target "$(git rev-parse HEAD)" \
  --title "Arabic lab, build $N" --latest --notes "$MSG

Mac: download Arabic-lab.dmg below, open it and drag the app into Applications (replace the old one; your progress is kept). First time only: System Settings > Privacy & Security > Open Anyway.

Windows and Android: Arabic-lab-Windows-Setup.exe and Arabic-lab-Android.apk appear below about 5 minutes after the Mac file. GitHub builds them. Steps: https://github.com/${REPO}#windows-and-android"
# keep the five newest builds
gh release list --repo $REPO --limit 100 --json tagName --jq '.[].tagName' | grep '^build-' | sort -t- -k2 -n -r | tail -n +6 | while read t; do gh release delete "$t" --repo $REPO --yes --cleanup-tag; done
# install it here too
pkill -f "Arabic lab.app/Contents/MacOS/" 2>/dev/null || true
DEST="/Applications/Claude Apps"
mkdir -p "$DEST"
rm -rf "$DEST/Arabic lab.app" && cp -R "macapp/build/Arabic lab.app" "$DEST/"
echo "Released build $N and installed it in $DEST. GitHub is now adding the Windows and Android apps to it (about 5 minutes)."
