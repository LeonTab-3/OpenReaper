import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { again } from './again';
import { parseCommand, runCommand } from './commands';
import { intent } from './intent';
import { quick } from './quick';
import { wants } from './skills';

const invoke = vi.hoisted(() => vi.fn());
vi.mock('@tauri-apps/api/core', async (original) => ({ ...(await original<object>()), invoke }));
beforeEach(() => {
  const kept = new Map<string, string>();
  vi.stubGlobal('localStorage', { getItem: (k: string) => kept.get(k) ?? null, setItem: (k: string, v: string) => void kept.set(k, v) });
  vi.stubGlobal('navigator', { ...navigator, userAgent: 'ReaperIOS/2.4.0', language: 'de-DE' });
  invoke.mockReset().mockResolvedValue({ said: 'ok' });
});
afterEach(() => vi.unstubAllGlobals());
const NOW = new Date(2026, 11, 27, 12, 0);
const said = (text: string) => parseCommand(text, false, NOW) ?? intent(text, NOW);

describe('days of the week', () => {
  it.each([
    ['Stell einen Wecker für Montag bis Freitag um 6', { hour: 6, days: [2, 3, 4, 5, 6] }], ['Weck mich Freitag bis Sonntag um 9', { hour: 9, days: [1, 6, 7] }],
    ['Weck mich montags und mittwochs um 6', { hour: 6, days: [2, 4] }], ['Jeden Montag um 7 wecken', { hour: 7, days: [2] }], ['Weck mich sonntags um 10', { hour: 10, days: [1] }],
    ['Wecker jeden Tag um 6 Uhr 30', { hour: 6, minute: 30, days: [1, 2, 3, 4, 5, 6, 7] }],
  ])('%s', (text, order) => expect(said(text)).toMatchObject({ action: 'alarm', ...order }));
  it('one day stays one day', () => expect(said('Weck mich am Montag um 6') ?? {}).not.toHaveProperty('days'));
  it('reminders too', () => expect(said('Erinner mich jeden Montag und Donnerstag um 18 Uhr an Training')).toMatchObject({ action: 'every', days: [2, 5], text: 'Training' }));
});

describe('lists and places', () => {
  it.each([
    ['Wir brauchen noch Eier und Butter', { action: 'todo', kind: 'shopping', text: 'Eier und Butter' }], ['Ich muss noch Milch kaufen', { action: 'todo', text: 'Milch' }],
    ['Streich Milch von der Einkaufsliste', { action: 'tododone', text: 'Milch' }], ['Milch ist gekauft', { action: 'tododone', text: 'Milch' }],
    ['Erinner mich zu Hause an die Wäsche', { action: 'remindplace', text: 'Wäsche', kind: 'arrive' }], ['Erinner mich an Müll, wenn ich nach Hause komme', { action: 'remindplace', text: 'Müll', kind: 'arrive' }],
    ['Erinner mich an den Schlüssel, wenn ich das Haus verlasse', { action: 'remindplace', text: 'Schlüssel', kind: 'leave' }], ['Zeig mir Tankstellen in der Nähe', { action: 'route', text: 'Tankstellen' }],
    ['Spiel auf Spotify Sido', { action: 'playthis', kind: 'spotify', text: 'Sido' }], ['Öffne WhatsApp und schreib Max hallo', { action: 'message', who: 'Max', text: 'Hallo' }],
  ])('%s', (text, order) => expect(said(text)).toMatchObject(order));
  it.each(['Wir brauchen noch Zeit', 'Ich muss los', 'Lösch den Termin'])('%s is no shopping', (text) => expect(['todo', 'tododone']).not.toContain(said(text)?.action));
  it('needs your address once', async () => {
    const order = said('Erinner mich zu Hause an Müll')!;
    expect(await runCommand(order, true)).toContain('Mein Zuhause ist');
    await runCommand(said('Mein Zuhause ist Hauptstraße 5 in Köln')!, true);
    await runCommand(order, true);
    expect(invoke.mock.calls[invoke.mock.calls.length - 1][1]).toMatchObject({ action: 'remindplace', place: 'Hauptstraße 5 in Köln' });
  });
});

describe('looks it up instead of guessing', () => {
  it.each(['Wie hat Bayern gespielt?', 'Wer ist gerade Bundeskanzler?', 'Was kostet ein iPhone 17?', 'Wie viel sind 100 Dollar in Euro?', 'Wann spielt Dortmund?'])('%s', (text) => expect(wants(text)?.kind).toBe('web'));
  it.each([['Was gibt es Neues?', 'news'], ['Brauche ich einen Regenschirm?', 'weather'], ['Was habe ich morgen vor?', 'agenda']])('%s', (text, kind) => expect(wants(text)?.kind).toBe(kind));
  it.each(['Was kostet mich das?', 'Wer ist dein Lieblingstrainer?', 'Wer ist Einstein?', 'Wie geht es dir?'])('%s needs no web', (text) => expect(wants(text)).toBeNull());
});

it('answers at once', () => {
  expect(quick('Wie spät ist es in Tokio?', true, new Date('2026-12-27T12:00:00Z'))).toBe('In Tokio ist es 21:00 Uhr.');
  expect(quick('Hilfe!', true)).toContain('112');
  expect(quick('Was kannst du?', true)).toContain('Nachrichten');
  expect(quick('Wer hat dich gebaut?', true)).toContain('Leon Tabasco');
  expect(quick('Sei leise', true)).toBe('Okay.');
});

it('says it again', () => {
  const log = [{ role: 'ultron', text: 'Es sind 5 Grad.' }, { role: 'user', text: 'Hä?' }, { role: 'ultron', text: '' }];
  for (const text of ['Wiederhol das', 'Was hast du gesagt?', 'Sag das nochmal', 'Hä?', 'Nochmal']) expect(again(text, log)).toBe('Es sind 5 Grad.');
  for (const text of ['Sag', 'Sag mir einen Witz', 'Was hast du gestern gemacht?']) expect(again(text, log)).toBeNull();
  expect(again('Nochmal', [])).toBeNull();
});
