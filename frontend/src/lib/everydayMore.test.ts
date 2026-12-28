import { beforeEach, describe, expect, it, vi } from 'vitest';
import { wantsAgenda } from './briefing';
import { chain } from './chain';
import { quick } from './quick';
import { intent } from './intent';
import { instant } from './instant';
import { aboutMe } from './instant/aboutMe';
import { manner } from './instant/manner';
import { digits, numbers } from './instant/numbers';
import { talk } from './instant/talk';
import { moneyAsked } from './live/money';
import { calledName } from './names';
import { wants } from './skills';

beforeEach(() => {
  const kept = new Map<string, string>();
  vi.stubGlobal('localStorage', { getItem: (k: string) => kept.get(k) ?? null, setItem: (k: string, v: string) => void kept.set(k, v), removeItem: (k: string) => void kept.delete(k) });
  vi.stubGlobal('navigator', { ...navigator, userAgent: 'ReaperIOS/2.9.1', language: 'de-DE' });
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

describe('a second round of everyday words', () => {
  it.each([
    ['verlänger den timer um 5 minuten', { action: 'shift', kind: 'timer', number: 300 }],
    ['stell den wecker eine stunde früher', { action: 'shift', kind: 'alarm', number: -3600 }],
    ['snooze', { action: 'timer', number: 300 }],
    ['wie lange noch', { action: 'pending', kind: 'timer' }],
    ['brot auf die liste', { action: 'todo', text: 'brot', kind: 'shopping' }],
    ['wir brauchen klopapier', { action: 'todo', text: 'klopapier', kind: 'shopping' }],
    ['was muss ich noch machen', { action: 'todos' }],
    ['noch lauter', { action: 'louder' }],
    ['dunkelmodus', { action: 'shortcut', text: 'Dunkelmodus an' }],
    ['spiel das nochmal', { action: 'restart' }],
    ['hat rewe offen', { action: 'web', text: 'rewe Öffnungszeiten' }],
    ['wann macht aldi zu', { action: 'web', text: 'aldi Öffnungszeiten' }],
    ['restaurants in der nähe', { action: 'route', text: 'restaurants' }],
    ['erinnere mich am 15. an die miete', { action: 'remindon', date: '2027-01-15T09:00', text: 'miete' }],
    ['erinnere mich am 31. an die miete', { action: 'remindon', date: '2026-12-31T09:00' }],
    ['trag urlaub vom 3. bis 10. august ein', { action: 'event', date: '2027-08-03T09:00', text: 'urlaub (bis 10 august)' }],
  ])('%s', (text, order) => expect(done(text)).toMatchObject([order]));
  it.each(['wir brauchen zeit', 'wir haben keine ahnung', 'ist die tür offen', 'ist jemand in der nähe'])('leaves "%s" to the AI', (text) => expect(done(text)).toBeNull());
  it.each(['was habe ich heute noch vor', 'habe ich heute zeit'])('%s', (text) => expect(wantsAgenda(text)).toBe('today'));
  it('sees a thunderstorm coming', () => expect(wants('gibt es gewitter')?.kind).toBe('weather'));
  it('changes what you ask him to', () => {
    expect(manner('nenn mich chef', 1)).toMatchObject({ callMe: 'Chef' });
    expect(manner('hör auf zuzuhören', 1)).toMatchObject({ autoListen: false });
    expect(manner('hör mir immer zu', 1)).toMatchObject({ autoListen: true });
    expect(manner('hör mir zu', 1)).toBeNull();
  });
  it('knows a name that speech wrote small', () => {
    aboutMe('ich heiße leon');
    expect(aboutMe('wie heiße ich')).toBe('Du heißt Leon.');
  });
});

describe('a third round', () => {
  it.each([
    ['Ich möchte dass du Mama anrufst', { action: 'call', who: 'Mama' }],
    ['Ich brauche einen Timer für 10 Minuten', { action: 'timer', number: 600 }],
    ['Erinner mich wenn ich losfahre an den Schlüssel', { action: 'remindplace', kind: 'leave', text: 'Schlüssel' }],
    ['Sag Mama auf WhatsApp dass ich um 8 da bin und bring Brot mit', { action: 'message', text: 'Ich bin um 8 da und bring Brot mit' }],
  ])('%s', (text, order) => expect(understood(text)).toMatchObject([order]));
  it('does the orders before a question', () => expect(actions('Weck mich um 6 und erinner mich um 7 an die Tabletten und sag mir das Wetter')).toEqual(['alarm', 'remindat', 'hint']));
  it('never sends a message together with half a question', () => expect(done('Schreib Max hallo und wie geht es dir')?.some((c) => c.action === 'hint') ?? false).toBe(false));
  it.each(['Sag mal wie spät ist es eigentlich', 'Du Reaper wie spät ist es', 'Den wievielten haben wir heute', 'Wirf zwei Würfel'])('%s', (text) => expect(quick(calledName(`Reaper ${text}`), true, NOW)).toBeTruthy());
  it('changes money asked the other way round', () => expect(moneyAsked('Wie viel Euro sind 100 Dollar')).toMatchObject({ amount: 100, to: { code: 'EUR' } }));
  it('looks up what is on', () => expect(wants('Was läuft heute im Fernsehen')?.kind).toBe('web'));
});

describe('a fourth round', () => {
  it.each([
    ['Verbinde mich mit dem WLAN', { action: 'settings' }], ['Verbinde mich mit Lena', { action: 'call', who: 'Lena' }],
    ['Schreib eine Mail an Peter dass ich krank bin', { action: 'message', kind: 'mail', who: 'Peter', text: 'Ich bin krank' }],
    ['Schreib Papa ob er mich abholen kann', { action: 'message', who: 'Papa', text: 'Kannst du mich abholen?' }],
    ['Schreib Papa wo ich bin', { who: 'Papa' }],
    ['Spiel was Chilliges', { text: 'Chillige Musik' }], ['Spiel den neuesten Song von Drake', { text: 'Drake neuester Song' }], ['Spiel den Podcast Gemischtes Hack', { text: 'Gemischtes Hack Podcast' }], ['Spiel Thunderstruck', { action: 'playthis', text: 'Thunderstruck' }],
    ['Mach lauter auf 80', { action: 'volume', number: 80 }], ['Mach das Garagentor auf', { action: 'hint', text: expect.stringContaining('„Garagentor auf“') }], ['Mach das Licht im Wohnzimmer aus', { action: 'hint', text: expect.stringContaining('„Wohnzimmer aus“') }],
    ['Mach das Licht an', { action: 'torch', number: 1 }], ['Such bei Amazon nach Kopfhörern', { action: 'web', text: 'https://www.amazon.de/s?k=Kopfh%C3%B6rern' }], ['Scann den QR-Code', { action: 'open', text: 'Kamera' }],
    ['Ruf mich in 5 Minuten an', { action: 'timer', number: 300 }], ['Verschieb den Termin auf 15 Uhr', { action: 'hint' }], ['Habe ich neue Mails', { action: 'open', text: 'Mail' }],
  ])('%s', (text, order) => expect(understood(text)).toMatchObject([order]));
  it.each([['Wie lange noch bis Ostern', /^Noch 9\d Tage/], ['Teile 90 durch 4', /22,5/], ['Wie viel Fahrenheit sind 30 Grad', /86 Grad Fahrenheit/], ['Wie viel Liter sind eine Gallone', /3,79 Liter/], ['Hör auf', /Okay/]])('%s', (text, answer) => expect(quick(text, true, NOW)).toMatch(answer));
  it('sees rain tomorrow as weather', () => expect(wants('Wird es morgen regnen')?.kind).toBe('weather'));
  it('chooses for you', () => expect(instant('Such aus Pizza oder Burger', 'Boss')?.text).toMatch(/Pizza|Burger/));
  it('talks faster', () => expect(manner('Red schneller', 1)?.rate).toBeGreaterThan(1));
  it.each(['Ich bin müde', 'Hast du Gefühle', 'Gib mir ein Kompliment', 'Sing mir was vor', 'Sei nicht so frech'])('%s', (text) => expect(talk(text, 'Boss')).toBeTruthy());
});

describe('a fifth round', () => {
  it.each([
    ['Erinner mich jeden Montag an den Müll', { action: 'every', hour: 9, days: [2] }], ['Erinner mich jeden Abend an die Tabletten', { action: 'every', hour: 20 }], ['Erinner mich jeden Tag um 8 an die Tabletten', { action: 'every', hour: 8 }],
    ['Schreib Mama dass ich sie liebe und dass ich später komme', { text: 'Ich liebe dich und ich komme später' }],
    ['Schick Lena meinen Standort für eine Stunde', { action: 'sendplace', who: 'Lena' }],
    ['Mach Spotify an', { action: 'open', text: 'Spotify' }], ['Mach mal Pause', { action: 'pause' }], ['Mach den Blitz an', { action: 'torch' }], ['Öffne die Webseite von Rewe', { action: 'web', text: 'Rewe' }],
    ['Zeig mir Katzenbilder', { action: 'web', text: 'Katzenbilder' }], ['Zeig mir Fotos von gestern', { action: 'open', text: 'Fotos' }], ['Starte neu', { action: 'hint' }], ['Buch mir einen Flug nach Rom', { action: 'web', text: 'Flug nach Rom buchen' }],
  ])('%s', (text, order) => expect(understood(text)).toMatchObject([order]));
  it('opens an app and turns it up', () => expect(actions('Öffne Instagram und mach laut')?.sort()).toEqual(['louder', 'open']));
  it.each(['SOS', 'Es brennt', 'Ich brauche einen Arzt', 'Ich hatte einen Unfall'])('%s gets help at once', (text) => expect(instant(text, 'Boss')?.text).toContain('Ruf 112 an'));
  it.each([['Wie viele Stunden sind 300 Minuten', /5 Stunden/], ['Was ist 15 Prozent Trinkgeld von 40 Euro', /^6 Euro Trinkgeld, zusammen 46 Euro/]])('%s', (text, answer) => expect(quick(text, true, NOW)).toMatch(answer));
  it.each([['Wie wird es morgen', 'weather'], ['Scheint morgen die Sonne', 'weather'], ['Was ist heute passiert', 'news']])('%s', (text, kind) => expect(wants(text)?.kind).toBe(kind));
});
