import { beforeEach, expect, it, vi } from 'vitest';
import { chain } from './chain';
import { intent } from './intent';
import { standard } from './slang';

const NOW = new Date(2026, 11, 28, 14, 0);
beforeEach(() => {
  vi.stubGlobal('localStorage', { getItem: () => null, setItem: () => undefined });
  vi.stubGlobal('navigator', { userAgent: 'ReaperIOS/2.10.0', language: 'de-DE' });
});
const first = (raw: string) => {
  const said = standard(raw);
  return chain(said, NOW, false) ?? [intent(said, NOW)];
};
it.each([
  ['Wann klingelt mein nächster Wecker', [{ action: 'pending', kind: 'alarm' }]],
  ['Mach zwei Timer an 5 und 10 Minuten', [{ action: 'timer', number: 300 }, { action: 'timer', number: 600 }]],
  ['Mach zwei Timer, 5 und 10 Minuten', [{ action: 'timer', number: 300 }, { action: 'timer', number: 600 }]],
  ['Ruf Max auf WhatsApp mit Video an', [{ action: 'call', kind: 'whatsapp', who: 'Max' }]],
  ['Zeig mir meine letzten Fotos', [{ action: 'open', text: 'Fotos' }]],
  ['Scan den QR Code', [{ action: 'open', text: 'Kamera' }]],
  ['Dreh auf volle Lautstärke', [{ action: 'volume', number: 100 }]],
  ['Streich die Eier', [{ action: 'tododone', text: 'Eier' }]],
])('%s', (text, wanted) => expect(first(text)).toMatchObject(wanted));
it('streicht keine Wand', () => expect(chain(standard('Streich die Wand'), NOW, false)).toBeNull());
