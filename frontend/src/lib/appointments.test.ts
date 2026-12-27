import { expect, it, vi } from 'vitest';
vi.mock('./platform', async (get) => ({ ...(await get<object>()), onIos: () => true, onPhone: () => true }));
import { chain } from './chain';
import { parseCommand } from './commands';

const NOW = new Date(2026, 11, 28, 12, 0); // a Monday
it.each([
  ['Lösch den Termin morgen um 10', { action: 'eventdrop', text: '', date: '2026-12-29T10:00' }],
  ['Lösch den Termin Friseur', { action: 'eventdrop', text: 'Friseur' }],
  ['Lösch den Friseurtermin', { action: 'eventdrop', text: 'Friseur' }],
  ['Lösch meinen Termin am Freitag', { action: 'eventdrop', text: '', date: '2027-01-01' }],
  ['Lösch den Zahnarzt aus dem Kalender', { action: 'eventdrop', text: 'Zahnarzt' }],
  ['Sag den Termin beim Zahnarzt ab', { action: 'eventdrop', text: 'Zahnarzt' }],
  ['Verschieb den Friseur auf 11 Uhr', { action: 'eventmove', text: 'Friseur', kind: 'time', date: '2026-12-29T11:00' }],
  ['Verschieb den Termin morgen um 10 auf 12 Uhr', { action: 'eventmove', text: '', from: '2026-12-29T10:00', kind: 'time' }],
  ['Verschieb das Meeting auf Freitag um 15 Uhr', { action: 'eventmove', text: 'Meeting', date: '2027-01-01T15:00', kind: 'both' }],
  ['Verschieb das Meeting auf Freitag', { action: 'eventmove', text: 'Meeting', kind: 'day' }],
])('%s', (said, command) => {
  expect(parseCommand(said, false, NOW)).toMatchObject(command);
  expect(chain(said, NOW)).toEqual([parseCommand(said, false, NOW)]);
});
it.each(['Lösch alle Termine', 'Verschieb den Wecker auf 7 Uhr', 'Verschieb das Bild auf die Festplatte', 'Lösch den Termin'])('leaves "%s" alone', (said) =>
  expect(parseCommand(said, false, NOW)?.action ?? '').not.toMatch(/^event(?:drop|move)/));
