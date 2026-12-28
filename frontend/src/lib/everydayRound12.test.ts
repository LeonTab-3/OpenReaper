import { beforeEach, describe, expect, it, vi } from 'vitest';
import { talk } from './instant/talk';
import { closesWindows } from './windows/show';
import { ownPage } from './ownPages';
import { quick } from './quick';
import { chain } from './chain';
import { instant } from './instant';
import { intent } from './intent';
import { together } from './several';
import { standard } from './slang';
import { buildRequest } from './workshop/request';

const NOW = new Date(2026, 11, 28, 14, 0);
beforeEach(() => {
  const kept = new Map([['reaper.notes', '["Milch kaufen"]']]);
  vi.stubGlobal('localStorage', { getItem: (k: string) => kept.get(k) ?? null, setItem: (k: string, v: string) => void kept.set(k, v) });
  vi.stubGlobal('navigator', { userAgent: 'ReaperIOS/2.10.0', language: 'de-DE' });
});
const all = (raw: string) => {
  const said = standard(raw);
  return chain(said, NOW, false) ?? [intent(said, NOW)];
};
it.each([
  ['Ich brauch morgen um 5 nen Wecker', [{ action: 'alarm', hour: 5 }]],
  ['Stell mir für Montag bis Freitag einen Wecker um 6:30', [{ action: 'alarm', hour: 6, minute: 30, days: [2, 3, 4, 5, 6] }]],
  ['Timer 1 Stunde 20', [{ action: 'timer', number: 4800 }]],
  ['Wie viel Zeit ist noch auf dem Timer', [{ action: 'pending', kind: 'timer' }]],
  ['Wie lange dauert es bis nach München mit dem Auto', [{ action: 'route', kind: 'car', text: 'München' }]],
  ['Öffne Amazon und such Kopfhörer', [{ action: 'web', text: 'https://www.amazon.de/s?k=Kopfh%C3%B6rer' }]],
  ['Öffne YouTube und such nach Katzen', [{ action: 'playthis', text: 'Katzen' }]],
  ['Mach es dunkler hier', [{ action: 'darker' }]],
  ['Mach einen Hotspot', [{ action: 'shortcut', text: 'Hotspot an' }]],
  ['Schreib Mama ich hab dich lieb und ruf sie dann an', [{ action: 'hint', text: 'Erst die Nachricht. Danach sag: Ruf Mama an.' }, { action: 'message', who: 'Mama', text: 'Ich hab dich lieb' }]],
])('%s', (text, wanted) => expect(all(text)).toMatchObject(wanted));

