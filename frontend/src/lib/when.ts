/** Finds a day and a time in a German (or simple English) sentence: "am Freitag um 15 Uhr Zahnarzt". */
import { NUMBERS } from './numberWords';

export type When = { at: Date; rest: string; timed: boolean };

const HOURS: Record<string, number> = { eins: 1, ein: 1, zwei: 2, drei: 3, vier: 4, fünf: 5, sechs: 6, sieben: 7, acht: 8, neun: 9, zehn: 10, elf: 11, zwölf: 12 };
const DAYS = ['sonntag', 'montag', 'dienstag', 'mittwoch', 'donnerstag', 'freitag', 'samstag'];
const MONTHS = ['januar', 'februar', 'märz', 'april', 'mai', 'juni', 'juli', 'august', 'september', 'oktober', 'november', 'dezember'];
const HOUR = `\\d{1,2}|${Object.keys(HOURS).join('|')}`;
export const DAWN_ENDS = 7; // "um drei" is the afternoon, unless you say "früh"
const DEFAULT_HOUR = 9; // "morgen Müll rausbringen"
const PART_HOURS: [RegExp, number][] = [[/^(?:früh|morgens)/i, 8], [/^vormittag/i, 10], [/^mittag/i, 12], [/^nachmittag/i, 15], [/^abend/i, 19], [/^nacht/i, 22]]; // "heute Abend"
const STEPS: Record<string, number> = { fünf: 5, zehn: 10, zwanzig: 20 };

type Clock = { hour: number; minute: number };
type Found<T> = { value: T; rest: string } | null;

const PART = /\b(morgens|früh|vormittags?|mittags?|nachmittags?|abends?|nachts?|am|pm)\b/i;

function cut<T>(text: string, pattern: RegExp, read: (m: RegExpMatchArray) => T | null): Found<T> {
  const m = text.match(pattern);
  const value = m && read(m);
  return m && value !== null ? { value: value as T, rest: `${text.slice(0, m.index)} ${text.slice(m.index! + m[0].length)}` } : null;
}

const number = (word: string): number => HOURS[word.toLowerCase()] ?? Number(word);

function clock(text: string, part: string): Found<Clock> {
  const of = (hour: number, minute: number, exact: boolean): Clock | null => {
    if (hour > 23 || minute > 59) return null;
    if (/^(nachmittag|abend|pm)/i.test(part) && hour < 12) return { hour: hour + 12, minute };
    const early = /^(morgens|früh|vormittag|nacht|am$)/i.test(part);
    return { hour: !exact && !early && hour > 0 && hour < DAWN_ENDS ? hour + 12 : hour, minute };
  };
  /** "fünf vor sieben", "zehn nach halb acht". */
  const near = (step: string, way: string, half: string | undefined, hour: string): Clock | null => {
    const minutes = (number(hour) * 60 + (half ? -30 : 0) + (STEPS[step.toLowerCase()] ?? Number(step)) * (/vor/i.test(way) ? -1 : 1) + 1440) % 1440;
    return number(hour) > 23 ? null : of(Math.floor(minutes / 60), minutes % 60, false);
  };
  return (
    cut(text, new RegExp(`\\b(?:um |auf )?(\\d{1,2}|fünf|zehn|zwanzig) (?:minuten )?(nach|vor) (halb )?(${HOUR})\\b(?: uhr\\b)?`, 'i'), (m) => (Number(m[1]) > 29 ? null : near(m[1], m[2], m[3], m[4]))) ??
    cut(text, new RegExp(`\\b(?:um |auf )?halb (${HOUR})\\b`, 'i'), (m) => of((number(m[1]) + 23) % 24, 30, false)) ??
    cut(text, new RegExp(`\\b(?:um |auf )?viertel (nach|vor) (${HOUR})\\b`, 'i'), (m) => (/nach/i.test(m[1]) ? of(number(m[2]), 15, false) : of((number(m[2]) + 23) % 24, 45, false))) ??
    cut(text, new RegExp(`\\b(?:um |auf )?(drei ?)?viertel (${HOUR})\\b(?! ?stunde)`, 'i'), (m) => of((number(m[2]) + 23) % 24, m[1] ? 45 : 15, false)) ?? // "viertel sieben" is 6:15
    cut(text, /(?:\b(?:um|auf|at) )?\b(\d{1,2}):(\d{2})\b(?: uhr\b)?/i, (m) => of(Number(m[1]), Number(m[2]), true)) ??
    cut(text, new RegExp(`(?:\\b(?:um|auf) )?\\b(${HOUR}) uhr\\b(?: (\\d{1,2})\\b)?`, 'i'), (m) => of(number(m[1]), Number(m[2] ?? 0), /^\d/.test(m[1]))) ??
    cut(text, new RegExp(`\\b(?:um|at) (${HOUR})(?![\\w.:])`, 'i'), (m) => of(number(m[1]), 0, false))
  );
}

const plus = (now: Date, days: number): Date => new Date(now.getFullYear(), now.getMonth(), now.getDate() + days);

/** "am 15.": this month, or the next one that has such a day. */
function monthDay(now: Date, wanted: number): Date | null {
  if (wanted < 1 || wanted > 31) return null;
  const months = [0, 1, 2].map((n) => new Date(now.getFullYear(), now.getMonth() + n, wanted));
  return months.find((at) => at.getDate() === wanted && at >= plus(now, 0)) ?? null;
}

