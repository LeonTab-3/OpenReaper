/** Several of one kind in one sentence: "Weck mich um 6, 6:10 und 6:20", two timers, "alle zwei Stunden". */
import { wake } from './alarms';
import { parseCommand, type Command } from './commands';
import { NUMBERS, seconds, SPAN } from './commandsDe';

const MOST = 6;
const [FIRST_HOUR, LAST_HOUR] = [8, 20]; // "alle zwei Stunden" means while you are awake
const CALLED = /^\W*(?:(?:hey|hi|ok|okay)[\s,]+)?(?:reaper|jarvis)[\s,.!]+/i;
const BETWEEN = /\s*,\s*(?:und\s+)?|\s+und\s+/i;
const HOW_MANY = '(?:zwei|drei|vier|fünf|sechs|mehrere|[2-6]) ';
const ALARMS = new RegExp(`^(?:(?:(?:stell|mach|setz)e? )?(?:mir )?(?:bitte )?(?:einen |den |${HOW_MANY})?wecker|weck(?:e)? mich)(?: bitte)? (.+)$`, 'i');
const TIMERS = new RegExp(`^(?:(?:stell|mach|starte?|setz)e? )?(?:mir )?(?:einen |${HOW_MANY})?timer (?:auf |für |von )?${SPAN}((?:(?:,| und)(?: noch)?(?: einen| den)?(?: zweiten| weiteren| anderen| dritten)?(?: timer)? (?:auf|für|von) ${SPAN})+)$`, 'iu');
const EACH = new RegExp(`^(?:(?:stell|mach|starte?|setz)e? )?(?:mir )?(?:zwei|drei|2|3) timer,? ((?:(?:, |,? und )?(?:den |der )?(?:einen|einer|ersten?|zweiten?|dritten?|anderen?) (?:auf|für|von) ${SPAN})+)$`, 'iu');
const TWICE = /^erinner(?:e)? mich (.{3,30}?) und (.{3,30}?) ((?:an|ans|daran) .{2,200})$/i;
const ALL_OFF = /^(?:mach|schalt(?:e)?) (?:bitte )?alles (?:aus|ab)$/i;
const HOURLY = /^erinner(?:e)? mich (?:jede stunde|stündlich|alle (\d|\p{L}+) stunden)(?: von (\d{1,2})(?: uhr)? bis (\d{1,2})(?: uhr)?)? (?:daran,? )?(?:an|ans|dass|zu|zum) (.{2,200}?)(?: von (\d{1,2})(?: uhr)? bis (\d{1,2})(?: uhr)?)?$/iu;

const all = (found: (Command | null)[]): Command[] | null => (found.length > 1 && found.length <= MOST && found.every(Boolean) ? (found as Command[]) : null);
const german = (c: Command): Command => ({ ...c, lang: 'de' });

/** "morgen um 6 und 6:30": the words before the first time count for each. */
function alarms(times: string, now: Date): Command[] | null {
  if (/\b(?:minute|stunde)n?\b/i.test(times)) return null; // a length, not a time
  const [first, ...more] = times.split(BETWEEN).map((part) => part.trim());
  if (!more.length) return null;
  const days = first.match(/^(.*?)\s*(?:\b(?:um|auf|für)\s|(?=\d|halb|viertel))/i)?.[1] ?? '';
  const time = (part: string): string => `${days} um ${part.replace(/^(?:um|auf|für) /i, '')}`.trim();
  return all([wake(first.replace(/^(?:auf|für) /i, 'um '), now) ?? wake(time(first), now), ...more.map((part) => (/^(?:um |auf |für )?(?:\d|halb|viertel|\p{L}+$|\p{L}+ uhr)/iu.test(part) ? wake(time(part), now) : null))]);
}

const SPANS = new RegExp(`(?:auf|für|von) ${SPAN}`, 'giu');
/** "einen auf 5 und einen auf 10 Minuten": the unit at the end counts for both. */
const sameUnit = (text: string): string => {
  const unit = text.match(/(sekunden?|minuten?|stunden?)$/i)?.[1];
  return unit ? text.replace(/((?:auf|für|von) (?:\d+|\p{L}+))(?=,? und |, )/giu, `$1 ${unit}`) : text;
};
function timers(m: RegExpMatchArray): Command[] | null {
  const spans = [m[1], ...[...m[2].matchAll(SPANS)].map((x) => x[1])];
  return all(spans.map((span) => ({ action: 'timer', number: seconds(span), text: '' })));
}

function twice(m: RegExpMatchArray, now: Date): Command[] | null {
  const clock = / um /i.test(m[1]) ? '' : (m[2].match(/ um .+$/i)?.[0] ?? ''); // "Montag und Mittwoch um 5"
  const found = all([m[1] + clock, m[2]].map((when) => parseCommand(`erinnere mich ${when} ${m[3]}`, false, now)));
  return found?.every((c) => /^remind(?:on|at|in)$/.test(c.action) && c.text === found[0].text) ? found : null;
}

