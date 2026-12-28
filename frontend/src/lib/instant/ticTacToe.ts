/** Tic tac toe by voice: the fields are 1 to 9, or "oben links". The board is on the screen, the move is spoken. */
import { NUMBERS } from '../numberWords';
import { asked, isFresh, pick, type Told } from './asked';

const KEY = 'reaper.tictactoe';
const OTHER_GAMES = ['reaper.quiz', 'reaper.hangman', 'reaper.lesson'];
const PLACES = ['oben links', 'oben in der Mitte', 'oben rechts', 'links in der Mitte', 'die Mitte', 'rechts in der Mitte', 'unten links', 'unten in der Mitte', 'unten rechts'];
const HEARD: RegExp[] = [/^(?:oben links|links oben)$/, /^(?:oben(?: in der)? mitte|oben|mitte oben)$/, /^(?:oben rechts|rechts oben)$/, /^(?:links(?: in der)? mitte|links|mitte links)$/, /^(?:in )?(?:die |der )?(?:mitte|mitten?drin|zentrum)$/, /^(?:rechts(?: in der)? mitte|rechts|mitte rechts)$/, /^(?:unten links|links unten)$/, /^(?:unten(?: in der)? mitte|unten|mitte unten)$/, /^(?:unten rechts|rechts unten)$/];
const ROWS = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]];
const GOOD = [4, 0, 2, 6, 8];
const START = /^(?:(?:lass uns |spiele?n? |komm,? |wir spielen |ich will |starte? )?(?:mit mir )?(?:eine runde )?)(?:tic[ -]?tac[ -]?toe?|tick tack toe?|drei gewinnt|xo)(?: spielen| mit mir)?$/i;
const AGAIN = /^(?:ja|noch (?:eine(?: runde)?|mal)|nochmal|neue runde|revanche)$/i;
const GAVE_UP = /^(?:ich gebe? auf|stopp?|aufhören|keine lust(?: mehr)?|schluss|ende)$/i;

type Mark = 'X' | 'O' | '';
/** Emoji are all as wide as each other, so the board stays square in any type. */
const SHOWN = { X: '❌', O: '⭕' };
type State = { board: Mark[]; open: boolean; at: number };

function read(): State | null {
  if (OTHER_GAMES.some((key) => !['null', null].includes(localStorage.getItem(key)))) return null;
  try {
    const state = JSON.parse(localStorage.getItem(KEY) ?? 'null') as State | null;
    return state && isFresh(state.at) ? state : null;
  } catch {
    return null;
  }
}
const keep = (board: Mark[], open: boolean): void => localStorage.setItem(KEY, JSON.stringify({ board, open, at: Date.now() } satisfies State));
const drawn = (board: Mark[]): string => [0, 3, 6].map((row) => board.slice(row, row + 3).map((mark, i) => mark ? SHOWN[mark] : `${row + i + 1}\uFE0F\u20E3`).join(' ')).join('\n');
const has = (board: Mark[], mark: Mark): boolean => ROWS.some((row) => row.every((i) => board[i] === mark));
const free = (board: Mark[]): number[] => board.flatMap((mark, i) => (mark ? [] : [i]));
const put = (board: Mark[], at: number, mark: Mark): Mark[] => board.map((old, i) => (i === at ? mark : old));

/** He wins when he can, stops you when he must, and else takes a good field: strong, but you can trap him. */
function mine(board: Mark[], random: () => number): number {
  const open = free(board);
  const wins = (mark: Mark): number | undefined => open.find((at) => has(put(board, at, mark), mark));
  const good = GOOD.filter((at) => open.includes(at));
  return wins('O') ?? wins('X') ?? (good.includes(4) ? 4 : pick(good.length ? good : open, random));
}

function fieldOf(text: string): number | null {
  const plain = text.toLowerCase().replace(/^(?:ich nehme |nimm |setz(?:e)? )?(?:(?:auf |in )?(?:das )?(?:feld|nummer) )?/, '');
  const n = NUMBERS[plain] ?? (/^[1-9]$/.test(plain) ? Number(plain) : 0);
  const at = n >= 1 && n <= 9 ? n - 1 : HEARD.findIndex((words) => words.test(plain));
  return at < 0 ? null : at;
}

function start(): Told {
  OTHER_GAMES.forEach((key) => localStorage.setItem(key, 'null'));
  const board = Array<Mark>(9).fill('');
  keep(board, true);
  return { text: drawn(board), aloud: 'Du bist X und fängst an. Sag eine Zahl von 1 bis 9, oder zum Beispiel: oben links.' };
}
function end(board: Mark[], line: string): Told {
  keep(board, false);
  return { text: drawn(board), aloud: `${line} Noch eine Runde?` };
}

function move(board: Mark[], at: number, random: () => number): Told {
  if (board[at]) return { text: drawn(board), aloud: 'Das Feld ist schon weg.' };
  const yours = put(board, at, 'X');
  if (has(yours, 'X')) return end(yours, 'Drei in einer Reihe, du gewinnst. Respekt.');
  if (!free(yours).length) return end(yours, 'Unentschieden.');
  const his = mine(yours, random);
  const now = put(yours, his, 'O');
  const took = `Ich nehme ${PLACES[his]}.`;
  if (has(now, 'O')) return end(now, `${took} Drei in einer Reihe, ich gewinne.`);
  keep(now, true);
  return { text: drawn(now), aloud: took };
}

export function ticTacToe(said: string, random = Math.random): Told | null {
  const text = asked(said);
  if (START.test(text)) return start();
  const state = read();
  if (!state) return null;
  if (!state.open) return AGAIN.test(text) ? start() : null;
  if (GAVE_UP.test(text)) {
    keep(state.board, false);
    return { text: 'Dann habe ich gewonnen.' };
  }
  const at = fieldOf(text);
  return at === null ? null : move(state.board, at, random);
}