/** "in drei Tagen", "in einem Monat". */
const ahead = (now: Date, n: number, unit: string): Date => {
  if (!/^monat/i.test(unit)) return plus(now, n * (/^woche/i.test(unit) ? 7 : 1));
  const last = new Date(now.getFullYear(), now.getMonth() + n + 1, 0).getDate(); // a month after 31 January is the end of February
  return new Date(now.getFullYear(), now.getMonth() + n, Math.min(now.getDate(), last));
};

/** That day this year, or next year when it is over. */
function date(now: Date, day: number, month: number, year?: number): Date | null {
  const of = (y: number) => new Date(y, month, day);
  const at = of(year ?? now.getFullYear());
  if (at.getMonth() !== month) return null; // 31 February
  return !year && at < plus(now, 0) ? of(now.getFullYear() + 1) : at;
}

const NEXT_WEEK = new RegExp(`(?<![\\p{L}])(?:(?:nächste|kommende) woche (?:am )?(${DAYS.join('|')})|(?:am )?(${DAYS.join('|')}) (?:in der )?(?:nächste[rn]?|kommende[rn]?) woche)(?![\\p{L}])`, 'iu');
function day(text: string, now: Date): Found<Date> {
  return (
    cut(text, /\b(?:am |den )?(\d{1,2})\.\s?(\d{1,2})\.(?:\s?(20\d{2}))?/i, (m) => (Number(m[2]) < 13 ? date(now, Number(m[1]), Number(m[2]) - 1, m[3] ? Number(m[3]) : undefined) : null)) ??
    cut(text, new RegExp(`\\b(?:am |den )?(\\d{1,2})(?:\\. ?| )(${MONTHS.join('|')})(?: (20\\d{2}))?\\b`, 'i'), (m) => date(now, Number(m[1]), MONTHS.indexOf(m[2].toLowerCase()), m[3] ? Number(m[3]) : undefined)) ??
    cut(text, /\b(?:am|zum) (\d{1,2})\.(?!\s?\d)(?= |$)/i, (m) => monthDay(now, Number(m[1]))) ??
    cut(text, new RegExp(`(?<![\\p{L}])in (\\d{1,3}|eine[rm]?|${Object.keys(HOURS).join('|')}) (tag|woche|monat)(?:en|e|n)?(?![\\p{L}])`, 'iu'), (m) => ahead(now, /^ein/i.test(m[1]) ? 1 : number(m[1]), m[2])) ??
    cut(text, /(?<![\p{L}])übermorgen\b/iu, () => plus(now, 2)) ??
    cut(text, NEXT_WEEK, (m) => plus(now, ((8 - now.getDay()) % 7 || 7) + ((DAYS.indexOf((m[1] ?? m[2]).toLowerCase()) + 6) % 7))) ??
    cut(text, new RegExp(`\\b(?:am |nächsten |kommenden )*(${DAYS.join('|')})\\b`, 'i'), (m) => plus(now, (DAYS.indexOf(m[1].toLowerCase()) - now.getDay() + 7) % 7 || 7)) ??
    cut(text, /\b(?:morgen|tomorrow)\b/i, () => plus(now, 1)) ??
    cut(text, /\b(?:heute|today)\b/i, () => plus(now, 0))
  );
}

const DAY_MS = 24 * 3600_000;

/** "sechs uhr dreißig", "zwanzig uhr": hours and minutes in words become numbers. Small minutes stay words: "um 8 uhr zwei Tabletten". */
const TWO_DIGITS = Object.entries(NUMBERS).filter(([, n]) => Number.isInteger(n) && n >= 10 && n < 60).map(([word]) => word).join('|');
const LATE_HOURS = Object.entries(NUMBERS).filter(([, n]) => n > 12 && n < 24).map(([word]) => word).join('|');
const HOUR_WORD = new RegExp(`(?<!\\p{L})(${LATE_HOURS})(?= uhr(?!\\p{L}))`, 'giu');
const MINUTE_WORD = new RegExp(`(?<= uhr )(${TWO_DIGITS})(?!\\p{L})`, 'giu');
const digits = (text: string): string => text.replace(HOUR_WORD, (word) => String(NUMBERS[word.toLowerCase()])).replace(MINUTE_WORD, (word) => String(NUMBERS[word.toLowerCase()]));

export function findWhen(spoken: string, now = new Date()): When | null {
  const text = digits(spoken);
  const on = day(text, now);
  if (!on && /\b\d{1,2}\. ?\d{1,2}\./.test(text)) return null; // a day that doesn't exist
  const part = (on?.rest ?? text).match(PART)?.[1] ?? '';
  const without = (on?.rest ?? text).replace(/\b(?:am )?(?:morgens|früh|vormittags?|mittags?|nachmittags?|abends?|nachts?)\b/i, ' ');
  const time = clock(without, part);
  if (!on && !time) return null;
  if (!time && /\b(?:um|at) \d/i.test(without)) return null; // a time that doesn't exist
  const { hour, minute } = time?.value ?? { hour: PART_HOURS.find(([shape]) => shape.test(part))?.[1] ?? DEFAULT_HOUR, minute: 0 };
  const base = on?.value ?? plus(now, 0);
  const at = new Date(base.getFullYear(), base.getMonth(), base.getDate(), hour, minute);
  const next = !on && at <= now ? new Date(at.getTime() + DAY_MS) : at;
  if (next <= now) return null;
  return { at: next, timed: !!time, rest: (time?.rest ?? without).replace(/\b(?:am|pm)\b(?=\s*$|\s+\S+$)/i, ' ').replace(/\s+/g, ' ').trim() };
}

const two = (n: number): string => String(n).padStart(2, '0');
/** The phone's own clock, without a time zone: "2026-12-28T15:00". */
export const stamp = (d: Date): string => `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}T${two(d.getHours())}:${two(d.getMinutes())}`;
