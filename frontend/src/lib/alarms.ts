/** Alarms, timers and reminders in all the ways people say them: at a time, every day, how long still, never mind. */
import type { Command } from './commands';
import { plainNote } from './instant/notes';
import { seconds, SPAN } from './commandsDe';
import { findWhen, type When } from './when';

type Rule = [RegExp, (m: RegExpMatchArray, now: Date) => Command | null];

const WEEK = ['sonntag', 'montag', 'dienstag', 'mittwoch', 'donnerstag', 'freitag', 'samstag'];
const EVERY = new RegExp(`(?<![\\p{L}])(?:jeden (tag|morgen|abend|${WEEK.join('|')})|(täglich|immer(?= um \\d)|werktags|(?:jeden|jedem|an jedem) (?:werktag|wochentag|schultag|arbeitstag)|(?:unter|in) der woche|am wochenende|jedes wochenende))(?![\\p{L}])`, 'iu');
const SECONDS_A_DAY = 86_400;

/** The days as iOS counts them: 1 is Sunday. */
function daysOf(word: string): number[] {
  const day = WEEK.indexOf(word.toLowerCase());
  if (day >= 0) return [day + 1];
  if (/werktag|wochentag|schultag|arbeitstag|woche$/i.test(word)) return [2, 3, 4, 5, 6];
  return /wochenende/i.test(word) ? [1, 7] : [1, 2, 3, 4, 5, 6, 7];
}

const DAY = `(${WEEK.join('|')})s?`;
const RANGE = new RegExp(`(?<![\\p{L}])(?:(?:von|für|jeden|immer) )*${DAY} bis ${DAY}(?![\\p{L}])`, 'iu');
const LISTED = new RegExp(`(?<![\\p{L}])(?:(?:für|jeden|immer) )*${DAY}(?:(?:, ?| und )${DAY})+(?![\\p{L}])`, 'iu');
const OFTEN = new RegExp(`(?<![\\p{L}])(?:immer )?(${WEEK.join('|')})s(?![\\p{L}])`, 'iu');

const ALL_WEEK = [1, 2, 3, 4, 5, 6, 7];
const BUT = new RegExp(`,? (?:außer|bis auf|nur nicht)(?: am| an)? (wochenende|${DAY}(?:(?: und|,) ${DAY})*)`, 'iu');
/** "jeden Tag außer sonntags" */
function allBut(text: string): { days: number[]; part: string; rest: (between: string) => string } | null {
  const but = text.match(BUT);
  const each = but && text.match(EVERY);
  if (!but || !each) return null;
  const free = /wochenende/i.test(but[1]) ? [1, 7] : [...but[1].matchAll(new RegExp(DAY, 'giu'))].map((m) => WEEK.indexOf(m[1].toLowerCase()) + 1);
  return { days: ALL_WEEK.filter((d) => !free.includes(d)), part: each[1]?.toLowerCase() ?? '', rest: (between) => text.replace(but[0], '').replace(each[0], between) };
}

/** "Montag bis Freitag", "jeden Montag und Mittwoch", "sonntags", "jeden Tag": the days, and what else was said. */
function weekly(text: string): { days: number[]; part: string; rest: (between: string) => string } | null {
  const but = allBut(text);
  if (but) return but;
  const range = text.match(RANGE);
  const listed = range ? null : text.match(LISTED);
  const often = range || listed ? null : text.match(OFTEN);
  const each = range || listed || often ? null : text.match(EVERY);
  const found = range ?? listed ?? often ?? each;
  if (!found) return null;
  const at = (word: string): number => WEEK.indexOf(word.toLowerCase());
  const named = [...found[0].matchAll(new RegExp(DAY, 'giu'))].map((m) => at(m[1]));
  const span = range ? Array.from({ length: ((named[1] - named[0] + 7) % 7) + 1 }, (_, i) => (named[0] + i) % 7) : named;
  const days = each ? daysOf(each[1] ?? each[2]) : [...new Set(span)].map((d) => d + 1).sort((a, b) => a - b);
  return { days, part: each?.[1]?.toLowerCase() ?? '', rest: (between) => text.replace(found[0], between) };
}

export const repeats = (text: string): boolean => EVERY.test(text);

/** A time that was really said, with nothing left over that could be part of it. */
function exact(text: string, now: Date): When | null {
  const when = findWhen(text, now);
  return when?.timed && !/\d|\b(?:vor|nach|halb|viertel)\b/i.test(when.rest) ? when : null;
}

export function wake(text: string, now: Date): Command | null {
  const span = text.match(new RegExp(`^\\s*in ${SPAN}$`, 'iu'));
  if (span) {
    const s = seconds(span[1]);
    const at = new Date(now.getTime() + s * 1000);
    return s >= 60 && s < SECONDS_A_DAY ? { action: 'alarm', hour: at.getHours(), minute: at.getMinutes(), text: '' } : null;
  }
  const every = weekly(text);
  const when = exact(`${(every?.rest(' ') ?? text).replace(/\bauf (?=halb|viertel|\p{L}|\d)/iu, 'um ')} früh`, now); // nobody gets up at six in the evening
  return when && { action: 'alarm', hour: when.at.getHours(), minute: when.at.getMinutes(), text: '', ...(every ? { days: every.days } : {}) };
}

