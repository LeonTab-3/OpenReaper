/** What people say when they don't know the right words. Used by everydayMore.ts, before the wider rules. */
import { wake } from './alarms';
import type { Command } from './commands';
import { seconds, SPAN } from './commandsDe';

type Rule = [string, (m: RegExpMatchArray, now: Date) => Command | null];
const hint = (text: string): (() => Command) => () => ({ action: 'hint', text });
const [LOUDEST, QUIET] = [100, 10];
const NAME = "(\\p{Lu}[\\p{L}'’.-]*(?: (?!(?:ein|eine|einen|viele|ganz|mal)\\b)\\p{Lu}[\\p{L}'’.-]*)?)";
const FINGER = 'Tippen und wischen darf auf dem iPhone nur dein Finger. Sag mir lieber, was du haben willst, dann öffne ich es.';

const HOME = 'reaper.home'; // as commands.ts keeps it
function myAddress(m: RegExpMatchArray): Command {
  const address = localStorage.getItem(HOME);
  if (!address) return { action: 'hint', text: `Ich kenne deine Adresse noch nicht. Sag: „Mein Zuhause ist“ und dann die Adresse. Oder: Schick ${m[1]} meinen Standort.` };
  return { action: 'message', kind: 'whatsapp', who: m[1], text: `Meine Adresse: ${address}` };
}

const APPS = 'instagram|insta|tiktok|whatsapp|youtube|netflix|spotify|snapchat|facebook|twitter|telegram|discord|twitch|pinterest|reddit|google maps|amazon|ebay|paypal|disney ?plus|safari|threads';

const KIN = '((?:beste[rn]? )?(?:freund|freundin|kumpel)|mutter|mama|vater|papa|bruder|schwester|oma|opa|onkel|tante|cousin|cousine|chef|chefin|lehrer|lehrerin|trainer|nachbar|nachbarin|mann|frau|sohn|tochter|arzt|zahnarzt)';
const nickname = (who: string, text: string): Command | null => (/^(?:Das|Der|Die|Er|Sie|Es|Wer|Hier)\b/.test(text) ? null : { action: 'nickname', who, text });

