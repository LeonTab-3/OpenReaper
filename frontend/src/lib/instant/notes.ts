/** Your own notes, kept on the phone: "Neue Notiz: Schlüssel liegt bei Oma", "Lies meine Notizen vor". */
import { asked } from './asked';

const KEY = 'reaper.notes';
const MOST = 100;
const READ = 5;
const NEW = /^(?:(?:mach(?:e)?|erstell(?:e)?|schreib(?:e)?|speicher(?:e)?)(?: mir)? )?(?:eine |ne )?(?:neue )?notiz[:,]? (?:dass )?(.{2,600})$/i;
const AS_NOTE = /^(?:speicher(?:e)?|notier(?:e)?|merk(?:e)? dir) (.{2,600}) als notiz(?: ab)?$/i;
const LIST = /^(?:(?:lies|zeig(?:e)?)(?: mir)? (?:alle |meine |die )*notizen(?: vor)?|meine notizen|was steht in meinen notizen|welche notizen habe ich)$/i;
const FIND = /^(?:such(?:e)?|finde|zeig(?:e)?(?: mir)?|lies(?: mir)?) (?:in meinen notizen (?:nach )?|(?:die |meine )?notiz(?:en)? (?:über|zu[mr]?|mit|von) )(.{2,60}?)(?: vor)?$/i;
const LAST = /^(?:lösch(?:e)?|entfern(?:e)?) (?:die |meine )?letzte notiz$/i;
const ONE = /^(?:lösch(?:e)?|entfern(?:e)?) (?:die |meine )?notiz (?:über |zu[mr]? |mit |von )?(.{2,60})$/i;
const ALL = /^(?:lösch(?:e)?|entfern(?:e)?) alle(?: meine)? notizen$/i;
const WHOLE = /^(?:lösch(?:e)?|entfern(?:e)?) (?:meine|die) notizen$/i;

const load = (): string[] => {
  try {
    const kept: unknown = JSON.parse(localStorage.getItem(KEY) || '[]');
    return Array.isArray(kept) ? kept.filter((x): x is string => typeof x === 'string') : [];
  } catch {
    return [];
  }
};
const save = (all: string[]): void => localStorage.setItem(KEY, JSON.stringify(all.slice(-MOST)));
const holds = (note: string, word: string): boolean => note.toLowerCase().includes(word.toLowerCase());

/** "dass ich Öl kaufen muss" is kept as "Öl kaufen". */
export const plainNote = (text: string): string => text.match(/^(?:dass )?ich (.{2,}) (?:muss|soll|sollte|will|möchte)$/i)?.[1] ?? text;

export function keepNote(text: string): string {
  save([...load(), text.trim()]);
  return 'Notiert.';
}
function read(notes: string[], none: string): string {
  if (!notes.length) return none;
  const newest = [...notes].reverse().slice(0, READ);
  const rest = notes.length - newest.length;
  return `${newest.map((n, i) => `${i + 1}. ${n}`).join('. ')}.${rest ? ` Und ${rest} ältere.` : ''}`;
}
function remove(word: string): string {
  const [all, hits] = [load(), load().filter((n) => holds(n, word))];
  if (hits.length !== 1) return hits.length ? `Da passen ${hits.length} Notizen. Sag es genauer.` : `Eine Notiz mit „${word}“ habe ich nicht.`;
  save(all.filter((n) => n !== hits[0]));
  return `Gelöscht: ${hits[0]}.`;
}

export function notes(said: string): string | null {
  const text = asked(said);
  const fresh = text.match(NEW)?.[1] ?? text.match(AS_NOTE)?.[1];
  if (fresh) return keepNote(plainNote(fresh));
  if (LIST.test(text)) return read(load(), 'Du hast noch keine Notizen. Sag zum Beispiel: Neue Notiz, der Schlüssel liegt bei Oma.');
  const word = text.match(FIND)?.[1];
  if (word) return read(load().filter((n) => holds(n, word)), `In deinen Notizen steht nichts zu „${word}“.`);
  if (WHOLE.test(text)) return load().length ? 'Alle auf einmal? Dann sag: Lösch alle meine Notizen.' : 'Du hast keine Notizen.';
  if (ALL.test(text)) {
    save([]);
    return 'Alle Notizen sind weg.';
  }
  if (LAST.test(text)) {
    const all = load();
    save(all.slice(0, -1));
    return all.length ? `Gelöscht: ${all[all.length - 1]}.` : 'Du hast keine Notizen.';
  }
  const gone = text.match(ONE)?.[1];
  return gone ? remove(gone) : null;
}
