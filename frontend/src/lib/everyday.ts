/** Orders the way people say them, and honest answers where Apple lets no app do it. Used by commandsIos.ts. */
import type { Command } from './commands';
import { wake } from './alarms';

type Rule = [string, (m: RegExpMatchArray, now: Date) => Command | null];
const WHO = String.raw`(?:(?:an |de[mnr] |meine[nmr]? |mein ))*([\p{L}\p{M}][\p{L}\p{M}'’.-]*(?: (?!eine?\b|ne\b|nen\b)\p{L}[\p{L}\p{M}'’.-]*)?)`;
const hint = (text: string): (() => Command) => () => ({ action: 'hint', text });
const MINUTE = 60;

export const EVERYDAY: Rule[] = [
  ['(?:stelle?|mache?|setze?)(?: mir)? (?:nen|einen|den) wecker (?:für|auf|um) (.{2,60})', (m, now) => wake(m[1], now)],
  ['(?:schicke?|sende?) (?:(?:meine|die|alle) )?nachrichten (?:ab jetzt |immer |bitte )*(ohne (?:zu fragen|nachfrage|nachzufragen|bestätigung)|(?:nur )?(?:mit|nach) (?:nachfrage|bestätigung))(?: ab)?', (m) => ({ action: 'sendnow', number: /ohne/i.test(m[1]) ? 1 : 0 })],
  ['(?:(?:stelle?|starte?|mache?) )?(?:(?:mir|einen|den|nen) )*timer (?:auf|für|von) (\\d{1,3})', (m) => (Number(m[1]) ? { action: 'timer', number: Number(m[1]) * MINUTE } : null)],
  ['(?:mache?|schalte?) (?:die |das )?(?:lampe|handylampe|handylicht)(?: (an|ein|aus))', (m) => ({ action: 'torch', number: /aus/i.test(m[1]) ? 0 : 1 })],
  ['(?:drehe?|stelle?|mache?) (?:die |den |das |mal )*(?:musik|ton|lied|lautstärke|handy)?(?: etwas| ein bisschen| mal)* ?(lauter|leiser|auf|runter|hoch)', (m) => (/^(?:auf)$/i.test(m[1]) || (/hoch|runter/i.test(m[1]) && !/musik|ton|lautstärke/i.test(m[0])) ? null : { action: /lauter|hoch/i.test(m[1]) ? 'louder' : 'quieter' })],
  ['(?:mache?|spiele?|leg) (?:mir |mal |bitte )*(?:was|etwas|ein lied|einen song|musik) von (.{2,60}?)(?: an| auf)?', (m) => ({ action: 'playthis', text: m[1].trim() })],
  ['(?:stelle?|mache?|schalte?) (?:das |mein )?(?:handy|iphone|telefon) (?:auf )?(?:stumm|lautlos|leise|still)(?:schalten)?|(?:handy|iphone|telefon) (?:stumm|lautlos)', () => ({ action: 'shortcut', kind: 'switch', text: 'Nicht stören an' })],
  ['(?:schalte?|mache?|stelle?) (?:den |die )?(?:ton|sound|musik) (?:aus|stumm|ganz aus)', (m) => (/musik/i.test(m[0]) ? null : { action: 'volume', number: 0 })],
  ['(?:mache?|schieße?|nimm|knipse?) (?:mir |mal |bitte )*(?:ein |eine |nen? )?(?:foto|bild|selfie|video|videoaufnahme)(?: auf)?', () => ({ action: 'open', text: 'Kamera' })],
  [`(?:schicke?|sende?) ${WHO} (?:eine? |ne |nen )?(?:sprachnachricht|sprachmemo|foto|bild|video|sticker|gif)`, (m) => (/^(?:mir|uns|dir)$/i.test(m[1]) ? null : { action: 'call', kind: 'chat', who: m[1], text: m[1] })],
  ['(?:installiere?|lade?)(?: mir)?(?: die app)? (.{2,40}?)(?: herunter| runter| aus dem app ?store)?(?: app)?', (m) => (/\b(?:handy|akku|ki)\b/i.test(m[1]) || (/^lade?\b/i.test(m[0]) && !/runter|store|app/i.test(m[0])) ? null : { action: 'store', text: m[1].trim() })],
  ['bestelle?(?: mir| uns)?(?: mal)? (?:eine? |einen |was zu )?(.{3,60})', (m) => ({ action: 'web', text: `${m[1].trim()} bestellen` })],
  ['(?:ich (?:will|möchte|muss) (?:mal )?(?:telefonieren|jemanden anrufen)|rufe? (?:mal )?(?:jemand(?:en)?|wen|einen freund|eine freundin) an)', () => ({ action: 'call', who: '', text: '' })],
  ['(?:schreibe?|schicke?|sende?)(?: mal)? (?:eine?|ne) (nachricht|whatsapp(?:[ -]nachricht)?|sms|imessage)(?: an (?:jemand(?:en)?|wen))?|(?:schreibe?|schicke?) (?:mal )?(?:jemand(?:em)?|wem)(?: was| etwas| eine nachricht)?', (m) => ({ action: 'dictate', who: '', text: '', kind: /sms|imessage/i.test(m[1] ?? '') ? 'sms' : 'whatsapp' })],
  ['(?:lies|lese?)(?: mir)?(?: bitte| mal)*(?: meine| die)?(?: neuen?| letzten?)*(?: whatsapp| sms)?(?:[ -]?nachrichten?)(?: von .{2,40})?(?: vor)?', hint('Fremde Nachrichten zeigt Apple keiner App. Siri liest sie dir aber vor: iPhone-Einstellungen, Mitteilungen, Mitteilungen ankündigen.')],
  ['(?:nimm|nehme?) (?:den |das )?(?:anruf|telefon|gespräch) an|gehe? (?:ans telefon|ran)|lege? auf|beende? (?:den |das )?(?:anruf|gespräch)', hint('An laufende Anrufe lässt Apple keine App. Mit Apples Sprachsteuerung geht es, die Anleitung steht bei „Reaper überall“. Automatisch annehmen findest du in den Bedienungshilfen unter „Tippen“.')],
  ['(?:mache?|schalte?|fahre?) (?:das |mein )?(?:handy|iphone) (?:aus|runter)|(?:starte?|boote?) (?:das |mein )?(?:handy|iphone) neu|(?:handy|iphone) (?:neu ?starten|ausschalten)', hint('Das lässt Apple keine App. Sag „Hey Siri, starte das iPhone neu“, oder halt die Seitentaste und eine Lautstärketaste.')],
  ['(?:mache?|nimm) (?:mir )?(?:mal )?(?:einen |nen )?(?:screenshot|bildschirmfoto)(?: auf)?|(?:nimm|nehme?) (?:den |meinen )?bildschirm auf|starte? (?:die |eine )?bildschirmaufnahme', hint('Den drückst du selbst: Seitentaste und Lauter gleichzeitig. Danach frag mich „Was ist auf meinem Bildschirm?“, und ich lese ihn.')],
  ['(?:lösche?|deinstalliere?|entferne?) (?:die )?(?:app .{2,40}|.{2,40}[ -]app)', hint('Apps darf nur deine Hand löschen: Halt das Symbol gedrückt, dann „App entfernen“.')],
  ['(?:wie (?:ist|lautet|heißt)|was ist|zeige?(?: mir)?) (?:mein |das |unser )?(?:wlan|wifi|w-lan)[ -]?passwort', hint('Das steht in den iPhone-Einstellungen unter WLAN: Tipp auf das i neben deinem Netz, dann auf Passwort.')],
];
