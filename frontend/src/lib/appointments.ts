/** "Lösch den Termin morgen um 10", "Verschieb den Friseur auf 11 Uhr". The iPhone finds the appointment and asks before it changes anything (App/Appointments.swift). */
import type { Command } from './commands';
import { findWhen, stamp } from './when';

type Rule = [string, (m: RegExpMatchArray, now: Date) => Command | null];
const DAY_WORD = /\b(?:heute|(?:über)?morgen|(?:mon|diens|donners|frei|sams|sonn)tag|mittwoch)\b|(?<!\p{L})übermorgen|\d{1,2}\. ?(?:\d|\p{L}{3})/iu;
const NOT_MINE = /\b(?:wecker|timer|erinnerung(?:en)?|alle|alles|nachricht|foto|bild|video|app|datei|notiz)\b/i;
const LATE = ' um 23:59'; // only a day was said: any time on it

/** Which one: words of its title, its day, and its time if you said one. */
function which(said: string, now: Date): { text: string; date?: string } | null {
  if (NOT_MINE.test(said)) return null;
  const when = findWhen(said, now);
  const day = when?.timed || !DAY_WORD.test(said) ? null : findWhen(said + LATE, now);
  const text = (day ?? when)?.rest ?? said;
  const title = text.replace(/\b(?:termine?|den|der|die|das|mein(?:en?)?|beim?|mit|vom|von|am|um)\b/gi, ' ').replace(/termin\b/i, '').replace(/[\s,]+/g, ' ').trim();
  const date = when?.timed ? stamp(when.at) : day ? stamp(day.at).slice(0, 10) : undefined;
  return title || date ? { text: title, ...(date ? { date } : {}) } : null;
}

function drop(said: string, now: Date): Command | null {
  const one = which(said, now);
  return one && { action: 'eventdrop', ...one };
}

/** Things "Wann habe ich …" asks about that are in no calendar. */
const NO_EVENT = /\b(?:geburtstag|namenstag|zeit|feierabend|recht|glück|wecker|timer|geparkt|gesagt|gefragt|gekauft|geschrieben|zuletzt|das letzte|dich|dir|dienst)\b|^(?:was|es|ich)\b/i;
function whenIs(title: string): Command | null {
  const text = title.replace(/^(?:(?:den|die|das|der|dem|mein(?:e[nmr]?)?|einen?|zu[mr]?|beim?|wieder|n(?:ä|ae)chste[rnms]?|termin) )+/i, '').replace(/[- ]?termin$/i, '').trim();
  return text.length < 2 || NO_EVENT.test(text) || DAY_WORD.test(text) ? null : { action: 'eventwhen', text };
}

function move(from: string, to: string, now: Date): Command | null {
  const one = which(from, now);
  const goal = /^\d{1,2}$/.test(to) ? `um ${to}` : to;
  const hasDay = DAY_WORD.test(goal);
  const when = findWhen(goal, now) ?? (hasDay ? findWhen(goal + LATE, now) : null);
  if (!one || !when || when.rest.replace(/^(?:um|den|am)$/i, '')) return null; // "auf die Festplatte" is no time
  const kind = !hasDay ? 'time' : when.timed && !/23:59/.test(stamp(when.at)) ? 'both' : 'day';
  return { action: 'eventmove', text: one.text, ...(one.date ? { from: one.date } : {}), date: stamp(when.at), kind };
}

export const APPOINTMENTS: Rule[] = [
  ['wann (?:habe|hab) ich (?:denn |noch |wieder |den |die |das |mein(?:e[nmr]?)? |einen? )*(.{2,60})', (m) => whenIs(m[1])],
  ['wann muss ich (?:wieder |das nächste mal )?(zu[mr]? .{2,60}|beim? .{2,60} sein)', (m) => whenIs(m[1].replace(/ sein$/, ''))],
  ['wann ist (mein(?:e|er)? (?!nächster termin).{2,60}|(?:der |das |die )?.{2,60}[- ]?termin)', (m) => whenIs(m[1])],
  ['wie lange (?:ist es )?(?:dauert es )?noch bis (zu (?:mein|unser)e[mr] .{2,60}|zum (?:zahnarzt|arzt|friseur|training|konzert|date|meeting|spiel|urlaub).{0,40})', (m) => whenIs(m[1].replace(/^zu (?:mein|unser)e[mr] /, ''))],
  ['(?:lösche?|streiche?|entferne?) (.*termin.*?)(?: aus (?:dem|meinem) kalender)?', (m, now) => drop(m[1], now)],
  ['(?:lösche?|streiche?|entferne?) (.{2,80}) aus (?:dem|meinem) kalender', (m, now) => drop(m[1], now)],
  ['sage? (.*termin.*?) ab', (m, now) => drop(m[1], now)],
  ['(?:verschiebe?|verlege?) (.{2,80}) auf (.{1,40})', (m, now) => move(m[1], m[2], now)],
];
