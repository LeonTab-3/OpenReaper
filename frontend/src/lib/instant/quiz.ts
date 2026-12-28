/** A quiz with three answers to pick from. Only A, B, C or an answer itself counts, so nothing else you say gets lost in it. */
import { asked, isFresh, pick } from './asked';

const KEY = 'reaper.quiz';
/** The right answer comes first. */
const ASKED: [question: string, right: string, wrong: string, wrong2: string][] = [
  ['Welcher Planet ist der größte', 'Jupiter', 'Saturn', 'Neptun'],
  ['Wie viele Knochen hat ein erwachsener Mensch ungefähr', '206', '106', '406'],
  ['Welches Land hat die meisten Einwohner', 'Indien', 'USA', 'Russland'],
  ['Welcher Fluss fließt durch Köln', 'Rhein', 'Elbe', 'Donau'],
  ['Was ist die Hauptstadt von Australien', 'Canberra', 'Sydney', 'Melbourne'],
  ['Welches Tier ist das schnellste an Land', 'Gepard', 'Löwe', 'Pferd'],
  ['Wann fiel die Berliner Mauer', '1989', '1979', '1999'],
  ['Wie viele Herzen hat ein Oktopus', 'Drei', 'Eins', 'Acht'],
  ['Welches Element hat das Zeichen Au', 'Gold', 'Silber', 'Kupfer'],
  ['Wer malte die Mona Lisa', 'Leonardo da Vinci', 'Picasso', 'Van Gogh'],
  ['Wie viele Bundesländer hat Deutschland', '16', '14', '18'],
  ['Welcher Berg ist der höchste der Welt', 'Mount Everest', 'K2', 'Zugspitze'],
  ['Wie viele Spieler hat ein Fußballteam auf dem Platz', '11', '10', '12'],
  ['Welches ist das größte Tier der Welt', 'Blauwal', 'Elefant', 'Giraffe'],
  ['In welchem Jahr war der erste Mensch auf dem Mond', '1969', '1959', '1979'],
  ['Welche Farbe kommt raus, wenn man Blau und Gelb mischt', 'Grün', 'Lila', 'Orange'],
  ['Welches Metall ist bei Zimmertemperatur flüssig', 'Quecksilber', 'Blei', 'Zinn'],
  ['Welche Sprache spricht man in Brasilien', 'Portugiesisch', 'Spanisch', 'Französisch'],
  ['Wie viele Minuten hat ein Tag', '1440', '1240', '2400'],
  ['Welcher Ozean ist der größte', 'Pazifik', 'Atlantik', 'Indischer Ozean'],
  ['Wie viele Beine hat eine Spinne', 'Acht', 'Sechs', 'Zehn'],
  ['Wer schrieb Faust', 'Goethe', 'Schiller', 'Kafka'],
  ['Welcher Planet ist der Sonne am nächsten', 'Merkur', 'Venus', 'Mars'],
  ['Was ist die Hauptstadt der Türkei', 'Ankara', 'Istanbul', 'Izmir'],
];
const LETTERS = ['A', 'B', 'C'];
type State = { right: string; options: string[]; hits: number; all: number; open: boolean; at?: number };

const read = (): State | null => {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? 'null') as State | null;
  } catch {
    return null;
  }
};
const keep = (state: State): void => localStorage.setItem(KEY, JSON.stringify(state));

function next(hits: number, all: number, random: () => number, not = ''): string {
  const [question, right, ...wrong] = pick(ASKED.filter((q) => q[1] !== not), random);
  const at = Math.floor(random() * LETTERS.length);
  const options = [...wrong.slice(0, at), right, ...wrong.slice(at)];
  keep({ right, options, hits, all, open: true });
  return `${question}? ${options.map((o, i) => `${LETTERS[i]}: ${o}`).join('. ')}.`;
}

export function quiz(said: string, random = Math.random): string | null {
  const text = asked(said);
  if (/^(?:(?:ein |starte? (?:ein |das )?|spiel(?:e)?(?: mit mir)? (?:ein )?|mach(?:e)? (?:ein |mal ein )?|lass uns (?:ein )?)?quiz(?: spielen| machen| starten)?|(?:stell mir )?(?:eine )?quizfrage)$/i.test(text)) return next(0, 0, random);
  const now = read();
  if (!now) return null;
  if (!now.open) return /^(?:noch eine(?: frage)?|nächste(?: frage)?|weiter|ja)$/i.test(text) && isFresh(now.at) ? next(now.hits, now.all, random, now.right) : null;
  const answer = text.replace(/^(?:antwort |ich (?:sage|nehme) |es ist |das ist )/i, '').toLowerCase();
  const at = LETTERS.findIndex((l) => l.toLowerCase() === answer);
  const chosen = at >= 0 ? now.options[at] : now.options.find((o) => o.toLowerCase() === answer);
  const gaveUp = /^(?:keine ahnung|weiß (?:ich )?nicht|ich weiß (?:es )?nicht|auflösen)$/i.test(text);
  if (!chosen && !gaveUp) return null;
  const isRight = chosen === now.right;
  const [hits, all] = [now.hits + (isRight ? 1 : 0), now.all + 1];
  keep({ ...now, hits, all, open: false, at: Date.now() });
  return `${isRight ? 'Richtig!' : `Nein, es ist ${now.right}.`} ${hits} von ${all}. Noch eine?`;
}