it('reminds you every month', () => {
  const six = all('Erinner mich am 1. jeden Monats an die Miete');
  expect(six.map((c) => c?.date)).toEqual(['2027-01-01T09:00', '2027-02-01T09:00', '2027-03-01T09:00', '2027-04-01T09:00', '2027-05-01T09:00', '2027-06-01T09:00']);
  expect(six[0]).toMatchObject({ action: 'remindon', text: 'Miete' });
  expect(all('Erinner mich jeden Monat am 15. um 18 Uhr daran die Miete zu zahlen')[0]).toMatchObject({ date: '2027-01-15T18:00', text: 'die Miete zu zahlen' });
  expect(all('Erinner mich am 31. jeden Monats an die Miete').map((c) => c?.date?.slice(5, 10))).toEqual(['12-31', '01-31', '02-28', '03-31', '04-30', '05-31']);
  expect(together(Array.from({ length: 6 }, (_, i) => `Ich erinnere dich am ${i + 1}. Mai um 9 Uhr: Miete.`))).toBe('Ich erinnere dich am 1. Mai um 9 Uhr: Miete. Und dann jeden Monat, erst mal für 6 Monate.');
});
it('reads your notes', () => expect(instant(standard('Was hab ich notiert'), 'Boss')?.text).toContain('Milch'));
it('builds an app as a page', () => expect(buildRequest('Bau mir eine App für Hausaufgaben')).toMatchObject({ isPage: true }));
it.each([
  ['Wann habe ich Zahnarzt', 'Zahnarzt'], ['Wann hab ich den Termin beim Friseur', 'Friseur'], ['Wann ist mein Friseurtermin', 'Friseur'], ['Wann muss ich zum Arzt', 'Arzt'], ['Wie lange noch bis zum Zahnarzt', 'Zahnarzt'], ['Wann ist meine Mathe Prüfung', 'Mathe Prüfung'],
])('%s looks into the calendar', (text, title) => expect(all(text)).toMatchObject([{ action: 'eventwhen', text: title }]));
it.each(['Wann habe ich Geburtstag', 'Wann habe ich Zeit', 'Wann ist mein nächster Termin', 'Wann habe ich dich gekauft', 'Wann ist Ostern', 'Wann habe ich morgen Schule'])('%s does not', (text) => expect(all(text)?.[0]?.action).not.toBe('eventwhen'));
it.each([
  ['Schreib 0171 2345678 Hallo', [{ action: 'message', who: '0171 2345678', text: 'Hallo' }]], ['Schreib Max eine Mail wegen morgen', [{ action: 'dictate', kind: 'mail', who: 'Max' }]], ['Diktier eine Nachricht an Max', [{ action: 'dictate', who: 'Max' }]],
  ['Hat Max geschrieben', [{ action: 'hint' }]], ['Was hat Max geschrieben', [{ action: 'hint' }]], ['Blockier Max', [{ action: 'hint' }]], ['Erinner mich Max anzurufen', [{ action: 'todo', text: 'Max anrufen' }]], ['Erinner mich an Hausaufgaben', [{ action: 'todo', text: 'Hausaufgaben' }]],
  ['Erinner mich daran den Müll rauszubringen', [{ action: 'todo', text: 'den Müll rausbringen' }]], ['Speicher Max unter 0151 1234567', [{ action: 'addcontact', who: 'Max', text: '01511234567' }]],
])('%s', (text, wanted) => expect(all(text)).toMatchObject(wanted));
it('writes a joke or something nice', () => {
  expect(all('Schreib Max einen Witz')[0]).toMatchObject({ action: 'message', who: 'Max', text: expect.stringMatching(/.{20,}/) });
  expect(all('Schreib Max was Nettes')[0]?.text).not.toContain('Nettes');
});
it.each(['Erinner mich morgen um 8 an die Schule', 'Erinner mich in 10 Minuten an den Ofen'])('%s keeps its time', (text) => expect(all(text)[0]?.action).toMatch(/^remind/));
it.each([
  ['Mach das Licht an und die Musik lauter', [{ action: 'torch', number: 1 }, { action: 'louder' }]],
  ['Schreib Mama dass ich später komme und stell einen Timer auf 20 Minuten', [{ action: 'timer', number: 1200 }, { action: 'message', who: 'Mama', text: 'Ich komme später' }]],
  ['Schreib Max ich komme um 5 und erinner mich um 4 an die Tasche', [{ action: 'remindat', hour: 16, text: 'die Tasche' }, { action: 'message', who: 'Max', text: 'Ich komme um 5' }]],
  ['Erinner mich um 5 ans Einkaufen', [{ action: 'remindat', hour: 17, text: 'Einkaufen' }]],
  ['Erinner mich Montag und Mittwoch um 17 Uhr ans Training', [{ date: '2027-01-04T17:00', text: 'Training' }, { date: '2026-12-30T17:00', text: 'Training' }]],
  ['Ruf Mama an und danach Papa', [{ action: 'call', who: 'Mama und Papa' }]],
  ['Ey digga mach ma Musik an alter', [{ action: 'play' }]],
  ['Kannst du mir bitte vielleicht mal einen Wecker für 7 stellen', [{ action: 'alarm', hour: 7 }]],
  ['Ich hätte gern einen Timer von 5 Minuten', [{ action: 'timer', number: 300 }]],
  ['Könntest du eventuell Max anrufen', [{ action: 'call', who: 'Max' }]],
  ['Ähm mach mal ähm die Taschenlampe an', [{ action: 'torch', number: 1 }]],
  ['Also ich wollte fragen ob du mir den Wecker auf 8 stellen kannst', [{ action: 'alarm', hour: 8 }]],
  ['Warte nein mach den Wecker auf 9', [{ action: 'alarm', hour: 9 }]],
  ['Timer 3 min 30', [{ action: 'timer', number: 210 }]],
  ['Timer stoppen', [{ action: 'cancel', kind: 'timer' }]],
])('%s', (text, wanted) => expect(all(text)).toMatchObject(wanted));
it('the small words of a talk', () => {
  expect(standard('Yo wie spät hammas')).toBe('wie spät ist es');
  expect(instant(standard('Stoppuhr starten'), 'Boss')).not.toBeNull();
  expect(standard('Schreib Max so ist das also')).toBe('Schreib Max so ist das also');
  expect(standard('Also das ist ja krass')).toBe('Also das ist ja krass');
});
it.each([
  ['Lösch alle Wecker außer den um 7', [{ action: 'cancel', kind: 'alarm', number: 2, hour: 7, minute: 0 }]],
  ['Mach die Taschenlampe auf halbe Helligkeit', [{ action: 'torch', number: 1, kind: '50' }]],
  ['Taschenlampe auf 20 Prozent', [{ action: 'torch', number: 1, kind: '20' }]],
  ['Taschenlampe heller', [{ action: 'torch', number: 1, kind: '100' }]],
  ['Mach die Taschenlampe aus', [{ action: 'torch', number: 0 }]],
  ['Starte einen Gruppenanruf', [{ action: 'hint' }]],
  ['Ruf zurück', [{ action: 'hint' }]],
  ['Ruf den letzten an', [{ action: 'hint' }]],
  ['Mach ein Screenshot', [{ action: 'hint' }]],
  ['Lösch das letzte Foto', [{ action: 'hint' }]],
  ['Schreib Mama auf WhatsApp und frag ob sie Brot hat', [{ action: 'message', who: 'Mama', text: 'Hast du Brot?' }]],
])('%s', (text, wanted) => expect(all(text)).toMatchObject(wanted));
it('counts the days to a weekday', () => expect(quick(standard('In wie vielen Tagen ist Freitag'), true, new Date('2026-12-28T10:00:00'))).toBe('Noch 4 Tage.'));
it.each([
  ['Such den Kontakt Max', [{ action: 'contact', kind: 'number', who: 'Max' }]],
  ['Streich Brot', [{ action: 'tododone', text: 'Brot' }]],
  ['Streich die Milch von der Liste', [{ action: 'tododone', text: 'Milch' }]],
  ['Ich brauche noch Milch', [{ action: 'todo', text: 'Milch', kind: 'shopping' }]],
  ['Erledigt Müll', [{ action: 'tododone', text: 'Müll' }]],
])('%s', (text, wanted) => expect(all(text)).toMatchObject(wanted));
it('says it the way it was meant', () => {
  const told = (text: string) => instant(standard(text), 'Boss')?.text;
  expect(told('Merk dir dass Max am 5. Mai Geburtstag hat')).toContain('Gemerkt: Max');
  expect(told('Wer soll abwaschen Max oder Tim')).toMatch(/^(?:Max|Tim)\.$/);
  expect(told('Schreib Rhythmus rückwärts')).toBe('Sumhtyhr.');
  expect(told('Wie viele Buchstaben hat Donaudampfschiff')).toBe('16 Buchstaben.');
  expect(all('Ich brauche noch Hilfe bei Mathe')).toEqual([null]);
  expect(all('Ich brauche Ruhe')).toEqual([null]);
});
it.each([
  ['Such auf TikTok nach Edits', 'https://www.tiktok.com/search?q=Edits'], ['Spiel auf Netflix Stranger Things', 'https://www.netflix.com/search?q=Stranger%20Things'], ['Spiel Dark auf Netflix ab', 'https://www.netflix.com/search?q=Dark'],
  ['Such Lasagne auf Chefkoch', 'https://www.chefkoch.de/rs/s0/Lasagne/Rezepte.html'], ['Such auf Wikipedia nach Bremen', 'https://de.wikipedia.org/w/index.php?search=Bremen'],
])('%s', (text, address) => expect(all(text)).toMatchObject([{ action: 'web', text: address }]));
it.each([
  ['Erinner mich nächste Woche an die Steuer', [{ action: 'remindon', date: '2027-01-04T09:00', text: 'Steuer' }]],
  ['Stell einen Pizza Timer auf 12 Minuten', [{ action: 'timer', number: 720, text: 'Pizza' }]],
  ['Nudeltimer 8 Minuten', [{ action: 'timer', number: 480, text: 'Nudel' }]],
  ['Zeig mir meinen Akku', [{ action: 'battery' }]],
  ['Wie hoch ist meine Bildschirmzeit', [{ action: 'hint' }]],
  ['Sag mir Bescheid wenn der Akku voll ist', [{ action: 'hint' }]],
  ['Weck mich wenn es regnet', [{ action: 'hint' }]],
  ['Erinner mich wenn ich zuhause bin', [{ action: 'hint' }]],
])('%s', (text, wanted) => expect(all(text)).toMatchObject(wanted));
it('his windows, voice and name', () => {
  expect(['Mach das Fenster zu', 'Schließ alles', 'Alles zu', 'Fenster zu'].every((text) => closesWindows(standard(text)))).toBe(true);
  expect(ownPage('Andere Stimme')?.page).toBe('voice');
  expect(ownPage('Ändere deine Stimme')?.page).toBe('voice');
  expect(ownPage('Erstelle eine Routine')).toBeNull();
  for (const text of ['Ich will dich umbenennen', 'Du bist jetzt Jarvis', 'Rede Englisch mit mir', 'Mach eine Routine']) expect([text, instant(standard(text), 'Boss')?.text ?? null]).not.toEqual([text, null]);
});
it.each(['Erinner mich an Hausaufgaben', 'Erinner mich morgen um 8 an die Schule', 'Ruf Mama an und danach Papa', 'Lass mich bis 9 schlafen', 'Dreh auf volle Lautstärke', 'Timer 1 Stunde 20', 'Mach zwei Timer an 5 und 10 Minuten', 'Zeig mir meine letzten Fotos', 'Ich brauch morgen um 5 nen Wecker'])(
  'please and okay change nothing: %s',
  (text) => {
    const small = text.charAt(0).toLowerCase() + text.slice(1);
    for (const said of [`${text} bitte`, `${text}, bitte.`, `Okay ${small}`, `Ok, ${small}.`, `Reaper, okay ${small} bitte`]) expect(all(said)).toEqual(all(text));
  },
);
it('keeps messages whole, and words that stand alone', () => {
  expect(all('Schreib Max ruf mich an bitte')).toMatchObject([{ action: 'message', text: 'Ruf mich an' }]);
  expect([standard('Bitte'), standard('Okay'), standard('Ja bitte'), standard('Okay danke')]).toEqual(['Bitte', 'Okay', 'Ja bitte', 'Okay danke']);
});
it.each([
  ['Ruf Max an jetzt', 'Ruf Max an'], ['Mach das Licht an jetzt', 'Mach das Licht an'], ['Mach Spotify an, sofort', 'Mach Spotify an'],
  ['Setz mal einen Countdown auf 3 Minuten', 'Setz einen Countdown auf 3 Minuten'], ['Setz bitte einen Countdown auf 3 Minuten', 'Setz einen Countdown auf 3 Minuten'],
  ['Sage mir in 10 Minuten Bescheid', 'Sag mir in 10 Minuten Bescheid'], ['Sage mir um 5 Bescheid dass ich los muss', 'Sag mir um 5 Bescheid dass ich los muss'],
])('"%s" is the same as "%s"', (said, plain) => {
  expect(all(plain).length).toBeGreaterThan(0);
  expect(all(said)).toEqual(all(plain));
});
describe('what still went to the AI at night', () => {
  it.each([
    ['Lies mir meine Termine von morgen vor', 'Was habe ich morgen vor'], ['Welche Termine hab ich am Freitag', 'Was habe ich am Freitag vor'],
    ['Wecker aus', 'Stell den Wecker aus'], ['Mach den Song nochmal', 'Spiel das letzte Lied'],
    ['Wer hat gestern gewonnen Bayern oder Dortmund', 'Wie hat Bayern gestern gespielt'],
  ])('"%s" means "%s"', (said, plain) => expect(standard(said)).toBe(standard(plain)));
  it('opens the recorder', () => expect(all('Nimm eine Sprachnotiz auf')).toMatchObject([{ action: 'open', text: 'Sprachmemos' }]));
  it('knows what plays in the room can only be heard by others', () => expect(all('Welches Lied läuft hier')).toMatchObject(all('Shazam')));
  it('writes no nonsense to a friend', () => {
    expect(all('Schreib Max meine Adresse')).toMatchObject([{ action: 'hint' }]);
    expect(all('Schreib Max das Wetter von morgen')).toMatchObject([{ action: 'hint' }]);
  });
});
it.each([
  ['Gute Nacht weck mich um 7', 'Weck mich um 7'], ['Gute Nacht, weck mich morgen um 6', 'Weck mich morgen um 6'], ['Ich gehe jetzt schlafen weck mich um 7', 'Weck mich um 7'],
  ['Ich geh pennen, stell den Wecker auf 8', 'Stell den Wecker auf 8'], ['Guten Morgen spiel Musik', 'Spiel Musik'], ['Bin wieder da mach Musik an', 'Mach Musik an'],
  ['Ruf mich in 10 Minuten zurück', 'Ruf mich in 10 Minuten an'], ['Mach YouTube auf und such nach Minecraft', 'Such auf YouTube nach Minecraft'],
  ['Öffne Spotify und spiel Drake', 'Spiel Drake auf Spotify'], ['Welche Musik läuft gerade', 'Was läuft gerade für Musik'],
])('greets and orders in one breath: "%s"', (said, plain) => {
  expect(all(plain).length).toBeGreaterThan(0);
  expect(all(said)).toEqual(all(plain));
});
it.each([
  ['Mach mal nen Timer für ne Viertelstunde', { action: 'timer', number: 900 }], ['Timer für eine halbe Stunde', { action: 'timer', number: 1800 }],
  ['Rufst du bitte Mama an', { action: 'call', who: 'Mama' }], ['Rufst du mal Max auf WhatsApp an', { action: 'call', who: 'Max', kind: 'whatsapp' }], ['Schreibst du Max dass ich komme', { action: 'message', who: 'Max' }],
  ['Schreib in die Notizen Milch kaufen', { action: 'todo', text: 'Milch kaufen' }], ['Öffne Instagram und TikTok', { action: 'open', text: 'Instagram' }], ['Zeig mir TikTok', { action: 'open', text: 'TikTok' }],
  ['Weck mich morgen früh', { action: 'hint' }], ['Weck mich jeden Werktag um 6', { action: 'alarm', hour: 6, days: [2, 3, 4, 5, 6] }], ['Weck mich immer um 6', { action: 'alarm', days: [1, 2, 3, 4, 5, 6, 7] }], ['Stell mir einen Wecker', { action: 'hint' }],
])('daily orders: "%s"', (said, order) => expect(all(said)).toMatchObject([order]));
it('answers small talk that went to the AI', () => {
  expect(talk('Bist du besser als Siri', 'Boss')).toMatch(/Siri/);
  expect(talk('Bist du besser als Siri', 'Boss')).not.toMatch(/Aktionstaste/);
  for (const said of ['Bist du Jarvis', 'Gibt es Aliens']) expect(talk(said, 'Boss'), said).toBeTruthy();
  expect(all('Lauter bitte ich hör dich nicht')).toMatchObject([{ action: 'louder' }]);
  expect(all('Ich versteh dich nicht mach lauter')).toMatchObject([{ action: 'louder' }]);
});
