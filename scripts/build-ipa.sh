#!/bin/bash
# Makes build/OpenReaper.ipa. Needs a Mac with Xcode and XcodeGen, and web/ (scripts/build-web.sh).
# The .ipa is unsigned: Sideloadly or AltStore signs it with your Apple ID when you install it.
set -euo pipefail
cd "$(dirname "$0")/.."
test -f web/index.html || { echo "Run scripts/build-web.sh first." >&2; exit 1; }
mkdir -p build
scripts/fetch-speech.sh
scripts/fetch-mind.sh
xcodegen generate
xcodebuild -project OpenReaper.xcodeproj -scheme OpenReaper -configuration Release -sdk iphoneos \
  -destination 'generic/platform=iOS' -derivedDataPath build/device CODE_SIGNING_ALLOWED=NO build 2>&1 | tee build/xcodebuild.log
# Swift only warns about a delegate method iOS would never call.
if grep "nearly matches" build/xcodebuild.log; then exit 1; fi
rm -rf build/ipa build/OpenReaper.ipa
mkdir -p build/ipa/Payload
cp -R build/device/Build/Products/Release-iphoneos/OpenReaper.app build/ipa/Payload/
(cd build/ipa && zip -qry ../OpenReaper.ipa Payload)
ls -lh build/OpenReaper.ipa
