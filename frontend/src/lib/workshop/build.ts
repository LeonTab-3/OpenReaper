/** Has an AI write whole files: a new project, or changes to one. */
import { gemmaState } from '../brain';
import { complete } from '../complete';
import type { BuildRequest } from './request';
import type { TextFile } from './files';
import { readPlan, starter, STARTER_ORDER } from './starter';

const LONGEST = 60_000; // characters of an answer
const ROOM = 6000; // tokens: free services refuse more at once
const MOST_CODE = 36_000; // characters of a project an AI can still read
const MARK = /^=== *([^=\n]{1,120}?) *===[ \t]*$/gm;
const PATH = /^[\p{L}\p{N}_-][\p{L}\p{N}_. -]*(?:\/[\p{L}\p{N}_-][\p{L}\p{N}_. -]*){0,3}\.[a-z]{1,5}$/iu;

const FORM = `Antworte nur mit Dateien, ohne Erklärung und ohne Markdown. Jede Datei beginnt mit einer Zeile in genau dieser Form, danach kommt ihr ganzer Inhalt:
=== index.html ===
Nach der letzten Datei steht die Zeile:
=== ENDE ===`;
const PAGE = `Du bist ein sehr guter Webentwickler. Bau genau das, was gewünscht ist, fertig und benutzbar, auf Deutsch.
Dateien: index.html, css/style.css, js/app.js. Verlinke sie mit relativen Pfaden. Kein type="module", keine fremden Server, keine Bibliotheken, kein fetch.
Bilder: schreib 2 bis 4 passende eigene SVG-Bilder als Dateien nach bilder/, z.B. bilder/start.svg, und bau sie mit <img> und alt-Text ein.
Aussehen: modern, eigenständig, für Handy und Computer, gut lesbar. Echte Texte, kein Lorem ipsum. Erfinde keine Adressen, Preise, Namen oder Bewertungen: schreib dort "Hier eintragen".
Ein Spiel geht mit Finger und Tastatur, hat Punkte und einen Neustart.
Fass dich im Code kurz, alles zusammen höchstens 500 Zeilen.`;
const CODE = `Du bist ein sehr guter Programmierer. Schreib das gewünschte Programm fertig und lauffähig, mit kurzen deutschen Kommentaren.
Benutze die verlangte Sprache, ohne Angabe Python. Wenige Dateien mit sinnvollen Namen, dazu LIESMICH.txt mit 3 bis 6 Zeilen: was es tut und wie man es startet. Keine Passwörter oder Schlüssel im Code.`;

const plain = (code: string): string => code.replace(/^\s*```[a-z]*\n/i, '').replace(/\n```\s*$/, '').replace(/^\n+|\s+$/g, '') + '\n';

/** The files in an answer. Null when it broke off: half a program is none. */
export function readFiles(answer: string): TextFile[] | null {
  const marks = [...answer.matchAll(MARK)];
  if (!marks.length || !/^ENDE$/i.test(marks[marks.length - 1][1])) return null;
  const files = marks.slice(0, -1).map((m, i) => ({ path: m[1].replace(/^\.?\//, ''), text: plain(answer.slice(m.index + m[0].length, marks[i + 1].index)) }));
  const good = files.filter((f) => PATH.test(f.path) && !f.path.includes('..') && f.text.trim());
  return good.length ? good.slice(0, 20) : null;
}

const isWhole = (files: TextFile[] | null, isPage: boolean): files is TextFile[] => !!files && (!isPage || files.some((f) => f.path === 'index.html' && /<\/html>/i.test(f.text)));

export type Built = { files: TextFile[]; by: 'ai' | 'own' | 'template' };

/** A page always comes out: from your AI, else with words from Reaper's own, else from the template. Code needs an AI: null. */
export async function build(r: BuildRequest, signal: AbortSignal, onProgress?: (characters: number) => void): Promise<Built | null> {
  const messages = [{ role: 'system', content: `${r.isPage ? PAGE : CODE}\n${FORM}` }, { role: 'user', content: r.wish }];
  const read = (answer: string): TextFile[] | null => {
    const files = readFiles(answer);
    return isWhole(files, r.isPage) ? files : null;
  };
  const files = await complete(messages, signal, { temperature: 0.4, max_tokens: ROOM }, read, (soFar) => onProgress?.(soFar.length), { longest: LONGEST, cloudOnly: true });
  if (files) return { files, by: 'ai' };
  if (!r.isPage || signal.aborted || /spiel|game|rechner|quiz|app\b/i.test(r.name)) return null;
  const hasOwn = (await gemmaState().catch(() => null))?.state === 'ready';
  const plan = hasOwn ? await complete([{ role: 'system', content: STARTER_ORDER }, { role: 'user', content: r.wish }], signal, { temperature: 0.5, max_tokens: 700 }, readPlan) : null;
  return signal.aborted ? null : { files: starter(r.name, plan), by: plan ? 'own' : 'template' };
}

export type Changed = { files: TextFile[] } | { trouble: 'big' | 'noai' };

/** The files that are different afterwards. */
export async function change(files: TextFile[], pictures: string[], wish: string, signal: AbortSignal): Promise<Changed> {
  const all = files.map((f) => `=== ${f.path} ===\n${f.text}`).join('\n');
  if (all.length > MOST_CODE) return { trouble: 'big' };
  const system = `Du bist ein sehr guter Entwickler und änderst ein bestehendes Projekt. Mach nur, was gewünscht ist, und lass alles andere, wie es ist. Gib jede geänderte oder neue Datei ganz aus, unveränderte gar nicht.\n${FORM}`;
  const had = pictures.length ? `\nVorhandene Fotos, die du mit <img> einbauen kannst: ${pictures.join(', ')}` : '';
  const messages = [{ role: 'system', content: system }, { role: 'user', content: `${all}${had}\n\nÄnderung: ${wish}` }];
  const before = new Map(files.map((f) => [f.path, f.text]));
  const read = (answer: string): TextFile[] | null => {
    const got = readFiles(answer)?.filter((f) => before.get(f.path) !== f.text);
    return got?.length && got.every((f) => f.path !== 'index.html' || /<\/html>/i.test(f.text)) ? got : null;
  };
  const changed = await complete(messages, signal, { temperature: 0.2, max_tokens: ROOM }, read, undefined, { longest: LONGEST, cloudOnly: true });
  return changed ? { files: changed } : { trouble: 'noai' };
}
