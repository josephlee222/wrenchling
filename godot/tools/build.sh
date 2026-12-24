#!/bin/bash
# Makes the three versions in godot/build/, or only one: build.sh Browser. Needs Godot 4.8 with its export templates on the PATH as "godot", and for
# Android the SDK set in the Godot editor settings.
# The Android app is signed with the key in $KEYSTORE. A phone only updates an app if the new one has the same key.
cd "$(dirname "$0")/.." || exit 1
mkdir -p build/web && touch build/.gdignore
export GODOT_ANDROID_KEYSTORE_RELEASE_PATH="${KEYSTORE:-/opt/android/debug.keystore}" GODOT_ANDROID_KEYSTORE_RELEASE_USER="${KEY_NAME:-androiddebugkey}" GODOT_ANDROID_KEYSTORE_RELEASE_PASSWORD="${KEY_PASSWORD:-android}"
godot --headless --path . --script res://tools/steady.gd > build/steady.log 2>&1 || { echo "steady.gd FAILED, see build/steady.log"; exit 1; } # the same game gives the same files
fine=0
for v in "Browser:build/web/index.html" "Windows:build/Wrenchling trial.exe" "Android:build/wrenchling-godot-trial.apk"; do
  [ "$1" ] && [ "$1" != "${v%%:*}" ] && continue
  rm -f "${v#*:}"
  godot --headless --path . --export-release "${v%%:*}" "${v#*:}" > "build/${v%%:*}.log" 2>&1
  if [ -s "${v#*:}" ]; then echo "${v%%:*}: $(du -h "${v#*:}" | cut -f1)"; else echo "${v%%:*} FAILED, see build/${v%%:*}.log"; fine=1; fi
done
[ -f build/web/index.pck ] || exit $fine
rm -f build/web/*.import build/*.idsig build/web/index.apple-touch-icon.png build/web/index.icon.png build/web/index.png
cp -r tools/web/. build/web/ # the icons, and what the page does around the game
base64 -w0 build/web/index.pck > build/web/game.txt && rm build/web/index.pck # see tools/page.html
exit $fine
