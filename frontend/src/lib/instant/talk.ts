/** Mottos, facts, courage, and what people like to ask an assistant. */
import { asked, pick } from './asked';

const MOTTOS = ['Wer wartet, bis er Lust hat, wartet lange. Fang mit zwei Minuten an.', 'Ein kleiner Schritt heute schlägt einen großen Plan für morgen.', 'Angst zeigt dir, was dir wichtig ist. Geh hin.', 'Niemand sieht deine ersten Versuche. Also mach viele.', 'Du musst nicht schnell sein. Nur nicht stehen bleiben.'];
const FACTS = [
  'Ein Oktopus hat drei Herzen.',
  'Honig wird praktisch nie schlecht, wenn er trocken und verschlossen steht.',
  'Auf der Venus dauert ein Tag länger als ein Jahr.',
  'Botanisch gesehen sind Bananen Beeren, Erdbeeren aber nicht.',
  'Der Eiffelturm wird im Sommer ein paar Zentimeter höher, weil sich das Eisen ausdehnt.',
  'Die Luft in einem Blitz wird heißer als die Oberfläche der Sonne.',
  'Wombats machen würfelförmige Haufen.',
  'Babys haben mehr Knochen als Erwachsene, weil später viele zusammenwachsen.',
];
const PUSH = ['Los, {boss}. Such dir die eine Sache, die heute zählt, und fang jetzt an. Ich stell dir gern einen Timer auf 25 Minuten.', '{boss}, du hast schon Schlimmeres geschafft. Aufstehen, Wasser trinken, erster Schritt.', 'Keiner kommt und macht es für dich, {boss}. Gute Nachricht: Du kannst das.'];

const LINES: [RegExp, string[]][] = [
  [/^(?:(?:sag|gib|erzähl)e? (?:mir |uns )?(?:ein(?:en)? )?|hast du (?:ein(?:en)? )?)?(?:zitat|spruch|motto|lebensweisheit)(?: des tages| für mich)?$/i, MOTTOS],
  [/^(?:(?:sag|gib|erzähl|kennst du)e? (?:mir |uns )?(?:einen? )?)?(?:(?:lustig|interessant|krass|zufällig)en? )*(?:fakt|fun ?fact)$|^erzähle? mir (?:was|etwas) (?:interessantes|spannendes|krasses)$/i, FACTS],
  [/^motiviere? mich$|^ich habe? (?:keine|null|kein) (?:lust|motivation|bock)$|^ich brauche motivation$/i, PUSH],
  [/^(?:bist du|ist reaper) (?:besser|schlauer|stärker|cooler) als (?:siri|alexa|google|chatgpt|gemini)$/i, ['Ich habe den besseren Totenkopf. Und ich arbeite nur für dich, {boss}.', 'Frag die mal, ob sie eine Kapuze haben.']],
  [/^(?:singe?(?: mir| uns)?(?: (?:etwas|was|ein lied))?|kannst du singen)$/i, ['Bei meiner Stimme klirren die Fenster. Sag lieber: Spiel Radio.']],
  [/^ich kann nicht (?:ein)?schlafen$/i, ['Leg das Handy weg, atme vier Sekunden ein und sechs aus, zehnmal. Soll ich dich morgen wecken? Sag einfach wann.']],
  [/^ich habe? (?:so |richtig |voll )?hunger$/i, ['Dann ran an den Kühlschrank. Sag mir, was drin ist, und ich mache ein Rezept draus. Oder: Bestell mir eine Pizza.']],
  [/^(?:mach|stell)e? (?:die |deine )?stimme (?:tiefer|höher|härter|weiblich|anders)$/i, ['Andere Stimmen findest du in den Einstellungen unter Stimme. Das Tempo ändere ich sofort: Sag „Sprich langsamer“.']],
  [/^(?:finde?|suche?|wo ist) mein (?:handy|iphone)$/i, ['Hier bin ich, {boss}! Du redest gerade mit ihm.']],
  [/^(?:kannst|sprichst) du (?:auch )?(?:englisch|deutsch|andere sprachen)$/i, ['Ja. Frag einfach, zum Beispiel: Was heißt Danke auf Englisch? In den Einstellungen kannst du mich ganz umstellen.']],
  [/^was ist der sinn des lebens$/i, ['42, sagen die einen. Ich sage: Such dir Menschen, für die du aufstehst, und etwas, das du gern besser können willst.']],
];

export function talk(said: string, boss: string, random = Math.random): string | null {
  const text = asked(said);
  const lines = LINES.find(([shape]) => shape.test(text))?.[1];
  return lines ? pick(lines, random).replace(/\{boss\}/g, boss || 'Boss') : null;
}
