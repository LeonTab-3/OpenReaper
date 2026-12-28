/** "Wiederhol das": what Reaper said last, once more. Null when you asked something else or it said nothing yet. */
const ASKS = /^(?:(?:reaper|jarvis)[\s,.!]+)?(?:(?:bitte )?(?:wiederhole?|sag)(?: mir)?(?: das)?(?: bitte)?(?: noch ?(?:ein)?mal)?|noch ?mal(?: bitte)?|lies (?:mir )?(?:das|es)(?: bitte)? noch ?(?:ein)?mal(?: vor)?|was hast du (?:gerade )?gesagt|wie bitte|hä)[\s.!?]*$/i;

export function again(said: string, log: { role: string; text: string }[]): string | null {
  if (!ASKS.test(said.trim()) || /^(?:sag|sag mir)[\s.!?]*$/i.test(said.trim())) return null;
  return [...log].reverse().find((line) => line.role === 'ultron' && line.text.trim())?.text ?? null;
}
