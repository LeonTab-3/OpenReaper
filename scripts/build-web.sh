#!/bin/bash
# Builds the interface (frontend/) into web/, which goes into the app. Runs on any computer.
set -euo pipefail
cd "$(dirname "$0")/.."
(cd frontend && npm run build:tauri)
rm -rf web
cp -R frontend/dist web
cp frontend/dist-asleep/asleep.js web/asleep.js # App/SleepMind.swift
# Service workers don't exist inside the app.
rm -f web/sw.js web/workbox-*.js web/registerSW.js
sed -i.bak -E 's#<script id="vite-plugin-pwa:register-sw"[^>]*></script>##' web/index.html && rm web/index.html.bak
test -f web/index.html
