/** A vocabulary trainer: he asks the foreign word, you say it in German, because his ears listen in German. */
import { asked, big, isFresh, pick, type Told } from './asked';

const KEY = 'reaper.vocabulary';
const OTHER_GAMES = ['reaper.quiz', 'reaper.hangman'];
const LANGUAGES = ['englisch', 'spanisch', 'französisch'] as const;
/** German (more than one answer with "/"), English, Spanish, French. No word that is an order, like Licht or Musik. */
const WORDS = `Hund|dog|el perro|le chien
Katze|cat|el gato|le chat
Pferd|horse|el caballo|le cheval
Vogel|bird|el pájaro|l’oiseau
Fisch|fish|el pez|le poisson
Haus|house|la casa|la maison
Tür|door|la puerta|la porte
Tisch|table|la mesa|la table
Stuhl|chair|la silla|la chaise
Bett|bed|la cama|le lit
Schlüssel|key|la llave|la clé
Buch|book|el libro|le livre
Schule|school|la escuela|l’école
Lehrer|teacher|el profesor|le professeur
Freund|friend|el amigo|l’ami
Kind|child|el niño|l’enfant
Mutter/Mama|mother|la madre|la mère
Vater/Papa|father|el padre|le père
Bruder|brother|el hermano|le frère
Schwester|sister|la hermana|la sœur
Brot|bread|el pan|le pain
Wasser|water|el agua|l’eau
Milch|milk|la leche|le lait
Käse|cheese|el queso|le fromage
Apfel|apple|la manzana|la pomme
Ei|egg|el huevo|l’œuf
Zucker|sugar|el azúcar|le sucre
Baum|tree|el árbol|l’arbre
Blume|flower|la flor|la fleur
Sonne|sun|el sol|le soleil
Mond|moon|la luna|la lune
Stern|star|la estrella|l’étoile
Regen|rain|la lluvia|la pluie
Schnee|snow|la nieve|la neige
Feuer|fire|el fuego|le feu
Meer/See|sea|el mar|la mer
Berg|mountain|la montaña|la montagne
Stadt|city|la ciudad|la ville
Straße|street|la calle|la rue
Zug|train|el tren|le train
Flugzeug/Flieger|plane|el avión|l’avion
Fahrrad/Rad|bicycle|la bicicleta|le vélo
Geld|money|el dinero|l’argent
Arbeit|work|el trabajo|le travail
Kopf|head|la cabeza|la tête
Hand|hand|la mano|la main
Herz|heart|el corazón|le cœur
Auge|eye|el ojo|l’œil
Tag|day|el día|le jour
Nacht|night|la noche|la nuit
Woche|week|la semana|la semaine
Jahr|year|el año|l’année
rot|red|rojo|rouge
blau|blue|azul|bleu
grün|green|verde|vert
schwarz|black|negro|noir
weiß|white|blanco|blanc
groß|big|grande|grand
klein|small|pequeño|petit
schnell|fast|rápido|rapide
neu|new|nuevo|nouveau
schön|beautiful|hermoso|beau
glücklich|happy|feliz|heureux
essen|to eat|comer|manger
trinken|to drink|beber|boire
schlafen|to sleep|dormir|dormir
laufen/rennen|to run|correr|courir
lesen|to read|leer|lire`.split('\n').map((line) => line.split('|'));
const START = /^(?:(?:lerne?|übe?|trainiere?)(?: mit mir)? |lass uns |ich will |frag(?:e)? mich |starte? |mach(?:e)? (?:mit mir )?|teste? mich (?:in )?)?(?:ein paar |die )?(?:(englisch|spanisch|französisch)e? )?vokabel(?:n|test|trainer)(?: (?:auf |in |für )?(englisch|spanisch|französisch))?(?: ab| lernen| üben| trainieren)?$/i;
const STOP = /^(?:(?:ich )?(?:habe )?(?:keine lust|kein bock)(?: mehr)?|stopp?|stop|aufhören|hör(?:e)? auf|fertig|schluss|ende|genug|es reicht|reicht)$/i;
const UNKNOWN = /^(?:(?:ich )?weiß (?:ich |es )?nicht|keine ahnung|weiter|nächste[sr]?(?: wort)?|sag(?:s| es) mir|auflösen|überspringen)$/i;
const TALK = /^(?:ja|nein|ok(?:ay)?|danke|hallo|hey|bitte|was|wie|wer|wo|warum|hä|reaper|jarvis|moment|warte|gut|cool)\b/i;
type State = { word: string; at: number; hits: number; all: number };

