/** Holidays, weeks, weekdays and ages in German: worked out here, because an AI guesses at them. */
import { findWhen } from '../when';
import { asked, big } from './asked';

const DAY_MS = 86_400_000;
const MONTHS = ['januar', 'februar', 'märz', 'april', 'mai', 'juni', 'juli', 'august', 'september', 'oktober', 'november', 'dezember'];
const THURSDAY = 4;

const at = (year: number, month: number, day: number): Date => new Date(year, month - 1, day);
const plus = (date: Date, days: number): Date => new Date(date.getFullYear(), date.getMonth(), date.getDate() + days);
const midnight = (d: Date): number => Date.UTC(d.getFullYear(), d.getMonth(), d.getDate());
export const daysBetween = (from: Date, to: Date): number => Math.round((midnight(to) - midnight(from)) / DAY_MS);
const spoken = (d: Date): string => `${d.toLocaleDateString('de-DE', { weekday: 'long' })}, der ${d.toLocaleDateString('de-DE', { day: 'numeric', month: 'long', year: 'numeric' })}`;
export const onDay = (d: Date): string => `am ${spoken(d).replace(', der ', ', dem ')}`;
const inDays = (n: number): string => (n === 0 ? 'Das ist heute.' : n === 1 ? 'Das ist morgen.' : `Noch ${n} Tage.`);

/** Easter Sunday, the way Gauss worked it out. */
export function easter(year: number): Date {
  const a = year % 19, b = Math.floor(year / 100), c = year % 100;
  const h = (19 * a + b - Math.floor(b / 4) - Math.floor((b - Math.floor((b + 8) / 25) + 1) / 3) + 15) % 30;
  const l = (32 + 2 * (b % 4) + 2 * Math.floor(c / 4) - h - (c % 4)) % 7;
  const n = h + l - 7 * Math.floor((a + 11 * h + 22 * l) / 451) + 114;
  return at(year, Math.floor(n / 31), (n % 31) + 1);
}
const sundayFrom = (date: Date): Date => plus(date, (7 - date.getDay()) % 7);
const lastSunday = (year: number, month: number): Date => plus(at(year, month + 1, 0), -at(year, month + 1, 0).getDay());

type Feast = { shape: RegExp; name: string; on: (year: number) => Date; isFree?: boolean };
const fixed = (shape: RegExp, name: string, month: number, day: number, isFree = false): Feast => ({ shape, name, on: (y) => at(y, month, day), isFree });
const fromEaster = (shape: RegExp, name: string, days: number, isFree = false): Feast => ({ shape, name, on: (y) => plus(easter(y), days), isFree });
/** `isFree`: a holiday in all of Germany. */
const FEASTS: Feast[] = [
  fixed(/^neujahr$/i, 'Neujahr', 1, 1, true), fixed(/^(?:heilige )?drei könige$/i, 'Dreikönig', 1, 6), fixed(/^valentinstag$/i, 'Valentinstag', 2, 14), fixed(/^(?:weltfrauentag|frauentag)$/i, 'Der Frauentag', 3, 8),
  fromEaster(/^(?:rosenmontag|fasching|karneval)$/i, 'Rosenmontag', -48), fromEaster(/^aschermittwoch$/i, 'Aschermittwoch', -46), fromEaster(/^karfreitag$/i, 'Karfreitag', -2, true),
  fromEaster(/^(?:ostern|ostersonntag)$/i, 'Ostern', 0), fromEaster(/^ostermontag$/i, 'Ostermontag', 1, true), fixed(/^(?:tag der arbeit|(?:der )?(?:1\.|erste[rn]?) mai)$/i, 'Der Tag der Arbeit', 5, 1, true),
  fromEaster(/^(?:christi )?himmelfahrt$|^vatertag$/i, 'Christi Himmelfahrt', 39, true), { shape: /^muttertag$/i, name: 'Muttertag', on: (y) => plus(sundayFrom(at(y, 5, 1)), 7) },
  fromEaster(/^(?:pfingsten|pfingstsonntag)$/i, 'Pfingsten', 49), fromEaster(/^pfingstmontag$/i, 'Pfingstmontag', 50, true), fromEaster(/^fronleichnam$/i, 'Fronleichnam', 60),
  fixed(/^(?:tag der deutschen einheit|tag der einheit)$/i, 'Der Tag der Deutschen Einheit', 10, 3, true), fixed(/^(?:halloween|reformationstag)$/i, 'Halloween', 10, 31), fixed(/^allerheiligen$/i, 'Allerheiligen', 11, 1),
  { shape: /^(?:(?:der )?(?:1\.|erste) )?advent$/i, name: 'Der erste Advent', on: (y) => plus(sundayFrom(at(y, 12, 18)), -21) }, fixed(/^nikolaus$/i, 'Nikolaus', 12, 6), fixed(/^(?:heilig ?abend|weihnachten)$/i, 'Heiligabend', 12, 24),
  fixed(/^(?:1\.|erste[rn]?) weihnachts(?:feier)?tag$/i, 'Der erste Weihnachtstag', 12, 25, true), fixed(/^(?:2\.|zweite[rn]?) weihnachts(?:feier)?tag$/i, 'Der zweite Weihnachtstag', 12, 26, true), fixed(/^silvester$/i, 'Silvester', 12, 31),
  { shape: /^sommerzeit$/i, name: 'Die Umstellung auf Sommerzeit', on: (y) => lastSunday(y, 3) }, { shape: /^winterzeit$/i, name: 'Die Umstellung auf Winterzeit', on: (y) => lastSunday(y, 10) },
];
const next = (feast: Feast, now: Date): Date => (daysBetween(now, feast.on(now.getFullYear())) >= 0 ? feast.on(now.getFullYear()) : feast.on(now.getFullYear() + 1));
const feastOf = (word: string): Feast | undefined => FEASTS.find((f) => f.shape.test(word.trim().replace(/^(?:der|die|das|den|dem) /i, '')));

