import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { answered, setSendsNow } from './confirm';
import { chain } from './chain';
import { parseCommand, runCommand } from './commands';
import { intent } from './intent';
import { lately, remember } from './lately';

const invoke = vi.hoisted(() => vi.fn());
vi.mock('@tauri-apps/api/core', async (original) => ({ ...(await original<object>()), invoke }));
beforeEach(() => {
  const kept = new Map<string, string>();
  vi.stubGlobal('localStorage', { getItem: (k: string) => kept.get(k) ?? null, setItem: (k: string, v: string) => void kept.set(k, v) });
  vi.stubGlobal('navigator', { ...navigator, userAgent: 'ReaperIOS/2.4.0', language: 'de-DE' });
  remember('', 0);
  invoke.mockReset().mockResolvedValue({ said: 'ok' });
});
afterEach(() => vi.unstubAllGlobals());
const NOW = new Date(2026, 11, 27, 21, 36, 30);
const said = (text: string) => parseCommand(text, false, NOW) ?? intent(text, NOW);

describe('"ihr" and "ihm" are whom you wrote to last', () => {
  it('goes on with the same person, for a quarter of an hour', async () => {
    await runCommand(said('Ruf Lisa an')!, true);
    expect(said('Schreib ihr, dass ich später komme')).toMatchObject({ action: 'message', who: 'Lisa', text: 'Ich komme später' });
    expect(said('Ruf sie nochmal an')).toMatchObject({ action: 'call', who: 'Lisa', text: 'Lisa' });
    expect(said('Ruf nochmal an')).toMatchObject({ who: 'Lisa' });
    expect(said('Kannst du ihr schreiben, dass ich da bin?')).toMatchObject({ who: 'Lisa', text: 'Ich bin da' });
    expect(said('Frag sie, ob sie Zeit hat')).toMatchObject({ who: 'Lisa', text: 'Hast du Zeit?' });
    expect(lately(Date.now() + 16 * 60_000)).toBe('');
  });
  it('asks when it does not know, and never learns names from an AI', async () => {
    await runCommand({ action: 'message', kind: 'whatsapp', who: 'Max', text: 'Hi' });
    expect(await runCommand(said('Schreib ihm ich komme')!, true)).toBe('An wen?');
    expect(answered('Tom', true)).toMatchObject({ action: 'message', who: 'Tom', text: 'Ich komme' });
  });
  it('says "dich" to whoever reads it', () => {
    expect(said('Schreib Mama, dass ich sie liebe')).toMatchObject({ text: 'Ich liebe dich' });
    expect(said('Sag Mama ich hab sie lieb')).toMatchObject({ text: 'Ich hab dich lieb' });
    expect(said('Schreib Max, dass ich sie gefunden habe')?.text).toContain('sie');
  });
});

it('an AI never sends without your yes, not even after you picked which Max', async () => {
  setSendsNow(true);
  invoke.mockResolvedValueOnce({ said: 'Wen meinst du?', choices: ['Max A', 'Max B'] }).mockResolvedValue({ said: 'Abschicken?', asks: true, sure: true });
  await runCommand({ action: 'message', kind: 'whatsapp', who: 'Max', text: 'Hi' });
  expect(await runCommand(answered('Max A', true)!, true)).toBe('Abschicken?');
  expect(invoke.mock.calls.map((c) => c[1].action)).toEqual(['message', 'message']);
});

describe('messages for later', () => {
  it.each([
    ['Schreib Max morgen um 8 guten Morgen', '2026-12-28T08:00', 'Guten Morgen'], ['Schreib morgen um 8 Max guten Morgen', '2026-12-28T08:00', 'Guten Morgen'],
    ['Schreib Max in 10 Minuten, dass ich da bin', '2026-12-27T21:47', 'Ich bin da'], ['Schreib Max um 22 Uhr: Gute Nacht', '2026-12-27T22:00', 'Gute Nacht'],
  ])('%s', (text, date, words) => {
    expect(said(text)).toMatchObject({ action: 'letterat', who: 'Max', date, text: words });
    expect(chain(text, NOW)?.length ?? 1).toBe(1);
  });
  it.each(['Schreib Max um 8 bin ich da', 'Schreib Max in 10 Minuten bin ich da', 'Schreib Max morgen um 8 treffen wir uns'])('%s is the message itself', (text) => expect(said(text)).toMatchObject({ action: 'message', who: 'Max' }));
});

