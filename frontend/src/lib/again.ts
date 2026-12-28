/** "Wiederhol das": what Reaper said last, once more. Null when you asked something else or it said nothing yet. */
import { asked } from './instant/asked';
import { standard } from './slang';

const ASKS = /^(?:(?:reaper|jarvis)[\s,.!]+)?(?:(?:bitte )?(?:wiederhole?|sag)(?: mir)?(?: das)?(?: bitte)?(?: noch ?(?:ein)?mal)?|noch ?mal(?: bitte)?|lies (?:mir )?(?:das|es)(?: bitte)? noch ?(?:ein)?mal(?: vor)?|was hast du (?:gerade )?gesagt|wie bitte|hä)[\s.!?]*$/i;

const MINE = /^was habe ich (?:dich |dir |zu dir )?(?:gerade |eben |zuletzt )*(?:gefragt|gesagt)[\s.!?]*$/i;

export function again(said: string, log: { role: string; text: string }[]): string | null {
  const asksMine = (text: string): boolean => MINE.test(standard(asked(text)));
  const yours = log.filter((line) => line.role === 'user' && !asksMine(line.text)).pop()?.text;
  if (asksMine(said)) return yours ? `Du hast gesagt: ${asked(yours)}` : null;
  if (!ASKS.test(said.trim()) || /^(?:sag|sag mir)[\s.!?]*$/i.test(said.trim())) return null;
  return [...log].reverse().find((line) => line.role === 'ultron' && line.text.trim())?.text ?? null;
}
