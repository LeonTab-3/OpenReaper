/** More orders the way people say them: radio, labelled timers, silent mode, lists. Used by commandsIos.ts, before the wider rules. */
import type { Command } from './commands';
import { seconds, SPAN } from './commandsDe';

type Rule = [string, (m: RegExpMatchArray, now: Date) => Command | null];
const hint = (text: string): (() => Command) => () => ({ action: 'hint', text });
const DAY_SECONDS = 86_400;
const HALF = 50;

const STATION = String.raw`(?:1|eins) ?live|(?:swr|wdr|ndr|bayern|hr|br|rbb|mdr) ?(?:\d|eins|zwei|drei|vier|kultur|klassik|aktuell|jump|sputnik)|n-?joy|radio ffn|ffn|ffh|(?:rock )?antenne(?: \p{L}+)?|(?:nrj|energy)(?: \p{L}+)?|big ?fm|sunshine live|deutschlandfunk(?: (?:kultur|nova))?|klassik radio|star fm|jam fm|fritz|you ?fm|das ?ding|planet radio|rpr ?1|hit ?radio \p{L}+(?: \d)?|absolut relax`;
const radio = (name = ''): Command | null => (/ga ?ga/i.test(name) ? null : { action: 'radio', text: name.trim() });
const label = (text: string): string => text.replace(/^(?:die|das|den|der|meine[nm]?|mein) /i, '').trim();
const LENGTH = /(?:sekunde|minute|stunde)n?\b/i;
const timer = (span: string, text: string): Command | null => {
  if (LENGTH.test(text)) return null; // "für zwei Stunden und zehn Minuten" is one length
  const s = seconds(span);
  return s >= 1 && s <= DAY_SECONDS ? { action: 'timer', number: s, text: label(text) } : null;
};
const SETTINGS = 'wlan|w-lan|bluetooth|mobilfunk|akku|batterie|ton|display|bildschirm|mitteilungs|datenschutz|sicherheits|speicher|tastatur|hotspot|vpn|standort|kamera|siri';
const START = '(?:spiele?|starte?|mache?|schalte?|höre?|stelle?)';

