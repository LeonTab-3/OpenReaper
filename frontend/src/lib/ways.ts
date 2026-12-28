/** The way there on foot, by bike or by train, and to somebody's home. Your steps, and whose birthday comes next. */
import type { Command } from './commands';

type Rule = [string, (m: RegExpMatchArray, now: Date) => Command | null];
const BY: [RegExp, string][] = [[/fu(?:ß|ss)/i, 'walk'], [/rad/i, 'bike'], [/bahn|zug|bus|öffi/i, 'transit'], [/auto/i, 'car']];
const HOW = '(zu fu(?:ß|ss)|mit de[mrn] (?:auto|fahrrad|rad|e-?bike|bahn|u-?bahn|s-?bahn|zug|bus|öffis|öffentlichen))';
const TO = '(?:nach|zu[mr]?|bis) (.{2,80})';
const GO = '(?:bringe?|fahre?|navigiere?|führe?) mich';
const way = (how: string, to: string): Command => ({ action: 'route', kind: BY.find(([shape]) => shape.test(how))?.[1] ?? 'car', text: to.trim() });

export const WAYS: Rule[] = [
  ['wie hoch (?:bin ich|ist es hier|liegt das hier)(?: hier| gerade)*|(?:meine )?höhe(?: über (?:dem meer|null))?', () => ({ action: 'whereami', kind: 'height' })],
  ['wie schnell (?:fahre?|bin|laufe?|gehe?) (?:ich|wir)(?: gerade| hier)*|tacho|mein tempo', () => ({ action: 'whereami', kind: 'speed' })],
  ['(?:zeige? mir (?:den )?)?kompass|wo ist (?:norden|süden|osten|westen)|in welche (?:himmels)?richtung (?:schaue?|gehe?|laufe?|fahre?) ich(?: gerade)?', () => ({ action: 'compass' })],
  ['(?:sprich|rede) (?:etwas |ein bisschen |mal )*(lauter|leiser)', (m) => ({ action: /lauter/i.test(m[1]) ? 'louder' : 'quieter' })],
  [`(?:${GO} |(?:der )?weg |route |wie kom(?:me?|m) ich (?:am besten )?)?${HOW} ${TO}`, (m) => way(m[1], m[2])],
  [`(?:(?:zeige?(?: mir)? )?den weg) ${TO} ${HOW}`, (m) => way(m[2], m[1])],
  [`(?:(?:zeige?(?: mir)? )?den weg )${HOW} ${TO}`, (m) => way(m[1], m[2])],
  ['(?:bin|hänge?) ich (?:gerade )?(?:im|mit dem) (?:wlan|w-lan|internet|netz)(?: verbunden)?|(?:habe?|hab) ich (?:gerade )?(?:internet|netz|empfang|wlan)', () => ({ action: 'status' })],
  ['(?:wie|was) ist meine ip(?:[- ]adresse)?', () => ({ action: 'hint', text: 'Die steht in den iPhone-Einstellungen: WLAN, dann das i neben deinem Netz.' })],
  ['(?:sprich|rede) (?:mal |etwas |bitte )*(?:tiefer|höher)', () => ({ action: 'hint', text: 'Meine Stimme ist aus einem Guss. Schneller, langsamer, lauter und leiser kann ich.' })],
  [`(?:${GO}|(?:der )?weg|route|wie kom(?:me?|m) ich|wie lange (?:brauche ich|dauert es)) ${TO} ${HOW}`, (m) => way(m[2], m[1])],
  [`wie weit ist (?:es )?(?:noch )?(?:nach|bis(?: nach| zu[mr]?)?) (?!weihnachten|silvester|ostern)(.{2,60})`, (m) => ({ action: 'route', text: m[1] })],
  [`(?:${GO}|route) zu (?!hause|fu(?:ß|ss)|(?:der|den|einem|einer|meinem|meiner)\\b)(\\p{L}[\\p{L}'’-]+(?: \\p{L}[\\p{L}'’-]+)?)`, (m) => ({ action: 'route', who: m[1], text: m[1] })],
  ['wie ?viele? schritte (?:habe?|bin) ich(?: (heute|gestern))?(?: schon)?(?: gemacht| gelaufen| gegangen)?|(?:meine )?schritte|wie weit bin ich (?:(heute|gestern) )?(?:schon )?(?:gelaufen|gegangen)', (m) => ({ action: 'steps', kind: /gestern/i.test(m[1] ?? m[2] ?? '') ? 'yesterday' : 'today' })],
  ['wer hat (?:(?:bald|demnächst|als nächstes|diesen monat|diese woche) )?(?:geburtstag|(heute) geburtstag)|(?:nächste |kommende )?geburtstage', (m) => ({ action: 'birthdays', kind: m[1] ? 'today' : 'soon' })],
];
