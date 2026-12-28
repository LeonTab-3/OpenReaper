# OpenReaper

Die KI fürs iPhone und iPad, von [LeonTabasco](https://github.com/LeonTab-3). Hört zu, redet, ruft an, schreibt Nachrichten und denkt auf
dem Gerät selbst. Alles auf Deutsch: Menüs, Befehle, Antworten und Stimme.

Reaper zeigt sich hier als roter Totenkopf in schwarzem Hoodie, der beim Sprechen den Kiefer bewegt. Hoch- und Querformat gehen
auf iPhone und iPad. Sag „Totenkopf“, „Orb Modus“ oder „Humanoid Modus“, um zu wechseln, oder wähle es in den Einstellungen.

Er spricht mit einer eigenen Stimme: tief, ruhig und klar, mit einem Hauch Stahl darin. Sie entsteht auf dem iPhone, ohne
Internet und ohne PC. Beim Antworten zeigt er dir, was er meint: Fenster schießen aus seinen Augen, füllen sich und fliegen
bei der nächsten Frage zurück.

Läuft ab iOS 16.4.

## Auf das iPhone bringen

Die `OpenReaper.ipa` ist nicht signiert. Apple erlaubt die Installation erst, wenn sie mit deiner Apple-ID signiert ist. Das macht
ein kostenloses Programm für dich:

1. [Sideloadly](https://sideloadly.io) auf dem Windows-PC oder Mac installieren und das iPhone per Kabel anschließen.
2. `OpenReaper.ipa` in Sideloadly ziehen, Apple-ID eingeben, **Start**.
3. Am iPhone: **Einstellungen → Allgemein → VPN & Geräteverwaltung** → deine Apple-ID → **Vertrauen**.
4. **Einstellungen → Datenschutz & Sicherheit → Entwicklermodus** einschalten, das iPhone startet neu.

Mit einer kostenlosen Apple-ID läuft die App 7 Tage, danach machst du Schritt 2 noch einmal. Deine Daten bleiben dabei
erhalten. Mit einem bezahlten Entwicklerkonto (99 $ im Jahr) hält sie ein Jahr.

## Was Reaper zum Denken braucht

Beim ersten Start fragt Reaper danach. Eins davon reicht:

- **Seine eigene KI**, ohne Schlüssel, Konto und Internet: Gemma 4 E2B läuft mit llama.cpp auf dem iPhone. Die App lädt sie einmal über WLAN
  (etwa 2,6 GB, mit Bildern 3,6 GB) von Docker Hub und prüft ihre Prüfsumme. Gedacht für iPhones ab 6 GB Arbeitsspeicher.
  Statt Gemma geht auch ein eigenes Modell: eine GGUF-Datei aus der App Dateien (Gemma, Qwen, Llama oder Mistral, am besten bis etwa 3 GB).
- **KI-Schlüssel**: kostenlos von Groq (am schnellsten), Google (sieht auch Bilder), OpenRouter oder NVIDIA, oder dein eigener von Claude oder OpenAI. Liegt im Schlüsselbund.
- **Meinen PC verbinden**: verbindet sich mit dem passenden Programm auf deinem Windows-PC.

Mit zwei kostenlosen Schlüsseln wird es schneller: Hat die erste KI nach 1,2 Sekunden noch nichts gesagt, bekommt die zweite dieselbe Frage, und wer
zuerst antwortet, den hörst du. Ohne Schlüssel gehen Sofort-Befehle, Briefing, Wetter, Nachrichten, Suche und die Mission.

Zuhören macht das iPhone selbst. Fehlen ihm die Sprachdateien, schickt iOS die Aufnahme zum Erkennen an Apple.

## Das kannst du sagen

Reaper hört auf „Reaper“ und „Jarvis“, auch am Satzende („Wie spät ist es, Reaper?“). Mit „Immer zuhören“ (Einstellungen, Stimme) antwortet er
auch hinter anderen Apps und bei gesperrtem Bildschirm. Apps öffnen und anrufen lässt iOS ihn nur von vorne, dafür schickt er eine Mitteilung zum Antippen.

- **„Bau mir ein Business mit 500 Euro“**, gern mit Thema („… einen Shop für Kerzen“): die 60-Sekunden-Mission. Deine KI denkt sich
  Idee, Marke, Preise, Werbung und eine Shop-Seite aus, Reaper rechnet Marge und Budget und zeigt alles live. Am Ende teilst du
  Plan und Shop-Seite. Marktzahlen, Lieferanten und Preise sind Beispiele. Reaper kauft, bestellt, meldet an und
  veröffentlicht nichts. Ohne KI kommt eine Vorlage.
- **Neuer Look:** Der Totenkopf erwacht beim Start, Einstellungen mit zwei Spalten auf dem iPad, Gedächtnis zum Ansehen und Löschen, Vibration beim Tippen.
- **„Zeig mir 5 Business-Ideen“**, „Vergleiche …“, „Mach mir einen Plan für …“: Reaper öffnet Fenster mit Fakten, Listen und Vergleichen,
  während er redet. Sie zeigen das Wissen deiner KI, ohne Nachschlagen. Fenster gehen auch bei Wetter, Nachrichten, Suche, Terminen,
  Recherche und Briefing auf. „Fenster zu“ schließt sie.
- **„Guten Morgen“** oder **„Briefing“**: Termine, Wetter und Nachrichten, vorgelesen.
- **„Was steht morgen an?“**: Kalender und Erinnerungen.
- **„Recherchiere …“**: vier Suchen aus verschiedenen Richtungen, eine Antwort mit Quellen.

### Datenschutz

Was dabei das iPhone verlässt: Termine und Erinnerungen gehen für die Antwort an die KI, die du eingestellt hast (Titel und Zeit, sonst nichts). Beim Wetter bekommt Open-Meteo den Ort (dein Standort auf etwa einen Kilometer gerundet), bei Fußball OpenLigaDB den Verein, bei Kursen die Europäische Zentralbank über frankfurter.dev oder CoinGecko die Währung, bei Wissensfragen Wikipedia den Begriff. Notizen und was du über dich erzählst, bleiben auf dem iPhone; was du ihn dir merken lässt, bekommt deine KI als Hinweis mit. Die Domain-Prüfung fragt Googles DNS nach dem erfundenen Markennamen.

## Was geht und was nicht

- **Immer zuhören** (Einstellungen, Stimme und Sprache): Reaper wartet auf „Reaper“ oder „Jarvis“, auch hinter anderen Apps und mit dunklem Bildschirm.
  Das Mikrofon bleibt dabei an (oranger Punkt) und kostet Akku. Wischst du die App weg, hört er auf: iOS lässt keine beendete App zuhören.
- **Reaper überall** (Einstellungen): Schritt für Schritt, was du bei Apple einmal selbst freischaltest. Stimmkurzbefehle rufen ihn, wenn die App zu ist (ab iOS 18). Mit seinem mitgelieferten Kurzbefehl schaltet er WLAN, Bluetooth, Flugmodus und mehr ruft sofort an und schickt SMS, iMessage und WhatsApp ab, wenn du „Ja“ sagst (oder ohne Nachfrage, wenn du das einschaltest). „Übernimm die Steuerung“ schaltet Apples Sprachsteuerung ein, die jede App bedient.
- **Apps öffnen von überall**: „Reaper, öffne WhatsApp“ hinter einer anderen App schickt eine Mitteilung, ein Tipp darauf öffnet sie. Ganz ohne Tipp erlaubt iOS das nur, wenn Reaper vorne ist.
- **Kontakte**: „Ruf Mama an“, „Schreib Max, dass ich später komme“. Reaper sucht nur den Namen, den du sagst. Nichts davon verlässt das Gerät oder geht an eine KI. Ohne den Kurzbefehl tippst du Anrufen und Senden selbst.
- Von sich aus andere Apps bedienen, Knöpfe drücken oder ihren Bildschirm sehen darf auf dem iPhone keine App. Reaper öffnet sie, schreibt die Nachricht
  vor und liest auf Wunsch deinen neuesten Screenshot.

| | iPhone |
|---|---|
| Sprechen und zuhören, Orb und Humanoid, Kamera, Chat, Routinen, PC verbinden | geht |
| Wetter, Nachrichten, Suche, Akku, Taschenlampe, Lautstärke, Anruf vorbereiten, YouTube-Suche | geht |
| Wecker und Timer | ab iOS 26 echte Wecker, die auch stumm klingeln. Davor als Mitteilung: bei stummem iPhone hörst du nichts |
| Hinter anderen Apps | hört auf „Reaper“ und antwortet weiter. Hält iOS die Oberfläche an, übernimmt `web/asleep.js` (gebaut aus `frontend/src/asleep`) in der App selbst. Was nur vorne geht, kommt als Mitteilung |
| Radio | „Spiel 1LIVE“, „Radio aus“. Läuft auch hinter anderen Apps. Die Sender kommen aus dem freien Verzeichnis radio-browser.info |
| Erinnerungen | als Mitteilung |
| Termine eintragen, Helligkeit, Zwischenablage, Navigation, Nachrichten vorschreiben, Handy-Status | geht |
| Apps öffnen | nur bekannte Apps (Liste in `Core/Sources/ReaperCore/AppLinks.swift`) |
| Musik: weiter, zurück, abspielen | nur Apple Music. Pausieren geht bei allen Apps |
| Einstellungen öffnen | nur Reapers eigene Seite |
| **Pilot** (Reaper bedient andere Apps für dich) | geht nicht, Apple lässt das bei keiner App zu |

## Selbst bauen

GitHub baut die App bei jedem Push auf `main`: **Actions → iPhone app → Artifacts → OpenReaper-ipa**. Mit einem Tag wie `v2.0.0`
liegt sie auch unter Releases.

Auf einem Mac mit Xcode 26, Node 22 und `brew install xcodegen`:

```bash
npm install --global npm@11
(cd frontend && npm ci)
scripts/build-web.sh       # Oberfläche nach web/
scripts/build-ipa.sh       # build/OpenReaper.ipa
scripts/run-simulator.sh   # oder im iPhone- und iPad-Simulator bedienen lassen (UITests/), Bilder in build/simulator/
```

Tests: `npx vitest run` in `frontend/`, `swift test` in `Core/`.

| Ordner | Inhalt |
|---|---|
| `frontend/` | Reapers Oberfläche auf Deutsch, für iPhone und iPad |
| `App/` | die iPhone-App. `Bridge.swift` beantwortet, was die Oberfläche vom Handy will |
| `Voice/` | Reapers Stimme. Die Bibliothek dazu holt `scripts/fetch-speech.sh` |
| `Core/` | Regeln ohne iPhone-Technik, darum überall testbar |
| `android/` | kleine Testversion für Android, siehe [android/README.md](android/README.md) |

## Lizenz

Apache 2.0, siehe [LICENSE](LICENSE) und [NOTICE](NOTICE). Die Aussprache macht eSpeak NG (GPL 3.0): Wer die fertige App weitergibt, muss sich auch
daran halten.
