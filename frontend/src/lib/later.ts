/** "Ruf Max um 18 Uhr an", "Mach in 5 Minuten die Musik aus". No app acts on its own later, so in time a message comes and one tap does it. */
import { parseCommand, type Command } from './commands';
import { intent } from './intent';
import { momentOf, TIME } from './timed';
import { stamp } from './when';

const WHEN = new RegExp(`(?<![\\p{L}\\d])${TIME}(?![\\p{L}\\d:])`, 'iu');
/** These wait well. The rest has its own time, or your words may hold one ("schreib: bin um 8 da"). */
const WAITS = new Set(['open', 'call', 'playthis', 'route', 'shortcut', 'torch', 'pause', 'play', 'louder', 'quieter', 'volume', 'brightness', 'brighter', 'darker', 'lock', 'sendplace', 'findcar']);
const LONGEST_LABEL = 80;

export function later(said: string, now: Date): Command | null {
  const m = said.match(WHEN);
  const at = m && momentOf(m[1], now);
  if (!m || !at) return null;
  const rest = `${said.slice(0, m.index)} ${said.slice(m.index! + m[0].length)}`.replace(/\s+/g, ' ').replace(/\s+([.,!?])/g, '$1').trim();
  const order = parseCommand(rest, false, now) ?? intent(rest, now);
  if (!order || !WAITS.has(order.action) || order.who === '') return null;
  const label = rest.replace(/^(?:(?:hey|ok|okay) )?(?:(?:reaper|jarvis)[\s,.!]+)?(?:bitte )?/i, '').replace(/[.!?]+$/, '').slice(0, LONGEST_LABEL);
  return { action: 'later', date: stamp(at), text: label.charAt(0).toUpperCase() + label.slice(1), steps: [order], lang: 'de' };
}
