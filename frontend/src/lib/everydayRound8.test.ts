import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { chain } from './chain';
import { instant } from './instant';
import { hangman } from './instant/hangman';
import { quiz } from './instant/quiz';
import { intent } from './intent';
import { quick } from './quick';

const NOW = new Date(2026, 11, 28, 14, 0);
beforeEach(() => {
  vi.useFakeTimers({ now: NOW });
  const kept = new Map<string, string>();
  vi.stubGlobal('localStorage', { getItem: (k: string) => kept.get(k) ?? null, setItem: (k: string, v: string) => void kept.set(k, v) });
  vi.stubGlobal('navigator', { userAgent: 'ReaperIOS/2.10.0', language: 'de-DE' });
});
afterEach(() => void vi.useRealTimers());
const all = (said: string) => chain(said, NOW, false) ?? [intent(said, NOW)];

it.each([
  ['Mach morgen keinen Wecker', { action: 'cancel', kind: 'alarm' }],
  ['Mach den Wecker morgen aus', { action: 'cancel', kind: 'alarm' }],
  ['Ich brauche morgen keinen Wecker', { action: 'cancel', kind: 'alarm' }],
  ['Erinner mich jeden Montag dass ich zum Training muss', { action: 'every', text: 'zum Training' }],
  ['Hast du einen Wecker gestellt', { action: 'pending', kind: 'alarm' }],
  ['Lies mir die letzte Nachricht vor', { action: 'hint' }],
])('%s', (said, want) => expect(all(said)[0]).toMatchObject(want));

it('a yes long after the game starts no new one', () => {
  quiz('Quiz', () => 0);
  quiz('Keine Ahnung');
  expect(quiz('Ja')).not.toBeNull();
  quiz('Keine Ahnung');
  hangman('Galgenmännchen');
  hangman('Ich gebe auf');
  vi.setSystemTime(NOW.getTime() + 10 * 60_000);
  expect([quiz('Ja'), hangman('Ja')]).toEqual([null, null]);
});
it('tells where the car is when you said it', () => {
  localStorage.setItem('ultron.phone.memory', JSON.stringify(['dass mein Auto in der Tiefgarage steht']));
  expect(chain('Wo steht mein Auto', NOW, false)).toBeNull();
  expect(instant('Wo steht mein Auto', 'Boss')?.text).toContain('Tiefgarage');
  expect(chain('Bring mich zu meinem Auto', NOW, false)).toMatchObject([{ action: 'findcar' }]);
});
it('greets on holidays, keeps his name and tells what he can', () => {
  for (const said of ['Frohe Weihnachten', 'Frohes neues Jahr', 'Guten Rutsch', 'Ändere deinen Namen in Shadow']) expect([said, !!instant(said, 'Boss')]).toEqual([said, true]);
  expect(quick('Was kannst du alles machen', true)).toContain('Ich rufe an');
});
