/** More orders the way people say them: radio, labelled timers, silent mode, lists. Used by commandsIos.ts, before the wider rules. */
import type { Command } from './commands';
import { seconds, SPAN } from './commandsDe';
import { MORE_HOME } from './everydayHome';
import { MORE_PLACES } from './everydayPlaces';
import { SAID } from './everydaySaid';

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
/** A reminder with a time belongs to the rules for dates. */
const TIMED = /\d|zu ?hause|\b(?:daheim|bei[mr]?|dort|unterwegs|kindheit|früher|damals|um|in|nach|vor|wenn|sobald|bevor|heute|morgen|abends?|früh|mittags?|nachts?|jeden?|jede[sn]?|täglich|immer|später|gleich|am|ab|bis|wann|(?:mon|diens|donners|frei|sams|sonn)tags?|mittwochs?|wochenende)\b|übermorgen/i;
/** "Max anzurufen" → "Max anrufen", "den Müll zu holen" → "den Müll holen". */
const infinitive = (text: string): string => text.trim().replace(/(?<=\p{L}{2})zu(?=\p{L}{3,}n$)/u, '').replace(/ zu (?=\p{Ll}+n$)/u, ' ');
const SETTINGS = 'wlan|w-lan|bluetooth|mobilfunk|akku|batterie|ton|display|bildschirm|mitteilungs|datenschutz|sicherheits|speicher|tastatur|hotspot|vpn|standort|kamera|siri';
const START = '(?:spiele?|starte?|mache?|schalte?|höre?|stelle?)';

/** Longer, or later: the phone knows how long the timer still runs. */
const shift = (kind: 'timer' | 'alarm', span: string, isLess = false): Command | null => {
  const s = seconds(span);
  return s >= 1 && s <= DAY_SECONDS ? { action: 'shift', kind, number: isLess ? -s : s } : null;
};

/** To another time instead of by some minutes. */
const moved = (m: RegExpMatchArray): Command | null => {
  const [hour, minute] = [Number(m[1]), Number(m[2] ?? m[3] ?? 0)];
  return hour < 24 && minute < 60 ? { action: 'shift', kind: 'alarm', hour, minute } : null;
};
/** How bright, in percent. */
function glow(percent: string | undefined, word: string | undefined): Command | null {
  const level = percent ? Number(percent) : /^(?:voll|ganz|höchst|maximal|heller|stärker)/i.test(word ?? '') ? 100 : /^halb/i.test(word ?? '') ? 50 : 10;
  if (level > 100) return null;
  return level ? { action: 'torch', number: 1, kind: String(level) } : { action: 'torch', number: 0 };
}
const LONGEST_LIGHT = 600;
/** The flashlight goes out by itself: App/InstantCommands.swift reads the seconds from the text. */
const lit = (span: string): Command | null => {
  const s = seconds(span);
  return s >= 1 && s <= LONGEST_LIGHT ? { action: 'torch', number: 1, text: String(s) } : null;
};
const MOODS: [RegExp, string][] = [[/lern|arbeit|konz/i, 'lofi'], [/sport|train|gym|jogg/i, 'workout'], [/entsp|chill/i, 'chillout'], [/./, 'party']];