export const MORE: Rule[] = [
  ['spiele? (?:mir )?(?:einen |meine[nr]? |ein paar )?podcasts?(?: ab)?', () => ({ action: 'open', text: 'Podcasts' })],
  ['spiele? (?:mir )?mein(?:en)? lieblings(?:lied|song)(?: ab)?', hint('Dein Lieblingslied kenne ich noch nicht. Sag den Titel dazu, zum Beispiel: Spiel Thunderstruck.')],
  ['(?:lade?|installiere?) (?:mir )?(?:eine|ne|die|neue) (?:neue )?apps?(?: herunter| runter)?', hint('Welche denn? Sag zum Beispiel: Lade Spotify runter.')],
  ['(?:mache?|schalte?|stelle?) (?:den |die )?(?:fernseher|glotze|tv) (?:an|ein|aus)', hint('Den Fernseher schalte ich über einen Kurzbefehl: Leg in der App Kurzbefehle einen an, der so heißt, und sag dann: Starte Kurzbefehl Fernseher.')],
  ['(?:gibt es|ist|wie ist)(?: gerade| da)? (?:stau|der verkehr)(?: (?:auf|in|nach) .{2,40})?', () => ({ action: 'open', text: 'Karten' })],
  ['wann (?:fährt|kommt|geht) (?:der|die|das) nächste[rs]? (?:bus|bahn|zug|tram|straßenbahn|u-bahn|s-bahn)(?: nach (.{2,40}))?', (m) => (m[1] ? { action: 'route', text: m[1].trim(), kind: 'transit' } : { action: 'hint', text: 'Wohin willst du? Sag zum Beispiel: Mit der Bahn nach Köln.' })],
  ['(?:mache?|schalte?|stelle?) (?:das |den )?radio (?:aus|ab)|(?:stoppe?|beende?) (?:das )?radio|radio (?:aus|stopp?)', () => ({ action: 'radiooff' })],
  [`(?:${START} )?(?:das |etwas |ein bisschen )?radio(?: an| ein)?|ich (?:will|möchte) radio hören`, () => radio()],
  [`(?:${START} )?(?:mir )?(?:das |den )?(?:radio ?sender |sender )?(${STATION})(?: an| ein| ab)?`, (m) => radio(m[1])],
  [`${START} (?:mir )?(?:das |den )?(?:radio ?sender|sender|radio) (.{2,40}?)(?: an| ein| ab)?`, (m) => radio(m[1])],
  ['(?:welches lied|welcher song|was) (?:läuft|spielt)(?: hier| da| gerade| jetzt| im radio)*|wie heißt (?:das|dieses|der|dieser) (?:lied|song)', () => ({ action: 'playing' })],
  [`(?:(?:stelle?|starte?|mache?|setze?) )?(?:(?:mir|einen|den) )*timer (?:auf |für |von |mit )?${SPAN} (?:für|wegen) (.{2,60})`, (m) => timer(m[1], m[2])],
  [`(?:(?:stelle?|starte?|mache?|setze?) )?(?:(?:mir|einen|den) )*timer (?:für|wegen) (.{2,60}?),? (?:auf |von |mit )?${SPAN}`, (m) => timer(m[2], m[1])],
  ['(?:rufe?|klingele?|telefoniere?) (?:kurz |schnell )?(?:bei|mit) (?:der |dem |meine[rnm] )?([\\p{L}][\\p{L}\\p{M} -]{1,30}?)(?: (?:durch|an))?', (m) => ({ action: 'call', who: m[1], text: m[1] })],
  ['(?:(?:mache?|stelle?|schalte?) )?(?:auf )?(?:stumm|lautlos)', () => ({ action: 'volume', number: 0 })],
  ['(?:mache?|schalte?|stelle?) (?:den |die )?(?:ton|sound) (?:wieder )?(?:an|ein)|ton (?:an|ein)|(?:stummschaltung|stumm) aus', () => ({ action: 'volume', number: HALF })],
  ['(?:lösche?|leere?) (?:die |meine )?(?:ganze )?einkaufsliste|(?:mache?|räume?) (?:die |meine )?einkaufsliste leer|(?:streiche?|hake?) alles (?:von|auf) der einkaufsliste(?: ab)?', () => ({ action: 'todoclear', kind: 'shopping' })],
  [`(?:öffne|zeige?)(?: mir)? (?:die )?(?:${SETTINGS})[ -]?einstellungen`, () => ({ action: 'settings', text: 'other' })],
  ['zeige?(?: mir)? (?:ein |ein paar )?(?:bilder?|fotos?) (?:von|vom) (?!mir\\b|uns\\b|gestern|heute|letzte)(.{2,60})', (m) => ({ action: 'web', text: `${m[1].trim()} Bilder` })],
  ['(?:schreibe?|schicke?|sende?|verfasse?) (?:eine? )?(?:e-?mail|mail) an ([\\p{L}][\\p{L}\\p{M} -]{1,30})', (m) => ({ action: 'dictate', kind: 'mail', who: m[1], text: '' })],
  ['habe? ich (?:neue |ungelesene )+(?:whatsapps?|sms|nachrichten|whatsapp-nachrichten)(?: bekommen)?|hat (?:mir )?(?:jemand|wer) (?:mir )?geschrieben|wer hat mir geschrieben', hint('Fremde Nachrichten zeigt Apple keiner App. Siri liest sie dir aber vor: iPhone-Einstellungen, Mitteilungen, Mitteilungen ankündigen.')],
  ['(?:schließe?|beende?|mache?) (?:alle |die )*(?:offenen )?apps(?: zu| aus)?', hint('Andere Apps schließen darf nur dein Finger: Wisch von unten bis zur Mitte hoch und dann jede App nach oben weg.')],
  ['(?:scanne?|digitalisiere?) (?:das |ein |dieses |mein )?(?:dokument|blatt|papier|brief|rechnung)(?: ein)?', hint('Scannen kann die App Notizen: neue Notiz, Büroklammer, „Dokumente scannen“.')],
];
