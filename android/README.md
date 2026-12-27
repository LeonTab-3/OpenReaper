# OpenReaper für Android (Testversion)

Die Oberfläche aus `frontend/` in einer Tauri-App. Der native Teil liegt in
`src-tauri/gen/android/app/src/main/java/com/openreaper/phone`.

Bauen (Android SDK 37, NDK 27, Rust mit `aarch64-linux-android`):

```bash
scripts/build-web.sh
cd android && ../frontend/node_modules/.bin/tauri android build --apk --target aarch64
```

Das APK ist danach noch nicht signiert: `apksigner sign --ks <dein Schlüssel> <apk>`. Der Schlüssel gehört nicht ins Repo.
Nur auf dem iPhone: Projekte bauen, Kalender vorlesen, Kompass, Schritte, Kurzbefehle, eigene Modell-Dateien.
Herkunft und Lizenzen: [CREDITS.md](CREDITS.md) und [NOTICE](../NOTICE).
