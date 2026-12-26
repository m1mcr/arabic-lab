#!/bin/zsh
# Builds "Arabic lab.app" next to this script, bundling the web app from the parent folder.
set -e
HERE="${0:A:h}"; ROOT="${HERE:h}"; OUT="$HERE/build"; APP="$OUT/Arabic lab.app"
BUILD_NUM="${BUILD_NUM:-1}"   # set by GitHub Actions so the app can tell when a newer version exists
rm -rf "$OUT"; mkdir -p "$APP/Contents/MacOS" "$APP/Contents/Resources/web/js/quran"
swiftc -O -o "$APP/Contents/MacOS/ArabicLab" "$HERE/Shared.swift" "$HERE/Anywhere.swift" "$HERE/Photo.swift" "$HERE/main.swift" -framework Cocoa -framework WebKit -framework Security -framework Speech -framework AVFoundation -framework UserNotifications -framework Vision -framework Carbon
cp "$ROOT/index.html" "$APP/Contents/Resources/web/"
cp "$ROOT"/js/*.js "$APP/Contents/Resources/web/js/"; cp "$ROOT"/js/quran/*.js "$APP/Contents/Resources/web/js/quran/"
cp "$ROOT/FREQUENCY-SOURCES.md" "$ROOT/PHOTO-SOURCES.md" "$ROOT/QURAN-SOURCES.md" "$ROOT/VOICE-SOURCES.md" "$APP/Contents/Resources/web/"
# icon
TMP="$OUT/icon"; mkdir -p "$TMP/AppIcon.iconset"
swiftc -o "$TMP/mkicon" "$HERE/icon.swift" -framework Cocoa
"$TMP/mkicon" "$TMP/icon1024.png"
for z in 16 32 128 256 512; do
  sips -z $z $z "$TMP/icon1024.png" --out "$TMP/AppIcon.iconset/icon_${z}x${z}.png" >/dev/null
  sips -z $((z*2)) $((z*2)) "$TMP/icon1024.png" --out "$TMP/AppIcon.iconset/icon_${z}x${z}@2x.png" >/dev/null
done
iconutil -c icns "$TMP/AppIcon.iconset" -o "$APP/Contents/Resources/AppIcon.icns"
rm -rf "$TMP"
cat > "$APP/Contents/Info.plist" <<PLIST
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0"><dict>
  <key>CFBundleName</key><string>Arabic lab</string>
  <key>CFBundleDisplayName</key><string>Arabic lab</string>
  <key>CFBundleIdentifier</key><string>local.arabiclab.app</string>
  <key>CFBundleExecutable</key><string>ArabicLab</string>
  <key>CFBundleIconFile</key><string>AppIcon</string>
  <key>CFBundlePackageType</key><string>APPL</string>
  <key>CFBundleShortVersionString</key><string>1.${BUILD_NUM}</string>
  <key>CFBundleVersion</key><string>${BUILD_NUM}</string>
  <key>LSMinimumSystemVersion</key><string>12.0</string>
  <key>LSApplicationCategoryType</key><string>public.app-category.education</string>
  <key>NSHighResolutionCapable</key><true/>
  <key>NSCameraUsageDescription</key><string>Lets you photograph Arabic, to see what the words mean.</string>
  <key>NSMicrophoneUsageDescription</key><string>Lets you practise speaking Arabic out loud.</string>
  <key>NSSpeechRecognitionUsageDescription</key><string>Checks your Arabic pronunciation, on this Mac where possible.</string>
  <key>NSServices</key><array><dict>
    <key>NSMenuItem</key><dict><key>default</key><string>Look Up in Arabic lab</string></dict>
    <key>NSMessage</key><string>lookUpArabic</string>
    <key>NSPortName</key><string>Arabic lab</string>
    <key>NSKeyEquivalent</key><dict><key>default</key><string>E</string></dict>
    <key>NSSendTypes</key><array><string>public.utf8-plain-text</string><string>NSStringPboardType</string></array>
    <key>NSRequiredContext</key><dict/>
  </dict></array>
  <key>NSHumanReadableCopyright</key><string>Personal learning tool</string>
</dict></plist>
PLIST
codesign --force --deep --sign - "$APP" 2>/dev/null || true
echo "Built: $APP"
