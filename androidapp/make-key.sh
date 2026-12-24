#!/bin/bash
# Makes the key that signs the Android app, once, on Mohid's Mac. Android only installs an update that is signed with the same
# key as the copy on the phone, so losing it would mean uninstalling the app (and its saved progress) to move to a new one.
# The key goes in two places: a folder on this Mac, and GitHub's secrets, where only this repository's builds can use it.
# It is never put in the repository. Running this again sends the same key again and never makes a second one.
set -euo pipefail
REPO=m1mcr/arabic-lab
DIR="$HOME/Documents/Arabic lab Android key"
KEY="$DIR/arabic-lab-android.p12"; PASS="$DIR/password.txt"
command -v gh >/dev/null || { echo "This needs the gh command line tool, the one release.sh uses."; exit 1; }
if [ ! -f "$KEY" ]; then
  SECRETS="$(gh secret list --repo $REPO)"
  if echo "$SECRETS" | grep -q '^ANDROID_KEY'; then
    echo "GitHub already has a key, but it isn't in $DIR on this Mac. Nothing was changed. Find that folder (perhaps on another Mac) and put it back."; exit 1
  fi
  mkdir -p "$DIR"; chmod 700 "$DIR"
  TMP="$(mktemp -d)"; trap 'rm -rf "$TMP"' EXIT
  openssl rand -hex 24 > "$PASS"
  # 30 years, because a key can't be renewed.
  openssl req -x509 -newkey rsa:4096 -sha256 -days 10950 -nodes -subj "/CN=Arabic lab" -keyout "$TMP/key.pem" -out "$TMP/cert.pem" 2>/dev/null
  openssl pkcs12 -export -name arabic-lab -inkey "$TMP/key.pem" -in "$TMP/cert.pem" -certpbe PBE-SHA1-3DES -keypbe PBE-SHA1-3DES -out "$TMP/key.p12" -passout "file:$PASS"
  mv "$TMP/key.p12" "$KEY"; chmod 600 "$KEY" "$PASS"
fi
base64 < "$KEY" | tr -d '\n' | gh secret set ANDROID_KEY --repo $REPO
tr -d '\n' < "$PASS" | gh secret set ANDROID_KEY_PASSWORD --repo $REPO
echo
echo "Done. The key is on GitHub, and in this folder: $DIR"
echo "Keep a copy of that folder somewhere safe, such as a USB stick or a password manager. Don't share it."
