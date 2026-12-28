import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { aiCommand } from './ownAi';
import { parseCommand, runCommand } from './commands';
import { answered } from './confirm';
import { intent } from './intent';
import { direct, question } from './relayed';

const invoke = vi.hoisted(() => vi.fn());
vi.mock('@tauri-apps/api/core', async (original) => ({ ...(await original<object>()), invoke }));

beforeEach(() => {
  vi.stubGlobal('navigator', { ...navigator, userAgent: 'ReaperIOS/2.1.0', language: 'de-DE' });
  const kept = new Map<string, string>();
  vi.stubGlobal('localStorage', { getItem: (k: string) => kept.get(k) ?? null, setItem: (k: string, v: string) => void kept.set(k, v) });
  invoke.mockReset().mockResolvedValue({ said: 'ok' });
});
afterEach(() => vi.unstubAllGlobals());
const said = (text: string) => parseCommand(text) ?? intent(text);

describe('what you say about a message becomes what you would type', () => {
  it.each([
    ['ich später komme', 'Ich komme später'], ['ich ihn gleich abhole', 'Ich hole ihn gleich ab'],
    ['ich später komme und Brot mitbringe', 'Ich komme später und bringe Brot mit'], ['wir uns freuen', 'Wir freuen uns'],
    ['sein Auto kaputt ist', 'Sein Auto ist kaputt'], ['morgen Schule ist', 'Morgen ist Schule'], ['ich da bin, wenn du kommst', 'Ich da bin, wenn du kommst'],
  ])('%s', (clause, text) => expect(direct(clause)).toBe(text));

  it.each([
    ['ob er heute Zeit hat', 'Hast du heute Zeit?'], ['wann er kommt', 'Wann kommst du?'], ['ob sie mir helfen kann', 'Kannst du mir helfen?'],
    ['ob er mitkommt', 'Kommst du mit?'], ['wo wir uns treffen', 'Wo treffen wir uns?'], ['was es zu essen gibt', 'Was gibt es zu essen?'], ['ob er sich freut', 'Freust du dich?'],
    ['wo er ist?', 'Wo bist du?'],
  ])('%s', (clause, text) => expect(question(clause)).toBe(text));

  it('leaves alone what is no such question', () => expect(question('nach dem Weg')).toBeNull());
});

describe('orders that were misunderstood', () => {
  it.each([
    ['Frag Max, ob er mitkommt', { action: 'message', who: 'Max', text: 'Kommst du mit?' }],
    ['Sag Mama Bescheid, dass ich später komme', { action: 'message', who: 'Mama', text: 'Ich komme später' }],
    ['Sag Lisa sie soll leise sein', { who: 'Lisa', text: 'Kannst du leise sein?' }], ['Sag Max er soll seine Jacke holen', { text: 'Kannst du deine Jacke holen?' }], ['Sag Papa er soll mich abholen', { action: 'message', who: 'Papa', text: 'Kannst du mich abholen?' }], ['Sag Papa, dass er mich abholen soll', { text: 'Kannst du mich abholen?' }],
    ['Schreib Max: er soll kommen', { text: 'er soll kommen' }], ['Antworte Max ich komme', { action: 'message', who: 'Max', text: 'Ich komme' }],
    ['Ruf Mama zurück', { action: 'call', who: 'Mama' }], ['FaceTime Mama', { action: 'call', who: 'Mama', kind: 'facetime' }],
    ['Ruf die Nummer 0170 1234567 an', { action: 'call', text: '01701234567' }], ['Ruf Oma über Lautsprecher an', { action: 'call', who: 'Oma' }],
    ['Öffne den Chat mit Max', { action: 'call', kind: 'chat', who: 'Max' }], ['Handy sperren', { action: 'lock' }],
    ['Setz Milch und Brot auf die Einkaufsliste', { action: 'todo', kind: 'shopping', text: 'Milch und Brot' }],
    ['Was steht auf der Einkaufsliste?', { action: 'todos', kind: 'shopping' }], ['Notiere Milch kaufen', { action: 'todo', text: 'Milch kaufen' }],
    ['Lied zurück', { action: 'previous' }], ['Such nach Schuhen im Internet', { action: 'web', text: 'Schuhen' }],
  ])('%s', (text, order) => expect(said(text)).toMatchObject(order));

  it.each(['Video von Katzen', 'Notier dir das', 'Schreib mir auf, wie man Nudeln kocht', 'Schreib Max auf Facebook hallo', 'Schreib kürzer', 'Schreib weiter', 'Ruf den letzten Anruf zurück', 'Schreib ein Gedicht über den Mond'])('%s goes to the AI', (text) => expect(said(text)).toBeNull());
});

describe('dictating', () => {
  const begin = async (text: string) => runCommand(said(text)!, true);

  it('asks what to write, and takes the next words', async () => {
    expect(await begin('Schreib Max eine WhatsApp')).toBe('Was soll ich Max schreiben?');
    expect(invoke).not.toHaveBeenCalled();
    expect(answered('Bin gleich da', true)).toMatchObject({ action: 'message', kind: 'whatsapp', who: 'Max', text: 'Bin gleich da' });
    expect(answered('Noch etwas', true)).toBeNull();
  });

  it('drops it when you change your mind', async () => {
    await begin('Schreib Max');
    expect(answered('Vergiss es', true)).toBeNull();
  });
});

describe('home', () => {
  it('asks for the address once, then knows the way', async () => {
    expect(await runCommand(said('Bring mich nach Hause')!, true)).toMatch(/wo du wohnst/);
    expect(await runCommand(said('Ich wohne in der Musterstraße 5 in Berlin')!, true)).toMatch(/Musterstraße 5 in Berlin/);
    await runCommand(said('Bring mich nach Hause')!, true);
    expect(invoke).toHaveBeenLastCalledWith('plugin:reapercommand|run', expect.objectContaining({ action: 'route', text: 'Musterstraße 5 in Berlin' }));
  });
});

describe('an AI', () => {
  it('never makes the phone ring by itself', async () => {
    await runCommand({ action: 'call', text: 'Max', who: 'Max' });
    expect(invoke).toHaveBeenLastCalledWith('plugin:reapercommand|run', expect.objectContaining({ careful: true }));
    await runCommand({ action: 'call', text: 'Max', who: 'Max' }, true);
    expect(invoke.mock.lastCall?.[1]).not.toHaveProperty('careful');
  });

  it('cannot change where you live', () => expect(aiCommand('Ich wohne in der Musterstraße 5', 'Hallo')).toBeNull());
});
