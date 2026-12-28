/** Dates, units and a random number in German: answered at once. A small AI gets these wrong. */
import { feastDay } from './instant/dates';
import { findWhen } from './when';

const PLACES = 2;
const DAY_MS = 24 * 3600_000;
const AHEAD: Record<string, number> = { gestern: -1, heute: 0, morgen: 1, übermorgen: 2 };
const FEASTS: Record<string, string> = { silvester: '31.12.', weihnachten: '24.12.', heiligabend: '24.12.', neujahr: '1.1.', nikolaus: '6.12.', halloween: '31.10.', valentinstag: '14.2.' };

type Unit = { name: string; kind: string; of: number };
const unit = (name: string, kind: string, of: number): Unit => ({ name, kind, of });
/** `of`: metres, grams, litres, metres per second. */
const UNITS: [RegExp, Unit][] = [
  [/^(?:km|kilometern?)$/i, unit('Kilometer', 'way', 1000)], [/^(?:m|metern?)$/i, unit('Meter', 'way', 1)], [/^(?:cm|zentimetern?)$/i, unit('Zentimeter', 'way', 0.01)],
  [/^(?:mm|millimetern?)$/i, unit('Millimeter', 'way', 0.001)], [/^meilen?$/i, unit('Meilen', 'way', 1609.344)], [/^zoll$/i, unit('Zoll', 'way', 0.0254)], [/^(?:fuß|fuss)$/i, unit('Fuß', 'way', 0.3048)],
  [/^(?:kg|kilo|kilogramm)$/i, unit('Kilogramm', 'weight', 1000)], [/^(?:g|gramm)$/i, unit('Gramm', 'weight', 1)], [/^pfund$/i, unit('Pfund', 'weight', 500)], [/^tonnen?$/i, unit('Tonnen', 'weight', 1e6)],
  [/^(?:l|litern?)$/i, unit('Liter', 'volume', 1)], [/^(?:ml|millilitern?)$/i, unit('Milliliter', 'volume', 0.001)],
  [/^gallonen?$/i, unit('Gallonen', 'volume', 3.785)], [/^(?:el|esslöffeln?)$/i, unit('Esslöffel', 'volume', 0.015)], [/^(?:tl|teelöffeln?)$/i, unit('Teelöffel', 'volume', 0.005)], [/^unzen?$/i, unit('Unzen', 'weight', 28.35)],
  [/^sekunden?$/i, unit('Sekunden', 'time', 1)], [/^minuten?$/i, unit('Minuten', 'time', 60)], [/^stunden?$/i, unit('Stunden', 'time', 3600)], [/^tagen?$/i, unit('Tage', 'time', 86_400)], [/^wochen?$/i, unit('Wochen', 'time', 604_800)],
  [/^(?:grad )?celsius$|^grad$/i, unit('Grad Celsius', 'heat', 1)], [/^(?:grad )?fahrenheit$/i, unit('Grad Fahrenheit', 'heat', 1)],
];
const find = (word: string): Unit | undefined => UNITS.find(([shape]) => shape.test(word))?.[1];
const german = (n: number): string => n.toLocaleString('de-DE', { maximumFractionDigits: PLACES });

function convert(amount: string, from: string, to: string): string | null {
  const [a, b] = [find(from), find(to)];
  const n = Number(amount.replace(/\./g, '').replace(',', '.'));
  if (!a || !b || a.kind !== b.kind || !Number.isFinite(n)) return null;
  const heat = a === b ? n : a.name.endsWith('Celsius') ? n * 1.8 + 32 : (n - 32) / 1.8;
  return `${german(n)} ${a.name} sind ${german(a.kind === 'heat' ? heat : (n * a.of) / b.of)} ${b.name}.`;
}

function dayIs(word: string, now: Date): string {
  const at = new Date(now.getFullYear(), now.getMonth(), now.getDate() + AHEAD[word.toLowerCase()]);
  const name = word.charAt(0).toUpperCase() + word.slice(1).toLowerCase();
  return `${name} ${AHEAD[word.toLowerCase()] < 0 ? 'war' : 'ist'} ${at.toLocaleDateString('de-DE', { weekday: 'long' })}, der ${at.toLocaleDateString('de-DE', { day: 'numeric', month: 'long', year: 'numeric' })}.`;
}

function daysUntil(what: string, now: Date): string | null {
  const feast = FEASTS[what.toLowerCase()] ? null : feastDay(what, now);
  const when = feast ? { at: feast, rest: '' } : findWhen(`am ${FEASTS[what.toLowerCase()] ?? what} um 23:59`, now);
  if (!when || when.rest) return null;
  const midnight = (d: Date): number => Date.UTC(d.getFullYear(), d.getMonth(), d.getDate());
  const days = Math.round((midnight(when.at) - midnight(now)) / DAY_MS);
  return days ? `Noch ${days} ${days === 1 ? 'Tag' : 'Tage'}.` : 'Das ist heute.';
}

function between(a: number, b: number): string {
  const [low, high] = [Math.min(a, b), Math.max(a, b)];
  return `${low + Math.floor(Math.random() * (high - low + 1))}.`;
}

