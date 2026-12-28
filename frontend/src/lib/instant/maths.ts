/** Primes, averages, rounding, binary: sums a small AI gets wrong. */
import { asked } from './asked';

const NUMBER = '(-?\\d+(?:[.,]\\d+)?)';
const HIGHEST_PRIME = 1e9;
const HIGHEST_FACTORIAL = 18; // above that a number loses its last digits
const value = (text: string): number => Number(text.replace(',', '.'));
const german = (n: number, digits = 4): string => n.toLocaleString('de-DE', { maximumFractionDigits: digits });
const KM_A_MILE = 1.609344;

function firstDivisor(n: number): number | null {
  for (let d = 2; d * d <= n; d++) if (n % d === 0) return d;
  return null;
}
function prime(n: number): string | null {
  if (n > HIGHEST_PRIME) return null;
  if (n < 2) return `Nein, ${german(n)} ist keine Primzahl. Die kleinste ist 2.`;
  const by = firstDivisor(n);
  return by === null ? `Ja, ${german(n)} ist eine Primzahl.` : `Nein, ${german(n)} ist ${german(by)} mal ${german(n / by)}.`;
}
function factorial(n: number): string | null {
  return n <= HIGHEST_FACTORIAL ? `Das ist ${german(Array.from({ length: n }, (_, i) => i + 1).reduce((a, b) => a * b, 1))}.` : null;
}
function average(list: string): string | null {
  const all = [...list.matchAll(/\d+(?:[.,]\d+)?/g)].map((m) => value(m[0]));
  return all.length > 1 ? `Der Durchschnitt ist ${german(all.reduce((a, b) => a + b, 0) / all.length, 2)}.` : null;
}

const RULES: [RegExp, (m: RegExpMatchArray) => string | null][] = [
  [/^ist (?:die )?(\d{1,10}) (?:eine )?primzahl$/i, (m) => prime(Number(m[1]))],
  [/^(?:(?:was|wie) (?:ist|lautet) )?(?:die )?quersumme (?:von|aus) (\d{1,30})$/i, (m) => `Die Quersumme ist ${[...m[1]].reduce((sum, d) => sum + Number(d), 0)}.`],
  [/^(?:(?:was|wie ?viel) ist )?(?:die )?(?:fakultät von (\d{1,3})|(\d{1,3}) fakultät)$/i, (m) => factorial(Number(m[1] ?? m[2]))],
  [/^(?:(?:was|wie) ist )?(?:der |den )?(?:durchschnitt|mittelwert|schnitt) (?:von|aus) ([\d., und]+)$/i, (m) => average(m[1].replace(/,(?=\s)|und/g, ' '))],
  [new RegExp(`^runde ${NUMBER} auf (\\d|eine?|zwei|drei|vier) (?:nachkomma)?stellen?(?: nach dem komma)?$`, 'i'), (m) => {
    const places = /^\d$/.test(m[2]) ? Number(m[2]) : ['ein', 'zwei', 'drei', 'vier'].findIndex((w) => m[2].toLowerCase().startsWith(w)) + 1;
    return `Gerundet: ${german(Number(value(m[1]).toFixed(places)), places)}.`;
  }],
  [new RegExp(`^runde ${NUMBER}$`, 'i'), (m) => `Gerundet: ${german(Math.round(value(m[1])))}.`],
  [/^(?:(?:was|wie) ist |wandle |rechne )?(\d{1,15}) (?:in |als )?(binär|hexadezimal|hex|dualzahl|im binärsystem|römisch\p{L}*|römischen zahlen)(?: um)?$/iu, (m) => (/hex/i.test(m[2]) ? `Hexadezimal: ${Number(m[1]).toString(16).toUpperCase()}.` : /röm/i.test(m[2]) ? roman(Number(m[1])) : `Binär: ${Number(m[1]).toString(2)}.`)],
  [new RegExp(`^(?:wie (?:schnell|viel) (?:ist|sind) |was sind )?${NUMBER} ?(?:km/h|kmh|stundenkilometer|kilometer pro stunde) in (?:meilen|mph)(?: pro stunde)?$`, 'i'), (m) => `Das sind ${german(value(m[1]) / KM_A_MILE, 1)} Meilen pro Stunde.`],
  [new RegExp(`^(?:wie (?:schnell|viel) (?:ist|sind) |was sind )?${NUMBER} ?(?:mph|meilen pro stunde) in (?:km/h|kmh|kilometer|kilometern|stundenkilometer)(?: pro stunde)?$`, 'i'), (m) => `Das sind ${german(value(m[1]) * KM_A_MILE, 1)} Kilometer pro Stunde.`],
];
const ROMAN: [number, string][] = [[1000, 'M'], [900, 'CM'], [500, 'D'], [400, 'CD'], [100, 'C'], [90, 'XC'], [50, 'L'], [40, 'XL'], [10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I']];
function roman(n: number): string | null {
  if (n < 1 || n > 3999) return null;
  return `Römisch: ${ROMAN.reduce(({ left, text }, [worth, sign]) => ({ left: left % worth, text: text + sign.repeat(Math.floor(left / worth)) }), { left: n, text: '' }).text}.`;
}

export function maths(said: string): string | null {
  const text = asked(said);
  for (const [shape, tell] of RULES) {
    const m = text.match(shape);
    if (m) return tell(m);
  }
  return null;
}
