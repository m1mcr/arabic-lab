#!/bin/bash
# Builds build/Arabic-lab-Android.apk with the Android SDK's own tools (needs ANDROID_HOME and Java 17 or later).
# BUILD_NUM is the version. Signing: ANDROID_KEY is the key file in base64 and ANDROID_KEY_PASSWORD its password, both kept
# as GitHub secrets (see make-key.sh). With DEBUG=1 it signs with a throwaway key and lets the tests look inside the page.
set -euo pipefail
cd "$(dirname "$0")"
API=36
N="${BUILD_NUM:-1}"; OUT=build
TOOLS="$ANDROID_HOME/build-tools/$(ls "$ANDROID_HOME/build-tools" | grep -E "^$API\." | sort -V | tail -1)"
JAR="$ANDROID_HOME/platforms/android-$API/android.jar"
rm -rf $OUT; mkdir -p $OUT/assets/web/js/quran $OUT/classes $OUT/dex
cp ../index.html ../FREQUENCY-SOURCES.md ../PHOTO-SOURCES.md ../QURAN-SOURCES.md ../VOICE-SOURCES.md $OUT/assets/web/
cp ../js/*.js $OUT/assets/web/js/; cp ../js/quran/*.js $OUT/assets/web/js/quran/
cp ../shared/shim.js $OUT/assets/

"$TOOLS/aapt2" compile --dir res -o $OUT/res.zip
"$TOOLS/aapt2" link -o $OUT/raw.apk -I "$JAR" --manifest AndroidManifest.xml -A $OUT/assets --min-sdk-version 26 --target-sdk-version $API \
  --version-code "$N" --version-name "1.$N" --java $OUT/gen ${DEBUG:+--debug-mode} $OUT/res.zip
javac -nowarn --release 17 -cp "$JAR" -d $OUT/classes src/*.java $(find $OUT/gen -name R.java)
"$TOOLS/d8" --release --min-api 26 --lib "$JAR" --output $OUT/dex $(find $OUT/classes -name '*.class')
(cd $OUT/dex && zip -q ../raw.apk classes.dex)
"$TOOLS/zipalign" -f 4 $OUT/raw.apk $OUT/aligned.apk

KEY="$(mktemp)"; trap 'rm -f "$KEY"' EXIT
if [ -n "${DEBUG:-}" ]; then
  rm -f "$KEY"; export ANDROID_KEY_PASSWORD=throwaway
  keytool -genkeypair -keystore "$KEY" -storetype PKCS12 -storepass throwaway -alias test -dname CN=Test -keyalg RSA -validity 30
else
  [ -n "${ANDROID_KEY:-}" ] || { echo "::error::There is no signing key on GitHub yet. Run ./androidapp/make-key.sh once on the Mac."; exit 1; }
  printf %s "$ANDROID_KEY" | base64 -d > "$KEY"
fi
"$TOOLS/apksigner" sign --ks "$KEY" --ks-type PKCS12 --ks-pass env:ANDROID_KEY_PASSWORD --out $OUT/Arabic-lab-Android.apk $OUT/aligned.apk
"$TOOLS/apksigner" verify --print-certs $OUT/Arabic-lab-Android.apk | head -2
ls -l $OUT/Arabic-lab-Android.apk
