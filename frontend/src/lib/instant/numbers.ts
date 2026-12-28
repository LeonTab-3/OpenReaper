/** Tips, splitting the bill, BMI, star signs, the clock in three hours: worked out here, because a small AI is bad at it. */
import { NUMBERS, seconds, SPAN } from '../commandsDe';
import { asked } from './asked';

const AMOUNT = String.raw`(\d+(?:[.,]\d+)?)`;
const EURO = String.raw`${AMOUNT} ?(?:euro|€)`;
const TIP = 0.1;
const value = (text: string): number => Number(text.replace(',', '.'));
const money = (n: number): string => `${n.toLocaleString('de-DE', { minimumFractionDigits: Number.isInteger(n) ? 0 : 2, maximumFractionDigits: 2 })} Euro`;
const plain = (n: number): string => n.toLocaleString('de-DE', { maximumFractionDigits: 1 });

function tip(bill: number): string {
  const cents = Math.round(bill * TIP * 100);
  return `Zehn Prozent sind ${money(cents / 100)}. Rund ${money(Math.ceil((Math.round(bill * 100) + cents) / 100))} insgesamt.`;
}

function cheaper(price: number, percent: number): string {
  const off = Math.round(price * percent) / 100;
  return `Du sparst ${money(off)} und zahlst ${money(Math.round((price - off) * 100) / 100)}.`;
}

function shared(bill: number, people: number): string | null {
  return people > 0 ? `${money(Math.ceil(Math.round(bill * 100) / people) / 100)} für jeden.` : null;
}

function bmi(kilos: number, height: number): string | null {
  const metres = height > 3 ? height / 100 : height;
  if (kilos < 20 || kilos > 400 || metres < 1 || metres > 2.5) return null;
  const n = kilos / metres ** 2;
  const range = n < 18.5 ? 'unter dem Normalbereich' : n < 25 ? 'im Normalbereich' : n < 30 ? 'etwas über dem Normalbereich' : 'über dem Normalbereich';
  return `Der BMI ist ${plain(n)}, das liegt für Erwachsene ${range}. Muskeln zählt er nicht extra.`;
}

/** The last day of each sign, month by month. */
const SIGNS: [number, string][] = [[20, 'Steinbock'], [19, 'Wassermann'], [20, 'Fische'], [20, 'Widder'], [20, 'Stier'], [21, 'Zwillinge'], [22, 'Krebs'], [23, 'Löwe'], [23, 'Jungfrau'], [23, 'Waage'], [22, 'Skorpion'], [21, 'Schütze']];
const MONTHS = ['januar', 'februar', 'märz', 'april', 'mai', 'juni', 'juli', 'august', 'september', 'oktober', 'november', 'dezember'];
function sign(day: number, month: number): string | null {
  if (day < 1 || day > 31 || month < 0 || month > 11) return null;
  return `${(day <= SIGNS[month][0] ? SIGNS[month] : SIGNS[(month + 1) % 12])[1]}.`;
}

function clockAfter(span: string, isPast: boolean, now: Date): string | null {
  const s = seconds(span);
  if (!s) return null;
  const at = new Date(now.getTime() + (isPast ? -s : s) * 1000);
  return `${isPast ? 'Da war' : 'Dann ist'} es ${at.getHours()}:${String(at.getMinutes()).padStart(2, '0')} Uhr.`;
}

const VAT = 19;
function vatIn(gross: number): string {
  const net = Math.round((gross * 10_000) / (100 + VAT)) / 100;
  return `Bei ${VAT} Prozent stecken ${money(Math.round((gross - net) * 100) / 100)} Mehrwertsteuer drin, netto sind es ${money(net)}.`;
}
function vatOn(rate: number, net: number): string {
  const tax = Math.round(net * rate) / 100;
  return `${money(tax)} Mehrwertsteuer, zusammen ${money(net + tax)}.`;
}

