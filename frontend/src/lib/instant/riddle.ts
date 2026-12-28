/** Riddles that wait for your answer. "Auflösen" gives it away. */
import { asked, pick } from './asked';

const KEY = 'reaper.riddle';
const RIDDLES: [riddle: string, answer: string, shape: RegExp][] = [
  ['Was hat Zähne, kann aber nicht beißen?', 'Ein Kamm.', /kamm|säge|reißverschluss/i],
  ['Je mehr du davon wegnimmst, desto größer wird es. Was ist das?', 'Ein Loch.', /loch/i],
  ['Was wird nasser, je mehr es trocknet?', 'Ein Handtuch.', /handtuch|tuch/i],
  ['Was gehört dir, aber andere benutzen es öfter als du?', 'Dein Name.', /name/i],
  ['Was läuft, hat aber keine Beine?', 'Wasser. Oder deine Nase.', /wasser|nase|fluss|uhr/i],
  ['Welcher Hahn kann nicht krähen?', 'Der Wasserhahn.', /wasserhahn|zapfhahn/i],
  ['Was geht über das Wasser und wird nicht nass?', 'Eine Brücke.', /brücke|schatten|licht/i],
  ['Was hat vier Beine und kann nicht laufen?', 'Ein Tisch. Oder ein Stuhl.', /tisch|stuhl|bett/i],
  ['Ich habe Städte, aber keine Häuser, Flüsse, aber kein Wasser. Was bin ich?', 'Eine Landkarte.', /karte|globus|atlas/i],
  ['Was kommt einmal in der Minute, zweimal im Moment, aber nie in tausend Jahren vor?', 'Der Buchstabe M.', /buchstabe|^(?:das |ein )?m$/i],
  ['Welcher Ring ist nicht rund?', 'Der Hering. Oder der Boxring.', /hering|boxring|box/i],
  ['Wer es macht, braucht es nicht. Wer es kauft, will es nicht. Wer es braucht, weiß es nicht. Was ist das?', 'Ein Sarg. Mein Humor, tut mir leid.', /sarg/i],
];
const ASKS = /^(?:(?:gib|stell|erzähl|sag|mach)e? (?:mir |uns )?)?(?:noch )?(?:ein )?(?:neues |anderes )?(?:rätsel|scherzfrage)(?: auf| bitte)?$|^rätsel(?:n)? mit mir$/i;
const GIVE_UP = /^(?:auflösen|auflösung|lösung|löse? auf|ich (?:gebe auf|weiß (?:es )?nicht)|keine ahnung|was ist die (?:lösung|antwort)|sag(?: mir)? die (?:lösung|antwort))$/i;
const LONGEST_ANSWER = 40;

export function riddle(said: string, random = Math.random): string | null {
  const text = asked(said);
  const open = Number(localStorage.getItem(KEY) ?? -1);
  if (ASKS.test(text)) {
    const others = RIDDLES.map((_, i) => i).filter((i) => i !== open);
    const next = pick(others, random);
    localStorage.setItem(KEY, String(next));
    return RIDDLES[next][0];
  }
  const now = RIDDLES[open];
  if (!now) return null;
  const isRight = text.length <= LONGEST_ANSWER && now[2].test(text) && !/^(?:was|wer|wie|wo|wann|mach|öffne|spiel)\b/i.test(text);
  if (!isRight && !GIVE_UP.test(text)) return null;
  localStorage.setItem(KEY, '-1');
  return isRight ? `Richtig! ${now[1]} Noch eins? Sag „Rätsel“.` : now[1];
}
