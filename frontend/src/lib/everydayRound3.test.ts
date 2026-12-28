import { beforeEach, describe, expect, it, vi } from 'vitest';
import { again } from './again';
import { chain } from './chain';
import { instant } from './instant';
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
  for (const text of ['Mach mir einen Witz', 'Noch einer', 'Magst du mich', 'Hast du Hunger', 'Wer ist dein Boss', 'Wer ist LeonTabasco', 'Geh weg', 'Komm zurück', 'Was denkst du']) expect(instant(text, 'Boss')?.text, text).toBeTruthy();
});
it('looks holidays up, opens the last project, repeats itself', () => {
  expect(wants('Wann sind Ferien in Bayern')?.kind).toBe('web');
  expect(opensProjects('Öffne mein letztes Projekt')).toBe(true);
  expect(again('Wie bitte?', [{ role: 'ultron', text: 'Es sind 5 Grad.' }])).toBe('Es sind 5 Grad.');
});