const NO_TIME = 9;
const PART_HOURS: Record<string, number> = { morgen: 8, abend: 20 };
function every(text: string, now: Date): Command | null {
  const m = weekly(text);
  if (!m) return null;
  const plain = m.rest(' ').replace(/\s+/g, ' ').trim();
  if (!/\d|\b(?:um|uhr|halb|viertel|früh|mittags?|abends?|nachts?)\b/i.test(plain)) { // no time said: the morning, or the evening you named
    const thing = plain.replace(/^(?:daran,? )?(?:dass |ans? )/i, '').trim();
    return thing ? { action: 'every', hour: PART_HOURS[m.part] ?? NO_TIME, minute: 0, days: m.days, text: plainNote(thing) } : null;
  }
  const when = exact(m.rest(m.part === 'morgen' ? ' früh ' : m.part === 'abend' ? ' abends ' : ' '), now);
  const what = when?.rest.replace(/^(?:daran,? )?(?:dass |an )/i, '').trim();
  return when && what ? { action: 'every', hour: when.at.getHours(), minute: when.at.getMinutes(), days: m.days, text: plainNote(what) } : null;
}

const KINDS: [RegExp, string][] = [[/wecker|alarm/i, 'alarm'], [/timer/i, 'timer'], [/erinnerung/i, 'reminder']];
const kindOf = (word: string): string => KINDS.find(([shape]) => shape.test(word))![1];
const THING = '(wecker|alarme?|timer|erinnerung(?:en)?)';

function cancel(all: string | undefined, thing: string, rest: string, now: Date): Command | null {
  const command: Command = { action: 'cancel', kind: kindOf(thing), ...(all ? { number: 1 } : {}) };
  if (!rest) return command;
  const when = exact(`${rest} früh`, now);
  if (when && !when.rest) return { ...command, hour: when.at.getHours(), minute: when.at.getMinutes() };
  const about = rest.match(/^(?:an|für|mit|wegen) (?:(?:die|den|das|dem|der|meine[nmr]?) )?(.{2,60})$/i)?.[1];
  return about ? { ...command, text: about } : null;
}

/** "Alle außer den um 7": number 2 keeps the one named and deletes the rest. */
function sparing(thing: string, rest: string, now: Date): Command | null {
  const command = cancel(undefined, thing, rest, now);
  return command?.hour === undefined ? null : { ...command, number: 2 };
}

export const ALARMS: Rule[] = [
  [new RegExp(`^(?:lösche?|stoppe?|beende|entferne?|streiche?|deaktiviere|mache?|schalte?|stelle?) alle(?: meine)? ${THING} (?:außer|bis auf) (?:den |die |der )?(?:wecker )?(um .+?)(?: aus| ab)?$`, 'iu'), (m, now) => sparing(m[1], m[2], now)],
  [new RegExp(`^(?:lösche?|stoppe?|beende|entferne?|vergiss|streiche?|brich|deaktiviere) (?:(alle)(?: meine)? |(?:den|die|das|meinen?|meine) )?${THING}(?: (.+?))??(?: ab)?$`, 'iu'), (m, now) => cancel(m[1], m[2], m[3] ?? '', now)],
  [new RegExp(`^(?:mache?|schalte?|stelle?) (?:(alle) |(?:den|die|meinen?|meine) )?${THING}(?: (um .+?))? (?:aus|weg|ab)$`, 'iu'), (m, now) => cancel(m[1], m[2], m[3] ?? '', now)],
  [new RegExp(`^(?:wie lange (?:läuft|geht|dauert|hat|braucht)|wie ?viel zeit (?:hat|ist auf)|wann (?:klingelt|läuft|geht|ist)|auf wann (?:steht|ist)|welche|was für|habe ich(?: noch)?(?: einen?)?|zeige?(?: mir)?|(?:ist|sind|läuft)(?: noch)?(?: ein)?)(?: (?:der|die|den|dem|mein|meinen?|meine|alle))* ${THING}(?: (?:noch|gestellt|eingestellt|sind|ist|an|aktiv|habe|ich|gibt|es|offen|läuft|laufen|klingelt|klingeln|gerade|heute|morgen|jetzt|auf))*$`, 'iu'), (m) => ({ action: 'pending', kind: kindOf(m[1]) })],
  [/^(?:(?:kannst|könntest) du mich|wecke? mich)\b(.*)$/i, (m, now) => (/weck/i.test(m[0]) ? wake(m[1].replace(/\s+(?:auf)?wecken$/i, ''), now) : null)],
  [/^(.{4,80}) (?:auf)?wecken$/i, (m, now) => (weekly(m[1]) ? wake(m[1], now) : null)],
  [/^(?:(?:stelle?|setze?|mache?)(?: mir)? )?(?:einen |den |meinen )?wecker (.+)$/i, (m, now) => wake(m[1], now)],
  [/^(?:erinner[en]? mich|erinnerung)[:,]? (.{6,160})$/i, (m, now) => every(m[1], now)],
];
