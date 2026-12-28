/** The house, the camera and what else people ask a phone for. Used by everydayMore.ts, before the wider rules. */
import type { Command } from './commands';
import { onSite, SITE } from './sites';
import { seconds, SPAN } from './commandsDe';

type Rule = [string, (m: RegExpMatchArray, now: Date) => Command | null];
const hint = (text: string): (() => Command) => () => ({ action: 'hint', text });
const LOUDEST = 100;
const THINGS = 'garagentor|garage|rollladen|rollläden|rollos?|jalousien?|heizung|steckdose|ventilator|kaffeemaschine|klimaanlage|haustür';
/** iOS lets no app into Apple's Home without a developer's paper. A shortcut may, and Reaper starts those. */
const byShortcut = (name: string): Command => ({ action: 'hint', text: `Das geht über einen Kurzbefehl: Leg in der App Kurzbefehle einen an, der „${name}“ heißt und dein Gerät schaltet. Dann sag: Starte Kurzbefehl ${name}.` });
const big = (word: string): string => word.charAt(0).toUpperCase() + word.slice(1);

export const MORE_HOME: Rule[] = [
  ['(?:mache?|schalte?|dreh)e? (?:das |die )?(?:licht|lampen?|lichter) (?:im|in der|in dem|auf der|auf dem) (.{2,30}?) (an|ein|aus)', (m) => byShortcut(`${big(m[1])} ${m[2] === 'ein' ? 'an' : m[2]}`)],
  [`(?:mache?|schalte?|fahre?|öffne|schließe?|stelle?|dreh)e? (?:das |die |den |alle )?(${THINGS})(?: (auf|zu|an|ein|aus|hoch|runter|ab))?`, (m) => byShortcut(`${big(m[1])}${m[2] ? ` ${m[2]}` : ''}`)],
  ['verbinde? (?:mich |dich |das handy )?mit (?:dem |einem |meinem )?(?:wlan|w-lan|wifi|internet|bluetooth)(?: .{2,30})?', () => ({ action: 'settings', text: 'other' })],
  ['(?:mache?|schieße?|nimm) (?:mal )?(?:ein |nen )?(?:foto|bild|video) (?:von mir|von uns|auf)', () => ({ action: 'open', text: 'Kamera' })],
  ['(?:scanne?|lies|lese) (?:mal )?(?:den |diesen |einen )?(?:qr[- ]?code|barcode|strichcode)(?: ein)?', () => ({ action: 'open', text: 'Kamera' })],
  ['(?:mache?|schalte?) (?:den |das )?(?:bildschirm|display|handy|iphone) (?:aus|ab)', hint('Das macht nur die Seitentaste. Einmal kurz drücken, und der Bildschirm ist aus. Ich höre weiter zu.')],
  ['wie ?lange? (?:hält|ist|reicht) mein (?:akku|handy) (?:noch )?(?:voll|durch|an)?', () => ({ action: 'battery' })],
  ['(?:habe? ich|sind) (?:neue |ungelesene )?(?:e-?mails?|mails?|post)(?: bekommen| da)?|(?:lies|zeig)e?(?: mir)? meine (?:e-?mails?|mails?)(?: vor)?', () => ({ action: 'open', text: 'Mail' })],
  ['(?:verschiebe?|verleg)e? (?:den |meinen )termin(?: auf .{2,30})?', hint('Welchen denn? Sag zum Beispiel: Verschieb den Zahnarzt auf Freitag um 15 Uhr.')],
  ['(?:mache?|starte?|öffne) (?:mal )?(spotify|youtube|netflix|whatsapp|instagram|tiktok|snapchat|deezer|disney plus|twitch)(?: an| auf)?', (m) => ({ action: 'open', text: big(m[1]) })],
  ['(?:mache?|spiele?) (?:die |meine )?musik (?:auf|bei|in|mit) spotify(?: an| ab)?', () => ({ action: 'open', text: 'Spotify' })],
  ['(?:mache?|spiele?|starte?) (?:mal |bitte )*(regen|meeres|natur|wald|wellen|gewitter|kamin)(geräusche?|rauschen|knistern)(?: an| ab)?|(?:mache?|spiele?) (weißes rauschen|white noise)(?: an| ab)?', (m) => ({ action: 'playthis', text: m[3] ?? `${big(m[1])}${m[2]}` })],
  ['(?:(?:mache?|schalte?) )?(?:die |das )?(?:ortung|ortungsdienste?|gps|standort)(?: |dienste )*(?:an|ein|aus|ab)', hint('Das machst du in den iPhone-Einstellungen unter Datenschutz und Sicherheit, Ortungsdienste.')],
  ['welche (?:ios|system)[ -]?version (?:habe? ich|ist drauf|läuft)(?: drauf)?', hint('Das steht in den iPhone-Einstellungen unter Allgemein, Info.')],
  ['(?:mache? )?(?:mal |kurz |bitte )*pause', () => ({ action: 'pause' })],
  ['(?:rede?|sprich|antworte?) (?:mal |bitte |etwas |viel )*(lauter|leiser)|(flüster)e?(?: mal)?', (m) => ({ action: /lauter/i.test(m[1] ?? '') ? 'louder' : 'quieter' })],
  ['(\\p{Lu}\\p{L}+(?:(?:, | und )\\p{Lu}\\p{L}+){1,5}) (?:ein)?kaufen', (m) => ({ action: 'todo', kind: 'shopping', text: m[1] })],
  ['mache? (?:mal |richtig |voll )*(laut|leise)', (m) => ({ action: /laut/i.test(m[1]) ? 'louder' : 'quieter' })],
  ['(?:mache? |schalte? )?(?:den )?blitz(?: an| ein)', () => ({ action: 'torch', number: 1 })],
  ['(?:öffne|zeige?(?: mir)?|geh auf|starte?) (?:die )?(?:web ?seite|home ?page|internetseite) von (.{2,40})', (m) => ({ action: 'web', text: m[1].trim() })],
  ['zeige?(?: mir)? (?:meine |die )?(?:fotos?|bilder?) von (?:gestern|heute|letzte[rnm]? .{2,20})', () => ({ action: 'open', text: 'Fotos' })],
  ['zeige?(?: mir)? (?:ein paar |mal )?(\\p{L}{3,30}?)(?:bilder|fotos)', (m) => (/^(?:meine|deine|alle|profil|urlaubs)$/i.test(m[1]) ? null : { action: 'web', text: `${big(m[1])}bilder` })],
  ['(?:starte?|mache?|beginne?) (?:dich )?(?:neu|einen neustart)|(?:beende?|schließe?) dich', hint('Das machst du mit dem Finger: App nach oben wegwischen und wieder öffnen. Deine Einstellungen bleiben.')],
  ['(?:starte?|beginne?) (?:ein |mein |das )?(?:workout|training)', hint('Trainings zeichnet die Apple Watch auf. Ich kann dir einen Timer stellen: Sag „Timer 20 Minuten für Training“.')],
  ['(?:reserviere?|buche?)(?: mir| uns)? (?:einen |ein |eine |nen )?(tisch|flug|hotel|zimmer|bahnticket|ticket|zug)(?: (.{2,50}))?', (m) => ({ action: 'web', text: `${big(m[1])}${m[2] ? ` ${m[2]}` : ''} buchen` })],
  ['kaufe?(?: mir| uns) (?!nichts|was|etwas)(.{2,60})', (m) => ({ action: 'web', text: `${m[1].replace(/^(?:ein|eine|einen|neue|die|das|den) /i, '')} kaufen` })],
  ['(?:benzin|sprit|diesel|tank)preise?(?: heute| hier)?|(?:was kostet|wie teuer ist) (?:gerade |heute )?(?:das |der )?(?:benzin|sprit|diesel|super)(?: gerade| heute)?|wo (?:kann ich )?(?:ist (?:tanken|benzin) |tanke ich |günstig |billig |am )+(?:billigsten|günstigsten|tanken)?', () => ({ action: 'web', text: 'Benzinpreise in der Nähe' })],
  ['(?:poste?|lade?) .{2,30} (?:auf|bei|in) (instagram|tiktok|facebook|snapchat|twitter|youtube)(?: hoch)?', (m) => ({ action: 'open', text: big(m[1]) })],
  ['(?:wie|wie lange|wie gut) habe ich (?:heute |letzte nacht )?geschlafen', hint('Deinen Schlaf zeigt dir die App Health. Sag „Öffne Health“.')],
  ['(?:dreh|rotiere?)e? (?:den |das )?(?:bildschirm|display|handy)', hint('Dreh einfach dein Handy, ich drehe mich mit. Klappt es nicht, ist im Kontrollzentrum die Ausrichtungssperre an.')],
  [`sag (?:mir )?in ${SPAN} (?:bescheid|was)`, (m) => ({ action: 'timer', number: seconds(m[1]), text: '' })],
  ['(?:zeige?(?: mir)?|öffne) (?:meine |die |alle )?kontakte', () => ({ action: 'open', text: 'Kontakte' })],
  ['(?:stelle?|mache?|starte?) (?:mir )?(?:einen |den )?(\\p{L}+[ -]?)?timer(?: für (?:die |das |den )?(\\p{L}+))?', hint('Wie lange? Sag zum Beispiel: Timer 8 Minuten für die Nudeln.')],
  ['(?:spule?|spring) (?:mal )?.{0,24}(?:vor|zurück)', hint('Spulen darf ich in fremden Apps nicht. „Nächstes Lied“ und „Lied zurück“ gehen.')],
  [`rufe? mich in ${SPAN} an`, (m) => ({ action: 'timer', number: seconds(m[1]), text: 'Anruf' })],
  ['(?:(?:mache?|stelle?|dreh)e? )?(?:die musik |den ton |das handy )?(?:lauter|leiser|laut|leise) auf (\\d{1,3})(?: prozent| %|%)?', (m) => ({ action: 'volume', number: Math.min(LOUDEST, Number(m[1])) })],
  [`(?:suche?|finde?|zeige?|schaue?|guck)(?: mal)?(?: mir)? (?:bei|auf|in) ${SITE} (?:nach )?(.{2,80})`, (m) => onSite(m[1], m[2])],
  [`(?:suche?|finde?|zeige?|schaue?|guck)(?: mal)?(?: mir)? (?:nach )?(.{2,80}?) (?:bei|auf) ${SITE}`, (m) => onSite(m[2], m[1])],
  ['(?:spiele?|zeige?|starte?|schaue?|guck)(?: mir)? (?:auf netflix (.{2,60})|(.{2,60}?) auf netflix)(?: an| ab)?', (m) => onSite('netflix', m[1] ?? m[2])],
];
