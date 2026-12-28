/** "Wann muss ich ins Bett, wenn ich um 6 aufstehen will?", "Wie lange schlafe ich, wenn ich jetzt ins Bett gehe und um 6 aufstehe?" */
import { asked } from './asked';

const DAY = 24 * 60;
const GOOD = 8 * 60;
const SHORT = 6 * 60;
const CLOCK = '(?:um |bis )?(\\d{1,2})(?:[:.](\\d{2})| uhr(?: (\\d{1,2}))?)?(?: uhr)?';
const WHEN_TO_BED = new RegExp(`^wann (?:muss|soll|sollte|müsste) ich (?:heute )?(?:ins bett(?: gehen)?|schlafen(?: gehen)?),? (?:wenn|um) (?:ich )?(?:morgen )?${CLOCK} (?:aufstehen|raus|aufzustehen|wach|fit)(?: .{0,20})?$`, 'i');
const HOW_LONG = new RegExp(`^wie (?:lange|viele stunden|viel) (?:schlaf(?:e)? (?:habe |bekomme )?ich|kann ich (?:noch )?schlafen)(?: noch)?,? wenn ich (?:jetzt (?:ins bett|schlafen) gehe und )?(?:morgen )?${CLOCK} (?:aufstehe|aufstehen muss|raus muss|aufwache)(?: muss)?$`, 'i');

const minutes = (m: RegExpMatchArray): number | null => {
  const [hour, minute] = [Number(m[1]), Number(m[2] ?? m[3] ?? 0)];
  return hour < 24 && minute < 60 ? hour * 60 + minute : null;
};
const clock = (at: number): string => `${Math.floor(at / 60)}:${String(at % 60).padStart(2, '0')} Uhr`;
const back = (from: number, by: number): number => (from - by + DAY) % DAY;

export function bedtime(said: string, now = new Date()): string | null {
  const text = asked(said);
  const bed = text.match(WHEN_TO_BED);
  const up = bed && minutes(bed);
  if (bed && up !== null) return `Für acht Stunden um ${clock(back(up!, GOOD))}. Spätestens um ${clock(back(up!, SHORT))}, dann sind es noch sechs.`;
  const long = text.match(HOW_LONG);
  const end = long && minutes(long);
  if (!long || end === null) return null;
  const left = (end! - (now.getHours() * 60 + now.getMinutes()) + DAY) % DAY;
  const [h, m] = [Math.floor(left / 60), left % 60];
  const span = [h ? `${h === 1 ? 'eine' : h} ${h === 1 ? 'Stunde' : 'Stunden'}` : '', m ? `${m === 1 ? 'eine' : m} ${m === 1 ? 'Minute' : 'Minuten'}` : ''].filter(Boolean).join(' und ');
  return `Ab jetzt sind es ${span || 'null Minuten'}.${left < SHORT ? ' Das ist knapp. Ab ins Bett.' : ''}`;
}
