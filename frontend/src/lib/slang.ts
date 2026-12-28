/** The same sentence the way it is written: "mach ma nen Timer auf 10 min" is "mach mal einen Timer auf 10 Minuten". */
const CALLED = /^\W*(?:(?:hey|hi|ok|okay|ey|yo)[\s,]+)*(?:reaper)[\s,.!]+/i;
/** What goes to somebody else keeps your words. */
const FOR_OTHERS = /^(?:(?:kannst|könntest|würdest) du )?(?:bitte |mal )*(?:schreibe?|schicke?|sende?|sage?|antworte?|frage?|texte?|diktiere?|merke? dir|notiere?)\b(?! mir\b)/i;
/** "dass ich später komm": people drop the e, and the turned-around sentence needs it. */
const DROPPED = /(\bdass ich .{0,120}?)(komm|hab|geh|brauch|mach|fahr|wart|bleib|ess|schlaf|denk|glaub|bring|hol|kauf|ruf)(?=[.!?]*$)/i;
const PALS = '(?:digga|diggah|digger|brudi|bro|alda|diggi)';
/** Also ordinary words ("Wer ist der Mann"), so only after a comma, at the start or in small talk. */
const MAYBE_PALS = '(?:bruder|alter|mann|junge|kollege|dicker)';
const ANY_PAL = `(?:${PALS}|${MAYBE_PALS})`;

