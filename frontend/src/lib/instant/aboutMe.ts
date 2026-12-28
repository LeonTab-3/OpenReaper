/** What you say about yourself stays with him: "Ich heiße Leon", "Mein Hund heißt Rocky", "Ich habe am 3. Mai Geburtstag". No AI needed to get it back. */
import { keepMemory, memories } from '../memory';
import { asked, big } from './asked';
import { age, daysBetween } from './dates';

const MONTHS = ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'];
const DATE = String.raw`(\d{1,2})\.\s?(?:(\d{1,2})\.|(${MONTHS.join('|')}))\s?(\d{4})?`;
/** Not what stays true: moods, plans, and what belongs to other commands. */
const PASSING = /^(?:handy|akku|wecker|timer|tag|name|problem|frage|plan|ziel|termin|zuhause|adresse|standort|auto (?:steht|ist)|internet|wlan|passwort|pin|code|konto|karte|kopf|bauch|rücken)\b/i;
const NO_NAME = /^(?:boss|chef|beste|größte|nicht|so|jetzt|dich|euch|sie|es|alle|willkommen)\b/i;

type Fact = { key: RegExp; line: string; said: string };
function birthday(m: RegExpMatchArray): Fact | null {
  const [day, month] = [Number(m[1]), m[2] ? Number(m[2]) : MONTHS.findIndex((x) => x.toLowerCase() === m[3].toLowerCase()) + 1];
  if (month < 1 || month > 12 || day < 1 || day > 31) return null;
  const line = `Ich habe am ${day}. ${MONTHS[month - 1]}${m[4] ? ` ${m[4]}` : ''} Geburtstag`;
  return { key: /^Ich habe am .* Geburtstag$/, line, said: `Gemerkt, ${day}. ${MONTHS[month - 1]}. Den vergesse ich nicht.` };
}
const theirs = (who: string): string => big(who.replace(/^mein(e?) /i, 'Dein$1 '));
function othersBirthday(m: RegExpMatchArray): Fact | null {
  const own = birthday([m[0], ...m.slice(2)] as RegExpMatchArray);
  if (!own) return null;
  const day = own.line.slice('Ich habe am '.length);
  return { key: new RegExp(`^${escaped(m[1])} hat am .* Geburtstag$`, 'i'), line: `${big(m[1])} hat am ${day}`, said: `Gemerkt: ${theirs(m[1])}, ${day.replace(/ Geburtstag$/, '')}.` };
}
const escaped = (text: string): string => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const TELLS: [RegExp, (m: RegExpMatchArray) => Fact | null][] = [
  [/^(?:ich heiße|mein name ist) (\p{Ll}[\p{L}'’-]{1,20})$/u, (m) => (NO_NAME.test(m[1]) ? null : { key: /^Mein Name ist /, line: `Mein Name ist ${big(m[1])}`, said: `Freut mich, ${big(m[1])}. Das merke ich mir.` })], // speech writes some names small
  [/^(?:[Ii]ch heiße|[Mm]ein Name ist|[Ii]ch bin de[r]|[Ii]ch bin die) (\p{Lu}[\p{L}'’-]*(?: \p{Lu}[\p{L}'’-]*){0,2})$/u, (m) => (NO_NAME.test(m[1]) ? null : { key: /^Mein Name ist /, line: `Mein Name ist ${m[1]}`, said: `Freut mich, ${m[1]}. Das merke ich mir.` })],
  [/^ich (?:wohne|lebe) (?:in|auf) (\p{Lu}[\p{L}'’ .-]{1,40})$/iu, (m) => ({ key: /^Ich wohne in /, line: `Ich wohne in ${m[1]}`, said: `${m[1]}, gemerkt.` })],
  [new RegExp(`^(?:ich habe? (?:am )?${DATE} geburtstag)$`, 'i'), birthday],
  [new RegExp(`^(?:mein geburtstag ist (?:am |der )?${DATE}|ich (?:bin|wurde) am ${DATE} geboren(?: worden)?)$`, 'i'), (m) => birthday((m[1] ? m : [m[0], ...m.slice(5)]) as RegExpMatchArray)],
  [/^ich bin (\d{1,3})(?: jahre alt)?$/i, (m) => (Number(m[1]) < 4 || Number(m[1]) > 120 ? null : { key: /^Ich bin \d+ Jahre alt$/, line: `Ich bin ${m[1]} Jahre alt`, said: `${m[1]}, gemerkt.` })],
  [/^ich bin allergisch (?:gegen|auf) (.{2,60})$/i, (m) => ({ key: /^Ich bin allergisch gegen /, line: `Ich bin allergisch gegen ${m[1]}`, said: `Keine ${m[1]} für dich. Gemerkt.` })],
  [/^mein(e?) ((?!name\b)[\p{L}-]{2,30}) heißt (\p{Lu}[\p{L}'’ -]{1,40})$/iu, (m) => (PASSING.test(m[2]) ? null : { key: new RegExp(`^Meine? ${escaped(m[2])} heißt `, 'i'), line: `Mein${m[1]} ${m[2]} heißt ${m[3]}`, said: `${m[3]}, gemerkt.` })],
  [/^mein(e?) (lieblings[\p{L}-]{2,30}) (?:ist|sind) (?:der |die |das )?(.{2,60})$/iu, (m) => ({ key: new RegExp(`^Meine? ${escaped(m[2])} ist `, 'i'), line: `Mein${m[1]} ${big(m[2])} ist ${m[3]}`, said: `${big(m[3])}, gemerkt.` })],
  [new RegExp(`^(?!ich\\b)((?:mein(?:e)? )?\\p{L}[\\p{L}-]{1,30}) hat (?:am )?${DATE} geburtstag$`, 'iu'), (m) => othersBirthday(m)],
  [/^ich bin (vegetarier(?:in)?|veganer(?:in)?|vegetarisch|vegan)$/i, (m) => ({ key: /^Ich bin (?:vegetari|vegan)/i, line: `Ich bin ${m[1]}`, said: 'Gemerkt. Dann schlage ich dir kein Fleisch vor.' })],
  [/^mein(?: auto hat das)? kennzeichen(?: ist| lautet)? (\p{L}{1,3}[ -]?\p{L}{1,2}[ -]?\d{1,4} ?[he]?)$/iu, (m) => ({ key: /^Mein Kennzeichen ist /, line: `Mein Kennzeichen ist ${m[1].toUpperCase()}`, said: `${m[1].toUpperCase()}, gemerkt.` })],
];

const find = (shape: RegExp): RegExpMatchArray | null => memories().map((x) => x.match(shape)).find((m): m is RegExpMatchArray => !!m) ?? null;
const unknown = (example: string): string => `Das hast du mir noch nicht gesagt. Sag zum Beispiel: ${example}.`;

function ownBirthday(now: Date): { text: string; date: Date; born: Date | null } | null {
  const m = find(/^Ich habe am (\d{1,2})\. (\p{L}+)(?: (\d{4}))? Geburtstag$/u);
  if (!m) return null;
  const [day, month] = [Number(m[1]), MONTHS.indexOf(m[2])];
  const thisYear = new Date(now.getFullYear(), month, day);
  const date = daysBetween(now, thisYear) >= 0 ? thisYear : new Date(now.getFullYear() + 1, month, day);
  return { text: `${day}. ${m[2]}`, date, born: m[3] ? new Date(Number(m[3]), month, day) : null };
}
function whenBirthday(now: Date): string {
  const own = ownBirthday(now);
  if (!own) return unknown('Ich habe am 3. Mai Geburtstag');
  const left = daysBetween(now, own.date);
  return left === 0 ? 'Heute! Alles Gute, Boss!' : `Am ${own.text}, noch ${left} ${left === 1 ? 'Tag' : 'Tage'}.`;
}
function ownAge(now: Date): string {
  const born = ownBirthday(now)?.born;
  if (born) return `Du bist ${age(born, now)}.`;
  const told = find(/^Ich bin (\d+) Jahre alt$/);
  return told ? `Du bist ${told[1]}.` : unknown('Ich bin am 3. Mai 2005 geboren');
}

function nextAge(now: Date): string {
  const own = ownBirthday(now);
  return own?.born ? `Am ${own.text} wirst du ${own.date.getFullYear() - own.born.getFullYear()}.` : unknown('Ich bin am 3. Mai 2005 geboren');
}

const ASKS: [RegExp, (m: RegExpMatchArray, now: Date) => string | null][] = [
  [/^(?:wie heiße ich|wer bin ich|was ist mein name|kennst du meinen namen|weißt du,? wie ich heiße)$/i, () => { const m = find(/^Mein Name ist (.+)$/); return m ? `Du heißt ${m[1]}.` : unknown('Ich heiße Max'); }],
  [/^(?:wo wohne ich|in welcher stadt (?:wohne|lebe) ich|woher komme ich)$/i, () => { const m = find(/^Ich wohne in (.+)$/); return m ? `Du wohnst in ${m[1]}.` : unknown('Ich wohne in Köln'); }],
  [/^(?:wann habe ich geburtstag|wann ist mein geburtstag|in wie ?vielen tagen (?:ist mein|habe ich) geburtstag|wie (?:lange|viele tage)(?: ist es| sind es)?(?: noch)? bis (?:zu )?meine[mn] geburtstag)$/i, (_, now) => whenBirthday(now)],
  [/^(?:wann hat ((?:mein(?:e)? )?[\p{L}-]{2,30}) geburtstag|wann ist der geburtstag von ([\p{L}-]{2,30}))$/iu, (m) => { const who = m[1] ?? m[2]; const f = find(new RegExp(`^${escaped(who)} hat am (.+) Geburtstag$`, 'i')); return f ? `${theirs(who)} hat am ${f[1]} Geburtstag.` : null; }],
  [/^(?:was|wie) (?:ist|lautet) mein (?:auto)?kennzeichen$/i, () => { const f = find(/^Mein Kennzeichen ist (.+)$/); return f ? `${f[1]}.` : unknown('Mein Kennzeichen ist B AB 123'); }],
  [/^wie alt werde ich(?: dieses jahr| bald| als nächstes)?$/i, (_, now) => nextAge(now)],
  [/^wie alt bin ich$/i, (_, now) => ownAge(now)],
  [/^(?:gegen was|wogegen|worauf) bin ich allergisch$/i, () => { const m = find(/^(?:dass )?ich (?:bin )?allergisch (?:gegen|auf) (.+?)(?: bin)?$/i); return m ? `Gegen ${m[1]}.` : unknown('Ich bin allergisch gegen Nüsse'); }],
  [/^wie heißt mein(e?) ([\p{L}-]{2,30})$/iu, (m) => { const f = find(new RegExp(`^Meine? ${escaped(m[2])} heißt (.+)$`, 'i')); return f ? `Dein${m[1]} ${big(m[2])} heißt ${f[1]}.` : null; }],
  [/^was (?:ist|sind) mein(e?) (lieblings[\p{L}-]{2,30})$/iu, (m) => { const f = find(new RegExp(`^Meine? ${escaped(m[2])} ist (.+)$`, 'i')); return f ? `${big(f[1])}.` : unknown(`Mein${m[1]} ${big(m[2])} ist, und dann was`); }],
];

/** The city you live in, for the weather. */
export const ownCity = (): string => find(/^Ich wohne in (.+)$/)?.[1] ?? '';

/** "Was ist meine Schuhgröße?" after "Merk dir, meine Schuhgröße ist 43". */
function recalled(text: string): string | null {
  const m = text.match(/^(?:was|wie|wo|wer) (ist|heißt|lautet|liegt|steht|sind) mein(e?) ([\p{L} -]{2,40})$/iu);
  const known = m && find(new RegExp(`^(?:dass )?mein(?:e)? ${escaped(m[3])} (ist|sind|heißt|lautet|liegt|steht) (.+)$`, 'i'));
  return m && known ? `Dein${m[2]} ${m[3]} ${known[1]} ${known[2]}.` : null;
}

export function aboutMe(said: string, now = new Date()): string | null {
  const text = asked(said);
  for (const [shape, answer] of ASKS) {
    const m = text.match(shape);
    const found = m && answer(m, now);
    if (found) return found;
  }
  for (const [shape, read] of TELLS) {
    const m = text.match(shape);
    const fact = m && read(m);
    if (fact) {
      keepMemory(fact.line, fact.key);
      return fact.said;
    }
  }
  return recalled(text);
}
