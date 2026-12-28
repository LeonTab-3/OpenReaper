/** Small games, jokes, passwords, decisions and spelling: nothing here needs an AI. */
import { asked, big, pick, type Told } from './asked';

const HANDS = ['Schere', 'Stein', 'Papier'];
const NUMBER = 'reaper.guess';
const HIGHEST = 100;
const LETTERS = 'abcdefghijkmnopqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789!?#%+-';
const LENGTH = 16;
const MOST_COUNTED = 30;
export const JOKES = [
  'Was ist rot und schlecht für die Zähne? Ein Ziegelstein.', 'Warum können Skelette so schlecht lügen? Man durchschaut sie sofort.', 'Was macht ein Skelett im Fitnessstudio? Es will endlich Fleisch auf die Rippen bekommen.',
  'Treffen sich zwei Jäger. Beide tot.', 'Was sitzt auf dem Baum und ruft Aha? Ein Uhu mit Sprachfehler.', 'Was ist orange und geht über die Berge? Eine Wanderine.', 'Wie nennt man einen Bumerang, der nicht zurückkommt? Stock.',
  'Was sagt ein großer Stift zu einem kleinen Stift? Wachsmalstift.', 'Warum summen Bienen? Weil sie den Text vergessen haben.', 'Was ist weiß und stört beim Essen? Eine Lawine.', 'Geht ein Skelett zum Arzt. Sagt der Arzt: Sie kommen aber spät.',
];
const ORACLE = ['Ja.', 'Nein.', 'Ja, auf jeden Fall.', 'Lass es lieber.', 'Klar, mach es.', 'Heute nicht.'];

const beats = (a: string, b: string): boolean => (HANDS.indexOf(a) + 1) % 3 !== HANDS.indexOf(b) && a !== b;
function hands(yours: string, random: () => number): string {
  const mine = pick(HANDS, random);
  if (mine === yours) return `${mine}. Unentschieden.`;
  return `${mine}. ${beats(yours, mine) ? 'Du gewinnst.' : 'Ich gewinne.'}`;
}

function guess(n: number): string | null {
  const wanted = Number(localStorage.getItem(NUMBER) ?? 0);
  if (!wanted) return null;
  if (n !== wanted) return n < wanted ? 'Größer.' : 'Kleiner.';
  localStorage.setItem(NUMBER, '0');
  return `Treffer! Es war die ${wanted}.`;
}

function password(length: number): Told {
  const some = crypto.getRandomValues(new Uint32Array(Math.min(64, Math.max(8, length))));
  const text = [...some].map((n) => LETTERS[n % LETTERS.length]).join('');
  return { text, copy: true, aloud: 'Dein neues Passwort steht im Chat, und ich habe es kopiert.' };
}

const DECIDE = /^(?:entscheide?(?: für mich)?|(?:such|wähl)e?(?: mir| für mich)? aus|was (?:soll ich nehmen|ist besser)|(?:soll ich|lieber))[:,]? (.{1,60}?)(?:,? oder )(.{1,60})$/i;

