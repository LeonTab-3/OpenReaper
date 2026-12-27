/** Building and changing as one step each, with the sentence Reaper says afterwards. */
import { build, change } from './build';
import { listProjects, readProject, saveProject, type TextFile } from './files';
import type { BuildRequest } from './request';

const LAST = 'reaper.project';
export const lastProject = (): string => localStorage.getItem(LAST) ?? '';
export const setLastProject = (name: string): void => localStorage.setItem(LAST, name);

export type Outcome = { say: string; project?: string };
const NO_ROOM = 'Speichern hat nicht geklappt. Ist noch Platz auf dem Handy?';

export async function runBuild(r: BuildRequest, signal: AbortSignal): Promise<Outcome> {
  const made = await build(r, signal);
  if (!made) return { say: 'Dafür brauche ich eine starke KI. Leg einen kostenlosen Schlüssel an: Einstellungen, KI und Schlüssel. Eine einfache Webseite baue ich auch ohne.' };
  try {
    const project = await saveProject(r.name, made.files, true);
    setLastProject(project);
    const how = { ai: 'Schau es dir an.', own: 'Die Texte sind von mir, das Aussehen ist meine Vorlage.', template: 'Es ist meine Vorlage, die Texte füllst du. Mit einem kostenlosen KI-Schlüssel baue ich dir alles.' }[made.by];
    return { say: `Fertig, „${project}“ liegt in deinem Ordner. ${how}`, project };
  } catch {
    return { say: NO_ROOM };
  }
}

/** What the last change wrote over, to take it back once. */
let before: { project: string; files: TextFile[] } | null = null;
export const canUndo = (project: string): boolean => before?.project === project;

export async function runChange(project: string, wish: string, signal: AbortSignal): Promise<Outcome> {
  try {
    const known = (await listProjects()).find((p) => p.name === project);
    if (!known) return { say: 'Ich finde gerade kein Projekt dafür. Sag mir erst, was ich bauen soll.' };
    const files = await readProject(project);
    const done = await change(files, known.files.filter((f) => /\.(?:png|jpe?g|gif|webp)$/i.test(f)), wish, signal);
    if ('trouble' in done) return { say: done.trouble === 'big' ? 'Das Projekt ist zu groß, um es in einem Rutsch zu ändern.' : 'Das hat nicht geklappt, es ist alles noch wie vorher. Zum Ändern brauche ich einen KI-Schlüssel und Internet.' };
    if (signal.aborted) return { say: 'Abgebrochen, es ist alles noch wie vorher.' };
    const changed = new Set(done.files.map((f) => f.path));
    await saveProject(project, done.files, false);
    before = { project, files: files.filter((f) => changed.has(f.path)) };
    setLastProject(project);
    return { say: `Geändert: ${[...changed].join(', ')}.`, project };
  } catch {
    return { say: NO_ROOM };
  }
}

export async function undo(): Promise<void> {
  if (!before) return;
  const { project, files } = before;
  if (files.length) await saveProject(project, files, false);
  before = null;
}