describe('no people', () => {
  it.each(['Schreib Bewerbungen für mich', 'Schreib Gedichte über Liebe', 'Schreib Songs wie Eminem', 'Schreib Max Mustermann in die Liste', 'Lade das Bild herunter', 'Bestell den Tisch ab', 'Lies mir die Nachrichten vor', 'Kannst du mir einen Witz erzählen', 'Ich will sie heiraten'])(
    '%s goes to the AI', (text) => expect(said(text)).toBeNull());
  it('writes into a group', () => {
    const order = said('Schreib in die Gruppe Familie, dass ich später komme');
    expect(order).toMatchObject({ action: 'message', kind: 'whatsapp', text: 'Ich komme später' });
    expect(order?.who).toBeUndefined();
    expect(said('Schreib in die Klassengruppe hat jemand die Hausaufgaben')).toMatchObject({ text: 'Hat jemand die Hausaufgaben' });
  });
});

it.each([
  ['Könntest du bitte die Taschenlampe ausmachen?', { action: 'torch', number: 0 }], ['Kannst du das Licht anmachen', { action: 'torch', number: 1 }],
  ['Ich will nach Hause', { action: 'route', text: 'Hause' }], ['Ich will Netflix schauen', { action: 'open', text: 'Netflix' }], ['Ich will Rammstein hören', { action: 'playthis', text: 'Rammstein' }],
])('%s', (text, order) => expect(said(text)).toMatchObject(order));

describe('the way people really talk', () => {
  it.each([
    ['Digga ruf Max an', { action: 'call', who: 'Max' }], ['Kannst mal Max anrufen', { action: 'call', who: 'Max' }], ['Kannst du bitte mal ganz kurz Max anrufen', { action: 'call', who: 'Max' }],
    ['WhatsApp Videoanruf Max', { action: 'call', who: 'Max', kind: 'whatsapp' }], ['Ruf Max Müller und Lisa Schmidt an', { action: 'call', who: 'Max Müller und Lisa Schmidt' }], ['Ruf an', { action: 'call', who: '' }],
    ['Ey schreib mal Max was geht', { action: 'message', who: 'Max', text: 'Was geht' }], ['Schreib Max Komma ich komme gleich', { who: 'Max', text: 'Ich komme gleich' }], ['Antworte Max ja', { who: 'Max', text: 'Ja' }],
    ['Frag Max und Lisa ob sie mitkommen', { who: 'Max und Lisa', text: 'Kommt ihr mit?' }], ['Frag Max und Lisa ob sie Zeit haben', { text: 'Habt ihr Zeit?' }], ['Schreib Max und Lisa sie sollen kommen', { text: 'Könnt ihr kommen?' }],
    ['Schreib Lisa Müller und Max Schmidt dass das Training ausfällt', { who: 'Lisa Müller und Max Schmidt', text: 'Das Training fällt aus' }], ['Frag Max', { action: 'dictate', who: 'Max' }],
    ['Gratulier Max zum Geburtstag', { text: 'Alles Gute zum Geburtstag!' }], ['Wünsch Lisa gute Besserung', { who: 'Lisa', text: 'Ich wünsche dir gute Besserung!' }], ['Bedank dich bei Oma für das Geschenk', { who: 'Oma', text: 'Danke für das Geschenk!' }],
    ['Licht an', { action: 'torch', number: 1 }], ['Licht aus', { action: 'torch', number: 0 }], ['Eieruhr 6 Minuten', { action: 'timer', number: 360 }], ['Morgen 7 Uhr Wecker', { action: 'alarm', hour: 7 }],
    ['Mach Flugmodus rein', { text: 'Flugmodus an' }], ['Bluetooth aus machen', { text: 'Bluetooth aus' }],
  ])('%s', (text, order) => expect(said(text)).toMatchObject(order));
  it.each(['Na wie gehts', 'So was von egal', 'Komm wir spielen was', 'Schreib Max einen Witz', 'Wünsch mir Glück'])('%s is talk', (text) => expect(said(text)).toBeNull());
});