const isOpen = (key: string): boolean => /"open":true/.test(localStorage.getItem(key) ?? '');
function read(): State | null {
  try {
    const state = JSON.parse(localStorage.getItem(KEY) ?? 'null') as State | null;
    return state && isFresh(state.at) && !OTHER_GAMES.some(isOpen) ? state : null;
  } catch {
    return null;
  }
}
const languageOf = (word: string): number => [1, 2, 3].find((at) => WORDS.some((row) => row[at] === word)) ?? 1;

function ask(at: number, hits: number, all: number, before: string, random: () => number, not = ''): Told {
  const word = pick(WORDS.filter((row) => row[at] !== not), random)[at];
  localStorage.setItem(KEY, JSON.stringify({ word, at: Date.now(), hits, all }));
  const line = `${before} Was heißt „${word}“?`.trim();
  return { text: line };
}

function judged(state: State, isRight: boolean, random: () => number): Told {
  const at = languageOf(state.word);
  const [german] = WORDS.find((row) => row[at] === state.word) ?? [''];
  return ask(at, state.hits + Number(isRight), state.all + 1, isRight ? 'Richtig.' : `„${state.word}“ heißt ${german.split('/')[0]}.`, random, state.word);
}

/** A start, a stop, or the right word. Asked before anything else, so an answer is never taken for something else. */
export function vocabulary(said: string, random = Math.random): Told | null {
  const text = asked(said);
  const start = text.match(START);
  if (start) {
    OTHER_GAMES.forEach((key) => localStorage.setItem(key, 'null'));
    const language = (start[1] ?? start[2] ?? 'englisch').toLowerCase() as (typeof LANGUAGES)[number];
    return ask(LANGUAGES.indexOf(language) + 1, 0, 0, `${big(language)}. Du sagst es auf Deutsch, mit „Stopp“ hören wir auf.`, random);
  }
  const state = read();
  if (!state) return null;
  if (STOP.test(text)) {
    localStorage.setItem(KEY, 'null');
    return { text: `${state.hits} von ${state.all} richtig. ${state.all && state.hits === state.all ? 'Stark.' : 'Morgen sitzt es besser.'}` };
  }
  if (UNKNOWN.test(text)) return judged(state, false, random);
  const row = WORDS.find((words) => words[languageOf(state.word)] === state.word);
  const answer = text.replace(/^(?:das (?:heißt|ist) |es ist )?(?:der |die |das |ein |eine )?/i, '').toLowerCase();
  return row?.[0].toLowerCase().split('/').includes(answer) ? judged(state, true, random) : null;
}

/** "Stopp" ends the lesson here. Everywhere else it only makes him quiet. */
export const endsLesson = (said: string): boolean => STOP.test(asked(said)) && read() !== null;

/** One or two words nobody else understood, while a question is open: a wrong answer. */
export function wrongWord(said: string, random = Math.random): Told | null {
  const text = asked(said);
  const state = read();
  return state && /^[\p{L}-]+(?: [\p{L}-]+)?$/u.test(text) && !TALK.test(text) ? judged(state, false, random) : null;
}

/** "Was heißt Hund auf Englisch?", also the other way round. */
export function translated(said: string): string | null {
  const text = asked(said);
  const to = text.match(/^(?:was (?:heißt|bedeutet)|wie (?:sagt man|heißt)|übersetze?) (?:der |die |das )?(.{2,20}?) (?:auf|ins?) (englisch|spanisch|französisch)e?$/i);
  if (to) {
    const row = WORDS.find((words) => words[0].toLowerCase().split('/').includes(to[1].toLowerCase()));
    return row ? `${big(to[1])} heißt auf ${big(to[2])}: ${row[LANGUAGES.indexOf(to[2].toLowerCase() as (typeof LANGUAGES)[number]) + 1]}.` : null;
  }
  const from = text.match(/^(?:was (?:heißt|bedeutet)|übersetze?) (.{2,20}?) auf deutsch$/i)?.[1].toLowerCase();
  const row = from && WORDS.find((words) => words.slice(1).some((word) => [word, word.replace(/^(?:to |el |la |le |les |l’)/, '')].includes(from)));
  return row ? `„${big(from)}“ heißt ${row[0].split('/')[0]}.` : null;
}
