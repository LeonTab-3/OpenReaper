/** Reaper also listens to Jarvis. Everything behind this knows only one name. */
/** Also how speech recognizers write "Reaper" when they mishear it. WakeRules.swift has the same. */
export const HEARD = 'reapers?|riepers?|ripers?|rippers?|reepers?|repers?|riepa|ripa|rieba|rieber|reaber|riaper|griper|ultron|ultran|altron|jarvis|javis|jarwis|järvis|jervis|dschawis|dschavis|dscharwis|tscharwis|tschavis';
const NAME = `(?:open[\\s-]?)?(?:${HEARD})`;
const HELLO = '(?:(?:hey|hi|hallo|ok|okay)[\\s,]+)?';
const CALLED = new RegExp(`^\\W*${HELLO}${NAME}(?:\\s*[,.!?:]+\\s*|\\s+(?!(?:ist|is|war|was|hat|has|kann|and|und|oder|or)\\b))(?=\\S)`, 'i');
const ONLY = new RegExp(`^\\W*${HELLO}${NAME}\\W*$`, 'i');

export const calledName = (said: string): string => said.replace(CALLED, 'Reaper, ');
/** "Hey Jarvis?" and nothing else. */
export const onlyName = (said: string): boolean => ONLY.test(said);

const WAKE = new RegExp(`(?<![\\p{L}])(?:${HEARD})(?![\\p{L}])[,.!?:]*\\s*`, 'iu');
/** What was said to Reaper: the words behind its name, the whole sentence when the name comes last ("Wie spät ist es, Reaper?"), '' for the name alone. Null: nobody called it. */
export function toReaper(said: string): string | null {
  const m = WAKE.exec(said);
  if (!m) return null;
  const after = said.slice(m.index + m[0].length).trim();
  if (/[\p{L}\p{N}]/u.test(after)) return after;
  return said.slice(0, m.index).replace(/^\s*(?:hey|hi|hallo|ok|okay)\b/i, '').replace(/^[\s,]+|[\s,]+$/g, '');
}
