/** "Mach die Taschenlampe an und stell einen Timer auf 5 Minuten": several instant commands in one sentence. */
import { parseCommand, runCommand, type Command } from './commands';
import { intent } from './intent';
import { later } from './later';
import { onAndroid, onIos } from './platform';
import { SWITCH } from './switches';

const MOST = 4;
/** What comes after these is your own text: an "und" in it belongs there. */
const OWN_WORDS = new Set(['message', 'letterat', 'dictate', 'sendplace', 'copy', 'remindon', 'remindat', 'remindin', 'every', 'event', 'eventdrop', 'eventmove', 'web', 'cancel']);
/** These leave Reaper, and iOS opens the next thing only from the front. */
const LEAVES = new Set(['open', 'call', 'playthis', 'settings', 'route']);
/** The rest of a sentence that starts like this was an order too. */
const ORDERS = /^(?:mach|stell|spiel|ruf|schreib|schick|send|öffne|schalt|erinner|weck|such|setz|bring|zeig|start|stopp|lösch)\p{L}*(?!\p{L})/iu;
const NEXT = /\s*,?\s+(?:und|and)(?:\s+(?:dann|danach|then))?\s+|\s*,\s*(?:dann|danach|then)?\s*|\s+(?:danach|dann|then)\s+/iu;
const SHARED = new RegExp(`^((?:(?:hey )?reaper[\\s,]+)?(?:(?:bitte|mache?|schalte?|stelle?) )*)((?:${SWITCH}(?:, | und | and ))+${SWITCH}) (an|aus|ein|on|off)[.!]*$`, 'iu');

/** A question at the end is for the web or the AI, but the orders before it must not get lost. */
const QUESTION = /^(?:sag mir|erzähl|wie|was|wer|wann|wo|zeig mir das wetter)(?!\p{L})/iu;
const TO_OTHERS = new Set(['message', 'letterat', 'dictate', 'sendplace', 'copy', 'event', 'web']);
/** "Reaper, mach …": the name with its comma is no order of its own. */
const NAME = /^\s*(?:(?:hey|hi|hallo|ok|okay)[\s,]+)?(?:reaper|jarvis)[\s,.!]+/iu;

function apart(said: string): string[] {
  const shared = said.trim().match(SHARED);
  return shared ? shared[2].split(/, | und | and /i).map((name) => `${name} ${shared[3]}`) : said.replace(NAME, '').split(NEXT).filter(Boolean);
}

/** The commands in the sentence, in the order they are done. Null when it is for the AI. */
export function chain(said: string, now = new Date(), linked = false): Command[] | null {
  const then = !linked && onIos() ? later(said, now) : null;
  if (then) return [then];
  const whole = parseCommand(said, linked, now);
  if (linked || !(onIos() || onAndroid()) || (whole && OWN_WORDS.has(whole.action))) return whole && [whole];
  if (!whole && OWN_WORDS.has(intent(said, now)?.action ?? '')) return null; // the whole sentence is one message
  const parts = apart(said);
  const each = parts.length > 1 && parts.length <= MOST ? parts.map((part) => parseCommand(part, false, now) ?? intent(part, now)) : [];
  const lost = each.length ? parts.find((part, i) => !each[i] && ORDERS.test(part)) : undefined;
  if (whole && lost && each[0]?.action === whole.action) return [each[0], { action: 'hint', text: `„${lost}“ habe ich nicht verstanden.`, lang: 'de' }];
  const ask = parts[parts.length - 1];
  const orders = each.slice(0, -1).filter((c): c is Command => c !== null);
  if (!whole && each.length > 1 && orders.length === each.length - 1 && !each[each.length - 1] && QUESTION.test(ask) && !orders.some((c) => LEAVES.has(c.action) || TO_OTHERS.has(c.action)))
    return [...orders, { action: 'hint', text: `Und „${ask.replace(/[.!?]+$/, '')}“ frag mich bitte gleich noch einmal einzeln.`, lang: 'de' }];
  const all = each.filter((c): c is Command => c !== null);
  const last = all.filter((c) => LEAVES.has(c.action) || OWN_WORDS.has(c.action));
  if (!all.length || all.length < each.length || last.length > 1) return whole && [whole];
  const flips = all.filter((c) => c.kind === 'switch');
  const flip = flips.length ? [{ ...flips[0], text: flips.map((c) => c.text).join(', ') }] : []; // one trip to the Shortcuts app
  return [...all.filter((c) => !last.includes(c) && !flips.includes(c)), ...flip, ...last];
}

/** Does them one after the other. What Reaper says, or null when none worked: then the AI gets the sentence. */
export async function runAll(commands: Command[]): Promise<string | null> {
  const said: string[] = [];
  for (const command of commands) {
    const line = await runCommand(command, true);
    if (line) said.push(line);
  }
  if (!said.length) return null;
  const rest = commands.length > said.length ? [commands[0].lang === 'de' ? 'Der Rest ging nicht.' : 'The rest didn’t work.'] : [];
  return [...said, ...rest].join(' ');
}
