/** Shapes, fractions, interest, factors, Roman numbers: homework a small AI gets wrong. */
import { asked } from './asked';

const N = String.raw`(\d+(?:[.,]\d+)?)`;
const UNIT = String.raw`(?: ?(mm|cm|dm|m|km|zentimetern?|metern?|millimetern?|kilometern?))?`;
const OF = String.raw`(?:von |vom )?(?:einem?s? |einer |dem |der |des )?`;
const LEAST = 1; // the first year of a sum that counts
const PI = '3,1415926535897';
const NAMES: Record<string, string> = { mm: 'millimeter', cm: 'zentimeter', dm: 'dezimeter', m: 'meter', km: 'kilometer' };
const value = (text: string): number => Number(text.replace(',', '.'));
const german = (n: number, digits = 2): string => n.toLocaleString('de-DE', { maximumFractionDigits: digits });
const euro = (n: number): string => `${n.toLocaleString('de-DE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} Euro`;

/** "27 Kubikzentimeter": the unit you said, to its power. */
function sized(n: number, unit: string | undefined, power: 1 | 2 | 3): string {
  const name = unit && (NAMES[unit.toLowerCase()] ?? unit.toLowerCase().replace(/n$/, ''));
  if (!name) return `${german(n)}`;
  return `${german(n)} ${power === 1 ? name.charAt(0).toUpperCase() + name.slice(1) : `${power === 2 ? 'Quadrat' : 'Kubik'}${name}`}`;
}
const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : a);
function fraction(top: number, under: number): string {
  const by = gcd(Math.abs(top), under) || 1;
  const [a, b] = [top / by, under / by];
  return b === 1 ? german(a) : `${a}/${b}`;
}
function joined(m: RegExpMatchArray): string | null {
  const [a, b, c, d] = [m[1], m[2], m[4], m[5]].map(Number);
  if (!b || !d || (/^(?:geteilt|durch)/i.test(m[3]) && !c)) return null;
  const by = m[3].toLowerCase();
  const top = by === 'plus' ? a * d + c * b : by === 'minus' ? a * d - c * b : by === 'x' ? a * c : a * d;
  return `Das ist ${fraction(top, by.startsWith('g') || by === 'durch' ? b * c : b * d)}.`;
}
function factors(n: number): string | null {
  if (n < 2 || n > 1e9) return null;
  const found: number[] = [];
  let left = n;
  for (let d = 2; d * d <= left; d += 1) while (left % d === 0) { found.push(d); left /= d; }
  if (left > 1) found.push(left);
  return found.length === 1 ? `${german(n)} ist selbst eine Primzahl.` : `${german(n)} ist ${found.join(' mal ')}.`;
}

const SIGNS: Record<string, number> = { I: 1, V: 5, X: 10, L: 50, C: 100, D: 500, M: 1000 };
const ROMAN = /^M{0,3}(?:CM|CD|D?C{0,3})(?:XC|XL|L?X{0,3})(?:IX|IV|V?I{0,3})$/;
/** These are words or names more often than numbers. */
const WORDS = /^(?:MIX|CD|DM|MM|CM|DC|CV|MC|MI|DI|LI|XL|XXL|XXXL|M|C|D|L|X|V|I|CC|DD|MD|ID|CI|CL|DL|ML|MDL)$/;
function fromRoman(text: string): string | null {
  if (!ROMAN.test(text) || WORDS.test(text)) return null;
  const worth = [...text].map((sign) => SIGNS[sign]);
  return `Das ist die ${german(worth.reduce((sum, n, i) => sum + (n < (worth[i + 1] ?? 0) ? -n : n), 0))}.`;
}
function derived(factor: string | undefined, power: string | undefined): string {
  const [a, n] = [factor ? value(factor) : 1, power ? Number(power) : 1];
  if (n === 1) return `Die Ableitung ist ${german(a)}.`;
  const front = a * n === 1 ? '' : german(a * n);
  return `Die Ableitung ist ${front}x${n === 2 ? '' : ` hoch ${n - 1}`}.`;
}

