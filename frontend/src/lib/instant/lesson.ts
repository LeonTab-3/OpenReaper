/** A trainer by voice that goes on by itself until "Stopp": foreign words, mental arithmetic, capitals. */
import { NUMBERS } from '../numberWords';
import { asked, big, isFresh, pick, type Told } from './asked';
import { capitalCard } from './capitals';
import { LANGUAGES, wordCard } from './vocabulary';

/** A question, what counts as right, and what he says when it wasn't. */
export type Card = { ask: string; right: string[]; tell: string };
type Deck = (typeof LANGUAGES)[number] | 'kopfrechnen' | 'einmaleins' | 'hauptstädte';
type State = { deck: Deck; card: Card; hits: number; all: number; at: number };

const KEY = 'reaper.lesson';
const OTHER_GAMES = ['reaper.quiz', 'reaper.hangman'];
const BEGIN = String.raw`(?:(?:lerne?|übe?|trainiere?|mache?|spiele?)(?: mit mir)? |lass uns |wir üben |ich will |frag(?:e)? mich |starte? |teste? mich (?:in |im )?)?(?:ein paar |die |das |eine runde )?`;
const FINISH = '(?: ab| lernen| üben| trainieren| machen| spielen)?';
const WORDS = new RegExp(`^${BEGIN}(?:(englisch|spanisch|französisch)e? )?vokabel(?:n|test|trainer)(?: (?:auf |in |für )?(englisch|spanisch|französisch))?${FINISH}$`, 'i');
const SUMS = new RegExp(`^(?:${BEGIN}(?:im )?(?:kopfrechnen|rechnen üben|matheaufgaben|mathe üben)${FINISH}|(?:gib|stell) mir (?:eine |ein paar )?(?:matheaufgaben?|rechenaufgaben?))$`, 'i');
const TIMES = new RegExp(`^${BEGIN}(?:kleine )?(?:ein ?mal ?eins|1x1)${FINISH}$`, 'i');
const TOWNS = new RegExp(`^${BEGIN}hauptstädte(?:[ -]?quiz| raten)?${FINISH}$`, 'i');
const STOP = /^(?:(?:ich )?(?:habe )?(?:keine lust|kein bock)(?: mehr)?|stopp?|stop|aufhören|hör(?:e)? auf|fertig|schluss|ende|genug|es reicht|reicht)$/i;
const UNKNOWN = /^(?:(?:ich )?weiß (?:ich |es )?nicht|keine ahnung|weiter|nächste[sr]?(?: wort| frage| aufgabe)?|sag(?:s| es) mir|auflösen|überspringen)$/i;
const TALK = /^(?:ja|nein|ok(?:ay)?|danke|hallo|hey|bitte|was|wie|wer|wo|warum|hä|reaper|jarvis|moment|warte|gut|cool)\b/i;
const INTRO: Partial<Record<Deck, string>> = { kopfrechnen: 'Kopfrechnen', einmaleins: 'Einmaleins', hauptstädte: 'Hauptstädte' };

const isOpen = (key: string): boolean => /"open":true/.test(localStorage.getItem(key) ?? '');
function read(): State | null {
  try {
    const state = JSON.parse(localStorage.getItem(KEY) ?? 'null') as State | null;
    return state && isFresh(state.at) && !OTHER_GAMES.some(isOpen) ? state : null;
  } catch {
    return null;
  }
}

const between = (from: number, to: number, random: () => number): number => from + Math.floor(random() * (to - from + 1));
function sumCard(random: () => number, isTimes: boolean): Card {
  const kind = isTimes ? 'mal' : pick(['plus', 'minus', 'mal'], random);
  const [a, b] = kind === 'mal' ? [between(2, 10, random), between(2, 10, random)] : [between(11, 89, random), between(3, 60, random)];
  const [x, y] = kind === 'minus' && b > a ? [b, a] : [a, b];
  const sum = kind === 'mal' ? x * y : kind === 'plus' ? x + y : x - y;
  return { ask: `${x} ${kind} ${y}?`, right: [String(sum)], tell: `Es sind ${sum}.` };
}
function draw(deck: Deck, random: () => number, not = ''): Card {
  if (deck === 'hauptstädte') return capitalCard(random, not);
  return deck === 'kopfrechnen' || deck === 'einmaleins' ? sumCard(random, deck === 'einmaleins') : wordCard(deck, random, not);
}

function next(deck: Deck, hits: number, all: number, before: string, random: () => number, not = ''): Told {
  const card = draw(deck, random, not);
  localStorage.setItem(KEY, JSON.stringify({ deck, card, hits, all, at: Date.now() } satisfies State));
  return { text: `${before} ${card.ask}` };
}
const judged = ({ deck, card, hits, all }: State, isRight: boolean, random: () => number): Told =>
  next(deck, hits + Number(isRight), all + 1, isRight ? 'Richtig.' : card.tell, random, card.ask);

function wanted(text: string): Deck | null {
  const words = text.match(WORDS);
  if (words) return (words[1] ?? words[2] ?? 'englisch').toLowerCase() as Deck;
  if (SUMS.test(text)) return 'kopfrechnen';
  if (TIMES.test(text)) return 'einmaleins';
  return TOWNS.test(text) ? 'hauptstädte' : null;
}

function answers(text: string): string[] {
  const plain = text.replace(/^(?:das (?:heißt|ist|sind|macht) |es (?:ist|sind) )?(?:der |die |das |ein |eine )?/i, '').toLowerCase();
  return [plain, String(NUMBERS[plain] ?? plain)];
}

/** A start, a stop, or the right answer. Asked before anything else, so an answer is never taken for something else. */
export function lesson(said: string, random = Math.random): Told | null {
  const text = asked(said);
  const deck = wanted(text);
  if (deck) {
    OTHER_GAMES.forEach((key) => localStorage.setItem(key, 'null'));
    return next(deck, 0, 0, INTRO[deck] ? `${INTRO[deck]}. Mit „Stopp“ hören wir auf.` : `${big(deck)}. Du sagst es auf Deutsch, mit „Stopp“ hören wir auf.`, random);
  }
  const state = read();
  if (!state) return null;
  if (STOP.test(text)) {
    localStorage.setItem(KEY, 'null');
    return { text: `${state.hits} von ${state.all} richtig. ${state.all && state.hits === state.all ? 'Stark.' : 'Morgen sitzt es besser.'}` };
  }
  if (UNKNOWN.test(text)) return judged(state, false, random);
  const right = state.card.right.map((word) => word.toLowerCase());
  return answers(text).some((word) => right.includes(word)) ? judged(state, true, random) : null;
}

/** "Stopp" ends the lesson here. Everywhere else it only makes him quiet. */
export const endsLesson = (said: string): boolean => STOP.test(asked(said)) && read() !== null;

/** One or two words, or a number, nobody else understood while a question is open: a wrong answer. */
export function wrongAnswer(said: string, random = Math.random): Told | null {
  const text = asked(said);
  const state = read();
  return state && /^(?:\d{1,4}|[\p{L}-]+(?: [\p{L}-]+)?)$/u.test(text) && !TALK.test(text) ? judged(state, false, random) : null;
}
