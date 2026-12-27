/** days: how it was said ("drei Tage"), '' when no time was named. */
export type MissionRequest = { budget: number; idea: string; days: string };

const USUAL = 500;
const [LEAST, MOST] = [50, 100_000];
const BUSINESS = '(?:business|unternehmen|firma|(?:online[- ]?)?shop|start-?up|marke|gewerbe|company|brand|store)';
// "ein Foto vom Shop" is about a shop, not an order for one.
const LINK = '(?:für|von|vom|an|bei|beim|zu|zum|zur|nach|in|im|am|auf|aus|mit|for|to|of|at|about|from|with)';
const ORDER = new RegExp(`\\b(bau|baue|erstell|erstelle|gründe|gründ|starte|mach|mache|zieh|build|create|start|make)\\b[^.?!]{0,70}?\\b(?:ein|eine|einen|nen|ne|a|an(?= online)|new|neue|neues) (?:(?!${LINK} )[a-zäöüß-]+ ){0,2}?${BUSINESS}(?![a-zäöüß])`, 'i');
const QUESTION = /^\W*(reaper\W+)?(was|wie|warum|wieso|wer|wann|wo|what|how|why|who|when)\b/i;
const IDEA = new RegExp(`${BUSINESS}(?: auf)? (?:für|mit|über|rund um|for|with|about) ((?:[a-zäöüß-]+ ?){1,4})`, 'i');
const NUMBER_WORDS = 'einem|einer|zwei|drei|vier|fünf|sechs|sieben|acht|neun|zehn|vierzehn|dreißig';
const DEADLINE = new RegExp(`\\b(?:in|innerhalb von|binnen) (?:den |der )?(?:nächsten |kommenden )?(\\d{1,3}|${NUMBER_WORDS}) (tag|woche|stunde)(?:e?n)?\\b`, 'i');
const UNITS: Record<string, [one: string, more: string]> = { tag: ['Tag', 'Tage'], woche: ['Woche', 'Wochen'], stunde: ['Stunde', 'Stunden'] };
/** "in den nächsten drei Tagen" is "drei Tage". */
function deadline(said: string): string {
  const [, count, unit] = said.match(DEADLINE) ?? [];
  if (!count) return '';
  const [one, more] = UNITS[unit.toLowerCase()];
  const single = /^(1|einem|einer)$/i.test(count);
  return single ? `${unit.toLowerCase() === 'tag' ? 'ein' : 'eine'} ${one}` : `${count.toLowerCase()} ${more}`;
}
const NOT_AN_IDEA = /^(mich|mir|uns|euros?|budget|einem?|dem|der|den|me|us)\b/i;

/** "Ich hab 500 Euro, bau mir ein Business für Kerzen": the budget and the idea, or null when it's no such order. */
export function missionRequest(said: string): MissionRequest | null {
  if (said.length > 400 || QUESTION.test(said) || !ORDER.test(said)) return null;
  const sum = said.match(/(\d{1,3}(?:\.\d{3})+|\d+)(?:,\d+)?\s*(?:€|euros?\b)/i) ?? said.match(/€\s*(\d{1,3}(?:\.\d{3})+|\d+)/);
  const budget = sum ? Math.min(MOST, Math.max(LEAST, Number(sum[1].replace(/\./g, '')))) : USUAL;
  const found = said.match(IDEA)?.[1].replace(/\s+(mit|für|und|in|bei|with|for|von)\b.*$/i, '').trim() ?? '';
  return { budget, days: deadline(said), idea: NOT_AN_IDEA.test(found) || /^\d/.test(found) ? '' : found };
}
