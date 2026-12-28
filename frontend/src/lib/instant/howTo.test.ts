import { expect, it } from 'vitest';
import { howTo } from './howTo';

it.each([
  ['Wie mache ich einen Screenshot?', 'Seitentaste'], ['Mach einen Screenshot', 'Seitentaste'], ['Wie lösche ich eine App', 'App entfernen'], ['Lösch TikTok', 'App entfernen'],
  ['Wie ändere ich mein Hintergrundbild', 'Sperrbildschirm'], ['Stell das Hintergrundbild ein', 'Sperrbildschirm'], ['Mein Handy ist nass geworden', 'Nicht laden'], ['Mach mein Handy schneller', 'neu'], ['Mein Akku ist fast leer', 'Stromsparmodus'],
  ['Mein Handy reagiert nicht mehr', 'Apfel'], ['Wie blockiere ich eine Nummer', 'blockieren'], ['Gibt es ein Update', 'Datei'],
])('%s', (said, part) => expect(howTo(said) ?? '').toContain(part));
it.each(['Lösch den Wecker', 'Wie mache ich Pfannkuchen', 'Mein Handy ist neu', 'Lösch die Einkaufsliste'])('leaves "%s" alone', (said) => expect(howTo(said)).toBeNull());
it.each([['Mein Internet geht nicht', 'Flugmodus'], ['Mein Handy ist voll', 'iPhone-Speicher'], ['Mein Handy ist so heiß', 'Schatten'], ['Ich hab mein Handy verloren', 'icloud.com/find']])('helps with "%s"', (said, part) => expect(howTo(said) ?? '').toContain(part));
