/** "Welche Version bist du?" and "Was ist neu?", from the notes that ship with the app. */
import { phoneNotes } from '../releaseNotes';
import { asked } from './asked';

const MOST = 4;

export function news(said: string): string | null {
  const text = asked(said);
  const [latest] = phoneNotes();
  if (!latest) return null;
  if (/^(?:welche|was für eine) version (?:bist|hast) du(?: gerade)?$|^(?:deine|reaper|app)[ -]?version$/i.test(text)) return `Ich bin Version ${latest.version}.`;
  if (!/^(?:was ist (?:bei dir |an dir )?neu(?: bei dir| an dir)?|was gibt es neues bei dir|hast du ein update|was kann die neue version|was kannst du neues)$/i.test(text)) return null;
  const names = latest.items.slice(0, MOST).map(([name]) => name);
  return `Neu in Version ${latest.version}: ${names.join('. ')}.${latest.items.length > MOST ? ' Den Rest findest du in den Einstellungen unter „Was ist neu“.' : ''}`;
}
