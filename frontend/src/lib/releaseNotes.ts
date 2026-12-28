/**
 * What changed in each version of the phone app, newest first. It ships inside the app, so
 * "What's new" works without internet. A test fails when the app's version has no notes here.
 */
import { onAndroid, onIos } from './platform';

export type Notes = { version: string; items: [title: string, text: string][] };

const IPHONE_NOTES: Notes[] = [
  {
    version: '2.15.0',
    items: [['Keine Firma mehr', 'Egal wie du fragst, wer mein Ersteller ist: Ich nenne Leon Tabasco, nie eine Firma oder ein Team.']],
  },
  {
    version: '2.14.0',
    items: [['Wem ich gehöre', 'Frag mich, wer mich gebaut hat oder wer mein Besitzer ist. Die Antwort ist immer Leon Tabasco.']],
  },
  {
    version: '2.13.0',
    items: [
      ['Ein Business für deine Idee', 'Sag „Meine Geschäftsidee ist eine App, die Hausaufgaben erklärt“. Name, Preise, Kosten, Werbung und Seite passen dann zu genau deiner Idee, auch bei Apps und Dienstleistungen.'],
      ['Jedes Mal etwas Neues', '„Bau mir ein Business“ ohne Idee bringt nicht mehr immer dasselbe.'],
      ['Aus der Liste bauen', 'Erst „Gib mir 5 Business-Ideen“, dann „Bau mir die zweite“.'],
    ],
  },
  {
    version: '2.12.0',
    items: [
      ['Doch lieber anders', '„Doch um 11“, „mach 6 draus“ und „rückgängig“ gehen jetzt auch bei Terminen, Erinnerungen und Nachrichten, die noch nicht weg sind.'],
      ['Erinnerungen am Nachmittag', '„Erinner mich um 5 an den Müll“ heißt jetzt 17 Uhr. Für früh am Morgen sag „um 5 Uhr“.'],
      ['Ich denke mit', '„Die Milch ist leer“ oder „Ich hab am Dienstag um 4 Training“: Ich frage, ob ich es aufschreiben soll. Sag einfach ja.'],
      ['Ich merke mir Namen', '„Lisa ist meine Schwester“, danach „Wie heißt meine Schwester?“'],
    ],
  },
  {
    version: '2.11.0',
    items: [
      ['Mehrere Aufträge in einem Satz', '„Schreib Mama, dass ich später komme, und stell einen Timer auf 20 Minuten“ macht jetzt beides. Ein „ähm“ oder „warte, nein“ stört mich nicht mehr.'],
      ['Schule', 'Flächen, Pythagoras, Brüche, Zinsen, Ableitungen und römische Zahlen rechne ich selbst, ohne Internet. Dazu „Frag mich das Einmaleins ab“ und Hauptstädte.'],
      ['Tic Tac Toe', 'Sag „Spiel Tic Tac Toe mit mir“ und dann nur die Zahl vom Feld.'],
      ['Notfall zuerst', 'Bei einem Notfall kommt die richtige Nummer sofort, vor allem anderen und ohne Internet.'],
      ['Kopierter Text', '„Lies vor, was ich kopiert habe“ oder „Fass das Kopierte zusammen“.'],
      ['Pollen und Luft', '„Wie ist der Pollenflug in Köln?“ und „Wie ist die Luftqualität?“'],
      ['Nachschauen statt raten', 'Aktien, Goldpreis, Lottozahlen und Unwetterwarnungen suche ich im Internet, statt mich zu erinnern.'],
      ['Termine finden', '„Wann habe ich Zahnarzt?“ sucht in deinem Kalender.'],
      ['Richtige Gespräche', 'Frage ich „Um wie viel Uhr?“, reicht „um 7“. Danach geht „doch lieber um 8“, „rückgängig“, „und in New York?“ oder „plus 10“.'],
      ['Wer ist wer', '„Lisa ist meine Schwester“, danach „Ruf meine Schwester an“.'],
      ['Meine eigene KI', 'Sie antwortet in längeren Gesprächen schneller, und wenn du jemanden nennst, kann sie ihn anrufen oder ihm schreiben. Auch hinter anderen Apps sagt sie immer etwas.'],
      ['Redet wie du', '„Gute Nacht, weck mich um 7“ in einem Atemzug, „Rufst du bitte Mama an“, „Weck mich jeden Werktag um 6“. Und „Ruf nicht an“ heißt nicht anrufen.'],
      ['Suchen in Apps', '„Such Schuhe auf Amazon“, genauso bei TikTok, Netflix, eBay und Chefkoch.'],
      ['Länder und Kalorien', 'Einwohner, Flaggen und Kalorien weiß ich ohne Internet.'],
    ],
  },
  {
    version: '2.10.0',
    items: [
      ['Du bestimmst, wer antwortet', '„Wechsel auf Groq“ oder Einstellungen, KI und Schlüssel, „Antwortet zuerst“. Ein neuer Schlüssel ist gleich an der Reihe. Meine eigene KI kannst du dort auch ganz ausschalten.'],
      ['Ideen und Listen sofort', '„Gib mir 5 Business Ideen“ antwortet jetzt mit den Ideen, nicht nur mit „Watch this“.'],
      ['Alles auch hinter anderen Apps', 'Was ich verstehe, verstehe ich jetzt auch, wenn eine andere App vorne ist: Wecker, Nachrichten, Wetter, Fragen. Frage ich zurück, antwortest du ohne meinen Namen.'],
      ['Der Totenkopf', 'Schärfer, und er verschwindet nach dem Öffnen nicht mehr. Sag „Lach mal“, „Tanz“, „Schau nach links“ oder „Mach die Augen blau“.'],
      ['Versteht, wie du redest', '„Digga, mach mal nen Timer auf 10 min“, „Weck mich um sechs Uhr dreißig“, „Erinner mich in ner Stunde“. Dazu Hunderte neue Sätze.'],
      ['Mehrere Sachen auf einmal', '„Weck mich um 6, 6:10 und 6:20“ stellt drei Wecker. „Verschieb den Wecker auf 8“ geht auch.'],
      ['Nachfragen', 'Erst „Wie wird das Wetter?“, dann nur „Und morgen?“ oder „Und in Hamburg?“.'],
      ['Spiele', '„Galgenmännchen“, „Quiz“, „Rätsel“ und ein Vokabeltrainer: „Lern mit mir Spanisch Vokabeln“. Alles mit der Stimme.'],
      ['Spricht richtig', 'Uhrzeiten, Daten, Preise und Namen klingen jetzt wie bei einem Menschen: „sechs Uhr dreißig“, „am dritten März“, „zwölf Euro fünfzig“, „YouTube“. Die Stimme selbst bleibt gleich.'],
      ['Schneller', 'Der erste Satz nach dem Öffnen kommt ohne Wartezeit.'],
      ['Dein Name', 'Nur noch Buchstaben, damit nichts Komisches vorgelesen wird.'],
    ],
  },
  {
    version: '2.9.1',
    items: [
      ['Radio findet den richtigen Sender', '„Spiel Energy“ oder „Spiel Rock“ nimmt jetzt Sender aus Deutschland, Österreich und der Schweiz zuerst.'],
      ['Nachrichten richtig formuliert', '„Schreib Papa, ob er mich abholen kann“ wird zu „Kannst du mich abholen?“. Auch Mails mit „dass“ und zwei Sätze auf einmal stimmen.'],
      ['Ändert, was er gebaut hat', '„Mach die Webseite blau“ oder „Mach das Spiel schwerer“ ändert dein Projekt, statt ein neues anzufangen.'],
      ['Hilfe im Notfall', 'Auf „Es brennt“, „SOS“ oder „Ich brauche einen Arzt“ sagt er sofort, wie du die 112 rufst.'],
      ['Erinnert regelmäßig', '„Erinner mich jeden Montag an den Müll“ geht jetzt auch ohne Uhrzeit, dann um 9 Uhr.'],
      ['Versteht noch mehr', '„Mach lauter auf 80“, „Ruf mich in 5 Minuten an“, „Wird es morgen regnen?“, „Neue Routine Feierabend: …“ und viele mehr.'],
    ],
  },
  {
    version: '2.9.0',
    items: [
      ['Radio', '„Spiel 1LIVE“, „Mach Radio an“, „Radio aus“. Läuft hinter anderen Apps und bei gesperrtem Bildschirm weiter und wird leiser, wenn Reaper spricht. „Welches Lied läuft?“ geht auch, wenn der Sender es verrät.'],
      ['Zwei Befehle auf einmal', '„Reaper, stell den Wecker auf 6 und mach das Licht an“ macht jetzt beides. Vorher ging das mit seinem Namen davor nicht.'],
      ['Versteht viel mehr', '„Timer 10 Minuten für die Nudeln“, „Erinner mich in drei Tagen an die Rechnung“, „Lösch die Einkaufsliste“, „Hat Rewe offen?“, „Wir brauchen Klopapier“, „Mach stumm“ und über 100 mehr.'],
      ['Timer und Wecker ändern', '„Verlänger den Timer um 5 Minuten“, „Stell den Wecker eine Stunde später“, „Snooze“.'],
      ['Auf dein Wort', '„Nenn mich Chef“, „Hör auf zuzuhören“, „Hör mir immer zu“.'],
      ['Rechnet im Kopf', 'Trinkgeld, Rechnung teilen, BMI, Sternzeichen, „Wie spät ist es in 3 Stunden?“'],
      ['Hört weiter zu', 'Mit „Immer zuhören“ blieb er taub, nachdem er eine Webseite gebaut hatte. Jetzt nicht mehr.'],
    ],
  },
  {
    version: '2.8.0',
    items: [
      ['Hört auf seinen Namen', '„Reaper“ oder „Jarvis“ wird nicht mehr ignoriert. Auch „Wie spät ist es, Reaper?“ geht, und er versteht seinen Namen, wenn die Erkennung ihn falsch schreibt.'],
      ['Antwortet auch hinter anderen Apps', 'Mit „Immer zuhören“ (Einstellungen, Stimme) bleibt er wach, hört nach Störungen von selbst wieder zu und sagt „Moment, Boss“, wenn das Nachdenken dauert.'],
      ['Sagt es immer laut', 'Bricht der Ton ab, spricht er den Rest noch einmal, notfalls mit der Ersatzstimme. Auch Fehler sagt er jetzt laut.'],
      ['Stimme mit mehr Druck', 'Dieselbe Stimme, etwas lauter und tiefer. Deine Einstellungen bleiben.'],
    ],
  },
  {
    version: '2.7.0',
    items: [
      ['Dein eigenes Modell', 'Lade eine GGUF-Datei aus der App Dateien, dann denkt Reaper damit statt mit Gemma. Gemma, Qwen, Llama und Mistral gehen. Unter Einstellungen, KI und Schlüssel.'],
      ['Termine ändern', '„Lösch den Termin morgen um 10“, „Verschieb den Friseur auf 11 Uhr“. Er fragt vorher nach.'],
      ['QR-Codes', '„Mach einen QR-Code mit www.google.de“ oder „für WLAN Fritzbox mit Passwort 1234“.'],
      ['Quiz', 'Sag „Quiz“ und antworte mit A, B oder C.'],
      ['Kompass, Höhe, Tempo', '„Wo ist Norden?“, „Wie hoch bin ich?“, „Wie schnell fahre ich?“'],
    ],
  },
  {
    version: '2.6.0',
    items: [
      ['Antwortet sofort, ohne KI', 'Wetter („Brauche ich morgen einen Schirm?“), Fußball („Wann spielt Bayern?“), Kurse („100 Dollar in Euro“, „Wie steht Bitcoin?“) und Wissen („Was ist ein Vulkan?“).'],
      ['Macht Dinge später', '„Ruf Max um 18 Uhr an“, „Mach in 5 Minuten die Musik aus“. Zur Zeit kommt eine Mitteilung, ein Tipp darauf macht es.'],
      ['Arbeitet mit seiner Antwort weiter', '„Schick das Max“, „Kopier das“, „Merk dir das“, „Teil das“.'],
      ['Kennt dich', '„Ich heiße Max“, „Ich wohne in Köln“, „Mein Hund heißt Rocky“. Frag ihn später danach.'],
      ['Kalender, Schritte, Wege', '„Habe ich am Freitag Zeit?“, „Wie viele Schritte bin ich gelaufen?“, „Mit dem Fahrrad nach Köln“, „Wer hat bald Geburtstag?“.'],
      ['Notizen, Stoppuhr, Spiele', '„Neue Notiz: …“, „Starte die Stoppuhr“, „Schere Stein Papier“, „Zahlenraten“, „Erzähl einen Witz“.'],
      ['Stell ihn mit der Stimme ein', '„Sprich langsamer“, „Antworte kürzer“.'],
    ],
  },
  {
    version: '2.5.0',
    items: [
      ['Versteht, wie du wirklich redest', '„Digga ruf Max an“, „Kannst mal Max anrufen“, „Licht an“, „Mach Flugmodus rein“.'],
      ['Mehr Nachrichten', '„Gratulier Max zum Geburtstag“, „Wünsch Lisa gute Besserung“, „Frag Max und Lisa, ob sie mitkommen“.'],
      ['Hilft dir auf die Sprünge', 'Versteht er einen Befehl nicht, sagt er dir, wie du ihn sagen kannst.'],
    ],
  },
  {
    version: '2.4.0',
    items: [
      ['Er weiß, wen du meinst', '„Ruf Lisa an“, danach „Schreib ihr, dass ich später komme“ oder „Ruf nochmal an“.'],
      ['Nachrichten für später', '„Schreib Max morgen um 8 guten Morgen“. Zur Zeit kommt eine Mitteilung, ein Tipp öffnet die fertige Nachricht.'],
      ['Erinnerung am Ort', '„Erinner mich an Müll, wenn ich nach Hause komme“. Sag ihm vorher einmal: „Mein Zuhause ist“ und die Adresse.'],
      ['Einkaufsliste', '„Wir brauchen noch Eier“ schreibt sie drauf, „Milch ist gekauft“ hakt sie ab.'],
      ['Schaut nach statt zu raten', 'Fußball, Preise, Kurse und wer gerade im Amt ist, holt er aus dem Netz.'],
      ['Fehler behoben', '„Wecker für Montag bis Freitag um 6“ klingelt jetzt an allen fünf Tagen. Und „Schreib Bewerbungen für mich“ ist keine WhatsApp mehr.'],
    ],
  },
  {
    version: '2.3.0',
    items: [
      ['Versteht dich, egal wie du es sagst', '„Schick meinen Standort an Max“, „Kannst du Max auf WhatsApp schreiben, dass ich später komme“. Fehlt etwas, fragt er: „An wen?“'],
      ['WhatsApp ohne Tippen', 'Für Leute, die du oft erreichst: einmal einrichten, dann schickt und klingelt er allein. Einstellungen, Reaper überall.'],
      ['Ohne Nachfrage senden', 'Sag „Schick Nachrichten ab jetzt ohne zu fragen“. Zurück geht es mit „Schick Nachrichten nur mit Nachfrage“.'],
      ['Mehr im Alltag', 'Foto machen, Apps im App Store suchen, Handy stumm. Und wo Apple wirklich Nein sagt, erklärt er dir den kürzesten Weg.'],
    ],
  },
  {
    version: '2.2.0',
    items: [
      ['Baut dir Webseiten, Spiele und Code', '„Bau mir eine Webseite über Hunde“. Code und Bilder liegen in deinem eigenen Ordner, auch in der App „Dateien“. Ansehen, ändern, eigene Fotos dazu, als ZIP teilen.'],
      ['Mehrere auf einmal', '„Schreib Max, Lisa und Papa ich komme später“. Bei „Ruf Mama und Papa an“ kommt der Zweite nach dem Auflegen dran.'],
      ['Dein Standort', '„Schick Max meinen Standort“, erst nach deinem Ja. „Wo bin ich?“ und „Merk dir, wo ich parke“ gehen auch.'],
      ['Mehr Messenger', 'Telegram geht mit fertigem Text auf. Für Signal, Instagram und Snapchat kopiert er den Text, du fügst ihn ein.'],
    ],
  },
  {
    version: '2.1.0',
    items: [
      ['Fragt für dich', '„Frag Max, ob er heute Zeit hat“ wird zu „Hast du heute Zeit?“. „Sag Mama Bescheid, dass ich Brot mitbringe“ wird zu „Ich bringe Brot mit“.'],
      ['Diktieren', 'Sag nur „Schreib Max“. Er fragt, was drinstehen soll.'],
      ['Einkaufsliste', '„Setz Milch, Eier und Brot auf die Einkaufsliste“, „Was steht auf der Einkaufsliste?“, „Notiere Paket abholen“. Alles liegt in der App Erinnerungen.'],
      ['Bringt dich nach Hause', 'Sag einmal „Ich wohne in der Musterstraße 5 in Berlin“. Danach reicht „Bring mich nach Hause“.'],
      ['Versteht mehr beim Anrufen', '„Ruf Mama zurück“, „FaceTime Max“, „Ruf Oma auf dem Handy an“, „Öffne den Chat mit Max“.'],
    ],
  },
  {
    version: '2.0.0',
    items: [
      ['Er heißt jetzt OpenReaper', 'Neuer Name, neues Startbild, von LeonTabasco. Sag „Reaper“, und er hört zu. „Jarvis“ geht weiter.'],
      ['Ruft wirklich an', '„Ruf Mama an“ klingelt mit dem neuen Kurzbefehl sofort. Auch „über FaceTime“, „Videoanruf mit Max“ und „auf dem Festnetz“.'],
      ['Findet deine Kontakte', 'Auch wenn er „Sofie“ hört und sie „Sophie“ heißt. Gibt es zwei, fragt er nach. „Wenn ich Mama sage, meine ich Sabine Müller“ merkt er sich.'],
      ['Schickt WhatsApp ab', '„Schreib Max ich komme später“, dann „Ja“. Lässt dein WhatsApp das nicht zu, ist der Chat fertig offen. Hol dir dafür den neuen Kurzbefehl: Einstellungen, Reaper überall.'],
      ['Mehr über deine Kontakte', '„Welche Nummer hat Max?“, „Wann hat Oma Geburtstag?“, „Speicher 0170 1234567 als Max Müller“.'],
    ],
  },
  {
    version: '1.5.0',
    items: [
      ['Ein Kurzbefehl für alles', 'Du musst die Schalter nicht mehr einzeln anlegen. Einstellungen, Reaper überall, Kurzbefehl holen. Danach gehen WLAN, Bluetooth, Flugmodus, Hotspot, Nicht stören, Dunkelmodus und mehr.'],
      ['Schickt Nachrichten ab', '„Schick Mama eine SMS: Ich komme später“. Er liest sie dir vor, und erst bei „Ja“ geht sie raus, als SMS oder iMessage. In WhatsApp tippst du weiter selbst auf Senden.'],
      ['Nächstes Lied, auch bei Spotify', 'Weiter, zurück und Pause gehen jetzt auch, wenn die Musik nicht aus Apple Music kommt.'],
      ['Sperr das Handy', 'Sag es, und es ist gesperrt.'],
    ],
  },
  {
    version: '1.4.0',
    items: [
      ['Hört dich, auch wenn die App zu ist', 'Mit Apples Stimmkurzbefehlen (ab iOS 18) sagst du „Reaper“, und er geht auf und hört zu. Danach öffnet er Apps ohne Tipp. Wie das geht: Einstellungen, Reaper überall.'],
      ['WLAN, Bluetooth, Flugmodus', 'Leg dir einmal kurze Kurzbefehle wie „WLAN aus“ an, dann startet Reaper sie auf Zuruf. Mit „Starte den Kurzbefehl Filmabend“ geht das mit jedem anderen auch.'],
      ['Bedient jede App', '„Übernimm die Steuerung“ schaltet Apples Sprachsteuerung ein: „Tippe auf Senden“, „Streiche nach oben“, in jeder App.'],
      ['Mehreres auf einmal', '„Mach die Taschenlampe an und stell einen Timer auf 5 Minuten“, „WLAN und Bluetooth aus“.'],
    ],
  },
  {
    version: '1.3.3',
    items: [
      ['Wecker und Timer im Griff', '„Lösch den Timer“, „Wann klingelt mein Wecker?“, „Lösch den Wecker um 7“. Sind es mehrere, fragt er nach, statt den falschen zu löschen.'],
      ['Jeden Tag', '„Weck mich werktags um halb sieben“ oder „Erinnere mich jeden Tag um 7 an die Tabletten“ wiederholt sich jetzt wirklich.'],
      ['Uhrzeiten richtig', '„Um 5 vor 7“ heißt 6:55. Vorher stellte er den Wecker auf 5 Uhr.'],
      ['Weiß es sofort', 'Tage bis Weihnachten, welcher Tag übermorgen ist, Kilometer in Meilen, Zufallszahlen.'],
      ['Mehr Sätze', '„Volle Lautstärke“, „Google Turnschuhe“, „Wo ist die nächste Tankstelle?“, „Spiel Apache auf Spotify“.'],
    ],
  },
  {
    version: '1.3.2',
    items: [['Sagt dir, wenn etwas nicht geht', 'Fehlt die App, die du über die Mitteilung öffnen willst, oder ist der Name nicht eindeutig, sagt er dir das jetzt.']],
  },
  {
    version: '1.3.1',
    items: [
      ['Apps öffnen von überall', 'Sag „Reaper, öffne WhatsApp“, während eine andere App offen ist: Er schickt dir eine Mitteilung, ein Tipp darauf und sie geht auf.'],
      ['Ruf Mama an', 'Er kennt jetzt deine Kontakte: „Ruf Mama an“ oder „Schreib Max, dass ich später komme“. Du tippst nur noch auf Anrufen oder Senden. Deine Kontakte bleiben auf dem Gerät.'],
      ['Schont dein Gerät', 'Hinter anderen Apps gibt seine eigene KI den Speicher frei, und wenn das Gerät zu heiß ist, macht sie Pause.'],
      ['Hört nach einem Anruf wieder zu', 'Öffne Reaper kurz, dann wartet er wieder auf seinen Namen.'],
      ['Alle Zahlen', '„Fünfundsiebzig Minuten“ oder „anderthalb Stunden“ versteht er jetzt auch als Wort.'],
    ],
  },
  {
    version: '1.3.0',
    items: [
      ['Seine eigene KI', 'Reaper denkt jetzt selbst, direkt auf deinem Handy: kein Schlüssel, kein Konto, kein Internet. Einmal über WLAN laden: Einstellungen, KI und Schlüssel.'],
      ['Immer zuhören', 'Sag „Reaper“ oder „Jarvis“, auch wenn eine andere App offen ist oder der Bildschirm aus. Einschalten: Einstellungen, Stimme und Sprache.'],
      ['Neue Stimme', 'Klar, ruhig und tief. Das Knurren und Dröhnen ist weg.'],
      ['Er versteht dich', '„Meine Nudeln brauchen neun Minuten“ stellt den Timer, „Ich muss morgen um sechs raus“ den Wecker.'],
      ['Mehr Hände', 'Termine eintragen, an ein Datum erinnern, Helligkeit, Zwischenablage, Navigation, Nachrichten vorschreiben, Handy-Status, deinen neuesten Screenshot lesen.'],
      ['Echte Wecker und Siri', 'Ab iOS 26 klingeln Wecker auch im Lautlos-Modus. Und du kannst „Hey Siri, rede mit Reaper“ sagen.'],
      ['Sofort richtig', 'Uhrzeit, Datum und Rechenaufgaben beantwortet er ohne Nachdenken.'],
    ],
  },
  {
    version: '1.2.1',
    items: [['Noch härtere Stimme', 'Tiefer, lauter und dreckiger, mit knurrendem Motor. Die Konsonanten bleiben scharf, damit du jedes Wort verstehst.']],
  },
  {
    version: '1.2.0',
    items: [
      ['Maschinen-Stimme', 'Tiefer, härter, mit Motor und Stahl darin. Gemacht für den Lautsprecher im Handy.'],
      ['Er zeigt es dir', 'Bei Wetter, Nachrichten, Terminen und Recherchen schießen Fenster aus dem Totenkopf.'],
      ['Zeig mir …', 'Sag „Zeig mir 5 Business-Ideen“ oder „Vergleiche …“. Die Fenster öffnen sich, während er redet.'],
      ['Neuer Look', 'Der Totenkopf erwacht beim Start. Neue Einrichtung, Einstellungen, Chat und Kamera, auf dem iPad mit zwei Spalten. Und er vibriert, wenn du tippst.'],
      ['Gedächtnis', 'Im Chat siehst du, was er sich gemerkt hat, und löschst es mit einem Tipp.'],
      ['Mission wie im Film', 'Turbo Mode, Code live getippt, fünf Lieferanten, sieben Automationen mit Testbestellungen und ein größeres Finale.'],
    ],
  },
  {
    version: '1.1.0',
    items: [
      ['Reapers eigene Stimme', 'Tief, metallisch und auf Deutsch. Sie entsteht auf deinem Handy, ohne Internet und ohne PC.'],
      ['Antwortet sofort', 'Er spricht schon, während er noch denkt. Ist eine KI langsam, fragt er gleichzeitig die nächste.'],
      ['Groq', 'Ein kostenloser Schlüssel für das schnellste Gehirn: Einstellungen, KI und Schlüssel.'],
      ['Alles auf Deutsch', 'Oberfläche, Befehle, Gedächtnis und Routinen. Und er ist frecher geworden, Boss.'],
      ['Ohne Apple Intelligence', 'Reaper denkt nur noch mit der KI, die du auswählst.'],
    ],
  },
  {
    version: '1.0.7',
    items: [
      ['Reaper auf dem iPhone', 'Stimme, Kamera, Gedächtnis, Routinen, Wetter und Nachrichten.'],
      ['Timer und Wecker', 'Sie kommen als Mitteilung von Reaper. Im Stummmodus bleiben sie leise.'],
    ],
  },
];
const ANDROID_NOTES: Notes[] = [
  {
    version: '2.7.0',
    items: [
      ['Reaper für Android', 'Die erste Testversion: roter Totenkopf, Deutsch, Stimme, Kamera und die eigene KI ohne Internet.'],
      ['Macht Sachen auf deinem Handy', '„Schreib Max auf WhatsApp: komme später“, „Ruf Lisa an“, „Bring mich nach Köln“, „Trag morgen um 10 Zahnarzt ein“. Bei Nachrichten und Anrufen tippst du am Ende selbst.'],
      ['Weiß Sachen sofort', 'Wetter, Fußball, Kurse, Feiertage. Ganz ohne KI.'],
      ['Pilot', 'Reaper tippt und wischt für dich in anderen Apps, wenn du es erlaubst.'],
    ],
  },
];
/** What's new, for the phone you hold. */
export const phoneNotes = (): Notes[] => (onIos() ? IPHONE_NOTES : onAndroid() ? ANDROID_NOTES : NOTES);

