/** Hangman by voice: letters as speech writes them ("eff", "E wie Emil"), the word on the screen. */
import { asked, isFresh, pick, type Told } from './asked';

const KEY = 'reaper.hangman';
const QUIZ = 'reaper.quiz';
const LIVES = 8;
const WORDS = ['TOTENKOPF', 'KAPUZE', 'GITARRE', 'PIZZA', 'FAHRRAD', 'RAKETE', 'DINOSAURIER', 'SCHOKOLADE', 'KROKODIL', 'GEWITTER', 'FLUGZEUG', 'PINGUIN', 'BANANE', 'TASCHENLAMPE', 'KONZERT', 'SKELETT', 'PYRAMIDE', 'VULKAN', 'KAKTUS', 'ROBOTER', 'STADION', 'PIRAT', 'SCHLAGZEUG', 'WASSERFALL', 'LAGERFEUER', 'MOTORRAD', 'ASTRONAUT', 'SPAGHETTI', 'LABYRINTH', 'HAIFISCH'];
const SPOKEN: Record<string, string> = { be: 'B', ce: 'C', zeh: 'C', de: 'D', ef: 'F', eff: 'F', ge: 'G', ha: 'H', jot: 'J', jott: 'J', ka: 'K', el: 'L', ell: 'L', em: 'M', en: 'N', enn: 'N', pe: 'P', ku: 'Q', kuh: 'Q', er: 'R', err: 'R', es: 'S', ess: 'S', te: 'T', tee: 'T', vau: 'V', we: 'W', weh: 'W', ix: 'X', ypsilon: 'Y', zett: 'Z', zet: 'Z' };
const START = /^(?:(?:lass uns |spiele?n? |komm,? |wir spielen |ich will )?(?:mit mir )?(?:eine runde )?)galgen(?:männchen|mann|raten)(?: spielen)?$/i;
const AGAIN = /^(?:ja|noch (?:eine(?: runde)?|mal|ein wort)|nochmal|neue runde|weiter)$/i;
const GAVE_UP = /^(?:ich gebe? auf|auflösen|lös(?:e)? auf|keine ahnung|sag (?:mir )?das wort|(?:was|welches) (?:wort )?(?:war|ist) es)$/i;
type State = { word: string; tried: string[]; open: boolean; at?: number };

function read<T>(key: string): T | null {
  try {
    return JSON.parse(localStorage.getItem(key) ?? 'null') as T | null;
  } catch {
    return null;
  }
}
const keep = (state: State): void => localStorage.setItem(KEY, JSON.stringify(state));
const shown = ({ word, tried }: State): string => [...word].map((l) => (tried.includes(l) ? l : '_')).join(' ');
const wrong = ({ word, tried }: State): number => tried.filter((l) => !word.includes(l)).length;
const listed = (all: number[]): string => (all.length > 1 ? `${all.slice(0, -1).join(', ')} und ${all[all.length - 1]}` : `${all[0]}`);

function letterOf(text: string): string | null {
  const plain = text.replace(/^(?:der |den )?(?:buchstabe )?(?:ein(?:en)? |ich nehme (?:ein )?|ist (?:da )?ein )?/i, '').replace(/ (?:drin|dabei)$/i, '');
  const named = plain.match(/^(\p{L}) wie \p{L}{2,}$/iu)?.[1] ?? plain;
  return SPOKEN[named.toLowerCase()] ?? (/^[a-z]$/i.test(named) ? named.toUpperCase() : null);
}

function start(random: () => number): Told {
  const word = pick(WORDS, random);
  localStorage.setItem(QUIZ, 'null'); // its answers are letters, too
  keep({ word, tried: [], open: true });
  return { text: `${shown({ word, tried: [], open: true })} (${word.length} Buchstaben)`, aloud: `Ich denke an ein Wort mit ${word.length} Buchstaben. Du hast ${LIVES} Fehlversuche. Sag einen Buchstaben, am besten so: E wie Emil.` };
}
function end(state: State, aloud: string): Told {
  keep({ ...state, open: false, at: Date.now() });
  return { text: [...state.word].join(' '), aloud: `${aloud} Noch eine Runde?` };
}

function guess(state: State, letter: string): Told {
  if (state.tried.includes(letter)) return { text: shown(state), aloud: `${letter} hattest du schon.` };
  const now = { ...state, tried: [...state.tried, letter] };
  if (!shown(now).includes('_')) return end(now, `Richtig, ${now.word}! Du lebst noch.`);
  const left = LIVES - wrong(now);
  if (left <= 0) return end(now, `Vorbei, du hängst. Es war ${now.word}.`);
  keep(now);
  const places = [...now.word].flatMap((l, i) => (l === letter ? [i + 1] : []));
  return { text: shown(now), aloud: places.length ? `${letter} ist drin, an Stelle ${listed(places)}.` : `${letter} ist nicht drin. Noch ${left} ${left === 1 ? 'Fehlversuch' : 'Fehlversuche'}.` };
}

export function hangman(said: string, random = Math.random): Told | null {
  const text = asked(said);
  if (START.test(text)) return start(random);
  const state = read<State>(KEY);
  if (!state || read<{ open: boolean }>(QUIZ)?.open) return null;
  if (!state.open) return AGAIN.test(text) && isFresh(state.at) && !read(QUIZ) ? start(random) : null;
  if (GAVE_UP.test(text)) return end(state, `Es war ${state.word}.`);
  if (text.toUpperCase() === state.word) return end(state, `Richtig, ${state.word}! Du lebst noch.`);
  const letter = letterOf(text);
  return letter ? guess(state, letter) : null;
}