export const MORE: Rule[] = [
  ...SAID,
  ...MORE_PLACES,
  ...MORE_HOME,
  [`(?:verlänger[en]?|stelle?|mache?) (?:den |meinen )?timer (?:um |noch )?${SPAN} (?:länger|mehr)|(?:verlängere?|verlänger) (?:den |meinen )?timer um ${SPAN}|(?:gib|mach) (?:mir )?(?:beim timer )?noch ${SPAN} (?:mehr|drauf|dazu)`, (m) => shift('timer', m[1] ?? m[2] ?? m[3])],
  [`(?:verkürzer?e?|verkürz) (?:den |meinen )?timer um ${SPAN}`, (m) => shift('timer', m[1], true)],
  [`(?:stelle?|mache?|verschiebe?) (?:den |meinen )?wecker (?:um )?${SPAN} (später|früher|nach hinten|nach vorne)`, (m) => shift('alarm', m[1], /früh|vorne/i.test(m[2]))],
  ['(?:verschiebe?|verlege?|ändere?|leg) (?:den |meinen )?wecker (?:von .{1,12} )?(?:auf|zu) (?:um )?(\\d{1,2})(?:[:.](\\d{2})| uhr(?: (\\d{1,2}))?)?(?: uhr)?', (m) => moved(m)],
  [`(?:mache? |schalte? )?(?:die |das )?(?:taschenlampe|licht) (?:an |ein )?(?:für |nur )*${SPAN}(?: lang)?(?: an| ein)?`, (m) => lit(m[1])],
  ['(?:mache?|spiele?|starte?)(?: mir)? (?:etwas |ein bisschen )?musik (?:zum|zur|beim|für|für die|für den|für das) (lernen|arbeiten?|konzentrieren|sport|training|gym|trainieren|joggen|entspannen|entspannung|chillen|party|feiern|kochen|tanzen)(?: an)?', (m) => radio(MOODS.find(([shape]) => shape.test(m[1]))?.[1])],
  ['(?:schreibe?|schicke?|sage?|sende?) (?:allen|jedem|alle) .{2,200}', hint('Allen auf einmal schreiben lässt Apple nicht zu. Sag mir einen Namen, dann schreibe ich, und danach sag: Und Papa auch.')],
  ['(?:lösche?|entferne?) (?:den |die |das )?(?:kontakt|nummer|telefonnummer)(?: von)? .{2,40}', hint('Kontakte lösche ich nicht, das ist mir zu gefährlich. In der App Kontakte: Name, Bearbeiten, ganz unten Löschen.')],
  ['snooze|schlummern?|noch (?:fünf|5) minuten(?: schlafen)?', () => ({ action: 'timer', number: 300 })],
  [`(?:noch ?mal|nochmal|weitere) ${SPAN}`, (m) => timer(m[1], '')],
  ['wie lange (?:dauert es |ist es )?noch|wie viel zeit (?:ist |habe ich )?noch(?: übrig)?', () => ({ action: 'pending', kind: 'timer' })],
  ['(?:(?:mache?|stelle?|schalte?) )?(?:die )?taschenlampe (?:auf |mit )?(?:(\\d{1,3}) ?(?:%|prozent)|(halbe[r]?|volle[r]?|ganze[r]?|niedrigste[r]?|höchste[r]?|minimale[r]?|maximale[r]?) (?:helligkeit|kraft|stufe)|(heller|dunkler|schwächer|stärker))(?: an)?', (m) => glow(m[1], m[2] ?? m[3])],
  ['(?:starte?|mache?|öffne) (?:einen )?gruppen(?:anruf|call)', hint('Eine Gruppe anrufen geht nur in WhatsApp selbst: Gruppe öffnen, oben auf den Hörer. Einzelne rufe ich an.')],
  ['(?:lösche?|entferne?) (?:das |die |mein(?:e)? )?(?:letzte[sn]? )?(?:fotos?|bild(?:er)?|videos?)', hint('Fotos lösche ich nicht, weg wäre weg. In der App Fotos: Bild öffnen, Papierkorb unten rechts.')],
  ['(?:sage? (?:mir )?(?:bescheid|es mir)|weck(?:e)? mich|melde? dich),? (?:wenn|sobald|falls) .{4,60}', hint('Auf ein Ereignis warten kann ich nicht, nur auf eine Uhrzeit. Die App Kurzbefehle kann es: Automation, dann zum Beispiel Akku, Ankunft oder Wetter wählen.')],
  ['erinner(?:e)? mich,? (?:wenn|sobald) ich (?:zuhause|zu hause|daheim|da|dort|angekommen) (?:bin|ankomme)', hint('Woran denn? Sag zum Beispiel: Erinner mich an den Müll, wenn ich zuhause bin.')],
  ['(?:wie (?:hoch|viel) ist |zeige?(?: mir)? )?mein(?:e)? bildschirmzeit|wie lange war ich (?:heute )?am handy', hint('Die Bildschirmzeit zeigt Apple keiner App. Du findest sie in den iPhone-Einstellungen unter Bildschirmzeit.')],
  ['pausiere? (?:den |meinen )?timer|timer pausieren', hint('Pausieren kann ein Timer auf dem iPhone nicht. Sag „Lösch den Timer“, oder „Verlänger den Timer um 5 Minuten“.')],
  ['(?:füge?|ergänze?|pack|tu) (.{2,60}?) (?:zu[rm]?|auf|in)(?: (?:meine[rn]?|unsere[rn]?|die|der))? (?:einkaufsliste|liste)(?: hinzu| dazu| ein)?', (m) => ({ action: 'todo', text: m[1].trim(), kind: 'shopping' })],
  ['(?:(?:setze?|pack|schreibe?|tu) )?(?!was\\b|wie\\b)(.{2,60}) auf (?:die|meine|unsere) (?:einkaufs)?liste', (m) => ({ action: 'todo', text: m[1].trim(), kind: 'shopping' })],
  ['wir (?:brauchen|haben (?:kein|keine|keinen)) (?:noch |wieder |neue[ns]? )*(?!(?:eine?n?|noch|wieder|neue[ns]?|zeit|hilfe|geld|urlaub|plan|ruhe|pause|mehr|dich|uns|euch|nicht|nur|lust|platz|glück|strom|internet|licht|idee\\p{L}*|ahnung|kinder|angst|bock|wahl)(?!\\p{L}))(\\p{L}[\\p{L} -]{1,30}?)(?: mehr)?', (m) => ({ action: 'todo', text: m[1].trim(), kind: 'shopping' })],
  ['(?:aufgabe |to-?do )?(.{2,80}?) (?:ist |sind )?(?:schon )?(?:erledigt|abgehakt|abhaken)', (m) => (/^(?:das|es|alles|ich|wir|was)\b/i.test(m[1]) ? null : { action: 'tododone', text: m[1].trim() })],
  ['(?:ich |wir )(?:habe?n? )(?:die |das |den )?(.{2,40}) (?:schon )?(?:gekauft|eingekauft|besorgt)', (m) => (/\b(?:mir|uns|dir|ein|einen|eine|neues?|neuen|gestern|heute|nichts?)\b/i.test(m[1]) ? null : { action: 'tododone', text: m[1].trim() })],
  ['mache? (?:mal )?(?:laut|lärm|krach),? damit ich (?:mein|das) (?:handy|iphone) finde', () => ({ action: 'volume', number: 100 })],
  ['(?:erinner[en]? mich|vergiss nicht)(?: bitte)?,? (?:bitte )?(?:daran,? )?(?:ans? |dass ich )?(.{3,120})', (m) => (TIMED.test(m[1]) ? null : { action: 'todo', text: infinitive(m[1]) })],
  ['(?:schreibe?|schicke?) (\\p{Lu}[\\p{L} -]{1,30}?) (?:eine? )?(?:e-?mail|mail)(?: wegen .{2,60}| über .{2,60})?', (m) => ({ action: 'dictate', kind: 'mail', who: m[1], text: '' })],
  ['diktiere? (?:eine |ne )?(?:whatsapp|nachricht|whatsapp-nachricht) (?:an|für) (\\p{L}[\\p{L} -]{1,30})', (m) => ({ action: 'dictate', kind: 'whatsapp', who: m[1], text: '' })],
  ['(?:hat|was hat|was schreibt|hat mir|was hat mir) (\\p{Lu}[\\p{L}-]{1,20}) (?:mir )?(?:schon |gerade )?(?:geschrieben|geantwortet)', hint('Fremde Nachrichten zeigt Apple keiner App. Siri liest sie dir aber vor: Hey Siri, lies meine Nachrichten vor.')],
  ['schreibe? (?:auf|bei|in|über) snapchat(?: an)? (\\p{Lu}[\\p{L} -]{1,30})', () => ({ action: 'open', text: 'Snapchat' })],
  ['(?:blockiere?|sperre?) (?!.*karte)(?:den |die )?(\\p{Lu}[\\p{L} -]{1,30})', hint('Das musst du selbst machen: In WhatsApp oder Telefon auf den Namen tippen, ganz unten steht Blockieren.')],
  ['(?:lösche?|nimm) (?:die |meine )?(?:letzte )?nachricht (?:an|bei) .{2,30}(?: zurück)?', hint('In WhatsApp: Nachricht gedrückt halten, Löschen, dann „Für alle löschen“. Ran lässt Apple mich da nicht.')],
  ['(?:ändere?|änder) die (?:telefon|handy)?nummer von .{2,30}', hint('Das geht in Kontakte: Namen antippen, dann Bearbeiten. Einen neuen lege ich an: Speicher 0171 1234567 als Max.')],
  ['(?:füge?|speichere?|speicher) (\\p{Lu}[\\p{L} -]{1,30}?)(?: als kontakt)? (?:hinzu|ein|ab)', hint('Gern. Sag mir die Nummer dazu, zum Beispiel: Speicher 0171 1234567 als Max.')],
  ['(?:neue aufgabe|aufgabe|neues to-?do)[:,]? (.{2,160})', (m) => ({ action: 'todo', text: m[1].trim() })],
  ['schreibe? (?:mir )?auf,? dass (?:ich|wir) (?:noch )?(.{2,80}) (?:brauchen?|kaufen müssen|kaufen muss)', (m) => ({ action: 'todo', text: m[1].trim(), kind: 'shopping' })],
  ['was (?:muss|soll|wollte) ich (?:heute |alles |noch )*(?:machen|erledigen|tun)|(?:zeige?|lies)(?: mir)? meine aufgaben(?: vor)?', () => ({ action: 'todos' })],
  ['(?:noch |etwas |ein bisschen |viel )+(lauter|leiser)', (m) => ({ action: /lauter/i.test(m[1]) ? 'louder' : 'quieter' })],
  ['(?:noch |etwas |ein bisschen |viel )+(heller|dunkler)', (m) => ({ action: /heller/i.test(m[1]) ? 'brighter' : 'darker' })],
  ['(?:dunkel ?modus|dark ?mode|flugmodus|nicht stören|stromsparmodus)(?: bis .{1,20})?', (m) => ({ action: 'shortcut', kind: 'switch', text: `${/flug/i.test(m[0]) ? 'Flugmodus' : /stör/i.test(m[0]) ? 'Nicht stören' : /strom/i.test(m[0]) ? 'Stromsparmodus' : 'Dunkelmodus'} an` })],
  ['(?:spiele? das(?: lied)?(?: nochmal| noch mal| von vorne)+|(?:wiederhole?|spiele?) (?:das |dieses )lied(?: noch ?mal| von vorne)?|(?:lied |nochmal )?von vorne|(?:das )?(?:lied|song) nochmal|nochmal (?:das |den |dieses )?(?:lied|song))', () => ({ action: 'restart' })],
  ['nimm (?:meine stimme|das|ein (?:memo|gespräch)|eine sprach(?:memo|notiz)) auf|(?:neue |starte eine )?(?:sprachmemo|sprachaufnahme)', () => ({ action: 'open', text: 'Sprachmemos' })],
  ['rufe? (?:den|die) letzten?(?: (?:anrufer|nummer|verpassten anruf))?(?: zurück)?(?: an)?|rufe? (?:bitte )?zurück|wer hat (?:mich )?(?:zuletzt )?angerufen', hint('Deine Anrufliste zeigt Apple keiner App. Sag mir den Namen, dann rufe ich an.')],
  ['wie (?:ist|hoch ist) mein(?:e)? (?:puls|herzfrequenz|herzschlag)|miss (?:meinen )?puls', hint('Den Puls misst nur eine Uhr. Mit Apple Watch steht er in der App Health.')],
  ['spiele? (?:mir )?(?:einen |meine[nr]? |ein paar )?podcasts?(?: ab)?', () => ({ action: 'open', text: 'Podcasts' })],
  ['spiele? (?:mir )?mein(?:en)? lieblings(?:lied|song)(?: ab)?', hint('Dein Lieblingslied kenne ich noch nicht. Sag den Titel dazu, zum Beispiel: Spiel Thunderstruck.')],
  ['(?:lade?|installiere?) (?:mir )?(?:eine|ne|die|neue) (?:neue )?apps?(?: herunter| runter)?', hint('Welche denn? Sag zum Beispiel: Lade Spotify runter.')],
  ['(?:mache?|schalte?|stelle?) (?:den |die )?(?:fernseher|glotze|tv) (?:an|ein|aus)', hint('Den Fernseher schalte ich über einen Kurzbefehl: Leg in der App Kurzbefehle einen an, der so heißt, und sag dann: Starte Kurzbefehl Fernseher.')],
  ['(?:gibt es|ist|wie ist)(?: gerade| da)? (?:stau|der verkehr)(?: (?:auf|in|nach) .{2,40})?', () => ({ action: 'open', text: 'Karten' })],
  ['wann (?:fährt|kommt|geht) (?:der|die|das) nächste[rs]? (?:bus|bahn|zug|tram|straßenbahn|u-bahn|s-bahn)(?: nach (.{2,40}))?', (m) => (m[1] ? { action: 'route', text: m[1].trim(), kind: 'transit' } : { action: 'hint', text: 'Wohin willst du? Sag zum Beispiel: Mit der Bahn nach Köln.' })],
  ['(?:mache?|schalte?|stelle?) (?:das |den )?radio (?:aus|ab)|(?:stoppe?|beende?) (?:das )?radio|radio (?:aus|stopp?)', () => ({ action: 'radiooff' })],
  [`(?:${START} )?(?:das |etwas |ein bisschen )?radio(?: an| ein)?|ich (?:will|möchte) radio hören`, () => radio()],
  [`(?:${START} )?(?:mir )?(?:das |den )?(?:radio ?sender |sender )?(${STATION})(?: an| ein| ab)?`, (m) => radio(m[1])],
  ['(?:mache? )?(?:das )?radio (lauter|leiser)', (m) => ({ action: /lauter/i.test(m[1]) ? 'louder' : 'quieter' })],
  [`${START} (?:mir )?(radio \\p{Lu}\\p{L}+)(?: an| ein| ab)?`, (m) => radio(m[1])],
  [`${START} (?:mir )?(?:das |den )?(?:radio ?sender|sender|radio) (.{2,40}?)(?: an| ein| ab)?`, (m) => radio(m[1])],
  ['(?:welches lied|welcher song|was) (?:läuft|spielt)(?: hier| da| gerade| jetzt| im radio)*|wie heißt (?:das|dieses|der|dieser) (?:lied|song)|(?:wer|was) (?:singt|rappt|spielt) (?:das|da|hier|gerade)(?: gerade| da)?', () => ({ action: 'playing' })],
  [`(?:(?:stelle?|starte?|mache?|setze?) )?(?:(?:mir|einen|den) )*timer (?:auf |für |von |mit )?${SPAN} (?:für|wegen) (.{2,60})`, (m) => timer(m[1], m[2])],
  [`(?:(?:stelle?|starte?|mache?|setze?) )?(?:(?:mir|einen|den) )*timer (?:für|wegen) (?!(?:eine?n?|ne) (?:halbe|(?:drei)?viertel|minute|stunde|sekunde))(?:die |das |den |eine |einen |ein |meine |meinen )?(.{2,60}?),? (?:auf |von |mit )?${SPAN}`, (m) => timer(m[2], m[1])],
  ['(?:rufe?|klingele?|telefoniere?) (?:kurz |schnell )?(?:bei|mit) (?:der |dem |meine[rnm] )?([\\p{L}][\\p{L}\\p{M} -]{1,30}?)(?: (?:durch|an))?', (m) => ({ action: 'call', who: m[1], text: m[1] })],
  ['(?:(?:mache?|stelle?|schalte?) )?(?:auf )?(?:stumm|lautlos)', () => ({ action: 'volume', number: 0 })],
  ['(?:mache?|schalte?|stelle?) (?:den |die )?(?:ton|sound) (?:wieder )?(?:an|ein)|ton (?:an|ein)|(?:stummschaltung|stumm) aus', () => ({ action: 'volume', number: HALF })],
  ['(?:lösche?|leere?) (?:die |meine )?(?:ganze )?einkaufsliste|(?:mache?|räume?) (?:die |meine )?einkaufsliste leer|(?:streiche?|hake?) alles (?:von|auf) der einkaufsliste(?: ab)?', () => ({ action: 'todoclear', kind: 'shopping' })],
  ['(?:öffne|zeige?)(?: mir)? (?:die )?einstellungen (?:von|für) (?!reaper|dir).{2,40}', () => ({ action: 'settings', text: 'main' })],
  [`(?:öffne|zeige?)(?: mir)? (?:die )?(?:${SETTINGS})[ -]?einstellungen`, () => ({ action: 'settings', text: 'other' })],
  ['zeige?(?: mir)? (?:ein |ein paar )?(?:bilder?|fotos?) (?:von|vom) (?!mir\\b|uns\\b|gestern|heute|letzte)(.{2,60})', (m) => ({ action: 'web', text: `${m[1].trim()} Bilder` })],
  ['(?:schreibe?|schicke?|sende?|verfasse?) (?:eine? )?(?:e-?mail|mail) an (?!.* (?:dass|ob|weil|mit|er|sie|ich|wir)\\b)([\\p{L}][\\p{L}\\p{M} -]{1,30})', (m) => ({ action: 'dictate', kind: 'mail', who: m[1], text: '' })],
  ['habe? ich (?:neue |ungelesene )+(?:whatsapps?|sms|nachrichten|whatsapp-nachrichten)(?: bekommen)?|hat (?:mir )?(?:jemand|wer) (?:mir )?geschrieben|wer hat mir geschrieben', hint('Fremde Nachrichten zeigt Apple keiner App. Siri liest sie dir aber vor: iPhone-Einstellungen, Mitteilungen, Mitteilungen ankündigen.')],
  ['(?:schließe?|beende?|mache?) (?:alle |die )*(?:offenen )?apps(?: zu| aus)?', hint('Andere Apps schließen darf nur dein Finger: Wisch von unten bis zur Mitte hoch und dann jede App nach oben weg.')],
  ['(?:scanne?|digitalisiere?) (?:das |ein |dieses |mein )?(?:dokument|blatt|papier|brief|rechnung)(?: ein)?', hint('Scannen kann die App Notizen: neue Notiz, Büroklammer, „Dokumente scannen“.')],
];
