/** Your calendar on one day, and what comes next: "Habe ich am Freitag Zeit?", "Mein nächster Termin". */
import { invoke } from '@tauri-apps/api/core';
import { rawError } from '../brain';
import { onDay } from '../instant/dates';
import { ENTRY } from '../plain';
import { findWhen } from '../when';

const DAY = '(?:am |nächsten )?(?:montag|dienstag|mittwoch|donnerstag|freitag|samstag|sonntag)|übermorgen|am \\d{1,2}\\. ?(?:\\d{1,2}\\.|\\p{L}+)|heute|morgen';
const ON = [
  new RegExp(`^(?:habe? ich|hätte ich|bin ich) (${DAY})(?: (?:noch|schon))?(?: (?:etwas|was|zeit|frei|termine?|einen termin))?(?: vor| frei)?$`, 'iu'),
  new RegExp(`^(?:was (?:steht|ist|habe ich)|welche termine habe ich|was sind meine termine) (${DAY})(?: (?:an|los|vor|bei mir an))*$`, 'iu'),
];
const NEXT = /^(?:(?:wann|was) ist mein(?:en)? nächster termin|mein nächster termin|nächster termin|was steht als nächstes an)$/i;
const LOCKED = 'Deinen Kalender darf ich noch nicht lesen. Erlaube es in den Einstellungen unter Reaper.';

export type DayAsked = 'next' | Date;
export function dayAsked(text: string, now: Date): DayAsked | null {
  if (NEXT.test(text)) return 'next';
  const word = ON.map((shape) => text.match(shape)?.[1]).find(Boolean);
  return word ? findWhen(`${word} um 23:59`, now)?.at ?? null : null;
}

const two = (n: number): string => String(n).padStart(2, '0');
const entry = (line: string): string => {
  const m = line.match(ENTRY);
  if (!m) return line;
  const [, month, date, time, title] = m;
  return `${date ? `am ${Number(date)}.${Number(month)}. ` : ''}${time === 'all day' ? 'ganztägig' : `um ${time.replace(/^0/, '')} Uhr`} ${title}`;
};

export async function daySaid(asked: DayAsked): Promise<string> {
  const day = asked === 'next' ? 'week' : `${asked.getFullYear()}-${two(asked.getMonth() + 1)}-${two(asked.getDate())}`;
  try {
    const { items } = await invoke<{ items: string[] }>('plugin:reapercommand|agenda', { day });
    if (asked === 'next') return items.length ? `Als Nächstes ${entry(items[0])}.` : 'In den nächsten sieben Tagen steht nichts an.';
    const when = onDay(asked).replace(/ \d{4}$/, '').replace(/^a/, 'A');
    return items.length ? `${when}: ${items.map(entry).join(', ')}.` : `${when} hast du nichts vor.`;
  } catch (e) {
    return rawError(e) === 'no-access' ? LOCKED : 'Den Kalender konnte ich gerade nicht lesen.';
  }
}