const HOURS_A_MONTH = (40 * 52) / 12;
const [CM_A_FOOT, CM_AN_INCH] = [30.48, 2.54];
const RULES: [RegExp, (m: RegExpMatchArray, now: Date) => string | null][] = [
  [new RegExp(`^(?:wie ?viel (?:sind|ist|verdiene ich bei) |was sind )?${EURO} (?:die|pro|in der) stunde (?:im|pro) monat$`, 'i'), (m) => `Bei 40 Stunden in der Woche rund ${Math.round(value(m[1]) * HOURS_A_MONTH).toLocaleString('de-DE')} Euro im Monat, vor Steuern.`],
  [/^wie ?viele? (?:mb|megabyte) (?:hat|sind|ist) (?:ein|1) (?:gb|gigabyte)$/i, () => '1.000 Megabyte. Computer rechnen oft mit 1.024.'],
  [/^wie ?viele? (?:gb|gigabyte) (?:hat|sind|ist) (?:ein|1) (?:tb|terabyte)$/i, () => '1.000 Gigabyte. Computer rechnen oft mit 1.024.'],
  [/^(?:wie (?:viel|groß) (?:ist|sind) |was sind )?(\d) ?(?:fuß|ft|feet) ?(\d{1,2})(?: zoll)? in (?:zentimetern?|cm|metern?)$/i, (m) => `Das sind ${Math.round(Number(m[1]) * CM_A_FOOT + Number(m[2]) * CM_AN_INCH)} Zentimeter.`],
  [new RegExp(`^(?:wie ?viel )?trinkgeld (?:gebe ich |gibt man )?(?:bei|für|auf|von) ${EURO}$`, 'i'), (m) => tip(value(m[1]))],
  [new RegExp(`^(?:(?:rechne?|was sind|wie ?viel (?:sind|ist)) )?(\\d{1,2}) ?(?:prozent|%) (?:rabatt|nachlass|reduziert) (?:auf|von|bei) ${EURO}$`, 'i'), (m) => cheaper(value(m[2]), Number(m[1]))],
  [new RegExp(`^(?:(?:rechne?|was sind|wie ?viel (?:sind|ist)) )?${EURO} (?:minus|abzüglich|mit) (\\d{1,2}) ?(?:prozent|%)(?: rabatt)?$`, 'i'), (m) => cheaper(value(m[1]), Number(m[2]))],
  [new RegExp(`^(?:(?:rechne?|was sind|wie ?viel sind) )?(\\d{1,2}) ?(?:prozent|%) (?:mehrwertsteuer|mwst|umsatzsteuer) (?:auf|von|bei) ${EURO}?(?: drauf)?$`, 'i'), (m) => vatOn(Number(m[1]), value(m[2]))],
  [new RegExp(`^wie ?viel (?:mehrwertsteuer|mwst|umsatzsteuer) (?:ist|sind|steckt|stecken) in ${EURO}$`, 'i'), (m) => vatIn(value(m[1]))],
  [new RegExp(`^(?:teile?|rechne?) ${EURO} (?:durch|auf|für|unter) (\\d{1,3})(?: (?:leute|personen|freunde|mann))?(?: auf)?$`, 'i'), (m) => shared(value(m[1]), Number(m[2]))],
  [/^teile? durch (\d+(?:,\d+)?) die (\d+(?:,\d+)?)$/i, (m) => (value(m[1]) ? `${(value(m[2]) / value(m[1])).toLocaleString('de-DE', { maximumFractionDigits: 2 })}.` : null)],
  [new RegExp(`^(?:(?:was|wie) ist (?:mein|der) )?bmi (?:bei|mit|von) ${AMOUNT} ?(?:kilo|kg|kilogramm)?(?: und| bei|,)? ${AMOUNT} ?(?:m|meter|cm|zentimeter)?(?: größe)?$`, 'i'), (m) => bmi(value(m[1]), value(m[2]))],
  [new RegExp(`^(?:welches |was für ein )?sternzeichen(?: (?:ist|hat|bin|habe|ich|man|jemand|der|am|vom))* (\\d{1,2})\\. ?(?:(\\d{1,2})\\.?|(${MONTHS.join('|')}))$`, 'i'), (m) => sign(Number(m[1]), m[2] ? Number(m[2]) - 1 : MONTHS.indexOf(m[3].toLowerCase()))],
  [new RegExp(`^was ist (in|vor) ${SPAN} für eine uhrzeit$`, 'i'), (m, now) => clockAfter(m[2], /vor/i.test(m[1]), now)],
  [new RegExp(`^(?:wie ?viel uhr|wie spät) (?:ist|war|wird|haben wir) ?(?:es )?(in|vor) ${SPAN}$`, 'i'), (m, now) => clockAfter(m[2], /vor/i.test(m[1]), now)],
];

const TOO_SHORT = /^(?:ein|eine|einen|einer|null)$/i;
/** "Zähl bis zehn": the counting rules only know digits. */
export const digits = (text: string): string =>
  text.replace(/\p{L}+/gu, (word) => {
    const n = TOO_SHORT.test(word) ? undefined : NUMBERS[word.toLowerCase()];
    return n !== undefined && Number.isInteger(n) ? String(n) : word;
  });

export function numbers(said: string, now = new Date()): string | null {
  const text = asked(said);
  for (const [shape, answer] of RULES) {
    const m = text.match(shape);
    const found = m && answer(m, now);
    if (found) return found;
  }
  return null;
}
