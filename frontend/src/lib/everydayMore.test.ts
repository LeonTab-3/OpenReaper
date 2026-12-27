import { beforeEach, describe, expect, it, vi } from 'vitest';
import { chain } from './chain';
import { quick } from './quick';
import { intent } from './intent';
import { instant } from './instant';
import { digits, numbers } from './instant/numbers';
import { talk } from './instant/talk';
import { calledName } from './names';
import { wants } from './skills';

beforeEach(() => {
  const kept = new Map<string, string>();
  vi.stubGlobal('localStorage', { getItem: (k: string) => kept.get(k) ?? null, setItem: (k: string, v: string) => void kept.set(k, v), removeItem: (k: string) => void kept.delete(k) });
  vi.stubGlobal('navigator', { ...navigator, userAgent: 'ReaperIOS/2.9.0', language: 'de-DE' });
});
const NOW = new Date(2026, 11, 28, 14, 30);
const done = (text: string) => chain(calledName(`Reaper ${text}`), NOW);
const understood = (text: string) => done(text) ?? [intent(calledName(`Reaper ${text}`), NOW)];
const actions = (text: string) => done(text)?.map((c) => c.action);

describe('two orders behind his name', () => {
  it.each([
    ['wecker um 6 und erinner mich um 7 an die tabletten', ['alarm', 'remindat']],
    ['mach das licht an und spiel musik', ['torch', 'play']],
    ['stell den wecker auf 6 uhr 30 und mach das handy leise', ['alarm', 'shortcut']],
    ['mach radio an und mach leiser', ['radio', 'quieter']],
  ])('%s', (text, orders) => expect(actions(text)).toEqual(orders));
  it('says so when it got only the first', () => expect(done('stell den wecker auf 6 uhr 30 und mach blubb kaputt')?.[1]).toMatchObject({ action: 'hint', text: expect.stringContaining('mach blubb kaputt') }));
  it('leaves an "und" in a message alone', () => expect(actions('schreib mama ich bin gleich da und bring brot mit')?.length ?? 1).toBe(1));
});

describe('radio', () => {
  it.each([['spiel 1live', '1live'], ['mach swr 3 an', 'swr 3'], ['radio', ''], ['mach radio an', ''], ['spiel antenne bayern', 'antenne bayern'], ['spiel den sender radio hamburg', 'radio hamburg']])('%s', (text, name) => expect(done(text)).toMatchObject([{ action: 'radio', text: name }]));
  it.each(['radio aus', 'mach das radio aus', 'stopp das radio'])('%s', (text) => expect(actions(text)).toEqual(['radiooff']));
  it('a song about the radio stays a song', () => expect(actions('spiel radio gaga')).toEqual(['playthis']));
  it('asks what plays', () => expect(actions('welches lied läuft gerade')).toEqual(['playing']));
});

describe('orders the way people say them', () => {
  it.each([
    ['mach nen timer 10 minuten für die nudeln', { action: 'timer', number: 600, text: 'nudeln' }],
    ['timer für die pizza 12 minuten', { action: 'timer', number: 720, text: 'pizza' }],
    ['erinnere mich in drei tagen an die rechnung', { action: 'remindon', date: '2026-12-31T09:00', text: 'rechnung' }],
    ['erinner mich in 2 wochen um 18 uhr an den tüv', { action: 'remindon', date: '2027-01-11T18:00' }],
    ['ruf mal bei papa durch', { action: 'call', who: 'papa' }],
    ['mach stumm', { action: 'volume', number: 0 }],
    ['schalte den ton ein', { action: 'volume', number: 50 }],
    ['lösch die einkaufsliste', { action: 'todoclear' }],
    ['öffne wlan einstellungen', { action: 'settings' }],
    ['schreib eine email an max', { action: 'dictate', kind: 'mail', who: 'max' }],
    ['habe ich neue nachrichten', { action: 'hint' }],
    ['lade eine app runter', { action: 'hint' }],
    ['lade spotify runter', { action: 'store' }],
    ['spiel einen podcast', { action: 'open', text: 'Podcasts' }],
    ['spiel mein lieblingslied', { action: 'hint' }],
    ['geh auf tiktok', { action: 'open', text: 'tiktok' }],
    ['wann fährt der nächste bus nach köln', { action: 'route', text: 'köln', kind: 'transit' }],
    ['mach einen termin beim zahnarzt am 3. januar um 9', { action: 'event', text: 'zahnarzt' }],
  ])('%s', (text, order) => expect(understood(text)).toMatchObject([order]));
  it('looks up the weather at the weekend', () => expect(wants('wird es am wochenende schön')?.kind).toBe('weather'));
  it('stops when told to', () => expect(quick('abbrechen', true, NOW)).toBeTruthy());
  it('writes cities large', () => expect(quick('wie spät ist es in new york', true, NOW)).toContain('In New York'));
  it('knows units asked the other way round', () => expect(quick('wie viel gramm hat ein pfund', true, NOW)).toContain('500 Gramm'));
});

describe('sums', () => {
  it.each([
    ['wie viel trinkgeld bei 45 euro', '4,50 Euro'], ['teile 120 euro durch 4 personen', '30 Euro'], ['teile 100 euro durch 3', '33,34 Euro'], ['bmi bei 80 kilo und 180', '24,7'],
    ['welches sternzeichen ist der 5. mai', 'Stier.'], ['sternzeichen 25.12.', 'Steinbock.'], ['sternzeichen 24. januar', 'Wassermann.'], ['wie viel uhr ist es in 3 stunden', '17:30'], ['wie spät war es vor 2 stunden', '12:30'], ['teile durch 3 die 99', '33.'],
  ])('%s', (text, part) => expect(numbers(text, NOW)).toContain(part));
  it.each(['bmi bei 80 kilo und 9 meter', 'sternzeichen 40. mai', 'teile durch 0 die 9', 'teile 10 euro durch 0', 'wie geht es dir'])('leaves "%s" alone', (text) => expect(numbers(text, NOW)).toBeNull());
  it('counts in words', () => {
    expect(digits('zähl bis zehn')).toBe('zähl bis 10');
    expect(instant('zähl von zehn runter', 'Boss')?.text).toMatch(/^10, 9/);
  });
});

describe('small talk', () => {
  it.each(['motivier mich', 'sag mir ein zitat', 'erzähl mir einen fakt', 'sing mir ein lied', 'ich habe hunger', 'ich kann nicht schlafen', 'bist du besser als siri', 'kannst du englisch'])('%s', (text) => expect(talk(text, 'Leo')).toBeTruthy());
  it('uses your name', () => expect(talk('motivier mich', 'Leo', () => 0)).toContain('Leo'));
  it('leaves the rest to the AI', () => expect(talk('was ist ein zitat', 'Leo')).toBeNull());
  it('keeps a note without the grammar around it', () => {
    instant('schreib eine notiz dass ich Öl kaufen muss', 'Boss');
    expect(instant('lies meine notizen vor', 'Boss')?.text).toBe('1. Öl kaufen.');
  });
});
