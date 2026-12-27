/** What to do with the last answer: "Schick das Max", "Kopier das", "Merk dir das", "Teil das". */
import { asked } from './instant/asked';
import { keepNote } from './instant/notes';
import type { Command } from './commands';
import { person } from './people';

const IT = '(?:das|die (?:letzte )?antwort|es|den text|deine antwort)';
const LONGEST = 1200;
const COPY = new RegExp(`^kopiere? ${IT}(?: in die zwischenablage)?$`, 'i');
const NOTE = new RegExp(`^(?:merke? dir|notiere?|speichere?) ${IT}(?: als notiz)?$`, 'i');
const SHARE = new RegExp(`^(?:teile?) ${IT}$`, 'i');
const MAIL = new RegExp(`^(?:schicke?|sende?)(?: mir)? ${IT} (?:als|per) (?:e-?)?mail$`, 'i');
const SEND = [new RegExp(`^(?:schicke?|sende?|schreibe?|leite?) ${IT} (?:an )?(.{2,40}?)(?: weiter)?$`, 'i'), new RegExp(`^(?:schicke?|sende?|schreibe?) (.{2,40}?) ${IT}$`, 'i')];
const NOBODY = /^(?:mir|ab|weg|auf|um|neu|nochmal|noch mal|nach hause)\b/i;

export type Handed = { command: Command } | { said: string } | { share: string };

/** Null when the sentence means something else. `last` is what Reaper said last. */
export function handover(said: string, last: string): Handed | null {
  const text = asked(said);
  const to = SEND.map((shape) => text.match(shape)?.[1]).find((name) => name && !NOBODY.test(name));
  const [copies, notes, shares, mails] = [COPY, NOTE, SHARE, MAIL].map((shape) => shape.test(text));
  if (!copies && !notes && !shares && !mails && !to) return null;
  const body = last.trim().slice(0, LONGEST);
  if (!body) return { said: 'Ich habe noch nichts gesagt. Frag mich erst etwas.' };
  if (copies) return { command: { action: 'copy', text: body, lang: 'de' } };
  if (notes) return { said: keepNote(body) };
  if (shares) return { share: body };
  if (mails) return { command: { action: 'message', kind: 'mail', text: body, lang: 'de' } };
  const order = person(`Schreib ${to}: Antwort`);
  return order?.action === 'message' && order.who ? { command: { ...order, text: body } } : null;
}
