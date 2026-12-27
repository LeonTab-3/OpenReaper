#!/bin/bash
# Gets the library that runs Reaper's own AI on the iPhone (llama.cpp) into Vendor/mind/. Once is enough.
set -euo pipefail
cd "$(dirname "$0")/.."
version=b13725
sha256=5dae2335fa5e4d4e9661df3649d17af77f499ceb64678463bb9cc7246781e395
folder=Vendor/mind
if [ -f "$folder/$version" ]; then exit 0; fi
mkdir -p "$folder"
archive=$(mktemp)
trap 'rm -f "$archive"' EXIT
curl --fail --silent --show-error --location --retry 4 --output "$archive" \
  "https://github.com/ggml-org/llama.cpp/releases/download/$version/llama-$version-xcframework.zip"
echo "$sha256  $archive" | shasum -a 256 --check --quiet
unzip -qo "$archive" 'build-apple/llama.xcframework/Info.plist' 'build-apple/llama.xcframework/ios-*' -x '*dSYM*' -d "$folder"
touch "$folder/$version"