export const NOTES: Notes[] = [
  {
    version: '1.0.7',
    items: [
      ['Routines', 'One phrase does several things. Say “When I say movie time, volume 40 and open Netflix”. Then just say “Movie time”.'],
      ['Teach Reaper a task', 'Say “Let me teach you to …” and do it once in any app. Reaper repeats it when you ask, without an AI. It asks before it sends, buys or deletes, and never learns passwords.'],
      ['Pilot with only a Google key', 'When Google’s first AI is overloaded, Pilot asks a second one.'],
      ['Clearer errors', 'Pilot says which error stopped it.'],
      ['Fixed', 'Reaper no longer reads its own rules out loud.'],
    ],
  },
  {
    version: '1.0.6',
    items: [
      ['Updates from inside the app', 'Reaper tells you when a new version is out and installs it when you say so. Look yourself in Settings, About and help.'],
      ['New Settings', 'Every topic has its own page. Your AI keys are under AI and keys.'],
      ['The voice you choose', 'Male or female now also applies when Reaper speaks with your phone’s own voices.'],
      ['Your language', 'Reaper answers in the language you speak, English or Hindi.'],
      ['Your own look', 'The neural orb is the default. Choose another in Settings, Look and theme, or say “humanoid mode” and “orb mode”.'],
      ['A quicker Pilot', 'It opens the app you name at once and no longer waits for a busy AI at every step. It also swipes through video feeds and does every part of a longer request.'],
      ['Fixed', 'The humanoid no longer stays black on phones short of memory, and the chat never claims it took a picture or sent a message.'],
    ],
  },
  {
    version: '1.0.4',
    items: [
      ['Pilot works inside apps', 'It taps, scrolls and writes, and asks before it posts, sends, buys or deletes.'],
      ['Answers without your PC', 'Weather, news and web search.'],
      ['Memory', 'Say “Remember that I park on level 3”. Later ask “Where did I park?”'],
      ['Timers, alarms and reminders', 'They also work when your clock app only takes alarms.'],
    ],
  },
  {
    version: '1.0.3',
    items: [['Instant commands', 'Alarms, timers, music, volume, flashlight, calls and opening apps, without an AI key.']],
  },
  {
    version: '1.0.2',
    items: [
      ['Pilot', 'Tap the crosshair and say what to do. Reaper taps and types for you.'],
      ['Safer keys', 'Your AI keys are encrypted on the phone.'],
    ],
  },
  {
    version: '1.0.1',
    items: [['Reaper on your phone', 'Talk, type or show it something with the camera. On its own, or linked to your PC.']],
  },
];

const SEEN = 'ultron.notes.seen';

/** The notes to show once after an update. A first install has nothing to compare, so it gets none. */
export function unseenNotes(version: string): Notes | null {
  const mine = version.split('-')[0];
  if (!mine || localStorage.getItem(SEEN) === mine) return null;
  const usedBefore = localStorage.getItem(SEEN) || localStorage.getItem('ultron.setup') || localStorage.getItem('ultron.settings');
  const notes = phoneNotes().find((n) => n.version === mine);
  if (usedBefore && notes) return notes;
  notesSeen(mine);
  return null;
}
export const notesSeen = (version: string) => localStorage.setItem(SEEN, version.split('-')[0]);
