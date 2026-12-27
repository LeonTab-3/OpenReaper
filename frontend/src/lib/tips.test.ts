import { describe, expect, it } from 'vitest';
import { tip } from './tips';

describe('an order it did not get', () => {
  it.each([['Kannst du irgendwie meinen Standort an die Leute da schicken?', 'meinen Standort'], ['Stell mir mal so einen Wecker halt', 'Weck mich'], ['Mach irgendwas mit WhatsApp', 'Schreib Max'], ['Kannst du anrufen?', 'Ruf Max an']])(
    '%s', (text, words) => expect(tip(text)).toContain(words));
  it.each(['Was ist ein Standort?', 'Schreib mir ein Gedicht über WhatsApp', 'Kannst du mir erklären, wie ein Timer funktioniert?', 'Warum geht mein Wecker nicht?', 'Kannst du kochen?', 'Mach mir einen Witz über Anrufe'])(
    '%s is for the AI', (text) => expect(tip(text)).toBeNull());
});