/** Time zone, and what people call the places in it. */
const CLOCKS: [zone: string, places: string][] = [
  ['Europe/Berlin', 'berlin|deutschland|hamburg|münchen|köln|frankfurt|rom|italien|mailand|paris|frankreich|madrid|spanien|barcelona|mallorca|wien|österreich|zürich|der schweiz|amsterdam|den niederlanden|holland|brüssel|belgien|prag|warschau|polen|budapest|ungarn|kopenhagen|dänemark|stockholm|schweden|oslo|norwegen|kroatien|zagreb|serbien|belgrad|albanien|dem kosovo|bosnien'],
  ['Europe/London', 'london|england|großbritannien|irland|dublin|schottland|portugal|lissabon'], ['Atlantic/Canary', 'teneriffa|gran canaria|den kanaren|fuerteventura'], ['Atlantic/Reykjavik', 'island|reykjavik'],
  ['Europe/Athens', 'athen|griechenland|kreta|finnland|helsinki|rumänien|bulgarien'], ['Europe/Kyiv', 'kiew|der ukraine'], ['Europe/Istanbul', 'istanbul|der türkei|ankara|antalya'], ['Europe/Moscow', 'moskau|russland'], ['Africa/Cairo', 'kairo|ägypten'], ['Africa/Casablanca', 'marokko|marrakesch'], ['Africa/Johannesburg', 'südafrika|kapstadt'], ['Africa/Lagos', 'nigeria'],
  ['Asia/Dubai', 'dubai|abu dhabi|den emiraten'], ['Asia/Riyadh', 'saudi-arabien|saudi arabien|katar|dem irak'], ['Asia/Tehran', 'dem iran|teheran'], ['Asia/Kabul', 'afghanistan|kabul'], ['Asia/Karachi', 'pakistan'], ['Asia/Kolkata', 'indien|delhi|mumbai'], ['Asia/Bangkok', 'thailand|bangkok|phuket|vietnam'], ['Asia/Singapore', 'singapur|bali|malaysia'], ['Asia/Manila', 'den philippinen|manila'], ['Asia/Shanghai', 'china|peking|shanghai|hongkong'], ['Asia/Seoul', 'südkorea|korea|seoul'], ['Asia/Tokyo', 'japan|tokio'],
  ['Australia/Sydney', 'australien|sydney|melbourne'], ['Pacific/Auckland', 'neuseeland'], ['Pacific/Honolulu', 'hawaii'], ['America/New_York', 'new york|miami|florida|washington|boston|toronto|atlanta'], ['America/Chicago', 'chicago|texas|houston|dallas'], ['America/Denver', 'denver'], ['America/Los_Angeles', 'los angeles|la|las vegas|san francisco|kalifornien|seattle|vancouver'], ['America/Mexico_City', 'mexiko'], ['America/Sao_Paulo', 'brasilien|rio|rio de janeiro|são paulo'], ['America/Argentina/Buenos_Aires', 'argentinien|buenos aires'], ['America/Bogota', 'kolumbien'],
];
const zoneOf = (place: string): string | undefined => CLOCKS.find(([, places]) => places.split('|').includes(place))?.[0];
function clockIn(place: string, now: Date): string | null {
  const zone = zoneOf(place.toLowerCase());
  const name = place.replace(/(?<![\p{L}])\p{L}/gu, (c) => c.toUpperCase()).replace(/^De([rmn]) /, 'de$1 ');
  return zone ? `In ${name} ist es ${now.toLocaleTimeString('de-DE', { hour: 'numeric', minute: '2-digit', timeZone: zone })} Uhr.` : null;
}

const AMOUNT = String.raw`(\d+(?:[.,]\d+)*)`;
const RULES: [RegExp, (m: RegExpMatchArray, now: Date) => string | null][] = [
  [new RegExp(`^wie ?viele? (\\p{L}+) (?:hat|haben|sind) (?:eine?m?|${AMOUNT}) (\\p{L}+)$`, 'iu'), (m) => convert(m[2] ?? '1', m[3], m[1])],
  [/^(?:wie spät ist es|wie ?viel uhr ist es|uhrzeit)(?: gerade| jetzt)? in (.{3,30})$/i, (m, now) => clockIn(m[1], now)],
  [/^(?:welche[rs]? (?:tag|datum|wochentag)|was) (?:ist|war|haben wir) (gestern|heute|morgen|übermorgen)(?: für ein (?:tag|datum))?$/i, (m, now) => dayIs(m[1], now)],
  [/^(?:wie ?viele? tage|wie lange) (?:(?:sind|ist|dauert) (?:es )?)?(?:noch )?bis (?:zu[mr]? |nach )?(.{2,30})$/i, (m, now) => daysUntil(m[1], now)],
  [new RegExp(`^(?:wie ?viel|was) (?:ist|sind) ${AMOUNT} ((?:grad )?\\p{L}+) in ((?:grad )?\\p{L}+)$`, 'iu'), (m) => convert(m[1], m[2], m[3])],
  [new RegExp(`^(?:rechne )?${AMOUNT} ((?:grad )?\\p{L}+) in ((?:grad )?\\p{L}+)(?: um)?$`, 'iu'), (m) => convert(m[1], m[2], m[3])],
  [new RegExp(`^wie ?viele? ((?:grad )?\\p{L}+) (?:ist|sind|hat|haben) ${AMOUNT} ((?:grad )?\\p{L}+)$`, 'iu'), (m) => convert(m[2], m[3], m[1])],
  [/^(?:(?:nenn|gib|sag)e? (?:mir )?)?(?:eine )?(?:zufallszahl|zufällige zahl|zahl) (?:zwischen|von) (\d{1,9}) (?:und|bis) (\d{1,9})$/i, (m) => between(Number(m[1]), Number(m[2]))],
];

export function facts(said: string, now = new Date()): string | null {
  const text = said.trim().replace(/^(?:(?:hey|ok|okay)\s+)?(?:(?:reaper|jarvis)[\s,.!]+)?/i, '').replace(/[\s.!?]+$/, '').replace(/\s+(?:bitte|mal)(?=\s|$)/gi, '');
  for (const [pattern, answer] of RULES) {
    const m = text.match(pattern);
    const found = m && answer(m, now);
    if (found) return found;
  }
  return null;
}
