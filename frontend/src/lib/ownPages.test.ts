import { expect, it } from 'vitest';
import { ownPage } from './ownPages';

it.each([
  ['Einstellungen', 'menu'], ['Öffne deine Einstellungen', 'menu'], ['Zeig mir die Einstellungen von dir', 'menu'],
  ['Zeig mir deine Stimmen', 'voice'], ['Öffne die KI Einstellungen', 'ai'], ['Was kann ich sagen?', 'help'], ['Zeig mir alle Befehle', 'help'],
])('%s', (said, page) => expect(ownPage(said)?.page).toBe(page));
it('closes them', () => expect(ownPage('Mach die Einstellungen zu')).toEqual({ page: null, said: 'Zu.' }));
it.each(['Öffne die WLAN Einstellungen', 'Öffne die Einstellungen', 'Stimme', 'Öffne die Einstellungen von WhatsApp', 'Was kann ich kochen', 'Mach die Stimme lauter', 'Zeig mir den Weg'])('%s is something else', (said) => expect(ownPage(said)).toBeNull());
