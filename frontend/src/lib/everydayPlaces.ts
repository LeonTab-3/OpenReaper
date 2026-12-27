/** Shops and places around you: "Hat Rewe offen?", "Restaurants in der Nähe", "Ruf mir ein Taxi". Used by everydayMore.ts. */
import type { Command } from './commands';

type Rule = [string, (m: RegExpMatchArray, now: Date) => Command | null];
const PLACE = String.raw`(?:der |die |das |ein |eine |mein )?(\p{L}[\p{L}\p{N}&' -]{1,30}?)`;
const hours = (place: string): Command | null => (/^(?:sie|er|es|du|ich|wir|tür|fenster|app|licht)\b/i.test(place) ? null : { action: 'web', text: `${place} Öffnungszeiten` });

export const MORE_PLACES: Rule[] = [
  [`(?:hat|ist|haben) ${PLACE} (?:(?:noch|heute|gerade|jetzt|am sonntag|schon) )*(?:offen|geöffnet|auf|zu)`, (m) => hours(m[1])],
  [`wann (?:macht|schließt|öffnet) ${PLACE}(?: (?:heute|morgen))?(?: (?:zu|auf))?|wie lange hat ${PLACE} (?:heute |noch )*(?:offen|auf)|(?:die )?öffnungszeiten von ${PLACE}`, (m) => hours(m[1] ?? m[2] ?? m[3])],
  [`(?:zeige?(?: mir)? |finde?(?: mir)? |gibt es |such(?:e)?(?: mir)? )?(?:ein |eine |einen )?(?!(?:ist|sind|war|wer|was|wie|ich|bin|jemand|etwas)\\b)(\\p{L}[\\p{L} -]{2,30}?) (?:hier )?in (?:der|meiner) nähe`, (m) => ({ action: 'route', text: m[1].trim() })],
  [`wo (?:ist|gibt es|finde ich) hier (?:ein|eine|einen|den|die|das)? ?(\\p{L}[\\p{L} -]{2,30})`, (m) => ({ action: 'route', text: m[1].trim() })],
  ['(?:rufe?|bestelle?|hol) (?:mir |uns )?ein taxi', () => ({ action: 'web', text: 'Taxi in der Nähe rufen' })],
];
