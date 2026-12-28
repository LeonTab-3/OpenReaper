/** "Mach die Taschenlampe an und stell einen Timer auf 5 Minuten": several instant commands in one sentence. */
import { notDoing } from './instant/notDoing';
import { alsoTo, wrote } from './alsoTo';
import { emergency } from './instant/emergency';
import { parked } from './instant/parked';
import { parseCommand, runCommand, type Command } from './commands';
import { intent } from './intent';
import { later } from './later';
import { onAndroid, onIos } from './platform';
import { several, together } from './several';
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

/** "Mach das Licht an und die Musik lauter": the verb counts for both. */
const SHARES_VERB = /^(?:bitte )?(?:mach|stell|schalt)/i;

function apart(said: string): string[] {
  const shared = said.trim().match(SHARED);
  return shared ? shared[2].split(/, | und | and /i).map((name) => `${name} ${shared[3]}`) : said.replace(NAME, '').split(NEXT).filter(Boolean);
}

const CALL_AND_TELL = /^(rufe? .{2,40}? an) und (?:sag|erzähl|frag)e? (?:ihm|ihr|ihnen) .+$/iu;
const WRITE_TWICE = /^((?:schreib|schick|sag|frag)e? .{6,}?),? und (?:dann |danach )?((?:schreib|schick|sag|frag)e? \p{Lu}[\p{L}'’.-]+ .{2,})$/iu;
const WRITE_THEN_CALL = /^(.{8,}?),? und (?:dann |danach )?([Rr]ufe? (?:dann |danach )?(\p{Lu}[\p{L}'’.-]*(?: \p{Lu}[\p{L}'’.-]*)?) an)$/u;
/** "Schreib Mama … und ruf sie dann an" */
const WRITE_THEN_CALL_THEM = /^(.{8,}?),? und (?:dann |danach )?rufe? (?:sie|ihn)(?: dann| danach)? an$/iu;
/** "Schreib Mama … und stell einen Timer": what stays in Reaper is done first. Light or music could be meant for her. */
const WRITE_THEN_ORDER = /^((?:schreib|schick|sag|frag)e? .{6,}?),? und (?:dann |danach )?((?:stell|weck|erinner|setz|mach)\p{L}* .{4,})$/iu;
const QUIET = new Set(['timer', 'alarm', 'remindat', 'remindon', 'remindin', 'every', 'todo']);
/** Two orders for two people. Only one can leave the app, and the other must not end up in the message. */
function twoPeople(said: string, now: Date): Command[] | null {
  const text = said.replace(NAME, '').replace(/[\s.!?]+$/, '');
  const hint = (words: string): Command => ({ action: 'hint', text: words, lang: 'de' });
  const spoken = text.match(CALL_AND_TELL);
  const call = spoken && (parseCommand(spoken[1], false, now) ?? intent(spoken[1], now));
  if (call?.action === 'call') return [hint('Ich wähle, reden musst du selbst.'), call];
  const twice = text.match(WRITE_TWICE);
  const one = twice && (parseCommand(twice[1], false, now) ?? intent(twice[1], now));
  if (twice && one?.action === 'message' && one.who && intent(twice[2], now)?.action === 'message') return [hint(`Erst die eine Nachricht. Danach sag: ${twice[2].charAt(0).toUpperCase()}${twice[2].slice(1)}.`), one];
  const then = text.match(WRITE_THEN_ORDER);
  const quiet = then && (parseCommand(then[2], false, now) ?? intent(then[2], now));
  const note = quiet && QUIET.has(quiet.action) ? (parseCommand(then[1], false, now) ?? intent(then[1], now)) : null;
  if (quiet && note?.action === 'message') return [quiet, note];
  const both = text.match(WRITE_THEN_CALL) ?? text.match(WRITE_THEN_CALL_THEM);
  const letter = both && (parseCommand(both[1], false, now) ?? intent(both[1], now));
  return both && letter?.action === 'message' ? [hint(`Erst die Nachricht. Danach sag: Ruf ${both[3] ?? letter.who ?? 'an'} an.`), letter] : null;
}

/** The words after it belong to it, but not "und erinner mich …" after something to delete. */
const takesAll = (c: Command | null): boolean => !!c && OWN_WORDS.has(c.action) && !(c.action === 'cancel' && /\bund (?:dann )?(?:stell|weck|erinner|mach|setz)/i.test(c.text ?? ''));

/** The commands in the sentence, in the order they are done. Null when it is for the AI. */
export function chain(said: string, now = new Date(), linked = false): Command[] | null {
  if (notDoing(said) || /^spiel(?:e)? dich /i.test(said)) return null;
  if (emergency(said)) return null; // he answers that himself, at once
  const then = !linked && onIos() ? later(said, now) : null;
  if (then) return [then];
  const also = !linked ? alsoTo(said) : null;
  if (also) return [also];
  const split = !linked && onIos() ? twoPeople(said, now) : null;
  if (split) return split;
  const many = !linked && onIos() ? several(said, now) : null;
  if (many) return many;
  const whole = parseCommand(said, linked, now);
  if (whole?.action === 'findcar' && parked(said)) return null; // he was told the place in words
  if (linked || !(onIos() || onAndroid()) || takesAll(whole)) return whole && [whole];
  if (!whole && takesAll(intent(said, now))) return null; // the whole sentence is one message
  const parts = apart(said);
  const each = parts.length > 1 && parts.length <= MOST ? parts.map((part) => parseCommand(part, false, now) ?? intent(part, now) ?? (SHARES_VERB.test(parts[0]) && !ORDERS.test(part) ? parseCommand(`mach ${part}`, false, now) : null)) : [];
  const lost = each.length ? parts.find((part, i) => !each[i] && ORDERS.test(part)) : undefined;
  if (whole && lost && each[0]?.action === whole.action) return [each[0], { action: 'hint', text: `„${lost}“ habe ich nicht verstanden.`, lang: 'de' }];
  const ask = parts[parts.length - 1];
  const orders = each.slice(0, -1).filter((c): c is Command => c !== null);
  if (!whole && each.length > 1 && orders.length === each.length - 1 && !each[each.length - 1] && QUESTION.test(ask) && !orders.some((c) => LEAVES.has(c.action) || TO_OTHERS.has(c.action)))
    return [...orders, { action: 'hint', text: `Und „${ask.replace(/[.!?]+$/, '')}“ frag mich bitte gleich noch einmal einzeln.`, lang: 'de' }];
  const all = each.filter((c): c is Command => c !== null);
  const last = all.filter((c) => c.action !== 'cancel' && (LEAVES.has(c.action) || OWN_WORDS.has(c.action))); // deleting keeps its place: the new timer comes after it
  if (!all.length || all.length < each.length || last.length > 1) return whole && [whole];
  const flips = all.filter((c) => c.kind === 'switch');
  const flip = flips.length ? [{ ...flips[0], text: flips.map((c) => c.text).join(', ') }] : []; // one trip to the Shortcuts app
  return [...all.filter((c) => !last.includes(c) && !flips.includes(c)), ...flip, ...last];
}

/** Does them one after the other. What Reaper says, or null when none worked: then the AI gets the sentence. */
export async function runAll(commands: Command[]): Promise<string | null> {
  const said: string[] = [];
  for (const command of commands) {
    wrote(command);
    const line = await runCommand(command, true);
    if (line) said.push(line);
  }
  if (!said.length) return null;
  const rest = commands.length > said.length ? [commands[0].lang === 'de' ? 'Der Rest ging nicht.' : 'The rest didn’t work.'] : [];
  return [together(said), ...rest].join(' ');
}
