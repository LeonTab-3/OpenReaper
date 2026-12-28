/** "Ich hab eine Business-Idee." "Erzähl." "Eine App für …": and "Bau mir die zweite" after a list of ideas. */
import { parseCommand } from '../commands';
import { intent } from '../intent';
import { standard } from '../slang';
import { titleOf } from './templates';

export const ASK_IDEA = 'Erzähl, Boss. Was ist deine Idee?';
const HAVE_ONE = /^(?:ich habe? (?:da )?|hör zu,? ich habe? )(?:eine|ne|die) (?:neue |gute |geile |krasse |super )?(?:business|geschäfts|start-?up|firmen)[- ]?idee$/i;
export const asksIdea = (text: string): boolean => HAVE_ONE.test(text);

const BUILD = '(?:bau|mach|erstell|start|plan)e? (?:mir )?(?:bitte )?';
const BUSINESS = '(?:business|unternehmen|firma|shop|start-?up)';
const OUT_OF_IT = new RegExp(`^(?:ja,? |okay,? )?(?:${BUILD})?(?:(?:daraus|draus|dafür|damit) (?:ein|nen|eine|einen) ${BUSINESS}|(?:ein|nen|eine|einen) ${BUSINESS} (?:daraus|draus|dafür|damit))$`, 'i');
const COUNT: Record<string, number> = { erste: 1, eins: 1, zweite: 2, zwei: 2, dritte: 3, drei: 3, vierte: 4, vier: 4, fünfte: 5, fünf: 5, sechste: 6, sechs: 6 };
const PICK = new RegExp(`^(?:${BUILD}|(?:ich )?(?:nehme?|nimm|will) )(?:ein ${BUSINESS} (?:aus|für|mit) )?(?:die |der |das |idee |nummer )*(\\d|${Object.keys(COUNT).join('|')})(?:n|\\.)?(?: idee)?(?: auf| um)?$`, 'i');
const NO_IDEA = /^(?:nein|ne|nee|egal|nichts|vergiss|stopp?|abbrechen|keine|weiß|wie|was|wer|wo|wann|warum|wieso|kannst|hast|erzähl|sag|danke|okay|ok|ja)(?!\p{L})/iu;
/** A question or an order ("Stell einen Timer") is not the idea he asked for. */
const isIdea = (text: string): boolean => text.length >= 3 && !text.endsWith('?') && !NO_IDEA.test(text) && !parseCommand(standard(text)) && !intent(standard(text));
const order = (idea: string): string => `Bau mir ein Business: ${idea}`;

/** The whole order, or null. `prev`: what you said before, `reply`: what Reaper answered. */
export function pickedUp(text: string, prev: string, reply: string): string | null {
  if (reply === ASK_IDEA) return isIdea(text) ? order(text) : null;
  const pick = /ideen?\b/i.test(prev) ? text.match(PICK)?.[1].toLowerCase() : undefined;
  if (pick) {
    const n = COUNT[pick] ?? Number(pick);
    const line = reply.match(new RegExp(`(?:^|\\s)${n}[.)]\\s+(.+?)(?=\\s+${n + 1}[.)]\\s|\\n|$)`))?.[1].replace(/\*/g, '').trim(); // the talk keeps a list in one line
    return line ? order(line) : null;
  }
  return OUT_OF_IT.test(text) && titleOf(prev).split(' ').length > 1 ? order(prev) : null;
}
