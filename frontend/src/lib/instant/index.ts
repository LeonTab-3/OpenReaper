/** Everything Reaper answers by himself, at once and offline. */
import { aboutMe } from './aboutMe';
import type { Told } from './asked';
import { chat } from './chat';
import { code } from './code';
import { dates } from './dates';
import { notes } from './notes';
import { play } from './play';
import { quiz } from './quiz';
import { stopwatch } from './stopwatch';

export type { Told } from './asked';
export function instant(said: string, boss: string): Told | null {
  const drawn = code(said);
  if (drawn) return drawn;
  const line = quiz(said) ?? aboutMe(said) ?? dates(said) ?? stopwatch(said) ?? notes(said);
  if (line) return { text: line };
  const game = play(said);
  if (game) return game;
  const small = chat(said, boss);
  return small ? { text: small } : null;
}
