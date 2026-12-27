import { expect, it, vi } from 'vitest';

vi.mock('@tauri-apps/api/core', () => ({ invoke: async () => ({}) }));

import { parseCommand, runCommand } from './commands';
import { wants } from './skills';

const NOW = new Date(2026, 2, 1, 15, 0); // 1 March 2026, 15:00
const said = (s: string, linked = false) => parseCommand(s, linked, NOW);
const de = (c: object) => ({ ...c, lang: 'de' });

it.each([
  ['Stell einen Timer auf 10 Minuten', { action: 'timer', number: 600 }],
  ['Reaper, starte bitte einen Timer für eine halbe Stunde', { action: 'timer', number: 1800 }],
  ['Timer fünf Minuten', { action: 'timer', number: 300 }],
  ['Stelle einen Wecker auf 7 Uhr', { action: 'alarm', hour: 7, minute: 0, text: '' }],
  ['Stell mir den Wecker für 6 Uhr 30', { action: 'alarm', hour: 6, minute: 30, text: '' }],
  ['Weck mich um 7:15 Uhr', { action: 'alarm', hour: 7, minute: 15, text: '' }],
  ['Erinnere mich in 20 Minuten an den Ofen', { action: 'remindin', number: 1200, text: 'den Ofen' }],
  ['Erinner mich um 18 Uhr daran, Mama anzurufen', { action: 'remindat', hour: 18, minute: 0, text: 'Mama anzurufen' }],
  ['Erinnere mich morgen um 9 Uhr an die Miete', { action: 'remindat', hour: 9, minute: 0, text: 'die Miete' }],
  ['Erinnere mich morgen um 18 Uhr an die Miete', { action: 'toofar' }],
  ['Mach die Taschenlampe an', { action: 'torch', number: 1 }],
  ['Taschenlampe aus', { action: 'torch', number: 0 }],
  ['Schalte die Taschenlampe ein', { action: 'torch', number: 1 }],
  ['Lautstärke auf 40 Prozent', { action: 'volume', number: 40 }],
  ['Mach die Musik lauter', { action: 'louder' }],
  ['Leiser bitte', { action: 'quieter' }],
  ['Musik aus', { action: 'pause' }],
  ['Spiel Musik', { action: 'play' }],
  ['Nächstes Lied', { action: 'next' }],
  ['Spiele Bohemian Rhapsody ab', { action: 'playthis', text: 'Bohemian Rhapsody' }],
  ['Wie voll ist mein Akku?', { action: 'battery' }],
  ['Ruf 030 123456 an', { action: 'call', text: '030123456' }],
  ['Öffne WhatsApp', { action: 'open', text: 'WhatsApp' }],
  ['Öffne die Einstellungen', { action: 'settings', text: 'main' }],
])('German: %s', (text, command) => expect(said(text)).toEqual(de(command)));

it.each(['Spiel eine Runde Schach mit mir', 'Was ist ein Timer?', 'Stell einen Wecker auf 25 Uhr', 'Erzähl mir von Weckern', 'Lautstärke 400'])('for the AI: %s', (text) =>
  expect(said(text)).toBeNull(),
);

it('leaves German to a linked PC unless you say "auf dem iPhone"', () => {
  expect(said('Taschenlampe an', true)).toBeNull();
  expect(said('Taschenlampe an auf dem iPhone', true)).toEqual(de({ action: 'torch', number: 1 }));
  expect(said('Turn on the flashlight on my iPhone', true)).toEqual({ action: 'torch', number: 1 });
});

it('answers in German when a reminder is too far away', async () => {
  expect(await runCommand({ action: 'toofar', lang: 'de' })).toMatch(/24 Stunden/);
});

it.each([
  ['Wie wird das Wetter morgen in Berlin?', { kind: 'weather', query: 'Berlin' }],
  ['Wie ist das Wetter in Frankfurt am Main', { kind: 'weather', query: 'Frankfurt am Main' }],
  ['Regnet es heute?', { kind: 'weather', query: '' }],
  ['Was gibt es Neues in den Nachrichten?', { kind: 'news', query: '' }],
  ['Nachrichten über Tesla', { kind: 'news', query: 'Tesla' }],
  ['Such nach günstigen Flügen', { kind: 'web', query: 'günstigen Flügen' }],
])('looks up: %s', (text, want) => expect(wants(text)).toEqual(want));
