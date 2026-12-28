/** "Wo liegt der Schlüssel?", "Was mag Lisa nicht?": what you told him in your own words, found again without any AI. */
import { memories } from '../memory';
import { asked } from './asked';

const MOST = 3;
const THING = String.raw`(?:der |die |das |den |mein(?:e[nm]?)? )?(\p{L}[\p{L} -]{2,30}?)`;
/** The question, and what a memory must hold besides the thing to answer it. */
const ASKS: [RegExp, RegExp][] = [
  [new RegExp(`^wo (?:liegt|ist|steht|sind|liegen|hängt|habe ich) (?=der |die |das |den |mein)${THING}(?: hingelegt| versteckt| hingetan| gelassen)?$`, 'iu'), /\b(?:liegt|liegen|ist|sind|steht|stehen|hängt|versteckt|gelegt)\b.* (?:in|im|bei|beim|auf|unter|hinter|neben|am|an|vor|über|zwischen|zu)\b/i],
  [new RegExp(`^wann (?:ist|sind|hat|haben|habe ich|kommt|beginnt|fängt|geht) ${THING}(?: an| los)?$`, 'iu'), /\d|\b(?:montag|dienstag|mittwoch|donnerstag|freitag|samstag|sonntag|morgens|abends|früh|mittag)/i],
  [new RegExp(`^was (?:mag|isst|trinkt|will|möchte|hasst|braucht) ${THING}(?: (?:nicht|gern|gerne|am liebsten))*$`, 'iu'), /mag|isst|trinkt|will|möchte|hasst|liebt|braucht|wünscht|allergisch/i],
  [new RegExp(`^(?:was|weißt du etwas|weißt du was) (?:weißt du |hast du dir )?(?:über|von|zu) ${THING}(?: gemerkt)?$`, 'iu'), /./],
  [new RegExp(`^(?:wie heißt|wer ist) (?=mein)${THING}$`, 'iu'), /\bheißt\b/i],
  [new RegExp(`^wer (?:hat|ist|kommt) ${THING}$`, 'iu'), /\b(?:hat|ist|kommt)\b/i],
];
const NOT_A_THING = /^(?:mich|mir|dir|dich|uns|euch|es|das|ihn|sie|ich|du|du gerade|wetter)$/i;
const holds = (line: string, thing: string): boolean => new RegExp(`(?<!\\p{L})${thing.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?!\\p{L})`, 'iu').test(line);

export function toldMe(said: string): string | null {
  const text = asked(said);
  for (const [shape, needs] of ASKS) {
    const thing = text.match(shape)?.[1].trim();
    if (!thing || NOT_A_THING.test(thing)) continue;
    const found = memories().filter((line) => holds(line, thing) && needs.test(line)).slice(0, MOST);
    if (found.length) return `Du hast mir gesagt${/^dass /i.test(found[0]) ? ', ' : ': '}${found.join('; ')}.`;
  }
  return null;
}
