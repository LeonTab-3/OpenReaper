/** You change your mind about what you just ordered: "Doch lieber um 8", "Mach 15 draus", "Rückgängig". And a sum goes on: "plus 10". */
import { intent } from './intent';
import { parseCommand, type Command } from './commands';
import { standard } from './slang';

const CHANGE = /^(?:(?:nein|ne|nee|nö|doch|lieber|besser|mach|stell)[\s,]+)+(?:um |auf )?(.{1,30}?)(?: draus| daraus)?$/i;
const NUMBER = /^(?:\d{1,3}|zwei|drei|vier|fünf|sechs|sieben|acht|neun|zehn|elf|zwölf|fünfzehn|zwanzig|dreißig|vierzig|fünfzig|sechzig)$/i;
const UNDO = /^(?:rückgängig(?: machen)?|mach(?:e)? das (?:wieder )?rückgängig|(?:ach |nein,? )?doch nicht|(?:lösch|stopp|mach)e? (?:den|ihn|das) (?:doch )?wieder(?: weg| aus)?)$/i;
const SUM = /^(?:und |dann |das )?(plus|minus|mal|geteilt durch|durch|hoch) (\d[\d.,]*)$/i;

const clock = (c: Command): string => `${c.hour}:${String(c.minute ?? 0).padStart(2, '0')}`;

/** The order that does it, or null. `prev`: what you said before, `reply`: what Reaper answered, `raw`: with its "mal", which is no filler in a sum. */
export function revised(text: string, prev: string, reply: string, raw = text): string | null {
  const sum = raw.replace(/[.!?\s]+$/, '').match(SUM);
  const result = sum && reply.match(/^Das ist (-?\d[\d.,]*?)\.?$/)?.[1];
  if (result) return `Was ist ${result} ${sum[1]} ${sum[2]}`;
  const change = text.match(CHANGE);
  if (!change && !UNDO.test(text)) return null;
  const said = standard(prev).replace(/^Lösch den (?:Timer|Wecker um [\d:]+) und (?=timer |weck )/i, ''); // changed once already
  const old = parseCommand(said) ?? intent(said);
  if (old?.action !== 'timer' && old?.action !== 'alarm') return null;
  const drop = old.action === 'timer' ? 'Lösch den Timer' : `Lösch den Wecker um ${clock(old)}`;
  if (!change || UNDO.test(text)) return drop;
  const wish = change[1].trim();
  const again = old.action === 'timer' ? `Timer ${wish}${NUMBER.test(wish) ? ' Minuten' : ''}` : `Weck mich ${/\bmorgen\b/i.test(prev) ? 'morgen ' : ''}um ${wish}`;
  const next = parseCommand(again) ?? intent(again);
  return next?.action === old.action ? `${drop} und ${again.charAt(0).toLowerCase()}${again.slice(1)}` : null;
}
