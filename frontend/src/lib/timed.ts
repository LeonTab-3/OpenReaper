/** "Schreib Max morgen um 8 guten Morgen". No app may send later by itself, so Reaper brings you the finished message in time. */
import { seconds, SPAN } from './commandsDe';
import { findWhen, stamp } from './when';

const DAY = '(?:heute|morgen|übermorgen|(?:am )?(?:montag|dienstag|mittwoch|donnerstag|freitag|samstag|sonntag))(?: (?:früh|morgen|vormittag|mittag|nachmittag|abend))?';
export const TIME = String.raw`(in ${SPAN}|(?:${DAY} )?um (?:halb )?\d{1,2}(?:[:.]\d{2})?(?: uhr(?: \d{1,2})?)?(?: (?:früh|morgens|mittags|abends|nachts))?)`;
const WRITE = String.raw`((?:kannst du )?(?:schreibe?|schicke?|sende?|sage?|texte?))(?: mal| bitte)*`;
/** After the name it is only surely a time when the message starts anew: "um 8 bin ich da" is what Max should read. */
const ANEW = String.raw`(?=,? dass |: ?|,? (?:guten?|alles (?:gute|liebe)|happy|hallo|hey|hi|frohe)\b)`;
const SHAPES = [new RegExp(`^${WRITE} ${TIME} (.+)$`, 'iu'), new RegExp(`^${WRITE} (.{2,40}?) ${TIME}${ANEW}(.+)$`, 'iu')];
const MINUTE_MS = 60_000;

/** "in 5 Minuten", "morgen um 8": when that is, or null when it isn't ahead. */
export function momentOf(time: string, now: Date): Date | null {
  const at = /^in /i.test(time) ? new Date(Math.ceil((now.getTime() + seconds(time.slice(3)) * 1000) / MINUTE_MS) * MINUTE_MS) : findWhen(time, now)?.at;
  return at && at > now ? at : null;
}

/** The order without its time, and when. Null when no time is in it. */
export function timed(said: string, now: Date): { said: string; date: string } | null {
  const first = said.match(SHAPES[0]);
  const later = first ? null : said.match(SHAPES[1]);
  const m = first ?? later;
  if (!m) return null;
  const time = first ? m[2] : m[3];
  const at = momentOf(time, now);
  if (!at) return null;
  const rest = m[m.length - 1].trim();
  return { said: first ? `${m[1]} ${rest}` : `${m[1]} ${m[2]}${/^[:,]/.test(rest) ? '' : ' '}${rest}`, date: stamp(at) };
}
