import { describe, expect, it } from 'vitest';
import { findWhen, stamp } from './when';

const NOW = new Date(2026, 11, 27, 12, 0); // a Sunday
const at = (text: string) => {
  const w = findWhen(text, NOW);
  return w && `${stamp(w.at)} | ${w.rest}`;
};

describe('German dates and times', () => {
  it.each([
    ['morgen um 15 Uhr Zahnarzt', '2026-12-28T15:00 | Zahnarzt'],
    ['am Freitag um 15:00 zahnarzt', '2027-01-01T15:00 | zahnarzt'],
    ['übermorgen um zehn zum Friseur', '2026-12-29T10:00 | zum Friseur'],
    ['Friseur am Dienstag um 9 Uhr 30', '2026-12-29T09:30 | Friseur'],
    ['am 3. Januar um 18 uhr essen', '2027-01-03T18:00 | essen'],
    ['am 24.12. um 18:00 feiern', '2027-12-24T18:00 | feiern'],
    ['heute abend um acht kino', '2026-12-27T20:00 | kino'],
    ['morgen früh um halb sieben laufen', '2026-12-28T06:30 | laufen'],
    ['nächsten Montag um viertel nach drei meeting', '2026-12-28T15:15 | meeting'],
    ['um 14 uhr anrufen', '2026-12-27T14:00 | anrufen'],
    ['um 9 uhr anrufen', '2026-12-28T09:00 | anrufen'],
    ['morgen Müll rausbringen', '2026-12-28T09:00 | Müll rausbringen'],
    ['tomorrow at 3 pm dentist', '2026-12-28T15:00 | dentist'],
  ])('%s', (text, expected) => expect(at(text)).toBe(expected));

  it('knows when there is no time in it', () => {
    expect(at('Zahnarzt')).toBeNull();
    expect(at('am 31.2. um 10:00 x')).toBeNull();
    expect(at('um 27 uhr x')).toBeNull();
    expect(at('')).toBeNull();
  });
});