/** Hours ahead of you, today: summer time changes it. */
const ZONES: Record<string, string> = { 'new york': 'America/New_York', miami: 'America/New_York', 'los angeles': 'America/Los_Angeles', kalifornien: 'America/Los_Angeles', london: 'Europe/London', england: 'Europe/London', tokio: 'Asia/Tokyo', japan: 'Asia/Tokyo', thailand: 'Asia/Bangkok', bangkok: 'Asia/Bangkok', dubai: 'Asia/Dubai', sydney: 'Australia/Sydney', australien: 'Australia/Sydney', bali: 'Asia/Makassar', china: 'Asia/Shanghai', peking: 'Asia/Shanghai', indien: 'Asia/Kolkata', türkei: 'Europe/Istanbul', istanbul: 'Europe/Istanbul', portugal: 'Europe/Lisbon', brasilien: 'America/Sao_Paulo', mexiko: 'America/Mexico_City', ägypten: 'Africa/Cairo', kanada: 'America/Toronto' };
function hoursAhead(place: string, now = new Date()): string | null {
  const zone = ZONES[place.toLowerCase()];
  if (!zone) return null;
  const at = (timeZone: string): number => new Date(now.toLocaleString('en-US', { timeZone })).getTime();
  const hours = Math.round(((at(zone) - at('Europe/Berlin')) / 3_600_000) * 2) / 2;
  if (!hours) return `Keine. ${place} hat dieselbe Uhrzeit wie Deutschland.`;
  return `${place} ist Deutschland ${german(Math.abs(hours))} ${Math.abs(hours) === 1 ? 'Stunde' : 'Stunden'} ${hours > 0 ? 'voraus' : 'zurück'}.`;
}

type Rule = [RegExp, (m: RegExpMatchArray) => string | null];
const shape = (what: string, rest: string): RegExp => new RegExp(`^(?:(?:was|wie|wie groß) ist )?(?:der |die |das )?${what} ${OF}${rest}$`, 'i');
const WITH = '(?: mit| bei| von)?(?: der| dem| den)?(?: einem?| einer)?';
/** "80 minus 20 Prozent": the per cent are of the 80. */
function percented(from: string, money: string | undefined, isMore: boolean, percent: string): string {
  const total = value(from) * (1 + (isMore ? 1 : -1) * value(percent) / 100);
  return `Das ${money ? 'sind' : 'ist'} ${german(total)}${money ? ' Euro' : ''}.`;
}

