import { beforeEach, describe, expect, it, vi } from 'vitest';
vi.mock('@tauri-apps/api/core', () => ({ invoke: vi.fn(async () => ({ said: 'ok' })) }));
vi.mock('./platform', async (get) => ({ ...(await get<object>()), onIos: () => true, onPhone: () => true }));
import { chain } from './chain';
import { handover } from './handover';
import { intent } from './intent';
import { manner } from './instant/manner';
import { play } from './instant/play';

const NOW = new Date(2026, 11, 28, 15, 0);
beforeEach(() => {
  const kept = new Map<string, string>();
  vi.stubGlobal('localStorage', { getItem: (k: string) => kept.get(k) ?? null, setItem: (k: string, v: string) => void kept.set(k, v) });
});

describe('later', () => {
  it.each([
    ['Ruf Max um 18 Uhr an', 'call', '2026-12-28T18:00', 'Ruf Max an'],
    ['Öffne um 20 Uhr Netflix', 'open', '2026-12-28T20:00', 'Öffne Netflix'],
    ['Mach in 5 Minuten die Musik aus', 'pause', '2026-12-28T15:05', 'Mach die Musik aus'],
    ['Schalte morgen um 7 Uhr das WLAN aus', 'shortcut', '2026-12-29T07:00', 'Schalte das WLAN aus'],
  ])('%s', (said, action, date, text) => expect(chain(said, NOW)).toEqual([expect.objectContaining({ action: 'later', date, text, steps: [expect.objectContaining({ action })] })]));
  it.each([['Weck mich morgen um 7', 'alarm'], ['Erinner mich um 18 Uhr an Müll', 'remindat'], ['Schreib Max morgen um 8 guten Morgen', 'letterat'], ['Timer auf 5 Minuten', 'timer']])('leaves alone: %s', (said, action) => expect((chain(said, NOW)?.[0] ?? intent(said, NOW))?.action).toBe(action));
});

describe('the last answer', () => {
  it('goes where you say', () => {
    expect(handover('Schick das Max', 'Morgen 5 Grad.')).toEqual({ command: expect.objectContaining({ action: 'message', who: 'Max', text: 'Morgen 5 Grad.' }) });
    expect(handover('Schick das an Mama', 'x')).toEqual({ command: expect.objectContaining({ who: 'Mama' }) });
    expect(handover('Kopiere die Antwort', 'x')).toEqual({ command: expect.objectContaining({ action: 'copy', text: 'x' }) });
    expect(handover('Schick mir das als Mail', 'x')).toEqual({ command: expect.objectContaining({ kind: 'mail' }) });
    expect(handover('Teil das', 'x')).toEqual({ share: 'x' });
    expect(handover('Merk dir das', 'x')).toEqual({ said: 'Notiert.' });
    expect(handover('Kopier das', '')).toEqual({ said: expect.stringContaining('noch nichts') });
  });
  it.each(['Schick Max meinen Standort', 'Schreib das auf', 'Schick das ab', 'Kopiere Hallo'])('leaves alone: %s', (said) => expect(handover(said, 'x')).toBeNull());
});

describe('games and manner', () => {
  it('plays', () => {
    expect(play('Stein', () => 0)?.text).toBe('Schere. Du gewinnst.');
    expect(play('Papier', () => 0)?.text).toBe('Schere. Ich gewinne.');
    expect(play('50')).toBeNull();
    play('Zahlenraten', () => 0.41);
    expect(play('50')?.text).toBe('Kleiner.');
    expect(play('42')?.text).toContain('Treffer');
    expect(play('Entscheide: Pizza oder Döner', () => 0)?.text).toBe('Pizza.');
    expect(play('Buchstabiere Haus')?.text).toBe('H, A, U, S.');
    const secret = play('Erstell mir ein sicheres Passwort')!;
    expect(secret.text).toHaveLength(16);
    expect(secret.aloud).not.toContain(secret.text);
  });
  it('changes how he talks', () => {
    expect(manner('Sprich langsamer', 1.05)).toMatchObject({ rate: 0.9 });
    expect(manner('Rede schneller', 1.5)?.rate).toBeUndefined();
    expect(manner('Antworte ausführlicher', 1)).toMatchObject({ replyStyle: 'detailed' });
    expect(manner('Erklär mir Physik', 1)).toBeNull();
  });
});
