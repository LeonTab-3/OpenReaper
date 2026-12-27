/** Alarms, timers and reminders in all the ways people say them: at a time, every day, how long still, never mind. */
import type { Command } from './commands';
import { seconds, SPAN } from './commandsDe';
import { findWhen, type When } from './when';

type Rule = [RegExp, (m: RegExpMatchArray, now: Date) => Command | null];

const WEEK = ['sonntag', 'montag', 'dienstag', 'mittwoch', 'donnerstag', 'freitag', 'samstag'];
const EVERY = new RegExp(`(?<![\\p{L}])(?:jeden (tag|morgen|abend|${WEEK.join('|')})|(täglich|werktags|(?:unter|in) der woche|am wochenende|jedes wochenende))(?![\\p{L}])`, 'iu');
const SECONDS_A_DAY = 86_400;

/** The days as iOS counts them: 1 is Sunday. */
function daysOf(word: string): number[] {
  const day = WEEK.indexOf(word.toLowerCase());
  if (day >= 0) return [day + 1];
  if (/werktags|woche$/i.test(word)) return [2, 3, 4, 5, 6];
  return /wochenende/i.test(word) ? [1, 7] : [1, 2, 3, 4, 5, 6, 7];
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
  const every = text.match(EVERY);
  const when = exact(`${text.replace(EVERY, ' ').replace(/\bauf (?=halb|viertel|\p{L}|\d)/iu, 'um ')} früh`, now); // nobody gets up at six in the evening
  return when && { action: 'alarm', hour: when.at.getHours(), minute: when.at.getMinutes(), text: '', ...(every ? { days: daysOf(every[1] ?? every[2]) } : {}) };
}

function every(text: string, now: Date): Command | null {
  const m = text.match(EVERY);
  if (!m) return null;
  const part = /^(?:morgen|abend)$/i.test(m[1] ?? '') ? ` ${m[1].toLowerCase() === 'morgen' ? 'früh' : 'abends'} ` : ' ';
  const when = exact(text.replace(EVERY, part), now);
  const what = when?.rest.replace(/^(?:daran,? )?(?:dass |an )/i, '').trim();
  return when && what ? { action: 'every', hour: when.at.getHours(), minute: when.at.getMinutes(), days: daysOf(m[1] ?? m[2]), text: what } : null;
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

export const ALARMS: Rule[] = [
  [new RegExp(`^(?:lösche?|stoppe?|beende|entferne?|vergiss|streiche?|brich|deaktiviere) (?:(alle)(?: meine)? |(?:den|die|das|meinen?|meine) )?${THING}(?: (.+?))??(?: ab)?$`, 'iu'), (m, now) => cancel(m[1], m[2], m[3] ?? '', now)],
  [new RegExp(`^(?:mache?|schalte?|stelle?) (?:(alle) |(?:den|die|meinen?|meine) )?${THING}(?: (um .+?))? (?:aus|weg|ab)$`, 'iu'), (m, now) => cancel(m[1], m[2], m[3] ?? '', now)],
  [new RegExp(`^(?:wie lange (?:läuft|geht|dauert|hat|braucht)|wie ?viel zeit (?:hat|ist auf)|wann (?:klingelt|läuft|geht|ist)|auf wann (?:steht|ist)|welche|was für|habe ich(?: noch)?(?: einen?)?|zeige?(?: mir)?|(?:ist|sind|läuft)(?: noch)?(?: ein)?)(?: (?:der|die|den|dem|mein|meinen?|meine|alle))* ${THING}(?: (?:noch|gestellt|eingestellt|sind|ist|an|aktiv|habe|ich|gibt|es|offen|läuft|laufen|klingelt|klingeln|gerade|heute|morgen|jetzt|auf))*$`, 'iu'), (m) => ({ action: 'pending', kind: kindOf(m[1]) })],
  [/^(?:(?:kannst|könntest) du mich|wecke? mich)\b(.*)$/i, (m, now) => (/weck/i.test(m[0]) ? wake(m[1].replace(/\s+(?:auf)?wecken$/i, ''), now) : null)],
  [/^(?:(?:stelle?|setze?|mache?)(?: mir)? )?(?:einen |den |meinen )?wecker (.+)$/i, (m, now) => wake(m[1], now)],
  [/^(?:erinner[en]? mich|erinnerung)[:,]? (.{6,160})$/i, (m, now) => every(m[1], now)],
];
