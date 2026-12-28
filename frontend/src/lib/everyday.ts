/** Orders the way people say them, and honest answers where Apple lets no app do it. Used by commandsIos.ts. */
import type { Command } from './commands';
import { wake } from './alarms';
import { seconds, SPAN } from './commandsDe';

type Rule = [string, (m: RegExpMatchArray, now: Date) => Command | null];
const WHO = String.raw`(?:(?:an |de[mnr] |meine[nmr]? |mein ))*([\p{L}\p{M}][\p{L}\p{M}'’.-]*(?: (?!(?:eine?|ne|nen|das|die|den|meine?|meinen)\b)\p{L}[\p{L}\p{M}'’.-]*)?)`;
const hint = (text: string): (() => Command) => () => ({ action: 'hint', text });
const MINUTE = 60;

export const EVERYDAY: Rule[] = [
  [`erinner[en]? mich in (${SPAN})`, (m) => ({ action: 'remindin', number: seconds(m[1]), text: 'Du wolltest, dass ich mich melde' })],
  [`erinner[en]? mich,? (?:daran,? )?(?:wenn ich (zu ?hause bin|(?:nach|zu) ?hause komme|daheim bin|das haus verlasse|losgehe|losfahre|rausgehe)|(zu ?hause|daheim)),? (?:an |dass ich )?(?:die |das |den )?(.{2,120}?)(?: muss)?`, (m) => ({ action: 'remindplace', text: m[3], kind: /verlasse|gehe|losfahre/i.test(m[1] ?? '') ? 'leave' : 'arrive' })],
  ['erinner[en]? mich (?:an |daran,? dass ich )(?:die |das |den )?(.{2,120}?),? wenn ich (zu ?hause bin|(?:nach|zu) ?hause komme|daheim bin|das haus verlasse|losgehe|losfahre|rausgehe)', (m) => ({ action: 'remindplace', text: m[1], kind: /verlasse|gehe|losfahre/i.test(m[2]) ? 'leave' : 'arrive' })],
  ['(?:streiche?|lösche?|nimm|entferne?|hake?) (.{2,60}?) (?:(?:von|aus) (?:der|meiner) (?:einkaufsliste|to-?do-?liste|liste)(?: ab| runter| weg)?|ab)|(.{2,40}) (?:ist|sind|habe ich) (?:schon )?(?:gekauft|eingekauft)', (m) => (/\b(?:foto|datei|wecker|timer|termin|anruf)\b/i.test(m[1] ?? m[2]) ? null : { action: 'tododone', text: (m[1] ?? m[2]).replace(/^(?:die|das|den) /i, '') })],
  ['(?:kaufe? (?:noch )?|wir brauchen (?:noch )?|ich muss (?:noch )?)((?:\\d+ |eine? |etwas )?\\p{L}{2,}(?:(?:, | und )\\p{L}{2,}){0,5})( kaufen| einkaufen)?', (m) => ((!m[2] && /^ich/i.test(m[0])) || /\b(?:mir|uns|zeit|geld|hilfe|pause|ruhe|urlaub|dich|ein|auto|haus)\b/i.test(m[1]) || !/^(?:\d+ |eine? |etwas )?\p{Lu}/u.test(m[1]) ? null : { action: 'todo', kind: 'shopping', text: m[1] })],
  ['(?:überspringe?|skippe?)(?: das| den)?(?: lied| song)?', () => ({ action: 'next' })],
  ['(?:zeige?|öffne)(?: mir)? (?:meine |die )?(?:fotos|galerie|bilder|kamerarolle)', () => ({ action: 'open', text: 'Fotos' })],
  ['(?:starte? (?:die |eine )?)?stoppuhr(?: starten| an)?', () => ({ action: 'open', text: 'Uhr' })],
  ['(?:zeige?|suche?|such|finde?)(?: mir)? (?:eine? |die |alle )?(.{3,40}) (?:in (?:der|meiner) nähe|hier in der gegend|um mich herum)', (m) => ({ action: 'route', text: m[1] })],
  ['wie (?:lange|weit) (?:brauche ich|ist es|fahre ich|dauert es|laufe ich)(?: noch| jetzt)? (?:bis )?(?:nach|zu[mr]?) (.{2,60})', (m) => ({ action: 'route', text: m[1] })],
  ['(?:mache?|stelle?|drehe?) (?:die |den |das )?(?:helligkeit|bildschirm|display) (?:ganz|komplett|voll) (runter|dunkel|hoch|hell|auf)', (m) => ({ action: 'brightness', number: /runter|dunkel/i.test(m[1]) ? 5 : 100 })],
  ['(?:stelle?|mache?|setze?)(?: mir)? (?:nen|einen|den) wecker (?:für|auf|um) (.{2,60})', (m, now) => wake(m[1], now)],
  ['(?:schicke?|sende?) (?:(?:meine|die|alle) )?nachrichten (?:ab jetzt |immer |bitte )*(ohne (?:zu fragen|nachfrage|nachzufragen|bestätigung)|(?:nur )?(?:mit|nach) (?:nachfrage|bestätigung))(?: ab)?', (m) => ({ action: 'sendnow', number: /ohne/i.test(m[1]) ? 1 : 0 })],
  ['(?:(?:stelle?|starte?|mache?) )?(?:(?:mir|einen|den|nen) )*timer (?:auf|für|von) (\\d{1,3})', (m) => (Number(m[1]) ? { action: 'timer', number: Number(m[1]) * MINUTE } : null)],
  ['(?:mache?|schalte?) (?:die |das )?(?:lampe|handylampe|handylicht)(?: (an|ein|aus))', (m) => ({ action: 'torch', number: /aus/i.test(m[1]) ? 0 : 1 })],
  ['(?:drehe?|stelle?|mache?) (?:die |den |das |mal )*(?:musik|ton|lied|lautstärke|handy)?(?: etwas| ein bisschen| mal)* ?(lauter|leiser|auf|runter|hoch)', (m) => (/^(?:auf)$/i.test(m[1]) || (/hoch|runter/i.test(m[1]) && !/musik|ton|lautstärke/i.test(m[0])) ? null : { action: /lauter|hoch/i.test(m[1]) ? 'louder' : 'quieter' })],
  ['(?:mache?|spiele?|leg) (?:mir |mal |bitte )*(?:was|etwas|ein lied|einen song|musik) von (?!dir|mir|uns|allein)(.{2,60}?)(?: an| auf)?', (m) => (/ (?:auf|bei|mit|in) spotify$/i.test(m[1]) ? null : { action: 'playthis', text: m[1].trim() })],
  ['(?:stelle?|mache?|schalte?) (?:das |mein )?(?:handy|iphone|telefon) (?:auf )?(?:stumm|lautlos|leise|still)(?:schalten)?|(?:handy|iphone|telefon) (?:stumm|lautlos)', () => ({ action: 'shortcut', kind: 'switch', text: 'Nicht stören an' })],
  ['(?:schalte?|mache?|stelle?) (?:den |die )?(?:ton|sound|musik) (?:aus|stumm|ganz aus)', (m) => (/musik/i.test(m[0]) ? null : { action: 'volume', number: 0 })],
  ['(?:mache?|schieße?|nimm|knipse?) (?:mir |mal |bitte )*(?:ein |eine |nen? )?(?:foto|bild|selfie|video|videoaufnahme)(?: auf)?', () => ({ action: 'open', text: 'Kamera' })],
  [`(?:schicke?|sende?) ${WHO} (?:eine? |ne |nen |das (?:letzte )?|die (?:letzten )?|mein letztes |meine letzten |ein paar )?(?:sprachnachricht|sprachmemo|fotos?|bild(?:er)?|video|sticker|gif)`, (m) => (/^(?:mir|uns|dir)$/i.test(m[1]) ? null : { action: 'call', kind: 'chat', who: m[1], text: m[1] })],
  ['(?:installiere?|lade?)(?: mir)?(?: die app)? (.{2,40}?)(?: herunter| runter| aus dem app ?store)?(?: app)?', (m) => (/\b(?:handy|akku|ki|das|den|dein|mein|meine|bild|video|datei|foto)\b/i.test(m[1]) || (/^lade?\b/i.test(m[0]) && !/runter|store|app/i.test(m[0])) ? null : { action: 'store', text: m[1].trim() })],
  ['bestelle?(?: mir| uns)?(?: mal)? (?:eine? |einen |was zu )?(.{3,60})', (m) => (/ ab$|grüße|^(?:den|die|das|mein) /i.test(m[1]) ? null : { action: 'web', text: `${m[1].trim()} bestellen` })],
  ['(?:ich (?:will|möchte|muss) (?:mal )?(?:telefonieren|jemanden anrufen)|(?:rufe? an|anrufen)|rufe? (?:mal )?(?:jemand(?:en)?|wen|einen freund|eine freundin) an)', () => ({ action: 'call', who: '', text: '' })],
  ['schreiben|(?:schreibe?|schicke?|sende?)(?: mal)? (?:eine?|ne) (nachricht|whatsapp(?:[ -]nachricht)?|sms|imessage)(?: an (?:jemand(?:en)?|wen))?|(?:schreibe?|schicke?) (?:mal )?(?:jemand(?:em)?|wem)(?: was| etwas| eine nachricht)?', (m) => ({ action: 'dictate', who: '', text: '', kind: /sms|imessage/i.test(m[1] ?? '') ? 'sms' : 'whatsapp' })],
  ['(?:lies|lese?)(?: mir)?(?: bitte| mal)*(?:(?: die| meine)?(?: neuen?| letzten?)* (?:whatsapps?|sms)(?:[ -]?nachricht(?:en)?)?| meine(?: neuen?| letzten?)* nachricht(?:en)?| die(?: neuen?| letzten?)* nachricht(?:en)? von (?!heute|gestern|der |tagess).{2,40}?)(?: vor)?', hint('Fremde Nachrichten zeigt Apple keiner App. Siri liest sie dir aber vor: iPhone-Einstellungen, Mitteilungen, Mitteilungen ankündigen.')],
  ['(?:nimm|nehme?) (?:den |das )?(?:anruf|telefon|gespräch) an|gehe? (?:ans telefon|ran)|lege? auf|beende? (?:den |das )?(?:anruf|gespräch)', hint('An laufende Anrufe lässt Apple keine App. Mit Apples Sprachsteuerung geht es, die Anleitung steht bei „Reaper überall“. Automatisch annehmen findest du in den Bedienungshilfen unter „Tippen“.')],
  ['(?:mache?|schalte?|fahre?) (?:das |mein )?(?:handy|iphone) (?:aus|runter)|(?:starte?|boote?) (?:das |mein )?(?:handy|iphone) neu|(?:handy|iphone) (?:neu ?starten|ausschalten)', hint('Das lässt Apple keine App. Sag „Hey Siri, starte das iPhone neu“, oder halt die Seitentaste und eine Lautstärketaste.')],
  ['(?:mache?|nimm) (?:mir )?(?:mal )?(?:ein(?:en)? |nen )?(?:screenshot|bildschirmfoto)(?: auf)?|(?:nimm|nehme?) (?:den |meinen )?bildschirm auf|starte? (?:die |eine )?bildschirmaufnahme', hint('Den drückst du selbst: Seitentaste und Lauter gleichzeitig. Danach frag mich „Was ist auf meinem Bildschirm?“, und ich lese ihn.')],
  ['(?:lösche?|deinstalliere?|entferne?) (?:die )?(?:app .{2,40}|.{2,40}[ -]app)', hint('Apps darf nur deine Hand löschen: Halt das Symbol gedrückt, dann „App entfernen“.')],
  ['(?:wie (?:ist|lautet|heißt)|was ist|zeige?(?: mir)?) (?:mein |das |unser )?(?:wlan|wifi|w-lan)[ -]?passwort', hint('Das steht in den iPhone-Einstellungen unter WLAN: Tipp auf das i neben deinem Netz, dann auf Passwort.')],
];
