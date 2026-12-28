import { expect, it, vi } from 'vitest';
import { airAsked, airSaid } from './air';
import { live } from './index';

it.each([['Pollenflug', 'pollen', ''], ['Wie ist der Pollenflug in Köln', 'pollen', 'Köln'], ['Fliegen heute Pollen', 'pollen', ''], ['Luftqualität', 'air', ''], ['Wie ist die Luftqualität in Stuttgart heute', 'air', 'Stuttgart'], ['Ist die Luft gerade gut', 'air', '']])('%s', (said, about, place) => expect(airAsked(said)).toEqual({ about, place }));
it.each(['Was sind Pollen', 'Ich habe eine Pollenallergie', 'Die Luft ist raus', 'Wetter in Köln'])('leaves "%s"', (said) => expect(airAsked(said)).toBeNull());
it('says how the air is', () => {
  expect(airSaid('air', 'Köln', { european_aqi: 18, pm2_5: 4.2 })).toBe('In Köln ist die Luft gut. Der Index steht bei 18, Feinstaub bei 4 Mikrogramm.');
  expect(airSaid('air', 'Köln', { european_aqi: 95, pm2_5: 80 })).toContain('sehr schlecht');
  expect(airSaid('pollen', 'Köln', { birch_pollen: 80, grass_pollen: 12, alder_pollen: 0 })).toBe('In Köln fliegen gerade viele Birkenpollen und einige Gräserpollen.');
  expect(airSaid('pollen', 'Köln', { birch_pollen: 0, grass_pollen: 0 })).toBe('In Köln fliegen gerade kaum Pollen.');
  expect(airSaid('pollen', 'Tokio', { birch_pollen: null })).toBeNull();
});
it('answers the whole question, and says when it cannot look', async () => {
  vi.stubGlobal('navigator', { userAgent: 'ReaperIOS', language: 'de-DE', onLine: true });
  vi.stubGlobal('localStorage', { getItem: () => null, setItem: () => undefined });
  const fetched = vi.fn(async (url: string) => ({ ok: true, json: async () => (url.includes('geocoding') ? { results: [{ latitude: 50.9, longitude: 6.9, name: 'Köln' }] } : { current: { european_aqi: 30, birch_pollen: 60 } }) }));
  vi.stubGlobal('fetch', fetched);
  expect((await live('Reaper, wie ist der Pollenflug in Köln?', new AbortController().signal))?.say).toBe('In Köln fliegen gerade viele Birkenpollen.');
  fetched.mockRejectedValue(new Error('offline'));
  expect((await live('Luftqualität in Köln', new AbortController().signal))?.say).toContain('nicht nachschauen');
});
