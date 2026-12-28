/** "Ich hab am Dienstag um 4 Training": no order, but he offers the obvious one. "Ja" does it (completed.ts). */
import { ASK_IDEA, asksIdea } from '../business/pickup';
import { findWhen } from '../when';
import { asked } from './asked';

export type Offer = { ask: string; order: string };

const DAY = '(?:heute|morgen|übermorgen|(?:am |nächsten |kommenden )?(?:Montag|Dienstag|Mittwoch|Donnerstag|Freitag|Samstag|Sonntag)|am \\d{1,2}\\. ?(?:\\d{1,2}\\.|\\p{L}+))(?: früh| mittag| nachmittag| abend)?';
const TIME = '(?: um (?:halb |viertel (?:vor |nach )?)?[\\p{L}\\d:.]+(?: [Uu]hr(?: \\d{1,2})?)?)?';
const WHAT = '(?:einen? |mein(?:e|en)? |de[rn] |die |das )?(\\p{Lu}[\\p{L}\\d -]{2,50})';
const HAVE = new RegExp(`^(?:[Ii]ch habe?|[Ww]ir haben?) (${DAY}${TIME}) ${WHAT}$`, 'u');
const IS = new RegExp(`^(${DAY}${TIME}) (?:ist|habe? ich|haben wir|schreiben? (?:ich|wir))(?: um ([\\d:]+)(?: [Uu]hr)?)? ${WHAT}$`, 'u');
const NO_DATE = /\b(?:Zeit|Lust|Ruhe|Hunger|Angst|Geburtstag|Bock|Feierabend|Frei|Urlaub)\b|\b(?:gehabt|gemacht|gesehen|gegessen|gekauft|nicht|kein\w*)\b/;
const GOODS = 'milch|butter|eier|brot|käse|wurst|kaffee|tee|zucker|mehl|salz|öl|nudeln|reis|müsli|cola|wasser|saft|marmelade|nutella|ketchup|klopapier|toilettenpapier|küchenrolle|shampoo|duschgel|zahnpasta|waschmittel|spülmittel|deo';
const EMPTY = new RegExp(`^(?:de[rmn] |die |das |wir haben keine?n? )?(${GOODS})(?: (?:ist|sind) (?:fast |bald )?(?:leer|alle|aus)| mehr)$`, 'iu');

const lowerDay = (text: string): string => text.replace(/^(?:Am|Heute|Morgen|Übermorgen|Nächsten|Kommenden)/, (word) => word.toLowerCase());

function date(text: string, now: Date): Offer | null {
  const m = text.match(HAVE) ?? lowerDay(text).match(IS);
  if (!m) return null;
  const what = m[m.length - 1];
  const at = m.length > 3 && m[2] ? ` um ${m[2]}` : '';
  const when = `${lowerDay(m[1])}${at}`;
  if (NO_DATE.test(what) || !findWhen(when, now)) return null;
  return { ask: 'Soll ich das in deinen Kalender eintragen?', order: `Termin ${when} ${what}` };
}

export function offer(said: string, now = new Date()): Offer | null {
  const text = asked(said);
  const empty = text.match(EMPTY)?.[1];
  if (empty) {
    const thing = empty.charAt(0).toUpperCase() + empty.slice(1);
    return { ask: `Soll ich ${thing} auf die Einkaufsliste setzen?`, order: `Setz ${thing} auf die Einkaufsliste` };
  }
  return date(text, now);
}

export const DONT_FORGET = /^ich (?:darf|sollte|will) nicht vergessen,? (.{4,120})$/i;
export const WHEN_REMIND = 'Wann soll ich dich daran erinnern? Sag zum Beispiel: um 5.';

/** What he asks, or null when there is nothing to offer. */
export const offered = (said: string): string | null => (asksIdea(asked(said)) ? ASK_IDEA : DONT_FORGET.test(asked(said)) ? WHEN_REMIND : offer(said)?.ask ?? null);