/** The next "Ostern" or "Heiligabend", or null when it is no such day. */
export const feastDay = (word: string, now: Date): Date | null => {
  const feast = feastOf(word);
  return feast ? next(feast, now) : null;
};

function whenIs(word: string, year: string | undefined, now: Date): string | null {
  const feast = feastOf(word);
  if (!feast) return null;
  const wanted = /^\d{4}$/.test(year ?? '') ? Number(year) : year ? now.getFullYear() + 1 : null;
  const date = wanted ? feast.on(wanted) : next(feast, now);
  const left = daysBetween(now, date);
  return `${feast.name} ${left < 0 ? 'war' : 'ist'} ${onDay(date)}.${left >= 0 ? ` ${inDays(left)}` : ''}`;
}

function nextHoliday(now: Date): string {
  const all = FEASTS.filter((f) => f.isFree).map((f) => ({ name: f.name, date: next(f, now) })).sort((a, b) => a.date.getTime() - b.date.getTime());
  const first = all[0];
  return `${first.name}, ${onDay(first.date)}. ${inDays(daysBetween(now, first.date))}`;
}

function isHoliday(word: string, now: Date): string | null {
  const date = /^heute$/i.test(word) ? now : findWhen(`${word} um 12 Uhr`, now)?.at;
  if (!date) return null;
  const feast = FEASTS.find((f) => f.isFree && daysBetween(f.on(date.getFullYear()), date) === 0);
  return feast ? `Ja, ${feast.name.replace(/^Der /, 'der ')}.` : 'Nein, kein bundesweiter Feiertag.';
}

/** The week's number as calendars print it: the first one has a Thursday in it. */
export function weekOf(date: Date): number {
  const thursday = plus(date, THURSDAY - (date.getDay() || 7));
  return Math.ceil((daysBetween(at(thursday.getFullYear(), 1, 1), thursday) + 1) / 7);
}

const DATE = String.raw`(\d{1,2})\.\s?(?:(\d{1,2})\.|(${MONTHS.join('|')}))\s?(\d{4})?`;
/** The day in the last four places of a match, this year when none was said. */
function dateIn(m: RegExpMatchArray, from: number, now: Date): Date | null {
  const month = m[from + 1] ? Number(m[from + 1]) : MONTHS.indexOf(m[from + 2].toLowerCase()) + 1;
  const date = at(m[from + 3] ? Number(m[from + 3]) : now.getFullYear(), month, Number(m[from]));
  return date.getMonth() === month - 1 && date.getDate() === Number(m[from]) ? date : null;
}

