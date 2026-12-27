/** Reaper also listens to Jarvis. Everything behind this knows only one name. */
/** Also how speech recognizers write "Reaper" when they mishear it. App/HandsFree.swift has the same (WakeRules). */
export const HEARD = 'reapers?|riepers?|ripers?|rippers?|reepers?|repers?|riepa|ripa|ultron|ultran|altron|jarvis|javis|dschawis|dscharwis|tscharwis';
const NAME = `(?:open[\\s-]?)?(?:${HEARD})`;
const HELLO = '(?:(?:hey|hi|hallo|ok|okay)[\\s,]+)?';
const CALLED = new RegExp(`^\\W*${HELLO}${NAME}(?:\\s*[,.!?:]+\\s*|\\s+(?!(?:ist|is|war|was|hat|has|kann|and|und|oder|or)\\b))(?=\\S)`, 'i');
const ONLY = new RegExp(`^\\W*${HELLO}${NAME}\\W*$`, 'i');

export const calledName = (said: string): string => said.replace(CALLED, 'Reaper, ');
/** "Hey Jarvis?" and nothing else. */
export const onlyName = (said: string): boolean => ONLY.test(said);