const RULES: Rule[] = [
  [/^(?:(?:was|wie ?viel) (?:ist|sind) )?(\d+(?:,\d+)?) ?(€|euro)? (plus|minus) (\d+(?:,\d+)?) ?(?:%|prozent)$/i, (m) => (m[2] && /minus/i.test(m[3]) ? null : percented(m[1], m[2], /plus/i.test(m[3]), m[4]))], // a price with less is in kitchen.ts,
  [/^wann (?:beginnt|ist|fängt)(?: der)? (frühling|sommer|herbst|winter)s?(?:anfang)?(?: an)?$/i, (m) => ({ frühling: 'Am 20. März. Für die Wetterleute schon am 1. März.', sommer: 'Am 21. Juni. Für die Wetterleute schon am 1. Juni.', herbst: 'Am 22. oder 23. September. Für die Wetterleute schon am 1. September.', winter: 'Am 21. oder 22. Dezember. Für die Wetterleute schon am 1. Dezember.' })[m[1].toLowerCase()] ?? null],
  [shape('(fläche|flächeninhalt|umfang)', `kreis(?:es)?${WITH} (radius|durchmesser)(?: von)? ${N}${UNIT}`), (m) => {
    const r = value(m[3]) / (/^r/i.test(m[2]) ? 1 : 2);
    return /^u/i.test(m[1]) ? `Der Umfang ist ${sized(2 * Math.PI * r, m[4], 1)}.` : `Die Fläche ist ${sized(Math.PI * r * r, m[4], 2)}.`;
  }],
  [shape('(fläche|flächeninhalt|umfang)', `rechtecks?${WITH}(?: den)?(?: seiten)? ${N}${UNIT} (?:mal|x|und) ${N}${UNIT}`), (m) => {
    const [a, b, unit] = [value(m[2]), value(m[4]), m[5] ?? m[3]];
    return /^u/i.test(m[1]) ? `Der Umfang ist ${sized(2 * (a + b), unit, 1)}.` : `Die Fläche ist ${sized(a * b, unit, 2)}.`;
  }],
  [shape('(fläche|flächeninhalt|umfang)', `quadrats?${WITH}(?: seiten?(?:länge)?)?(?: von)? ${N}${UNIT}`), (m) => (/^u/i.test(m[1]) ? `Der Umfang ist ${sized(4 * value(m[2]), m[3], 1)}.` : `Die Fläche ist ${sized(value(m[2]) ** 2, m[3], 2)}.`)],
  [shape('(?:fläche|flächeninhalt)', `dreiecks?${WITH} (?:grundseite|grundlinie|breite)(?: von)? ${N}${UNIT} und(?: der)? höhe(?: von)? ${N}${UNIT}`), (m) => `Die Fläche ist ${sized((value(m[1]) * value(m[3])) / 2, m[4] ?? m[2], 2)}.`],
  [shape('volumen', `würfels?${WITH}(?: (?:seiten?|kanten?)(?:länge)?)?(?: von)? ${N}${UNIT}`), (m) => `Das Volumen ist ${sized(value(m[1]) ** 3, m[2], 3)}.`],
  [shape('volumen', `kugel${WITH} radius(?: von)? ${N}${UNIT}`), (m) => `Das Volumen ist ${sized((4 / 3) * Math.PI * value(m[1]) ** 3, m[2], 3)}.`],
  [shape('volumen', `zylinders?${WITH} radius(?: von)? ${N}${UNIT} und(?: der)? höhe(?: von)? ${N}${UNIT}`), (m) => `Das Volumen ist ${sized(Math.PI * value(m[1]) ** 2 * value(m[3]), m[4] ?? m[2], 3)}.`],
  [shape('volumen', `quaders?${WITH} ${N}${UNIT} (?:mal|x) ${N}${UNIT} (?:mal|x) ${N}${UNIT}`), (m) => `Das Volumen ist ${sized(value(m[1]) * value(m[3]) * value(m[5]), m[6] ?? m[2], 3)}.`],
  [/^(?:(?:was|wie) (?:ist|lautet|geht|besagt) )?(?:der )?satz (?:des|von) pythagoras$/i, () => 'a² plus b² gleich c². Im rechtwinkligen Dreieck sind a und b die kurzen Seiten, c ist die lange gegenüber vom rechten Winkel.'],
  [new RegExp(`^(?:rechne )?(?:satz des )?pythagoras (?:mit |bei |von )?${N} und ${N}$`, 'i'), (m) => `Die lange Seite ist ${german(Math.hypot(value(m[1]), value(m[2])))}.`],
  [/^(?:wie ?viel (?:sind|ist) |was (?:sind|ist) )?(\d+)\/(\d+) (?:in|als) prozent$/i, (m) => (Number(m[2]) ? `Das sind ${german((Number(m[1]) / Number(m[2])) * 100)} Prozent.` : null)],
  [/^(?:wie ?viel (?:sind|ist) |was (?:sind|ist) )?(\d{1,5})\/(\d{1,5}) (plus|minus|x|geteilt durch|durch) (\d{1,5})\/(\d{1,5})$/i, joined],
  [/^kürze (?:den bruch )?(\d{1,7})\/(\d{1,7})$/i, (m) => (Number(m[2]) ? `Gekürzt: ${fraction(Number(m[1]), Number(m[2]))}.` : null)],
  [new RegExp(`^(?:was werden )?${N} ?(?:euro|€) (?:mit|bei|zu) ${N} ?(?:prozent|%)(?: zinsen)?(?: im jahr| pro jahr)? (?:in|nach|für|über) (\\d{1,2}) jahre?n?$`, 'i'), (m) => (Number(m[3]) >= LEAST ? `Mit Zinseszins hast du nach ${m[3]} ${m[3] === '1' ? 'Jahr' : 'Jahren'} ${euro(value(m[1]) * (1 + value(m[2]) / 100) ** Number(m[3]))}.` : null)],
  [/^(?:mein )?noten(?:durch)?schnitt (?:von |mit |bei )?([1-6](?:[, ]+(?:und )?[1-6])+)$/i, (m) => { const all = (m[1].match(/\d/g) ?? []).map(Number); return `Dein Schnitt ist ${german(all.reduce((a, b) => a + b, 0) / all.length)}.`; }],
  [/^(?:(?:was|wie) (?:sind|lauten) )?(?:die )?(?:primfaktoren|primfaktorzerlegung) (?:von|aus) (\d{1,10})$/i, (m) => factors(Number(m[1]))],
  [/^(?:was ist )?(?:der )?(?:größte[rn]? gemeinsame[rn]? teiler|ggt) (?:von |aus )?(\d{1,9}) und (\d{1,9})$/i, (m) => `Der größte gemeinsame Teiler ist ${german(gcd(Number(m[1]), Number(m[2])))}.`],
  [/^(?:was ist )?(?:das )?(?:kleinstes?n? gemeinsames?n? vielfaches?|kgv) (?:von |aus )?(\d{1,7}) und (\d{1,7})$/i, (m) => { const by = gcd(Number(m[1]), Number(m[2])); return by ? `Das kleinste gemeinsame Vielfache ist ${german((Number(m[1]) * Number(m[2])) / by)}.` : null; }],
  [/^(?:(?:[Ww]as|[Ww]elche [Zz]ahl) ist |[Ww]as bedeutet )(?:die römische [Zz]ahl )?([IVXLCDM]{2,15})$/, (m) => fromRoman(m[1])],
  [/^(?:(?:was|welche zahl) ist )?(?:binär )?([01]{3,30}) (?:in|als) (?:dezimal|dezimalzahl|normal)$/i, (m) => `Das ist die ${german(parseInt(m[1], 2))}.`],
  [new RegExp(`^wie ?viel (?:benzin|sprit|diesel) (?:brauche ich )?(?:für|auf) ${N} ?(?:km|kilometer) (?:bei|mit) ${N} ?litern?(?: (?:auf|pro) (?:100|hundert)(?: km| kilometer)?)?$`, 'i'), (m) => `Ungefähr ${german((value(m[1]) * value(m[2])) / 100, 1)} Liter.`],
  [new RegExp(`^(?:(?:was|wie) ist (?:die |meine )?)?(?:geschwindigkeit (?:von |bei )?)${N} ?(?:km|kilometer) in ${N} ?stunden?$`, 'i'), (m) => (value(m[2]) ? `Das sind im Schnitt ${german(value(m[1]) / value(m[2]))} Kilometer pro Stunde.` : null)],
  [/^(?:(?:was|wie viel) ist )?(?:die (?:zahl|kreiszahl) )?pi(?: auf (\d{1,2}) (?:nachkomma)?stellen)?$/i, (m) => `Pi ist ${PI.slice(0, 2 + Math.min(Number(m[1] ?? 5) || 5, 13))} und hört nie auf.`],
  [/^(?:(?:was|wie) (?:ist|lautet) )?(?:die )?ableitung von (\d+(?:,\d+)?)? ?x(?: ?(?:hoch|\^) ?(\d{1,2}))?$/i, (m) => derived(m[1], m[2])],
  [/^(?:(?:was|wie) (?:ist|groß ist) )?(?:die )?zeit(?:verschiebung|unterschied) (?:nach|zu|in|mit) (?:der )?(\p{L}[\p{L} ]{2,20})$/iu, (m) => hoursAhead(m[1])],
];

export function school(said: string): string | null {
  const text = asked(said.replace(/ mal (?=\d)/g, ' x ')); // `asked` drops a "mal"
  for (const [pattern, tell] of RULES) {
    const m = text.match(pattern);
    const line = m && tell(m);
    if (line) return line;
  }
  return null;
}