export const SAID: Rule[] = [
  [`(?:merke? dir,? (?:dass )?)?${NAME} ist meine? ${KIN}`, (m) => nickname(m[2], m[1])],
  [`(?:merke? dir,? (?:dass )?)?meine? ${KIN} (?:ist|heißt) ${NAME}`, (m) => (/ist/i.test(m[0].split(m[1])[1]) && !/^\p{Lu}/u.test(m[2]) ? null : nickname(m[1], m[2]))],
  [`zeige? (?:mir )?(?:mal )?(${APPS})(?: an)?`, (m) => ({ action: 'open', text: m[1] })],
  // Only one app can be in front: the first one said.
  [`(?:öffne|starte?) (${APPS}|kamera|fotos|kalender|notizen|mail) und (?:dann )?(?:${APPS}|kamera|fotos|kalender|notizen|mail)`, (m) => ({ action: 'open', text: m[1] })],
  ['schreibe? (?:mir )?(?:mal )?in (?:die |meine )?notizen,? (.{2,200})', (m) => ({ action: 'todo', text: m[1] })],
  ['erinner[en]?(?:e)? mich(?: (?:mal|an was|an etwas|an))?|(?:mache?|stelle?) (?:mir )?eine erinnerung', hint('Woran soll ich dich erinnern, und wann? Sag zum Beispiel: Morgen um 5 an den Müll.')],
  ['navigier[en]?(?:e)?(?: mich)?|bringe? mich(?: hin)?|(?:starte? )?(?:die )?navigation(?: starten)?', hint('Wohin? Sag einfach den Ort.')],
  ['spiele? (?:mal )?(?:was|irgendwas|etwas)(?: ab)?', () => ({ action: 'play' })],
  ['weck(?:e)? mich(?: bitte)?(?: morgen(?: früh)?| früh| heute)?|(?:stelle?|mache?) (?:mir )?(?:einen |meinen |den )?wecker(?: für morgen(?: früh)?)?', hint('Um wie viel Uhr? Sag zum Beispiel: Weck mich morgen um 7.')],
  [`(?:schreibe?|schicke?|sende?) ${NAME} (?:mal )?(?:meine|unsere) (?:adresse|anschrift)`, myAddress],
  [`(?:schreibe?|schicke?|sende?) ${NAME} (?:mal )?(?:das wetter|den wetterbericht)(?: (?:von|für) (?:heute|morgen))?`, (m) => ({ action: 'hint', text: `Das Wetter kann ich nicht selbst einsetzen. Frag mich danach und sag dann: Schreib ${m[1]}, und was drinstehen soll.` })],
  ['(?:wann (?:geht|fährt|kommt) (?:der|die|ein|mein) (?:nächste[rn]? )?)?(?:nächste[rn]? )?(?:zug|bahn|ice|bus) nach (\\p{L}[\\p{L} .-]{2,40})', (m) => ({ action: 'route', kind: 'transit', text: m[1] })],
  ['(?:such(?:e)? |zeig(?:e)? )?(?:mir )?(?:einen |günstige |billige |einen günstigen )?(fl(?:ug|üge)) nach (\\p{L}[\\p{L} .-]{2,40})', (m) => ({ action: 'web', text: `${m[1].charAt(0).toUpperCase()}${m[1].slice(1)} nach ${m[2]}` })],
  ['(?:was|welche sachen) (?:muss|soll|wollte) ich (?:noch |heute )*(?:einkaufen|kaufen)', () => ({ action: 'todos', kind: 'shopping' })],
  ['(?:mache? (?:mir )?|erstell(?:e)? (?:mir )?|starte? )?(?:eine )?neue einkaufsliste', () => ({ action: 'todoclear', kind: 'shopping' })],
  ['(?:mache?|stelle?|ich (?:brauche|will|möchte)|ich habe) (?:mir )?(?:für )?(?:morgen|heute)(?: früh)? keinen wecker|(?:mache?|schalte?|stelle?) (?:den |meinen )wecker (?:für |von )?(?:morgen|heute)(?: früh)? (?:aus|ab)', () => ({ action: 'cancel', kind: 'alarm' })],
  ['(?:hast du|habe ich|ist) (?:mir |schon |noch )*(?:einen|ein|der|mein) wecker (?:gestellt|an|aktiv|gesetzt)', () => ({ action: 'pending', kind: 'alarm' })],
  ['(?:lies|lese?)(?: mir)? (?:meine |die )?letzten? nachricht(?:en)? vor', hint('Fremde Nachrichten zeigt Apple keiner App. Siri liest sie dir aber vor: Hey Siri, lies meine Nachrichten vor.')],
  ['wenn ich (zu ?hause bin|(?:nach|zu) ?hause komme|daheim bin|das haus verlasse|losgehe|losfahre|rausgehe),? erinner[en]? mich (?:daran,? )?(?:an |dass ich )?(?:die |das |den )?(.{2,120}?)(?: muss)?', (m) => ({ action: 'remindplace', text: m[2], kind: /verlasse|los|raus/i.test(m[1]) ? 'leave' : 'arrive' })],
  [`countdown (?:von |auf |für |über )?${SPAN}`, (m) => ({ action: 'timer', number: seconds(m[1]), text: '' })],
  [`(?:schicke?|sende?|schreibe?) ${NAME} (?:mal )?(?:ein |viele |ganz viele )?(herz|herzchen|herzen|kuss|küsse|kuss-?smiley|daumen(?: hoch)?|smiley)`, (m) => ({ action: 'message', kind: 'whatsapp', who: m[1], text: /herz/i.test(m[2]) ? '❤️' : /k[uü]ss/i.test(m[2]) ? '😘' : /daumen/i.test(m[2]) ? '👍' : '😊' })],
  [`sage? (hallo|tschüss|danke|gute nacht|guten morgen) (?:zu|an) ${NAME}`, (m) => ({ action: 'message', kind: 'whatsapp', who: m[2], text: m[1].charAt(0).toUpperCase() + m[1].slice(1) })],
  ['(?:schreibe?|schicke?|sende?) (?:eine nachricht )?an alle(?: meine (?:kontakte|freunde))? .{2,200}', hint('Allen auf einmal schreiben lässt Apple nicht zu. Sag mir einen Namen, dann schreibe ich, und danach sag: Und Papa auch.')],
  ['(?:wie|was ist der) (?:komme?|kürzeste|schnellste) (?:ich|weg) (?:(?:am )?(?:schnellsten|besten|einfachsten|günstigsten) )?(?:nach|zu[mr]?) (.{2,60})', (m) => ({ action: 'route', text: m[1] })],
  ['wo kann (?:ich|man|wir) (?:hier )?(?:gut |günstig |in der nähe )*(?:eine? |einen )?(.{2,30}?) (?:essen|trinken|kaufen|bekommen|tanken)(?: gehen)?', (m) => ({ action: 'route', text: m[1] })],
  ['gibt(?:s| es) hier (?:in der nähe |irgendwo )?(?:ein |eine |einen )(\\p{Lu}[\\p{L} -]{2,30})', (m) => ({ action: 'route', text: m[1] })],
  ['(?:zeige?|such|suche)(?: mir)?(?: mal)? (?:ein )?(?:bild|bilder|foto|fotos) (?:von|vom) (?:(?:ein|eine|einem|einer|dem|der) )?(?!mir|uns|gestern|heute|dir)(.{2,50})', (m) => ({ action: 'web', text: `${m[1]} Bilder` })],
  ['(?:mache?|spiele?)(?: mir)? (?:was|etwas|musik zum|was zum|musik) (?:ruhiges|entspanntes|runterkommen|zum einschlafen|einschlafen|schlafen|entspannen|zum entspannen)(?: an)?', () => ({ action: 'radio', text: 'chillout' })],
  ['mache? (lauter|leiser)(?: die musik| den ton)?', (m) => ({ action: /lauter/i.test(m[1]) ? 'louder' : 'quieter' })],
  ['(?:erkenne?|finde? (?:mal )?heraus,? (?:was|welches)|shazam)(?: das| dieses)? ?(?:lied|song|läuft|musik)?(?: da| hier)?|welche[rs]? (?:lied|song|musik) (?:ist das|läuft (?:da|hier))(?: gerade| hier)?', hint('Fremde Musik im Raum erkennt Apples Musikerkennung: Kontrollzentrum auf, dann das Shazam-Zeichen. Was auf dem Handy läuft, sage ich dir.')],
  ['(?:mache? )?(?:shuffle|zufallswiedergabe|zufall)(?: an| ein| aus)?', hint('Zufall schaltest du in der Musik-App selbst um, da darf ich nicht dran. „Nächstes Lied“ geht.')],
  ['wie ?viel prozent (?:akku|batterie)?(?: habe?| hat)?(?: ich| mein handy| der akku)?(?: noch)?', () => ({ action: 'battery' })],
  ['(?:mache?|drehe?|nimm) (?:mal )?(?:ein |einen )?(tiktok|insta story|instagram story|reel|snap)(?: auf)?', (m) => ({ action: 'open', text: /tiktok/i.test(m[1]) ? 'TikTok' : /snap/i.test(m[1]) ? 'Snapchat' : 'Instagram' })],
  ['ich (?:brauche?|will|möchte|hätte gerne?) (?:einen |nen |mal )*wecker (?:für|auf|um) (.{1,60})', (m, now) => wake(m[1], now)],
  [`(?:ich (?:will|möchte|muss|würde gerne?) )(?:mal |kurz )*mit ${NAME} (?:telefonieren|sprechen|reden)`, (m) => ({ action: 'call', who: m[1], text: m[1] })],
  [`(?:schicke?|sende?|mache?) (?:mal )?(?:eine |ne )?(?:sprachnachricht|sprachmemo|voice) (?:an|für) ${NAME}`, (m) => ({ action: 'call', kind: 'chat', who: m[1], text: m[1] })],
  ['(?:lautstärke |ton )?(?:ganz laut|(?:auf )?(?:maximal|maximum|volle pulle|voll)|volle lautstärke)(?: lautstärke)?', () => ({ action: 'volume', number: LOUDEST })],
  ['(?:lautstärke |ton )?(?:ganz leise|(?:auf )?(?:minimal|minimum))', () => ({ action: 'volume', number: QUIET })],
  ['(?:mache?|schließe?|beende?) (?:die app )?(?:snapchat|instagram|tiktok|youtube|whatsapp|spotify|safari|netflix|discord|telegram|facebook|die app|diese app)(?: zu| aus)?', hint('Andere Apps schließen darf nur dein Finger: Wisch von unten bis zur Mitte hoch und dann die App nach oben weg.')],
  ['(?:gehe?|geh) (?:mal )?(?:zurück|eine seite zurück)|(?:scrolle?|wische?) (?:mal )?(?:nach )?(?:runter|hoch|unten|oben|links|rechts|weiter)|(?:tippe?|klicke?) (?:mal )?(?:auf|da) .{1,40}', hint(FINGER)],
  ['(?:wie heißt|was ist das für) (?:die|eine) straße(?: hier)?|in welcher (?:straße|stadt) bin ich(?: hier| gerade)?', () => ({ action: 'whereami' })],
  ['(?:hast du|sind) (?:meine |die )?erinnerung(?:en)? (?:gespeichert|gestellt|drin)|woran (?:musst|sollst|wolltest) du mich (?:noch )?erinnern', () => ({ action: 'pending', kind: 'reminder' })],
];

/** "Was siehst du?": wants eyes, so the camera goes on by itself. */
const EYES = /^(?:was siehst du(?: (?:da|hier|gerade|vor dir))*|(?:schaue?|guck|sieh) (?:dir )?(?:mal )?(?:das (?:mal )?an|durch die kamera|hier(?: hin)?|(?:mal )?her)|was ist das hier|was (?:halte|habe?) ich (?:da |hier |gerade )*in der hand|erkennst du (?:das|was das ist)|was ist das für (?:ein|eine) (?:pflanze|blume|baum|tier|hund|vogel|auto|käfer|pilz|gebäude)|(?:öffne|starte?|mache?|schalte?) (?:mal )?(?:die )?kamera (?:an |auf )?und (?:sag|sage|erklär|erkläre|schau|guck)(?: mir)?,? .{3,60})$/i;
export const wantsEyes = (said: string): boolean => EYES.test(said.trim().replace(/^(?:(?:hey|ok|okay)\s+)?(?:reaper|jarvis)[\s,.!]+/i, '').replace(/\b(?:bitte|jetzt)\b\s?/gi, '').replace(/[\s.!?]+$/, ''));
