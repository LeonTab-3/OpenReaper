import { beforeEach, describe, expect, it, vi } from 'vitest';
import { again } from './again';
import { chain } from './chain';
import { instant } from './instant';
import { intent } from './intent';
import { memoryCommand } from './memory';
import { wants } from './skills';
import { opensProjects } from './workshop/request';

const NOW = new Date(2026, 11, 28, 14, 0); // a Monday
beforeEach(() => {
  vi.stubGlobal('navigator', { ...navigator, userAgent: 'ReaperIOS/2.10.0', language: 'de-DE' });
  const kept = new Map<string, string>();
  vi.stubGlobal('localStorage', { getItem: (k: string) => kept.get(k) ?? null, setItem: (k: string, v: string) => void kept.set(k, v), removeItem: (k: string) => void kept.delete(k) });
});
const first = (said: string) => chain(said, NOW)?.map(({ lang: _lang, ...rest }) => rest);

describe('orders', () => {
  it.each([
    ['Red lauter', [{ action: 'louder' }]],
    ['Flüster', [{ action: 'quieter' }]],
    ['Neuer Termin Freitag 9 Uhr Meeting', [{ action: 'event', date: '2027-01-01T09:00', text: 'Meeting' }]],
    ['Brot und Butter kaufen', [{ action: 'todo', kind: 'shopping', text: 'Brot und Butter' }]],
    ['Schick Max das letzte Foto', [{ action: 'call', kind: 'chat', who: 'Max', text: 'Max' }]],
  ])('%s', (said, want) => expect(first(said)).toEqual(want));
  it('calls, and says that the talking is yours', () => {
    const got = first('Ruf Max an und sag ihm ich komme später');
    expect(got?.map((c) => c.action)).toEqual(['hint', 'call']);
    expect(got?.[1].who).toBe('Max');
  });
  it('never sends the second order to the reader', () => {
    const got = first('Schreib Mama ich komme später und ruf danach Papa an');
    expect(got?.map((c) => c.action)).toEqual(['hint', 'message']);
    expect(got?.[1]).toMatchObject({ who: 'Mama', text: 'Ich komme später' });
  });
  it('keeps an order that is meant for the reader', () => expect(first('Schreib Mama dass ich um 8 da bin und ruf mich an')).toBeUndefined());
});
it('answers by himself', () => {
  expect(instant('Rechne 19 Prozent Mehrwertsteuer auf 100 Euro', '')?.text).toBe('19 Euro Mehrwertsteuer, zusammen 119 Euro.');
  expect(instant('Wie viel Mehrwertsteuer ist in 119 Euro', '')?.text).toBe('Bei 19 Prozent stecken 19 Euro Mehrwertsteuer drin, netto sind es 100 Euro.');
  for (const text of ['Mach mir einen Witz', 'Noch einer', 'Magst du mich', 'Hast du Hunger', 'Wer ist dein Boss', 'Wer ist Leon Tabasco', 'Geh weg', 'Komm zurück', 'Was denkst du']) expect(instant(text, 'Boss')?.text, text).toBeTruthy();
});
it('looks holidays up, opens the last project, repeats itself', () => {
  expect(wants('Wann sind Ferien in Bayern')?.kind).toBe('web');
  expect(opensProjects('Öffne mein letztes Projekt')).toBe(true);
  expect(again('Wie bitte?', [{ role: 'ultron', text: 'Es sind 5 Grad.' }])).toBe('Es sind 5 Grad.');
});

describe('third round', () => {
  it.each([
    ['Weck mich jeden Tag um 6 außer am Wochenende', [{ action: 'alarm', hour: 6, minute: 0, text: '', days: [2, 3, 4, 5, 6] }]],
    ['Weck mich jeden Tag um 7 außer sonntags', [{ action: 'alarm', hour: 7, minute: 0, text: '', days: [2, 3, 4, 5, 6, 7] }]],
    ['Erinnere mich Freitag um 18 Uhr dass ich Papa anrufen soll', [{ action: 'remindon', date: '2027-01-01T18:00', text: 'Papa anrufen' }]],
    ['Heute Abend um 8 Müll rausbringen', [{ action: 'remindon', date: '2026-12-28T20:00', text: 'Müll rausbringen' }]],
    ['Ich muss morgen um 9 zum Arzt', [{ action: 'remindon', date: '2026-12-29T09:00', text: 'Arzt' }]],
    ['Spiel Radio Hamburg', [{ action: 'radio', text: 'Radio Hamburg' }]],
    ['Kauf mir Schuhe', [{ action: 'web', text: 'Schuhe kaufen' }]],
    ['Benzinpreise', [{ action: 'web', text: 'Benzinpreise in der Nähe' }]],
    ['Poste ein Bild auf Instagram', [{ action: 'open', text: 'Instagram' }]],
  ])('%s', (said, want) => expect(first(said) ?? [intent(said, NOW)].map((c) => c && (({ lang: _lang, ...rest }) => rest)(c))).toEqual(want));
  it('leaves plain talk alone', () => {
    for (const text of ['Ich muss morgen arbeiten', 'Ich muss um 9 Uhr los sein sagt er', 'Morgen um 8 habe ich Schule', 'Heute Abend um 8 kommt Max']) expect(first(text), text).toBeUndefined();
  });
  it('turns his into yours', () => expect(intent('Schreib meinem Bruder er soll sein Zimmer aufräumen', NOW)?.text).toBe('Kannst du dein Zimmer aufräumen?'));
  it('knows the car park you told him', () => {
    expect(instant('Wo steht mein Auto', '')).toBeNull();
    memoryCommand('Merk dir dass mein Auto auf Ebene 3 steht');
    expect(instant('Wo steht mein Auto', '')?.text).toContain('Ebene 3');
  });
  it('starts the stopwatch in every way', () => expect(instant('Stell die Stoppuhr', '')?.text).toMatch(/^Läuft/));
});
