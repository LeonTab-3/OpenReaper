/** The short answer to a question Reaper asked back: "Weck mich morgen." "Um wie viel Uhr?" "Um 7." becomes the whole order. */
import { pickedUp } from './business/pickup';
import { calledName } from './names';
import { SPAN } from './commandsDe';
import { asked, big } from './instant/asked';
import { DONT_FORGET, offer, WHEN_REMIND } from './instant/offers';
import { goesOn } from './goesOn';
import { revised } from './revised';

type Line = { role: string; text: string };
type Ask = { question: RegExp; answer: RegExp; whole: (prev: string, m: RegExpMatchArray) => string };

const NUMBER = '\\d{1,3}|zwei|drei|vier|fünf|sechs|sieben|acht|neun|zehn|elf|zwölf|fünfzehn|zwanzig|dreißig|vierzig|fünfzig|sechzig';
const CLOCK = `(?:(?:kurz |fünf |zehn |5 |10 |viertel )?(?:vor|nach) )?(?:halb |viertel |dreiviertel )?(?:${NUMBER}|eins)(?::\\d{2})?(?: uhr(?: (?:${NUMBER}))?)?`;
const DAY = '(?:heute|morgen|übermorgen|(?:am )?\\p{L}+tag)(?: früh| morgen| abend| mittag| nachmittag)?';
const ORDERS = /^(?:mach|stell|spiel|ruf|schreib|schick|öffne|zeig|sag|stopp?|vergiss|egal|nein|ne|nö|ja|okay|ok|danke|wie|was|wer|wo|wann|warum|kannst|erzähl|such|lies|abbrechen|nichts|lass|hör|halt)(?!\p{L}{3})/iu;
const small = (text: string): string => text.charAt(0).toLowerCase() + text.slice(1);

const YES = /^(?:ja|jo|jap|jep|klar|gerne?|okay|ok|mach(?: das)?|bitte|unbedingt|na klar|auf jeden fall)(?:[ ,]+(?:bitte|mach(?: das)?|gerne?|klar))*$/i;
const NO = /^(?:nein|ne|nee|nö|lass(?: mal)?|egal|passt schon)(?:[ ,]+(?:danke|lass(?: mal)?))?$/i;
const WHEN = new RegExp(`^(?:(${DAY}) ?)?(?:um (${CLOCK}))?$`, 'iu');

/** "Ja" to what he offered (instant/offers.ts), or the time he asked for. */
function accepted(text: string, prev: string, reply: string): string | null {
  const plan = offer(prev);
  if (plan && reply === plan.ask) return YES.test(text) ? plan.order : NO.test(text) ? 'Vergiss es' : null;
  const what = reply === WHEN_REMIND ? prev.match(DONT_FORGET)?.[1] : undefined;
  const when = what && text ? text.match(WHEN) : null;
  return when ? `Erinner mich ${small(text)} daran, ${what}` : null;
}

const MOST_STEPS = 4;
const ASKED_BACK: Ask[] = [
  { question: /^Um wie viel Uhr\?/, answer: new RegExp(`^(?:(${DAY}) )?(?:um |auf |gegen )?(${CLOCK})$`, 'iu'), whole: (prev, m) => `${prev}${m[1] ? ` ${small(m[1])}` : ''} um ${small(m[2])}` },
  { question: /^Wie lange\?/, answer: new RegExp(`^(?:auf |für )?(?:${SPAN}|(${NUMBER}))$`, 'iu'), whole: (_, m) => `Timer ${m[2] ? `${m[2]} Minuten` : small(m[1])}` },
  { question: /^Für welche Stadt\?|finde ich nicht\. Welche Stadt meinst du\?$/, answer: /^(?:in |für )?(\p{Lu}[\p{L}.-]+(?: (?:am |an der |im )?\p{Lu}[\p{L}.-]+){0,2})$/u, whole: (prev, m) => `${prev.replace(/ in \p{Lu}[\p{L} .-]+$/u, '')} in ${m[1]}` },
  { question: /^Woran soll ich dich erinnern/, answer: /^(.{4,150})$/, whole: (_, m) => `Erinner mich ${/(?<!\p{L})(?:an|ans|dass|daran|zu)(?!\p{L})/iu.test(m[1]) ? small(m[1]) : `an ${m[1]}`}` },
  { question: /^Wohin willst du\?/, answer: /^(?:nach |zum |zur )?(\p{Lu}[\p{L} .-]{1,50})$/u, whole: (_, m) => `Mit der Bahn nach ${m[1]}` },
  { question: /^Wohin\?/, answer: /^(?:(nach|zu|zum|zur|in|ins) )?(.{2,80})$/i, whole: (_, m) => `Navigiere ${(m[1] ?? 'nach').toLowerCase()} ${m[2]}` },
];

/** The whole order, or what you said when it stands for itself. `log`: the talk so far, without this sentence. */
export function completed(said: string, log: Line[], steps = MOST_STEPS): string {
  const [before, last] = log.slice(-2);
  if (last?.role !== 'ultron' || before?.role !== 'user') return said;
  const text = asked(said).replace(/,? bitte$/i, '').trim();
  const meant = steps ? completed(calledName(before.text), log.slice(0, -2), steps - 1) : before.text; // "Um 7" was a whole order too
  const prev = big(asked(calledName(meant)).replace(/,? bitte$/i, '').trim());
  const other = pickedUp(asked(said), prev, last.text) ?? accepted(text, prev, last.text) ?? revised(text, prev, last.text, said) ?? goesOn(said.trim().replace(/[.!?\s]+$/, ''), prev);
  if (other) return other;
  if (ORDERS.test(text)) return said;
  for (const { question, answer, whole } of ASKED_BACK) {
    const m = question.test(last.text) ? text.match(answer) : null;
    if (m) return whole(prev, m);
  }
  return said;
}