export function play(said: string, random = Math.random): Told | null {
  const text = asked(said);
  const only = (line: string | null): Told | null => (line === null ? null : { text: line });
  const hand = text.match(/^(schere|stein|papier)$/i);
  if (hand) return only(hands(big(hand[1].toLowerCase()), random));
  if (/^(?:(?:lass uns|spiel(?:e)?(?: mit mir)?|wir spielen) )?(?:schere,? stein,? papier|stein,? schere,? papier|stein,? papier,? schere)(?: spielen)?$/i.test(text)) return only('Los: Sag Schere, Stein oder Papier.');
  if (/^(?:(?:lass uns|spiel(?:e)?(?: mit mir)?) )?(?:zahlen ?raten|zahl erraten|ratespiel)(?: spielen)?$/i.test(text)) {
    localStorage.setItem(NUMBER, String(1 + Math.floor(random() * HIGHEST)));
    return only(`Ich denke an eine Zahl von 1 bis ${HIGHEST}. Rate.`);
  }
  if (/^(?:lass uns |spiel(?:e)?(?: mit mir)? |wollen wir |ich will )?(?:(?:ein|was|etwas|nen) )?(?:spiel(?:en?)?)(?: spielen| spiel)?$/i.test(text) && /spiel/i.test(text)) return only('Gern: Quiz, Zahlenraten oder Schere, Stein, Papier?');
  if (/^\d{1,3}$/.test(text)) return only(guess(Number(text)));
  if (/^(?:ich gebe auf|auflösen|was war die zahl)$/i.test(text)) {
    const wanted = localStorage.getItem(NUMBER);
    localStorage.setItem(NUMBER, '0');
    return only(Number(wanted) ? `Es war die ${wanted}.` : null);
  }
  if (/^(?:(?:erzähl(?:e)?|sag|mach(?:e)?|kennst du)(?: mir| uns)? )?(?:noch )?(?:einen|ein|nen)? ?(?:witz|flachwitz)(?: erzählen)?$|^bring mich zum lachen$|^noch (?:eine[nr]|ein)$/i.test(text)) return only(pick(JOKES, random));
  if (/^(?:(?:erstell(?:e)?|generier(?:e)?|mach(?:e)?|gib|erzeug(?:e)?)(?: mir)? )(?:ein )?(?:neues )?(?:sicheres |starkes )?passwort(?: mit \d{1,2} (?:zeichen|stellen|buchstaben))?$/i.test(text)) return password(Number(text.match(/\d+/)?.[0] ?? LENGTH));
  if (/^(?:ja oder nein|sag ja oder nein)$/i.test(text)) return only(pick(ORACLE, random));
  const to = Number(text.match(/^zähle? (?:(?:von (?:1|eins) )?bis) (\d{1,2})$/i)?.[1] ?? 0);
  if (to > 0 && to <= MOST_COUNTED) return only(`${Array.from({ length: to }, (_, i) => i + 1).join(', ')}.`);
  const down = Number(text.match(/^zähle? (?:von (\d{1,2}) )?(?:runter|rückwärts)(?: von (\d{1,2}))?$/i)?.slice(1).find(Boolean) ?? 0);
  if (down > 0 && down <= MOST_COUNTED) return only(`${Array.from({ length: down }, (_, i) => down - i).join(', ')}. Null!`);
  const two = text.match(DECIDE) ?? text.match(/^(\p{Lu}[\p{L}-]{1,30}) oder (\p{Lu}[\p{L}-]{1,30})$/u) ?? text.match(/^entscheide? zwischen (.{1,40}?) und (.{1,40})$/i);
  if (two) return only(`${big(pick([two[1], two[2]], random))}.`);
  const who = text.match(/^[Ww]er (?:soll|muss|darf|fängt|bezahlt|zahlt|macht|geht|ist) [^,]{0,40}?[,:]? ?(\p{Lu}\p{L}+|ich) oder (\p{Lu}\p{L}+|ich)$/u);
  if (who) return { text: `${pick([who[1], who[2]].map((name) => (name === 'ich' ? 'Du' : name)), Math.random)}.` };
  const back = text.match(/^(?:schreibe?|sage?|was ist|lies) (?:mir )?(?:das wort )?(\p{L}{2,30}) rückwärts$/iu)?.[1];
  if (back) return { text: `${big([...back.toLowerCase()].reverse().join(''))}.` };
  const letters = text.match(/^(?:wie ?viele?|zähle? die) buchstaben (?:hat|von|in|sind in)(?: (?:das|dem) wort)? (\p{L}{2,60})$/iu)?.[1];
  if (letters) return { text: `${[...letters].length} Buchstaben.` };
  const word = text.match(/^(?:buchstabier(?:e)?|wie (?:buchstabiert|schreibt) man) (?:mir )?(?:das wort )?(\p{L}{2,30})$/iu);
  return only(word ? `${[...word[1].toUpperCase()].join(', ')}.` : null);
}
