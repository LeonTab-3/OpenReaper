import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { build, change, readFiles } from './build';
import { pictureName } from './files';
import { buildRequest, changeRequest, opensProjects } from './request';
import { canUndo, lastProject, runBuild, runChange, undo } from './run';
import { readPlan, starter } from './starter';

const invoke = vi.hoisted(() => vi.fn());
const complete = vi.hoisted(() => vi.fn());
vi.mock('@tauri-apps/api/core', async (original) => ({ ...(await original<object>()), invoke }));
vi.mock('../complete', () => ({ complete }));

const never = new AbortController().signal;
const page = '=== index.html ===\n<html></html>\n=== css/style.css ===\n```css\nbody{}\n```\n=== ENDE ===';
/** An AI that answers with this. */
const answers = (text: string) => complete.mockImplementation(async (_m, _s, _o, read: (a: string) => unknown) => read(text));

beforeEach(() => {
  const kept = new Map<string, string>();
  vi.stubGlobal('localStorage', { getItem: (k: string) => kept.get(k) ?? null, setItem: (k: string, v: string) => void kept.set(k, v) });
  invoke.mockReset().mockResolvedValue({});
  complete.mockReset().mockResolvedValue(null);
});
afterEach(() => vi.unstubAllGlobals());

describe('what you want built', () => {
  it.each([
    ['Bau mir eine Webseite über Hunde', 'Hunde Webseite', true], ['Kannst du mir eine coole Website für meinen Verein bauen?', 'Verein Website', true],
    ['Programmier mir ein Spiel mit Raumschiffen', 'Raumschiffen Spiel', true], ['Schreib mir ein Python-Skript, das Dateien umbenennt', 'Dateien Umbenennt Python-Skript', false],
    ['Schreib Python Code für eine Uhr', 'Uhr Code', false], ['Reaper, erstell eine Homepage', 'Homepage', true],
  ])('%s', (said, name, isPage) => expect(buildRequest(said)).toMatchObject({ name, isPage }));

  it.each(['Mach das Spiel an', 'Mach ein Spiel mit mir', 'Schreib ein Gedicht über den Mond', 'Bau mir ein Business mit 500 Euro', 'Öffne die Webseite', 'Schreib Max ich komme später', 'Was ist eine Webseite?', 'Mach Musik an', 'Mach mir einen Plan für eine Party'])('%s is something else', (said) => expect(buildRequest(said)).toBeNull());

  it('knows a change and the way to the folder', () => {
    for (const said of ['Mach die Überschrift auf der Webseite blau', 'Ändere mein Projekt', 'Füg im Spiel einen Gegner dazu', 'Verbessere die Webseite']) expect(changeRequest(said)).toBe(said);
    for (const said of ['Mach das Licht an', 'Schreib Max ich komme später', 'Setz Milch auf die Liste']) expect(changeRequest(said)).toBeNull();
    expect(opensProjects('Zeig mir meine Projekte')).toBe(true);
    expect(opensProjects('Zeig mir meine Termine')).toBe(false);
  });
});

describe('an answer full of files', () => {
  it('is taken apart', () => expect(readFiles(page)).toEqual([{ path: 'index.html', text: '<html></html>\n' }, { path: 'css/style.css', text: 'body{}\n' }]));
  it('counts only when it is finished', () => expect(readFiles(page.replace('=== ENDE ===', ''))).toBeNull());
  it('may not leave the folder', () => expect(readFiles('=== ../../a.js ===\nx\n=== /etc/passwd ===\nx\n=== ENDE ===')).toBeNull());
});

describe('building', () => {
  const dogs = buildRequest('Bau mir eine Webseite über Hunde')!;

  it('saves what the AI wrote as a new project', async () => {
    answers(page);
    invoke.mockResolvedValue({ project: 'Hunde Webseite 2' });
    expect(await runBuild(dogs, never)).toMatchObject({ project: 'Hunde Webseite 2' });
    expect(invoke).toHaveBeenCalledWith('plugin:reapercommand|projectsave', expect.objectContaining({ project: 'Hunde Webseite', isNew: true }));
    expect(lastProject()).toBe('Hunde Webseite 2');
  });

  it('makes a whole page without any AI, but no game', async () => {
    const made = await build(dogs, never);
    expect(made?.by).toBe('template');
    const paths = made!.files.map((f) => f.path);
    for (const [, used] of made!.files[0].text.matchAll(/(?:src|href)="([^"#]+)"/g)) expect(paths).toContain(used);
    expect(await build(buildRequest('Bau mir ein Spiel')!, never)).toBeNull();
    expect((await runBuild(buildRequest('Bau mir ein Spiel')!, never)).say).toMatch(/Schlüssel/);
  });

  it('puts words into the page as words', () => {
    const plan = readPlan('Hier: {"title":"<b>Hunde</b>","slogan":"a","parts":[{"title":"x","text":"y"},{"title":"z","text":"<script>"},null]}')!;
    const html = starter('Hunde', plan)[0].text;
    expect(html).toContain('&lt;b&gt;Hunde');
    expect(html).not.toContain('<script>"');
    expect(readPlan('kein JSON')).toBeNull();
  });
});

describe('changing', () => {
  const had = [{ path: 'index.html', text: '<html>alt</html>\n' }, { path: 'css/style.css', text: 'body{}\n' }];

  it('writes only what is different, and can take it back', async () => {
    invoke.mockImplementation(async (command: string) => (command.endsWith('list') ? { projects: [{ name: 'Hunde', files: ['index.html', 'css/style.css', 'bilder/a.jpg'] }] } : command.endsWith('read') ? { files: had } : {}));
    answers(page);
    expect((await runChange('Hunde', 'Mach es neu', never)).say).toBe('Geändert: index.html.');
    expect(complete.mock.calls[0][0][1].content).toContain('bilder/a.jpg');
    expect(canUndo('Hunde')).toBe(true);
    await undo();
    expect(invoke).toHaveBeenLastCalledWith('plugin:reapercommand|projectsave', { project: 'Hunde', files: [had[0]], isNew: false });
    expect(canUndo('Hunde')).toBe(false);
  });

  it('leaves everything alone when no AI answers or it is too big', async () => {
    expect(await change(had, [], 'neu', never)).toEqual({ trouble: 'noai' });
    expect(await change([{ path: 'a.js', text: 'x'.repeat(40_000) }], [], 'neu', never)).toEqual({ trouble: 'big' });
    expect((await runChange('Weg', 'neu', never)).say).toMatch(/kein Projekt/);
  });
});

it('gives photos names that code can use', () => {
  expect(pictureName('Süßer Hund (1).HEIC')).toBe('bilder/suesser-hund-1.jpg');
  expect(pictureName('.png')).toBe('bilder/bild.jpg');
});

it('leaves QR codes to instant/code.ts', () => expect(buildRequest('Mach einen QR-Code mit www.google.de')).toBeNull());

it.each(['Mach die Webseite blau', 'Reaper, mach das Spiel etwas schwerer', 'Ändere die Überschrift in Willkommen', 'Mach den Hintergrund schwarz'])('changes what is there: %s', (text) => {
  expect(buildRequest(text)).toBeNull();
  expect(changeRequest(text)).toBe(text);
});
it.each(['Mach das Spiel an', 'Mach die Musik lauter', 'Mach den Bildschirm heller', 'Ändere die Zeit auf 7'])('leaves "%s" alone', (text) => expect(changeRequest(text)).toBeNull());