function weekday(date: Date | null, now: Date): string | null {
  return date && `${daysBetween(now, date) < 0 ? 'Das war ein' : 'Das ist ein'} ${date.toLocaleDateString('de-DE', { weekday: 'long' })}.`;
}
function since(date: Date | null, now: Date): string | null {
  if (!date) return null;
  const days = daysBetween(date, now);
  return days < 0 ? null : days === 0 ? 'Das ist heute.' : `Das ist ${days.toLocaleString('de-DE')} ${days === 1 ? 'Tag' : 'Tage'} her.`;
}
export function age(born: Date, now: Date): number {
  const isBefore = now.getMonth() < born.getMonth() || (now.getMonth() === born.getMonth() && now.getDate() < born.getDate());
  return now.getFullYear() - born.getFullYear() - (isBefore ? 1 : 0);
}
function ageOf(year: number, now: Date): string | null {
  const most = now.getFullYear() - year;
  return most < 0 || most > 130 ? null : `${most - 1} oder ${most}, je nachdem ob der Geburtstag dieses Jahr schon war.`;
}

function until(clock: string, now: Date): string | null {
  const when = findWhen(clock, now);
  if (!when?.timed || when.rest) return null;
  const minutes = Math.round((when.at.getTime() - now.getTime()) / 60_000);
  const [h, m] = [Math.floor(minutes / 60), minutes % 60];
  const parts = [h ? `${h} ${h === 1 ? 'Stunde' : 'Stunden'}` : '', m ? `${m} ${m === 1 ? 'Minute' : 'Minuten'}` : ''].filter(Boolean);
  return `Noch ${parts.join(' und ') || 'weniger als eine Minute'}.`;
}

function monthLength(name: string, year: string | undefined, now: Date): string {
  const [month, y] = [MONTHS.indexOf(name.toLowerCase()) + 1, year ? Number(year) : now.getFullYear()];
  return `Der ${big(name.toLowerCase())}${month === 2 ? ` ${y}` : ''} hat ${at(y, month + 1, 0).getDate()} Tage.`;
}
const isLeap = (y: number): boolean => at(y, 3, 0).getDate() === 29;

const LENGTHS: Record<string, number> = { sekunden: 1, minuten: 60, stunden: 3600, tage: 86_400, wochen: 604_800 };
const WHOLE: Record<string, number> = { minute: 60, stunde: 3600, tag: 86_400, woche: 604_800, jahr: 31_536_000 };
function inOne(small: string, whole: string): string | null {
  const n = WHOLE[whole.toLowerCase()] / LENGTHS[small.toLowerCase()];
  return n > 1 ? `${n.toLocaleString('de-DE', { maximumFractionDigits: 0 })} ${big(small.toLowerCase())}.` : null;
}

