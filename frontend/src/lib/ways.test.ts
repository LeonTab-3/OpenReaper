import { expect, it, vi } from 'vitest';
vi.mock('./platform', async (get) => ({ ...(await get<object>()), onIos: () => true, onPhone: () => true }));
import { parseCommand } from './commands';

it.each([
  ['Bring mich zu Fuß zum Bahnhof', { action: 'route', kind: 'walk', text: 'Bahnhof' }],
  ['Mit dem Fahrrad nach Köln', { action: 'route', kind: 'bike', text: 'Köln' }],
  ['Wie komme ich mit dem Bus nach Hause', { action: 'route', kind: 'transit', text: 'Hause' }],
  ['Wie komme ich zum Dom mit der Bahn', { action: 'route', kind: 'transit', text: 'Dom' }],
  ['Bring mich zu Max', { action: 'route', who: 'Max' }],
  ['Bring mich nach Hause', { action: 'route', text: 'Hause' }],
  ['Navigiere nach Berlin', { action: 'route', text: 'Berlin' }],
  ['Wie weit ist es bis Berlin', { action: 'route', text: 'Berlin' }],
  ['Wie viele Schritte bin ich heute gelaufen', { action: 'steps', kind: 'today' }],
  ['Wie viele Schritte habe ich heute', { action: 'steps', kind: 'today' }],
  ['Wie weit bin ich gestern gelaufen', { action: 'steps', kind: 'yesterday' }],
  ['Wie hoch bin ich hier', { action: 'whereami', kind: 'height' }],
  ['Wie schnell fahre ich gerade', { action: 'whereami', kind: 'speed' }],
  ['Wo ist Norden', { action: 'compass' }],
  ['Sprich leiser', { action: 'quieter' }],
  ['Wer hat bald Geburtstag', { action: 'birthdays', kind: 'soon' }],
  ['Wer hat heute Geburtstag', { action: 'birthdays', kind: 'today' }],
])('%s', (said, command) => expect(parseCommand(said)).toMatchObject(command));

it('lets the last answer or a time never come from an AI’s order', () => expect(parseCommand('Öffne um 20 Uhr Netflix')?.action).not.toBe('later'));
