/** "Ruf nicht an", "Schreib ihm nicht", "Mach kein Licht an": the order is not to do it. Without this he would do it. */
import { asked } from './asked';

const VERB = '(?:mache?|stelle?|rufe?|schreibe?|schicke?|sende?|sage?|spiele?|starte?|weck(?:e)?|erinner(?:e)?|lösche?|schalte?|öffne|suche?|buche?|bestelle?|setze?|antworte?|speichere?|trage?)';
const AFTER = '(?: (?:an|aus|ab|auf|ein|los|weg|vor|zurück|bescheid|daran|dran|mehr|bitte|jetzt|heute|morgen))*';
/** One word, or one with "den" before it, may stand between: "Schreib Max, ich komme nicht" is a message. */
const FORBIDS = [
  new RegExp(`^(?:bitte )?${VERB}(?: (?!(?:das|es|dir|dich) (?:(?:bitte|jetzt|lieber|doch) )?nicht)(?:(?:den|die|das|dem|der|meinen?|meine[rm]?) )?\\p{L}+)? (?:bitte |jetzt |lieber |doch )?nicht${AFTER}$`, 'iu'),
  new RegExp(`^(?:bitte )?${VERB}(?: (?:mir|ihm|ihr))? (?:bitte |jetzt |lieber |doch )?kein(?:en?|e[rm])? \\p{L}+${AFTER}$`, 'iu'),
  /^(?:bitte )?(?:öffne|starte?|lösche?) (?:bitte )?nicht (?:(?:den|die|das) )?\p{L}+$/iu,
  /^(?:bitte )?erinner(?:e)? mich (?:bitte )?nicht(?: mehr)? (?:daran|dran|an .{2,60})$/iu,
  /^(?:bitte )?weck(?:e)? mich (?:bitte |morgen |heute )*nicht$/iu,
];
const TALK = /^spiele? (?:mir )?(?:kein(?:e)? (?:spiel(?:e|chen)?|rolle|theater)|nicht)\b/i;
const RINGS: [RegExp, string][] = [[/weck/i, ' Ist schon einer gestellt, sag: Lösch den Wecker.'], [/erinner/i, ' Ist sie schon gestellt, sag: Lösch die Erinnerung.'], [/timer/i, ' Läuft schon einer, sag: Lösch den Timer.']];

export function notDoing(said: string): string | null {
  const text = asked(said);
  if (TALK.test(text) || !FORBIDS.some((shape) => shape.test(text))) return null;
  return `Okay, mache ich nicht.${RINGS.find(([shape]) => shape.test(text))?.[1] ?? ''}`;
}