type Rule = [RegExp, (m: RegExpMatchArray, now: Date) => string | null];
const RULES: Rule[] = [
  [/^wann (?:ist|sind|war|haben wir)(?: in diesem jahr| dieses jahr)? (.{3,40}?)(?: (nächstes jahr|\d{4}|dieses jahr))?$/i, (m, now) => whenIs(m[1], /dieses/i.test(m[2] ?? '') ? undefined : m[2], now)],
  [/^wann (?:wird|werden) (?:die uhr(?:en)?|die zeit) (?:um|vor|zurück)gestellt$|^wann ist (?:die )?zeitumstellung$/i, (_, now) => [whenIs('sommerzeit', undefined, now), whenIs('winterzeit', undefined, now)].join(' ')],
  [/^(?:wann ist|was ist|welche[rs]? ist) (?:der|unser) nächster? feiertag$|^nächster feiertag$|^wann (?:haben wir|ist) (?:wieder )?(?:ein(?:en)? )?feiertag$/i, (_, now) => nextHoliday(now)],
  [/^(?:was ist (heute|morgen) für ein feiertag|welcher feiertag ist (heute|morgen)|haben wir (heute|morgen) (?:einen )?feiertag)$/i, (m, now) => isHoliday(m[1] ?? m[2] ?? m[3], now)],
  [/^ist (heute|morgen|übermorgen|(?:am )?\p{L}+tag|am mittwoch)(?: ein)? feiertag$/iu, (m, now) => isHoliday(m[1], now)],
  [/^(?:(?:in )?welche[r]? (?:kalender)?woche (?:haben|sind|ist)(?: wir| es)?(?: gerade| jetzt| heute)?|(?:aktuelle )?kalenderwoche|was für eine (?:kalender)?woche (?:haben|ist) (?:wir|es))$/i, (_, now) => `Wir haben Kalenderwoche ${weekOf(now)}.`],
  [new RegExp(`^(?:welche[rn]? (?:wochen)?tag|was für ein (?:wochen)?tag) (?:ist|war|wird|fällt auf)(?: der| den| am)? ${DATE}$`, 'i'), (m, now) => weekday(dateIn(m, 1, now), now)],
  [/^(?:welches datum|was für ein datum|der wievielte) (?:ist|haben wir|war) (?:am )?((?:nächsten |kommenden |diesen )?\p{L}+tag|(?:nächsten |kommenden )?mittwoch|morgen|übermorgen)$/iu, (m, now) => { const on = findWhen(`${m[1]} um 12 Uhr`, now)?.at; return on ? `${big(spoken(on))}.` : null; }],
  [new RegExp(`^auf welchen (?:wochen)?tag fällt (?:der )?${DATE}$`, 'i'), (m, now) => weekday(dateIn(m, 1, now), now)],
  [new RegExp(`^wie ?viele? tage (?:sind|ist|ist es)(?: es)? (?:her )?(?:seit )?(?:dem |den |der )?${DATE}(?: vergangen| her)?$`, 'i'), (m, now) => since(dateIn(m, 1, now), now)],
  [new RegExp(`^wie lange ist (?:der )?${DATE} her$`, 'i'), (m, now) => since(dateIn(m, 1, now), now)],
  [new RegExp(`^wie alt (?:bin ich|ist (?:man|jemand|einer))?,? ?(?:wenn (?:ich|man|er|sie) )?(?:der )?(?:am )?${DATE} geboren(?: (?:bin|ist|wurde))?$`, 'i'), (m, now) => {
    const born = m[4] ? dateIn(m, 1, now) : null;
    return born && born < now ? `${age(born, now)} Jahre.` : null;
  }],
  [/^wie alt (?:bin ich|ist (?:man|jemand|einer))?,? ?(?:wenn (?:ich|man|er|sie) )?(?:der )?(?:im jahr )?((?:19|20)\d{2}) geboren(?: (?:bin|ist|wurde))?$/i, (m, now) => ageOf(Number(m[1]), now)],
  [new RegExp(`^wie ?viele? tage hat (?:der |ein )?(${MONTHS.join('|')})(?: (\\d{4}))?$`, 'i'), (m, now) => monthLength(m[1], m[2], now)],
  [/^ist (?:(\d{4})|dieses jahr|(nächstes jahr)) ein schaltjahr$/i, (m, now) => (isLeap(m[1] ? Number(m[1]) : now.getFullYear() + (m[2] ? 1 : 0)) ? 'Ja, der Februar hat 29 Tage.' : 'Nein.')],
  [/^(?:wie ?viele?) (sekunden|minuten|stunden|tage|wochen) (?:hat|sind) (?:ein|eine|in einem|in einer) (minute|stunde|tag|woche|jahr)$/i, (m) => inOne(m[1], m[2])],
  [/^wie lange (?:ist es |dauert es |sind es )?(?:noch )?bis ((?:halb |viertel (?:vor|nach) )?\d{1,2}(?:[:.]\d{2})?(?: uhr(?: \d{1,2})?)?)$/i, (m, now) => until(/uhr/i.test(m[1]) || /halb|viertel/i.test(m[1]) ? `um ${m[1]}` : `um ${m[1]} Uhr`, now)],
];

export function dates(said: string, now = new Date()): string | null {
  const text = asked(said);
  for (const [shape, answer] of RULES) {
    const m = text.match(shape);
    const found = m && answer(m, now);
    if (found) return found;
  }
  return null;
}
