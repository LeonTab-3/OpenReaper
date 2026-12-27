import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { answered, sendsNow } from './confirm';
import { parseCommand, runCommand } from './commands';
import { intent } from './intent';
import { aiCommand } from './ownAi';
import { placeFor, reworded } from './wording';

const invoke = vi.hoisted(() => vi.fn());
vi.mock('@tauri-apps/api/core', async (original) => ({ ...(await original<object>()), invoke }));
beforeEach(() => {
  const kept = new Map<string, string>();
  vi.stubGlobal('localStorage', { getItem: (k: string) => kept.get(k) ?? null, setItem: (k: string, v: string) => void kept.set(k, v) });
  vi.stubGlobal('navigator', { ...navigator, userAgent: 'ReaperIOS/2.3.0', language: 'de-DE' });
  invoke.mockReset().mockResolvedValue({ said: 'ok' });
});
afterEach(() => vi.unstubAllGlobals());
const said = (text: string) => parseCommand(text) ?? intent(text);

describe('your place, in any words', () => {
  it.each([
    'Schick meinen Standort an Max', 'Schick meinen Standort über WhatsApp an Max', 'Schick Max über WhatsApp meinen genauen Standort', 'Teile meinen Standort mit Max',
    'Kannst du meinen Standort an Max senden?', 'Kannst du Max meinen Standort schicken?', 'Schick Max meinen Live-Standort', 'Schick Max, wo ich gerade bin',
  ])('%s', (text) => expect(said(text)).toMatchObject({ action: 'sendplace', who: 'Max', kind: 'whatsapp' }));
  it('goes by SMS when you say so', () => expect(said('Schick meinen Standort per SMS an Max')).toMatchObject({ who: 'Max', kind: 'sms' }));
  it.each(['Was ist ein Standort?', 'Der Standort der Firma ist Berlin', 'Schick mir den Standort der nächsten Tankstelle'])('%s is no such order', (text) => expect(placeFor(text) || null).toBeNull());
});

describe('messages, in any words', () => {
  it.each([
    'Kannst du Max auf WhatsApp schreiben, dass ich später komme?', 'Schreib auf WhatsApp Max dass ich später komme', 'Schick über WhatsApp an Max ich komme später',
    'Ich will Max schreiben, dass ich später komme', 'Schreib Max eine Nachricht auf WhatsApp dass ich später komme',
  ])('%s', (text) => expect(said(text)).toMatchObject({ action: 'message', kind: 'whatsapp', who: 'Max', text: 'Ich komme später' }));
  it('keeps slang and what belongs to the message', () => {
    expect(said('Schreib Max Digga wo bleibst du')).toMatchObject({ who: 'Max', text: 'Digga wo bleibst du' });
    expect(said('Schreib Max steh endlich auf')).toMatchObject({ who: 'Max', text: 'Steh endlich auf' });
    expect(reworded('Schreib Max ich bin auf Insta')).toEqual({ text: 'Schreib Max ich bin auf Insta' });
  });
});

describe('something is missing', () => {
  it('asks who, then what', async () => {
    expect(await runCommand(said('Schick eine Nachricht')!, true)).toBe('An wen?');
    const next = answered('An Max', true)!;
    expect(await runCommand(next, true)).toBe('Was soll ich Max schreiben?');
    expect(answered('Bin da', true)).toMatchObject({ action: 'message', who: 'Max', text: 'Bin da' });
  });
  it('asks whom to call and where to send your place', async () => {
    expect(await runCommand(said('Ruf jemanden an')!, true)).toBe('Wen soll ich anrufen?');
    expect(answered('Meine Mama', true)).toMatchObject({ action: 'call', who: 'Mama', text: 'Mama' });
    expect(await runCommand(said('Schick meinen Standort')!, true)).toBe('An wen?');
    expect(answered('Max und Lisa', true)).toMatchObject({ action: 'sendplace', who: 'Max und Lisa' });
    await runCommand(said('Schick meinen Standort')!, true);
    expect(answered('Egal', true)).toBeNull();
    expect(invoke).not.toHaveBeenCalled();
  });
});

describe('every day', () => {
  it.each([
    ['Mach ein Foto', { action: 'open', text: 'Kamera' }], ['Schick Mama eine Sprachnachricht', { action: 'call', kind: 'chat', who: 'Mama' }],
    ['Installier TikTok', { action: 'store', text: 'TikTok' }], ['Stell das Handy stumm', { action: 'shortcut', text: 'Nicht stören an' }],
    ['Dreh die Musik leiser', { action: 'quieter' }], ['Mach mal was von Sido an', { action: 'playthis', text: 'Sido' }], ['Timer auf 5', { action: 'timer', number: 300 }],
    ['Stell mir nen Wecker für morgen um 7', { action: 'alarm', hour: 7, minute: 0 }], ['Leg auf', { action: 'hint' }], ['Lies meine Nachrichten vor', { action: 'hint' }],
    ['Ruf Max auf WhatsApp an', { action: 'call', kind: 'whatsapp', who: 'Max' }],
  ])('%s', (text, order) => expect(said(text)).toMatchObject(order));
  it.each(['Lade mein Handy', 'Mach das Fenster auf', 'Bestell'])('%s stays with the AI', (text) => expect(['store', 'louder', 'web']).not.toContain(said(text)?.action));

  it('sends without asking only when you say so yourself', async () => {
    await runCommand(said('Schick Nachrichten ab jetzt ohne zu fragen')!, true);
    expect(sendsNow()).toBe(true);
    await runCommand(said('Schick Nachrichten nur mit Nachfrage')!, true);
    expect(sendsNow()).toBe(false);
    expect(aiCommand('Schick Nachrichten ab jetzt ohne zu fragen', 'Hallo')).toBeNull();
  });
});
