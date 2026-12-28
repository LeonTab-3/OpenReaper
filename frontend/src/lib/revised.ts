/** You change your mind about what you just ordered: "Doch lieber um 8", "Mach 15 draus", "Rückgängig". And a sum goes on: "plus 10". */
import { intent } from './intent';
import { parseCommand, type Command } from './commands';
import { standard } from './slang';

const CHANGE = /^(?:(?:nein|ne|nee|nö|doch|lieber|besser|mach|stell)[\s,]+)+(?:um |auf )?(.{1,30}?)(?: draus| daraus)?$/i;
const NUMBER = /^(?:\d{1,3}|zwei|drei|vier|fünf|sechs|sieben|acht|neun|zehn|elf|zwölf|fünfzehn|zwanzig|dreißig|vierzig|fünfzig|sechzig)$/i;
const UNDO = /^(?:rückgängig(?: machen)?|mach(?:e)? das (?:wieder )?rückgängig|(?:ach |nein,? )?doch nicht|(?:lösch|stopp|mach)e? (?:den|ihn|das) (?:doch )?wieder(?: weg| aus)?)$/i;
const SUM = /^(?:und |dann |das )?(plus|minus|mal|geteilt durch|durch|hoch) (\d[\d.,]*)$/i;

const clock = (c: Command): string => `${c.hour}:${String(c.minute ?? 0).padStart(2, '0')}`;

const TIME = /(?<!\p{L})um \d{1,2}(?:[:.]\d{2})?(?: uhr(?: \d{1,2})?)?(?!\p{L}|\d)/giu;
const REMINDS = /^remind(?:at|on)$/;
const AT_TIME = /^\d{1,2}(?:[:.]\d{2})?(?: uhr)?$/i;
const bare = (what = ''): string => what.replace(/^(?:der|die|das|den|dem) /i, '');

function undone(old: Command | null): string | null {
  if (old && REMINDS.test(old.action) && old.text) return `Lösch die Erinnerung an ${bare(old.text)}`;
  return old?.action === 'event' && old.text ? `Lösch den Termin ${old.text}` : null;
}

/** Another time for a reminder, an appointment or a message that still waits for your yes. */
function changed(said: string, old: Command | null, wish: string, reply: string): string | null {
  if (!old || !AT_TIME.test(wish)) return null;
  if (old.action === 'event' && old.text) return `Verschieb den Termin ${old.text} auf ${wish.replace(/(?: uhr)?$/i, ' Uhr')}`;
  if (said.match(TIME)?.length !== 1) return null;
  const again = said.replace(TIME, `um ${wish}`);
  if (REMINDS.test(old.action)) return `${undone(old)} und ${again.charAt(0).toLowerCase()}${again.slice(1)}`;
  return old.action === 'message' && /Abschicken\?$/.test(reply) ? again : null;
}

const INSTEAD = /^(?:(?:nein|ne|nee|doch|lieber|besser)[\s,]+)+(?:spiel |nach |zu )?(\p{Lu}[\p{L}\d .'’-]{1,40})$/u;
const OFF_LIST = /^(?:streich|lösch|nimm)e? (.{2,40}?)(?: doch)? wieder(?: runter| weg)?$/i;
const LISTED = /^(?:setz|schreib|pack|tu)e? (.+?) (?:auf|in) (die|meine) (einkaufs|to-?do-?)?liste$/i;

/** "Lieber Rammstein" after a song, "Doch nach Köln" after a route, "Streich Milch wieder" after the list. */
function other(text: string, said: string): string | null {
  const off = text.match(OFF_LIST);
  const on = off && said.match(LISTED);
  if (on && on[1].toLowerCase() === off[1].toLowerCase()) return `Streich ${on[1]} von der ${on[3] ?? 'Einkaufs'}liste`;
  const wish = text.replace(/^(?:Nein|Ne|Nee|Doch|Lieber|Besser)(?= |,)/, (word) => word.toLowerCase()).match(INSTEAD)?.[1];
  if (!wish) return null;
  const old = parseCommand(said) ?? intent(said);
  if (old?.action === 'playthis') return `Spiel ${wish}`;
  return old?.action === 'route' ? `Navigier nach ${wish}` : null;
}

/** The order that does it, or null. `prev`: what you said before, `reply`: what Reaper answered, `raw`: with its "mal", which is no filler in a sum. */
export function revised(text: string, prev: string, reply: string, raw = text): string | null {
  const sum = raw.replace(/[.!?\s]+$/, '').match(SUM);
  const result = sum && reply.match(/^Das ist (-?\d[\d.,]*?)\.?$/)?.[1];
  if (result) return `Was ist ${result} ${sum[1]} ${sum[2]}`;
  const instead = other(text, standard(prev));
  if (instead) return instead;
  const change = text.match(CHANGE);
  if (!change && !UNDO.test(text)) return null;
  const said = standard(prev).replace(/^Lösch den (?:Timer|Wecker um [\d:]+) und (?=timer |weck )/i, ''); // changed once already
  const old = parseCommand(said) ?? intent(said);
  if (old?.action !== 'timer' && old?.action !== 'alarm') return change && !UNDO.test(text) ? changed(said, old, change[1].trim(), reply) : undone(old);
  const drop = old.action === 'timer' ? 'Lösch den Timer' : `Lösch den Wecker um ${clock(old)}`;
  if (!change || UNDO.test(text)) return drop;
  const wish = change[1].trim();
  const again = old.action === 'timer' ? `Timer ${wish}${NUMBER.test(wish) ? ' Minuten' : ''}` : `Weck mich ${/\bmorgen\b/i.test(prev) ? 'morgen ' : ''}um ${wish}`;
  const next = parseCommand(again) ?? intent(again);
  return next?.action === old.action ? `${drop} und ${again.charAt(0).toLowerCase()}${again.slice(1)}` : null;
}
