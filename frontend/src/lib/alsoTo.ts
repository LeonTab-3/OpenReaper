/** "Und Papa auch", "Schick das auch an Lisa": the message you just had written, for one more person. */
import type { Command } from './commands';
import { asked } from './instant/asked';
import { person } from './people';

const GOOD_FOR_MS = 10 * 60_000;
let last: { order: Command; at: number } | null = null;

export const wrote = (order: Command, now = Date.now()): void => {
  if (order.action === 'message' && order.text && order.who) last = { order, at: now };
};
export const forgetLetter = (): void => { last = null; };

const NAME = String.raw`((?:de[mrn] |meine[mnr]? )?\p{Lu}[\p{L}'’.-]*(?: \p{Lu}[\p{L}'’.-]*)?)`;
const NOBODY = /^(?:ich|du|er|sie|es|wir|ihr|das|mir|dir|ja|nein|heute|morgen)$/i;
const SHAPES = [
  new RegExp(`^(?:[Ss]chreibe?|[Ss]chicke?|[Ss]ende?|[Ss]ag) (?:das (?:gleiche |selbe )?|die nachricht )?(?:auch|nochmal|noch) (?:an )?${NAME}$`, 'u'),
  new RegExp(`^(?:[Dd]as (?:[Gg]leiche|[Ss]elbe)|[Dd]asselbe) (?:auch )?(?:an|für) ${NAME}$`, 'u'),
  new RegExp(`^(?:an )?${NAME} (?:auch|genauso|ebenfalls)$`, 'u'),
];

/** Null when nothing was written lately, or the sentence means something else. */
export function alsoTo(said: string, now = Date.now()): Command | null {
  if (!last || now - last.at > GOOD_FOR_MS) return null;
  const text = asked(said);
  const who = SHAPES.map((shape) => text.match(shape)?.[1]).find(Boolean);
  const to = who && !NOBODY.test(who) && person(`Schreib ${who}: Hallo`)?.who;
  return to ? { ...last.order, who: to } : null;
}