const WORDS: [RegExp, string][] = [
  [/(?<!\p{L})(brauch)(?= ich(?!\p{L}))/giu, '$1e'],
  [/(?<![\p{L}\d])'?nen(?!\p{L})/giu, 'einen'],
  [/(?<![\p{L}\d])'?ner(?!\p{L})/giu, 'einer'],
  [/(?<![\p{L}\d])'?nem(?!\p{L})/giu, 'einem'],
  [/(?<=\p{L} )'?ne(?= \p{L})/giu, 'eine'],
  [/(?<!\p{L})ma(?= \p{L})/giu, 'mal'],
  [/(?<!\p{L})(?:dran|drann?) (?=dass|an )/giu, 'daran '],
  [/(\d) ?min(?:s|\.)?(?!\p{L})/giu, '$1 Minuten'],
  [/(\d) ?(?:sek|sec)(?:\.)?(?!\p{L})/giu, '$1 Sekunden'],
  [/(\d) ?(?:std|h)(?:\.)?(?![\p{L}/])/giu, '$1 Stunden'],
  [/(?<!\p{L})(?:is|iss)(?= )/giu, 'ist'],
  [/(?<!\p{L})hab(?= ich(?!\p{L}))/giu, 'habe'],
  [/(?<!\p{L})(?:nich|net|ned)(?!\p{L})/giu, 'nicht'],
];
/** What one buys: "Ich brauche noch Milch" is for the list, "Ich brauche noch Hilfe" is not. */
const GOODS = '(?:milch|brot|eier|butter|käse|wasser|klopapier|toilettenpapier|nudeln|reis|mehl|zucker|kaffee|obst|äpfel|bananen|tomaten|kartoffeln|zahnpasta|shampoo|duschgel|waschmittel|spülmittel|cola|bier|chips|fleisch|hähnchen|joghurt|sahne|öl|salz|windeln|batterien)';
const SHAPES: [RegExp, string][] = [
  [/^ich (?:muss|sollte) (?:noch |mal |dringend )*tanken([.!]*)$/i, 'Gibt es hier eine Tankstelle$1'],
  [/^(?:ich suche|ich brauche|zeig mir|welche|such) (?:eine?n? |nen? )?(restaurant|apotheke|tankstelle|supermarkt|hotel|bäcker|parkplatz|geldautomat|café|döner|pizzeria|krankenhaus|friseur|bahnhof)(?:en|s|n)? ?(?:gibt es )?(?:hier|in der nähe)?(?: in der nähe)?([.!?]*)$/i, 'Gibt es hier einen $1$2'],
  [/^ich habe? (?:mein|das) auto (.{4,60}?) (?:geparkt|abgestellt|hingestellt)([.!]*)$/i, 'Merk dir, mein Auto steht $1$2'],
  [/^(?:mach |gib |pack )?(?:mir )?noch (\S+ (?:minuten?|sekunden?|stunden?)) (?:dazu|drauf|mehr|länger|extra)([.!?]*)$/i, 'Verlänger den Timer um $1$2'],
  [/^(?:mach )?(?:es |das |den ton )?(?:ganz|sehr|richtig) leise([.!?]*)$/i, 'Lautstärke auf 10 Prozent$1'],
  [/^(?:mach |schalt )?(?:den )?ton wieder an([.!?]*)$/i, 'Lautstärke auf 50 Prozent$1'],
  [/^(?:mach |schalt )?(?:den )?fokus(?:modus)? (an|aus)([.!?]*)$/i, 'Mach nicht stören $1$2'],
  [/^(?:mach|spiel) (?:mir )?meine (?:lieblings|eigene )(?:musik|songs?|lieder)(?: an| ab)?([.!?]*)$/i, 'Spiel Musik$1'],
  [/^wie (?:wird|läuft|geht es) (?:der )?(bitcoin|ethereum)([.!?]*)$/i, 'Wie steht der $1$2'],
  // Numbers as the speech recognition writes them.
  [/^((?:weck|stell|mach)\p{L}* .*?|wecker )(um |auf )(?:1\/2|½) (\d{1,2})(?!\d)/iu, '$1$2halb $3'],
  [/^((?:weck\p{L}*|stell|mach|wecker)(?: (?:mich|mir|den|einen|wecker|morgen|früh))* (?:um|auf)) ([01]?\d|2[0-3])([0-5]\d)(?: uhr)?([.!?]*)$/iu, '$1 $2:$3$4'],
  [/^(.*timer (?:auf |für |von )?)(\d{1,2}):([0-5]\d)(?: minuten?)?([.!?]*)$/i, '$1$2 Minuten und $3 Sekunden$4'],
  [/^(.*timer (?:auf |für |von )?)1 ?(?:1\/2|½) (stunden?|minuten?)([.!?]*)$/i, '$1anderthalb $2$3'],
  [/^(.*timer (?:auf |für |von )?)(zwei|drei|vier|fünf|sechs|sieben|acht|neun|zehn|zwölf|fünfzehn|zwanzig|dreißig)([.!?]*)$/i, '$1$2 Minuten$3'],
  [/^(?:mach |stell |setz )?(?:die |den )?(helligkeit|lautstärke) (?:auf )?(?:die )?(?:hälfte|halb|halbe)([.!?]*)$/i, '$1 auf 50 Prozent$2'],
  [/^((?:was|wie ?viel) (?:ist|sind|macht) \d+(?:[.,]\d+)? ?(?:%|prozent) (?:von|auf) \d[\d.,]*) ?(?:€|euro)([.!?]*)$/i, '$1$2'],
  [/^((?:was|wie ?viel) (?:ist|sind|macht|kosten?) .*?\d) ?€(.*)$/i, '$1 Euro$2'],
  [/^((?:lösch|stopp|mach)e? (?:den |meinen )(timer|wecker)(?: aus| weg)?,? und (?:stell|mach|starte?)e? (?:mir )?(?:einen )?)neuen (auf|für|um|von) /i, '$1$2 $3 '],
  [/^((?:lösch|stopp|stell|mach)e? (?:den |die |das |meinen )?(?:wecker|timer|erinnerung|alarm)) wieder( aus| weg| ab)?([.!?]*)$/i, '$1$2$3'],
  [/^(?:mach )?lauter(?: bitte)?,? (?:ich|man) (?:kann |hör|versteh).{3,40}$|^ich (?:hör|versteh)e? (?:dich|nichts|nix|kaum was)(?: kaum| schlecht| nicht)?,? (?:mach|red|sprich)e? (?:mal |bitte )?lauter([.!?]*)$/i, 'lauter'],
  [/^(ruf|weck)st du (?:mir |bitte |mal |kurz )*(.{2,60} (?:an|um .{1,20}))\?*$/i, '$1 $2'],
  [/^(stell|schreib|schick|öffne|erinner|navigier)e?st du (?:bitte |mal |kurz )*(?!gern|oft|auch|gerade|viel|schon|immer)(.{4,200}?)\?*$/i, '$1 $2'],
  [/^(mach|schalte?)st du (?:bitte |mal |kurz )*(.{3,50} (?:an|aus|auf|lauter|leiser|heller|dunkler)|lauter|leiser)\?*$/i, '$1 $2'],
  // Nobody makes a pause between the greeting and the order.
  [/^(?:gute nacht|guten morgen|guten abend|moin|(?:ich )?(?:bin|gehe?) (?:jetzt |dann |mal |wieder )*(?:schlafen|pennen|ins bett|da|zurück|müde|zu ?hause|wach)),? (?:und )?(?=(?:weck|stell|mach|spiel|erinner|ruf|schreib|schalte?|öffne)\p{L}* \p{L})/iu, ''],
  [/^ruf(e?) mich (.{4,30}) zurück([.!?]*)$/i, 'Ruf$1 mich $2 an$3'],
  [/^(?:mache? youtube auf|öffne youtube|geh(?:e)? auf youtube) und (?:suche? |zeige? mir )(?:da |dort )?(?:nach )?(.{2,80})$/i, 'Such auf YouTube nach $1'],
  [/^(?:mache? spotify (?:auf|an)|öffne spotify) und spiele? (?!musik|was|etwas)(.{2,80}?)([.!?]*)$/i, 'Spiel $1 auf Spotify$2'],
  [/^(?:welche|was für) musik läuft (?:gerade|jetzt)([.!?]*)$/i, 'Was läuft gerade für Musik$1'],
  [/^lies (?:mir )?(?:mal )?(?:meine |die |alle )?termine (?:von |für )?(heute|(?:über)?morgen|am \p{L}+tag) vor([.!?]*)$/iu, 'Was habe ich $1 vor$2'],
  [/^(?:welche|was für) termine (?:habe? ich|hab ich|stehen) (heute|(?:über)?morgen|am \p{L}+tag)(?: an)?([.!?]*)$/iu, 'Was habe ich $1 vor$2'],
  [/^wecker aus([.!?]*)$/i, 'Stell den Wecker aus$1'],
  [/^(?:mach|spiel) (?:den song|das lied|den titel) (?:nochmal|noch ?mal|noch einmal)([.!?]*)$/i, 'Spiel das letzte Lied$1'],
  [/^[Ww]er hat (gestern|heute) gewonnen,? (\p{Lu}[\p{L} ]{2,20}?) (?:oder|gegen) \p{Lu}[\p{L} ]{2,20}([.!?]*)$/u, 'Wie hat $2 $1 gespielt$3'],
  [new RegExp(`^(ey|na|moin|hi|hey|yo|hallo|danke|was geht|alles klar|okay|ok|ja|nein|ne|gut|stark|krass|geil|nice),? ${ANY_PAL}([.!?]*)$`, 'i'), '$1$2'],
  [new RegExp(`\\s*,\\s*${MAYBE_PALS}([.!?]*)$`, 'iu'), '$1'],
  [new RegExp(`[\\s,]+${PALS}([.!?]*)$`, 'iu'), '$1'],
  [new RegExp(`^(?:${PALS},?|${MAYBE_PALS},|${MAYBE_PALS}(?= (?:wie|was|wo|wann|wer|mach|ruf|stell|spiel|zeig|schreib|öffne|weck)\\p{L}*(?!\\p{L}))) (?=\\p{L}+ )`, 'iu'), ''],
  [/^(ruf\p{L}*|spiel\p{L}*|mach\p{L}*|stell\p{L}*|such\p{L}*|zeig\p{L}*|öffne|starte?|erinner\p{L}*) (?:(?:mal|kurz|schnell|eben|jetzt|doch|bitte|gleich) )+(?!wieder)/iu, '$1 '],
  [/^(ruf\p{L}* .{2,40}?) (?:(?:mal|kurz|schnell|eben|jetzt|doch|bitte) )+(an)([.!?]*)$/iu, '$1 $2$3'],
  [/^((?:\p{L}+ )*wecker (?:auf |um |für )?)(\d{1,2}) ([0-5]\d)([.!?]*)$/iu, '$1$2:$3$4'],
  [/^(.*\bwecker) für (?=\d|eins|zwei|drei|vier|fünf|sechs|sieben|acht|neun|zehn|elf|zwölf|halb|viertel)/i, '$1 um '],
  [/^(youtube|whatsapp|insta|instagram|tiktok|spotify|snapchat|snap|maps|netflix|telegram|discord|safari) (?:auf|öffnen|aufmachen|starten)([.!?]*)$/i, 'öffne $1$2'],
  [/^(?:geh(?:e)?|gehen) (?:mal )?in die (?:iphone-?)?einstellungen([.!?]*)$/i, 'öffne einstellungen$1'],
  [/^(?:handy|iphone) (lauter|leiser)([.!?]*)$/i, 'mach $1$2'],
  [/^(.{3,40}?) (?:auf)?wecken( bitte)?([.!?]*)$/i, 'weck mich $1$3'],
  [/^ich (?:will|möchte|muss) (.{3,40}?) geweckt werden([.!?]*)$/i, 'weck mich $1$2'],
  [/^lass mich bis (.{1,30}?) (?:pennen|schlafen)([.!?]*)$/i, 'weck mich um $1$2'],
  [/^ich (?:mach|mache|leg|lege|will|nehme) (?:mich |jetzt |mal |kurz )*(?:ein(?:en)? )?(?:nickerchen|powernap|mittagsschlaf|schläfchen),? (?:für |von )?(.{4,30}?)([.!?]*)$/i, 'weck mich in $1$2'],
  [/^(?:setze?|mache?|starte?|stelle?) (?:mir )?(?:einen )?countdown (?:auf|von|für|mit) /i, 'timer auf '],
  [/^was geht (?:ab )?in der welt/i, 'was gibt es neues'],
  [/^in ((?:\d+|\p{L}+) (?:sekunden?|minuten?|stunden?)) (?:an )?(?!ist\b|bin\b|sind\b|wird\b|kommt?\b|hab|geh|muss|soll|will|kann)(\S.{2,80} \p{L}+en|\p{L}{3,30})([.!?]*)$/iu, 'erinnere mich in $1 an $2$3'],
  [/^(?:was|hä)([.!?]*)$/i, 'wie bitte$1'],
  [/^(?:ich (?:hör|höre|verstehe?|versteh) dich (?:nicht|kaum|schlecht)|du bist (?:viel )?zu leise)([.!?]*)$/i, 'mach lauter$1'],
  [/^timer (\d{1,3})([.!?]*)$/i, 'timer auf $1 Minuten$2'],
  [/^(?:mach )?(?:ein |n )?(?:bisschen|bissl|bisl|etwas) (lauter|leiser|heller|dunkler)([.!?]*)$/i, 'mach $1$2'],
  [/^mach auf (\d{1,3}) ?(?:%|prozent)([.!?]*)$/i, 'lautstärke auf $1$2'],
  [/^(?:skip|nächste[rs]?(?: (?:song|lied|track|titel))?)([.!?]*)$/i, 'nächstes lied$1'],
  [/^(?:spiele? weiter|weiter (?:abspielen|spielen))([.!?]*)$/i, 'weiterspielen$1'],
  [/^spiele? (?:mir |uns )+(?!was\b|etwas\b|ein)/i, 'spiel '],
  [/^(?:kannst|könntest|würdest) du (?:mir |uns |mal |bitte |kurz )*(.{2,120}?) (erzähl|erklär|sag|sing|zähl|öffne|buchstabier)e?n([.!?]*)$/i, '$2 mir $1$3'],
  [/^(?:zeige?|sage?)(?: mir)?,? was du (?:alles |so )*kannst([.!?]*)$/i, 'was kannst du$1'],
  [/^sage? mir,? wie spät es (in \p{L}[\p{L} ]+?) ist([.!?]*)$/iu, 'wie spät ist es $1$2'],
  [/^sage? mir,? was (heute|morgen|übermorgen|am \p{L}+) (?:an ?steht|los ist)([.!?]*)$/iu, 'was steht $1 an$2'],
  [/^sage? (?:mir )?bescheid,? wenn es (\d{1,2}(?:[:.]\d{2})?|halb \p{L}+|\p{L}+)(?: uhr)? ist([.!?]*)$/iu, 'erinnere mich um $1 Uhr an die Uhrzeit$2'],
  [/^weißt du,? wer ich bin([.!?]*)$/i, 'wer bin ich$1'],
  [/^ich habe? (?:bock|lust) auf musik([.!?]*)$/i, 'mach musik an$1'],
  [/^wann klingelt (?:mein|der) (?:nächste[rn]?|erste[rn]?) wecker([.!?]*)$/i, 'welche Wecker sind gestellt$1'],
  [/^(?:mache?|stelle?|starte?) (?:mir )?(?:zwei|2) timer(?: an)?,? (?:auf |mit |von |für )?(\d+) und (\d+) (minuten|sekunden|stunden)(?: an)?([.!?]*)$/i, 'timer auf $1 $3 und auf $2 $3$4'],
  [/^rufe? (.{2,40}?) (?:auf|über|per|mit) whatsapp (?:mit|per) (?:video|kamera) an([.!?]*)$/i, 'ruf $1 per whatsapp video an$2'],
  [/^zeige?(?: mir)? (?:meine |die )?(?:letzten|neuesten|neusten|aktuellen) (?:fotos|bilder)([.!?]*)$/i, 'zeig meine fotos$1'],
  [/^(?:scan(?:ne?)?|lies|lese) (?:mal )?(?:den |einen |diesen )?(?:qr|barcode|strichcode)[ -]?(?:code)?(?: ein)?([.!?]*)$/i, 'öffne die Kamera$1'],
  [/^(?:dreh(?:e)?|stelle?|mache?|geh) (?:den ton |die musik |das handy )?(?:auf )?(?:die )?(?:volle|maximale) (?:lautstärke|pulle)([.!?]*)$/i, 'volle lautstärke$1'],
  [/^[Ss]treiche? (die|das|den) (?!Wand|Wände|Zaun|Zimmer|Decke|Haus|Tür|Termin|Wecker|Timer)(\p{Lu}\p{L}+)([.!?]*)$/u, 'streich $1 $2 von der Einkaufsliste$3'],
  [/^ich brauche? ((?:morgen|übermorgen|heute|um|am|montag|dienstag|mittwoch|donnerstag|freitag|samstag|sonntag).{1,30}?) (?:einen |den )?wecker([.!?]*)$/i, 'weck mich $1$2'],
  [/^(?:stelle?|mache?|setze?) (?:mir )?(?:bitte )?(?:für |von )(\p{L}+ bis \p{L}+) (?:einen |den )?wecker (?:um|auf) (.{1,20}?)([.!?]*)$/iu, 'weck mich $1 um $2$3'],
  [/^((?:mach |stell )?(?:mir )?(?:einen )?timer (?:auf |für |von )?(?:\d{1,2}|eine) stunden?) (?:und )?(\d{1,2})([.!?]*)$/i, '$1 $2 Minuten$3'],
  [/^wie ?viel zeit (?:ist|bleibt|hat) (?:noch )?(?:auf |bei )?(?:dem|der|mein|beim) timer(?: noch)?(?: übrig)?([.!?]*)$/i, 'wie lange läuft der timer noch$1'],
  [/^(wie lange dauert es) bis (?=nach |zu[mr]? )/i, '$1 '],
  [/^öffne (youtube) und suche? (?:nach )?(.{2,60}?)([.!?]*)$/i, 'such auf youtube nach $2$3'],
  [/^öffne (amazon|ebay|kleinanzeigen|zalando|otto|tiktok|netflix|twitch|reddit|pinterest) und suche? (?:nach )?(.{2,60}?)([.!?]*)$/i, 'such auf $1 nach $2$3'],
  [/^öffne (temu) und suche? (?:nach )?(.{2,60}?)([.!?]*)$/i, 'kauf mir $2 bei $1$3'],
  [/^öffne (?:die )?(?:web)?seite (?:von|vom) (.{2,40}?)([.!?]*)$/i, 'such im internet nach $1$2'],
  [/^mache? es (?:mal )?(dunkler|heller)(?: hier)?([.!?]*)$/i, 'mach den bildschirm $1$2'],
  [/^(?:mache?|starte?|öffne) (?:mir )?(?:einen |den |meinen )?hotspot(?: an| auf)?([.!?]*)$/i, 'hotspot an$1'],
  [/^(?:was habe ich (?:mir )?(?:alles )?(?:notiert|aufgeschrieben)|zeige?(?: mir)? was ich notiert habe)([.!?]*)$/i, 'zeig meine notizen$1'],
  [/^diktiere? (?:mir )?eine notiz([.!?]*)$/i, 'neue notiz$1'],
  [/^habe? (?=(?:die |das |den )?\p{L}+ (?:schon )?(?:gekauft|eingekauft|besorgt)[.!?]*$)/iu, 'ich habe '],
  [/^(?:wo (?:ist|sind|liegt)|finde?|suche?) meine? (?:handy|iphone|ipad|airpods|apple watch|airtag|kopfhörer|uhr|schlüssel mit airtag)([.!?]*)$/i, 'öffne Wo ist$1'],
  [/^hast du (?:den |die |einen |mir (?:den |einen )?)?(wecker|timer|erinnerung)(?: schon)? (?:gestellt|gemacht|eingestellt)([.!?]*)$/i, 'habe ich einen $1 gestellt$2'],
  [/^(?:suche?|finde?|zeige?)(?: mir)? (?:den |die )?(?:kontakt|nummer)(?: von)? (\p{L}[\p{L} -]{1,30}?)([.!?]*)$/iu, 'was ist die Nummer von $1$2'],
  [/^[Ss]treiche? (?:die |das |den )?(\p{Lu}\p{L}+)(?: (?:von|aus) der (?:Einkaufsl|einkaufsl|L|l)iste)([.!?]*)$/u, 'nimm $1 von der Liste$2'],
  [/^erledigt:? (?:ist )?(\p{Lu}\p{L}+)([.!?]*)$/iu, '$1 ist erledigt$2'],
  [new RegExp(String.raw`^ich brauche? noch (?=(?:${GOODS})(?: und \p{L}+)?[.!?]*$)`, 'iu'), 'wir brauchen '],
  [new RegExp(String.raw`^streiche? (?:die |das |den )?(${GOODS})([.!?]*)$`, 'i'), 'nimm $1 von der Liste$2'],
  [/^(erinner\p{L}* mich) nächste woche (?=an|dass|ans)/iu, '$1 in 7 Tagen '],
  [/^((?:[Ss]telle?|[Ss]tarte?|[Mm]ache?) (?:mir )?(?:einen |den )?)?(\p{Lu}\p{L}{2,15}?)[ -]?[Tt]imer (?:auf |von |für |mit )?(\d{1,3} (?:Minuten?|Stunden?|Sekunden?|minuten?|stunden?|sekunden?))([.!?]*)$/u, 'timer auf $3 für $2$4'],
  [/^zeige? (?:mir )?(?:meinen |den )?akku(?:stand)?([.!?]*)$/i, 'wie viel akku habe ich noch$1'],
  [/^(?:schließe?|mache?) (?:das fenster|alles|alle)(?: zu| weg)?([.!?]*)$|^alles zu([.!?]*)$/i, 'fenster zu'],
  [/^in wie ?vielen tagen (?:ist|haben wir) /i, 'wie viele tage sind es noch bis '],
  [/^(rufe? .{2,40}?) an und (?:dann |danach )*(?:(?:die|den|meinen?|meine) )?(\p{L}+)(?: an)?([.!?]*)$/iu, '$1 und $2 an$3'],
  [/^(erinner\p{L}* .{2,}?) ans (?=\p{L})/iu, '$1 an '],
  [/^(?:ich hätte (?:gern|gerne)|ich brauche?|ich will|ich möchte) (?:einen )?timer (?:von|auf|für|über) /i, 'timer auf '],
  [/^((?:mach |stell )?(?:mir )?(?:einen )?timer (?:auf |für |von )?\d{1,2} minuten?) (?:und )?(\d{1,2})([.!?]*)$/i, '$1 $2 Sekunden$3'],
  [/^timer (?:stoppen|stopp|beenden|löschen|abbrechen|ausschalten|aus)([.!?]*)$/i, 'lösch den timer$1'],
  [/^stoppuhr (?:starten|start|an|los)([.!?]*)$/i, 'starte die stoppuhr$1'],
  [/^wie spät (?:hammas|ham wirs|haben wir es|isses|is es)([.!?]*)$/i, 'wie spät ist es$1'],
  [/^(?:mein )?bmi (?:bei|mit|von) (\d{3} ?cm|\d,\d+ ?m|\d{3}) (?:und|bei|,) (\d{2,3}) ?(?:kilo|kg)([.!?]*)$/i, 'bmi mit $2 kg und $1$3'],
  [/^(?:binär|binärzahl) (?:von|für) (\d+)([.!?]*)$/i, '$1 in binär$2'],
  [/^(?:römische zahl|römisch) (?:von |für )?(\d+)([.!?]*)$/i, '$1 in römisch$2'],
  [/^wie viel(?:e)? ist ein (zoll|meile|fuß|pfund) in (.{1,20})$/i, '1 $1 in $2'],
  [/^wie ?viele? stunden (?:sind es |ist es )?(?:noch )?bis mitternacht([.!?]*)$/i, 'wie lange noch bis 0 Uhr$1'],
  [/^wie lange (?:ist es )?noch bis mitternacht([.!?]*)$/i, 'wie lange noch bis 0 Uhr$1'],
  [/^wie ?viel uhr([.!?]*)$/i, 'wie viel uhr ist es$1'],
  [/^wie spät([.!?]*)$/i, 'wie spät ist es$1'],
  [/^welche kalenderwoche([.!?]*)$/i, 'kalenderwoche$1'],
  [/^schreib mir ein(?: neues)? passwort/i, 'mach mir ein passwort'],
];

const tidied = (text: string, rules: [RegExp, string][]): string => rules.reduce((now, [shape, plain]) => now.replace(shape, plain), text);

const VERBS = '(?:mach|stell|spiel|ruf|schreib|schick|öffne|schalt|erinner|weck|such|setz|zeig|starte?|stopp|lösch|sag|kannst|könntest|wie|was|wann|wer|wo)\\p{L}*(?!\\p{L})';
/** What comes out before the sentence does: "Ähm, warte, nein, …". Only when an order or a question follows. */
const START_UP = new RegExp(`^(?:(?:ja|also|so|ey|yo|warte|moment|nein|nee|ne|gut|okay|${ANY_PAL})[\\s,]+)+(?=${VERBS})`, 'iu');
/** "Ey digga, mach Musik an, alter": with one at the start, the last word is no "old". */
const BOTH_ENDS = new RegExp(`^((?:ey |yo |hey )?${ANY_PAL}[\\s,].+?)[\\s,]+${ANY_PAL}[.!?]*$`, 'iu');
/** "Okay, stell …": agrees to nothing, only begins. */
const AGREED = /^(?:okay|ok)[\s,]+(?=\p{L}+[\s,]+\p{L}|timer |wecker )(?!danke|reaper|jarvis)/iu;
/** A please at the very end. In a message to somebody it is for them and stays. */
const PLEASE = /^(\S+\s.*?\S\s\S+?|\S{5,}\s+\S{3,}),?\s+bitte[.!?]*$/i;
/** "WhatsApp an Max ich bin da" */
const NOTE_TO = /^(whats ?app|nachricht|sms|telegram)(?:[ -]?nachricht)? an (\p{Lu}[\p{L}'’-]+)[,:]? (?!schreiben|schicken|senden)(.{2,})$/iu;
const noteTo = (_: string, by: string, who: string, text: string): string => `Schreib ${who} ${/^nachricht$/i.test(by) ? '' : `${/^sms$/i.test(by) ? 'per SMS' : `auf ${by}`} `}${text}`;
/** Quotation marks around the whole message belong to the sentence, not to the message. */
const QUOTED = /^((?:schreibe?|schicke?|sende?|sage?) .{2,40}?):? ["„“»](.+)["“”«][.\s]*$/iu;
const SAY_E = /^sage /i;
const SET_JUST = /^setze? (?:mal|bitte|bitte mal) /i;
/** "Ruf Max an jetzt": the order was whole already. */
const AT_ONCE = /^(\S+ .+ (?:an|aus|auf|ab|zu)),? (?:jetzt|sofort|schnell|gleich)[.!]*$/i;
const HUMMED = /(?:^|(?<=\s))(?:ähm+|äh+|öhm?|hm+)[,.]?\s+/giu;
const POLITE = /^((?:kannst|könntest|würdest) du (?:mir |uns )?)(?:(?:bitte|vielleicht|eventuell|mal|kurz|schnell|eben|ganz) )+/i;
const ROUNDABOUT = /^(?:also )?ich wollte (?:dich |nur |mal |kurz )*fragen,? ob du (.{4,120}) (?:kannst|könntest)([.!?]*)$/i;

/** "Merk dir, dass Max am 5. Mai Geburtstag hat": kept, not only rung on the day. */
const THEIR_DAY = /^(?:merke? dir|denk dran),? dass ((?:mein(?:e)? )?\p{L}+) (?:am )?(\d{1,2}\. ?(?:\d{1,2}\.|\p{L}+)(?: \d{4})?) geburtstag hat([.!?]*)$/iu;
/** "Schreib Mama auf WhatsApp und frag, ob …" is one message. */
const WRITE_AND_ASK = /^(?:schreibe?|schicke?) (.{2,30}?) (?:auf|per|bei|über) (whatsapp|sms|telegram|signal) (?:und|dann) frage?,? (ob .+)$/i;

export function standard(said: string): string {
  const name = said.match(CALLED)?.[0] ?? '';
  const text = said.slice(name.length).trim().replace(HUMMED, '').replace(AGREED, '').replace(NOTE_TO, noteTo).replace(QUOTED, '$1 $2').replace(SAY_E, 'Sag ').replace(SET_JUST, 'Setz ').replace(ROUNDABOUT, 'kannst du $1$2').replace(BOTH_ENDS, '$1').replace(START_UP, '').replace(POLITE, '$1').replace(WRITE_AND_ASK, 'frag $1 auf $2 $3').replace(THEIR_DAY, '$1 hat am $2 Geburtstag$3');
  if (!text) return said;
  if (FOR_OTHERS.test(text)) return name + text.replace(DROPPED, '$1$2e');
  return name + tidied(tidied(text.replace(PLEASE, '$1').replace(AT_ONCE, '$1'), WORDS), SHAPES);
}
