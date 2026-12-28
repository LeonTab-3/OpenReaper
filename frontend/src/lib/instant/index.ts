/** Everything Reaper answers by himself, at once and offline. */
import { aboutMe } from './aboutMe';
import type { Told } from './asked';
import { bedtime } from './bedtime';
import { capitals } from './capitals';
import { chat } from './chat';
import { code } from './code';
import { dates } from './dates';
import { howTo } from './howTo';
import { emergency } from './emergency';
import { hangman } from './hangman';
import { kitchen } from './kitchen';
import { knowledge } from './knowledge';
import { lesson, wrongAnswer } from './lesson';
import { maths } from './maths';
import { moon } from './moon';
import { news } from './news';
import { notes } from './notes';
import { digits, numbers } from './numbers';
import { parked } from './parked';
import { phrases } from './phrases';
import { play } from './play';
import { quiz } from './quiz';
import { riddle } from './riddle';
import { countries } from './countries';
import { school } from './school';
import { solve } from './solve';
import { stopwatch } from './stopwatch';
import { talk } from './talk';
import { ticTacToe } from './ticTacToe';
import { toldMe } from './toldMe';
import { translated } from './vocabulary';

export type { Told } from './asked';
export function instant(said: string, boss: string): Told | null {
  const serious = emergency(said);
  if (serious) return { text: serious };
  const drawn = code(said);
  if (drawn) return drawn;
  const played = ticTacToe(said) ?? hangman(said) ?? lesson(said);
  if (played) return played;
  const line = quiz(said) ?? riddle(said) ?? news(said) ?? parked(said) ?? aboutMe(said) ?? toldMe(said) ?? howTo(said) ?? phrases(said) ?? translated(said) ?? bedtime(said) ?? dates(said) ?? moon(said) ?? solve(said) ?? maths(said) ?? school(said) ?? countries(said) ?? capitals(said) ?? knowledge(said) ?? kitchen(said) ?? numbers(said) ?? stopwatch(said) ?? notes(said);
  if (line) return { text: line };
  const game = play(/\bzähle? /i.test(said) ? digits(said) : said);
  if (game) return game;
  const small = chat(said, boss) ?? talk(said, boss);
  return small ? { text: small } : wrongAnswer(said);
}
