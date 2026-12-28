import { beforeEach, expect, it, vi } from 'vitest';
import { chain } from './chain';
import { instant } from './instant';
import { intent } from './intent';
import { quick } from './quick';
import { wants } from './skills';
import { standard } from './slang';

const NOW = new Date(2026, 11, 28, 14, 0);
beforeEach(() => {
  const kept = new Map<string, string>();
  vi.stubGlobal('localStorage', { getItem: (k: string) => kept.get(k) ?? null, setItem: (k: string, v: string) => void kept.set(k, v) });
  vi.stubGlobal('navigator', { userAgent: 'ReaperIOS/2.10.0', language: 'de-DE' });
});
const first = (said: string) => { const text = standard(said); return (chain(text, NOW, false) ?? [intent(text, NOW)])[0]; };

it.each([
  ['stell mir nen wecker für sechs', { action: 'alarm', hour: 6, minute: 0 }],
  ['weck mich um dreiviertel sieben', { action: 'alarm', hour: 6, minute: 45 }],
  ['weck mich viertel sieben', { action: 'alarm', hour: 6, minute: 15 }],
  ['wecker auf 6 30', { action: 'alarm', hour: 6, minute: 30 }],
  ['in 20 minuten pizza rausholen', { action: 'remindin', number: 1200, text: 'pizza rausholen' }],
  ['erinner mich am 5 januar an tüv', { action: 'remindon', date: '2027-01-05T09:00', text: 'tüv' }],
  ['schick max das bild', { kind: 'chat', who: 'max' }],
  ['schick Mama die Fotos', { kind: 'chat', who: 'Mama' }],
  ['spiel was zum einschlafen', { action: 'radio' }],
  ['wer singt das', { action: 'playing' }],
  ['nochmal das lied', { action: 'restart' }],
  ['youtube auf', { action: 'open' }],
  ['geh in die einstellungen', { action: 'settings' }],
  ['handy lauter', { action: 'louder' }],
])('%s', (said, want) => expect(first(said)).toMatchObject(want));

it('weather for the place you name', () => {
  expect(wants('wetter berlin')).toEqual({ kind: 'weather', query: 'berlin' });
  expect(wants('Wetter Köln morgen')).toEqual({ kind: 'weather', query: 'Köln' });
  for (const said of ['wetter', 'wetter morgen', 'wetter am wochenende', 'wetter heute abend', 'wetter bitte']) expect([said, wants(said)]).toEqual([said, { kind: 'weather', query: '' }]);
});
it('politely asked is asked, too', () => {
  expect(instant(standard('kannst du mir mal nen witz erzählen'), 'Boss')).not.toBeNull();
  expect(quick(standard('alter wie spät ist es'), true)).toMatch(/^Es ist/);
  expect(wants(standard('was geht ab in der welt'))?.kind).toBe('news');
});