function hourly(m: RegExpMatchArray): Command[] | null {
  const step = m[1] ? Number(m[1]) || NUMBERS[m[1].toLowerCase()] : 1;
  const [from, to] = [Number(m[2] ?? m[5] ?? FIRST_HOUR), Number(m[3] ?? m[6] ?? LAST_HOUR)];
  if (!step || step > 12 || from >= to || to > 23) return null;
  const hours = Array.from({ length: Math.floor((to - from) / step) + 1 }, (_, i) => from + i * step);
  return hours.map((hour) => ({ action: 'every', hour, minute: 0, days: [1, 2, 3, 4, 5, 6, 7], text: m[4].trim() }));
}

/** iOS keeps 64 messages in wait at most, so a month's reminder is planned half a year ahead. */
const MONTHS_AHEAD = 6;
const MONTHLY = /^erinner(?:e)? mich (?:(?:am (\d{1,2})\.?|am (ersten|letzten)(?: tag)?) (?:jeden|eines jeden|im|des) monats?|(?:jeden monat|monatlich)(?: (?:am|zum) (?:(\d{1,2})\.?|(ersten|letzten)))?)(?: um (\d{1,2})(?::(\d\d))?(?: uhr)?)?,? (?:daran,? )?(?:(?:an|ans|dass ich) )?(?:die |das |den )?(.{2,200})$/i;
function monthly(m: RegExpMatchArray, now: Date): Command[] | null {
  const word = (m[2] ?? m[4])?.toLowerCase();
  const wanted = word === 'letzten' ? 31 : Number(m[1] ?? m[3] ?? 1);
  if (wanted < 1 || wanted > 31) return null;
  const [hour, minute] = [Number(m[5] ?? 9), Number(m[6] ?? 0)];
  const on = (ahead: number): Date => {
    const lastDay = new Date(now.getFullYear(), now.getMonth() + ahead + 1, 0).getDate();
    return new Date(now.getFullYear(), now.getMonth() + ahead, Math.min(wanted, lastDay), hour, minute);
  };
  const two = (n: number): string => String(n).padStart(2, '0');
  const dates = Array.from({ length: MONTHS_AHEAD + 1 }, (_, i) => on(i)).filter((at) => at > now).slice(0, MONTHS_AHEAD);
  const text = /daran/i.test(m[0]) ? m[0].slice(m[0].search(/daran/i)).replace(/^daran,? (?:dass ich )?/i, '') : m[7];
  return dates.map((at) => ({ action: 'remindon', date: `${at.getFullYear()}-${two(at.getMonth() + 1)}-${two(at.getDate())}T${two(hour)}:${two(minute)}`, text: text.trim() }));
}

/** The commands, or null when the sentence has only one or is about something else. */
export function several(said: string, now = new Date()): Command[] | null {
  const text = said.replace(CALLED, '').replace(/[\s.!?]+$/, '').replace(/\s+bitte$/i, '').trim();
  if (ALL_OFF.test(text)) return [{ action: 'pause' }, { action: 'torch', number: 0 }].map(german);
  const alarm = text.match(ALARMS);
  const timer = text.match(TIMERS);
  const each = sameUnit(text).match(EACH);
  const two = text.match(TWICE);
  const often = text.match(HOURLY);
  const month = text.match(MONTHLY);
  const found = (alarm && alarms(alarm[1], now)) || (timer && timers(timer)) || (each && all([...each[1].matchAll(SPANS)].map((x) => ({ action: 'timer', number: seconds(x[1]), text: '' })))) || (two && twice(two, now)) || (often && hourly(often)) || (month && monthly(month, now));
  return found ? found.map(german) : null;
}

const listed = (words: string[]): string => (words.length > 1 ? `${words.slice(0, -1).join(', ')} und ${words[words.length - 1]}` : words[0]);

/** Three answers of the same shape become one sentence. */
export function together(lines: string[]): string {
  const shapes = [/^(Wecker auf )(.+?)( Uhr gestellt\..*)$/, /^(Timer läuft: )(.+?)(\.)$/, /^(Ich erinnere dich jeden Tag, )(.+?)( Uhr: .*)$/];
  for (const shape of shapes) {
    const found = lines.map((line) => line.match(shape));
    const [first] = found;
    if (lines.length > 1 && first && found.every((m) => m && m[1] === first[1] && m[3] === first[3])) return `${first[1]}${listed(found.map((m) => m?.[2] ?? ''))}${first[3]}`;
  }
  const isMonthly = lines.length === MONTHS_AHEAD && lines.every((line) => /^Ich erinnere dich am /.test(line) && line.split(': ').pop() === lines[0].split(': ').pop());
  return isMonthly ? `${lines[0]} Und dann jeden Monat, erst mal für ${MONTHS_AHEAD} Monate.` : lines.join(' ');
}
