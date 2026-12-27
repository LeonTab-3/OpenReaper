#!/bin/bash
# Gets the library that runs Reaper's voice on the iPhone (sherpa-onnx with ONNX Runtime) into Vendor/speech/. Once is enough.
set -euo pipefail
cd "$(dirname "$0")/.."
version=v1.13.0
sha256=4911894a171fd814812196987a482a8ac160635928a309b89b1b29939d412d9e
folder=Vendor/speech
if [ -f "$folder/$version" ]; then exit 0; fi
mkdir -p "$folder"
archive=$(mktemp)
trap 'rm -f "$archive"' EXIT
curl --fail --silent --show-error --location --retry 4 --output "$archive" \
  "https://github.com/k2-fsa/sherpa-onnx/releases/download/$version/sherpa-onnx-$version-ios.tar.bz2"
echo "$sha256  $archive" | shasum -a 256 --check --quiet
tar -xjf "$archive" -C "$folder" --strip-components 2
touch "$folder/$version"
