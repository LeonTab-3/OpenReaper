#!/bin/bash
# Uses Reaper on a simulated iPhone and iPad like you would (UITests/). Pictures, page errors and crashes: build/simulator/
set -euo pipefail
cd "$(dirname "$0")/.."
test -f web/index.html || { echo "Run scripts/build-web.sh first." >&2; exit 1; }
app=com.ultron.phone.ios
out=build/simulator
crashes="$HOME/Library/Logs/DiagnosticReports"
mkdir -p "$out"
touch "$out/started"
scripts/fetch-speech.sh
xcodegen generate
defaults write com.apple.iphonesimulator ConnectHardwareKeyboard -bool false # you type on the screen
build=(-project OpenReaper.xcodeproj -scheme OpenReaper -configuration Debug -derivedDataPath build/sim CODE_SIGN_IDENTITY=-) # signed for this Mac, or the Keychain refuses
xcodebuild "${build[@]}" -destination 'generic/platform=iOS Simulator' build-for-testing > "$out/build.log" 2>&1 ||
  { grep -E "error:|FAILED" "$out/build.log" || tail -30 "$out/build.log"; exit 1; }

newest() { # the newest iOS's first device of that kind
  xcrun simctl list devices available -j | python3 -c '
import json, sys
runtimes = json.load(sys.stdin)["devices"]
version = lambda name: [int(n) for n in name.split("iOS-")[-1].split("-")]
for name in sorted((r for r in runtimes if "iOS-" in r), key=version, reverse=True):
    for device in runtimes[name]:
        if device["name"].startswith(sys.argv[1]):
            sys.exit(print(device["udid"]))
' "$1"
}

failed=0
for kind in iPhone iPad; do
  device=$(newest "$kind")
  xcrun simctl boot "$device" || true # already running is fine
  xcrun simctl bootstatus "$device"
  xcodebuild "${build[@]}" -destination "id=$device" -parallel-testing-enabled NO -resultBundlePath "$out/$kind.xcresult" \
    test-without-building > "$out/$kind.log" 2>&1 || failed=1
  grep -E "Test Case .*(passed|failed)|error:|Executed" "$out/$kind.log" || true
  xcrun xcresulttool export attachments --path "$out/$kind.xcresult" --output-path "$out/$kind" || true
  xcrun simctl spawn "$device" log show --last 20m --info --style compact --predicate "subsystem == '$app'" > "$out/$kind-page.log" || true
  if grep "PAGE ERROR" "$out/$kind-page.log"; then failed=1; fi
  grep -m 3 "NOTE" "$out/$kind-page.log" || true
  grep -q "Reaper's voice is ready" "$out/$kind-page.log" || { echo "Reaper's own voice didn't load"; failed=1; }
  xcrun simctl shutdown "$device" || true
  rm -rf "$out/$kind.xcresult" # big, and everything worth reading is out
done
if find "$crashes" -name 'OpenReaper*' -newer "$out/started" -exec cp {} "$out/" \; -print 2>/dev/null | grep .; then failed=1; fi
exit $failed
