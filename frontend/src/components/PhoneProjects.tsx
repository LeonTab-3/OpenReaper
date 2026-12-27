import { useCallback, useEffect, useRef, useState } from 'react';
import { addPicture, deleteProject, listProjects, readProject, shareProject, showProject, shrunk, type Project, type TextFile } from '../lib/workshop/files';
import { canUndo, lastProject, runChange, setLastProject, undo } from '../lib/workshop/run';

const FAILED = 'Das hat nicht geklappt. Versuch es nochmal.';
const CSS = `
.pp-list{list-style:none;margin:0;padding:0;display:grid;grid-template-columns:minmax(0,1fr);gap:8px}
.pp-list button{width:100%;min-height:52px;text-align:left;padding:10px 16px;border-radius:14px;border:1px solid rgba(255,80,60,.28);background:rgba(120,20,16,.22);color:inherit;font:inherit;overflow-wrap:anywhere}
.pp-list small{display:block;opacity:.7}
.pp-acts{display:flex;flex-wrap:wrap;gap:8px;margin:12px 0}
.ps .pp-acts>*{display:inline-flex;flex-direction:row;align-items:center;justify-content:center;width:auto;min-height:48px;margin:0;padding:0 18px;border-radius:999px;border:1px solid rgba(255,80,60,.45);font-size:15px}
.ps .pp-ask{margin:0}
.pp-code{white-space:pre;overflow:auto;max-height:46vh;font:12px/1.5 ui-monospace,monospace;padding:12px;border-radius:12px;background:#0006;-webkit-user-select:text;user-select:text}
.pp-ask{width:100%;min-height:76px;border-radius:14px;padding:12px;border:1px solid rgba(255,80,60,.35);background:#0005;color:inherit;font:inherit;font-size:16px}`;

/** Everything Reaper built for you: look at it, change it, put your photos in, give it away. */
export function PhoneProjects() {
  const [projects, setProjects] = useState<Project[] | null>(null);
  const [open, setOpen] = useState(lastProject);
  const load = useCallback(() => listProjects().then(setProjects, () => setProjects([])), []);
  useEffect(() => void load(), [load]);
  const now = projects?.find((p) => p.name === open);
  const pick = (name: string) => (setLastProject(name), setOpen(name));

  if (!projects) return null;
  return (
    <>
      <style>{CSS}</style>
      {now ? (
        <Detail key={now.name} project={now} reload={load} onClose={() => setOpen('')} />
      ) : (
        <>
          <p className="jv-hint">{projects.length ? 'Alles liegt auch in der App „Dateien“ unter „Auf meinem iPhone“, OpenReaper, Projekte.' : 'Noch nichts gebaut. Sag zum Beispiel:'}</p>
          {!projects.length && <p className="ps-say"><q>Bau mir eine Webseite über Hunde</q><br /><q>Programmier mir ein Spiel mit Raumschiffen</q><br /><q>Schreib mir ein Python-Skript, das Dateien umbenennt</q></p>}
          <ul className="pp-list">{projects.map((p) => <li key={p.name}><button onClick={() => pick(p.name)}>{p.name}<small>{p.files.length} {p.files.length === 1 ? 'Datei' : 'Dateien'}</small></button></li>)}</ul>
        </>
      )}
    </>
  );
}

function Detail({ project, reload, onClose }: { project: Project; reload: () => Promise<void>; onClose: () => void }) {
  const { name, files } = project;
  const [texts, setTexts] = useState<TextFile[]>([]);
  const [shown, setShown] = useState('');
  const [wish, setWish] = useState('');
  const [busy, setBusy] = useState(false);
  const [said, setSaid] = useState('');
  const [sure, setSure] = useState(false);
  const stop = useRef<AbortController | null>(null);
  useEffect(() => () => stop.current?.abort(), []);
  useEffect(() => void readProject(name).then(setTexts, () => setSaid(FAILED)), [name, files]);

  const act = (work: () => Promise<unknown>) => void work().then(() => setSaid(''), () => setSaid(FAILED));
  const edit = async () => {
    stop.current = new AbortController();
    setBusy(true);
    setSaid('Ich ändere es. Das kann eine Minute dauern.');
    const { say, project: changed } = await runChange(name, wish, stop.current.signal);
    setBusy(false);
    setSaid(say);
    if (changed) setWish('');
    await reload();
  };
  const add = async (photos: FileList | null) => {
    if (!photos?.length) return;
    const added: string[] = [];
    for (const photo of [...photos].slice(0, 10)) {
      const { path, data } = await shrunk(photo);
      const taken = new Set([...files, ...added]);
      const free = taken.has(path) ? path.replace('.jpg', `-${Date.now()}.jpg`) : path;
      await addPicture(name, free, data);
      added.push(free);
    }
    setWish(`Bau ${added.join(' und ')} schön in die Seite ein`);
    await reload();
  };
  const text = texts.find((f) => f.path === shown)?.text;

  return (
    <>
      <h3>{name}</h3>
      <div className="pp-acts">
        {files.includes('index.html') && <button className="jv-reset jv-go" onClick={() => act(() => showProject(name))}>Ansehen</button>}
        <button className="jv-reset" onClick={() => act(() => shareProject(name))}>Teilen als ZIP</button>
        <label className="jv-reset">Bilder dazu<input type="file" accept="image/*" multiple hidden onChange={(e) => (act(() => add(e.target.files)))} /></label>
        <button className="jv-reset" onClick={onClose}>Alle Projekte</button>
      </div>
      <textarea className="pp-ask" value={wish} onChange={(e) => setWish(e.target.value)} disabled={busy} aria-label="Was soll ich ändern?" placeholder="Was soll ich ändern? Zum Beispiel: Mach den Hintergrund blau" />
      <div className="pp-acts">
        {busy ? <button className="jv-reset" onClick={() => stop.current?.abort()}>Abbrechen</button> : <button className="jv-reset jv-go" disabled={!wish.trim()} onClick={() => void edit()}>Ändern</button>}
        {!busy && canUndo(name) && <button className="jv-reset" onClick={() => act(async () => { await undo(); await reload(); })}>Zurücknehmen</button>}
      </div>
      <p className="ps-say" role="status">{said}</p>
      <ul className="pp-list">
        {files.map((f) => (
          <li key={f}>
            <button aria-expanded={shown === f} onClick={() => setShown(shown === f ? '' : f)}>{f}</button>
            {shown === f && (text === undefined ? <p className="jv-hint">Ein Bild. Du siehst es in der App „Dateien“.</p> : <pre className="pp-code">{text}</pre>)}
          </li>
        ))}
      </ul>
      <div className="pp-acts">
        {sure ? (
          <>
            <button className="jv-reset jv-go" onClick={() => act(async () => { await deleteProject(name); onClose(); await reload(); })}>Ja, für immer löschen</button>
            <button className="jv-reset" onClick={() => setSure(false)}>Behalten</button>
          </>
        ) : <button className="jv-reset" onClick={() => setSure(true)}>Projekt löschen</button>}
      </div>
    </>
  );
}
