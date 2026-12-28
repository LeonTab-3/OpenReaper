import { beforeEach, expect, it, vi } from 'vitest';
import { chain } from './chain';
import { instant } from './instant';
import { intent } from './intent';
import { wikiAsked } from './live/wiki';
import { quick } from './quick';
import { wants } from './skills';
import { standard } from './slang';
import { tip } from './tips';
import { wantsShow } from './windows/show';

const NOW = new Date(2026, 11, 28, 14, 0);
beforeEach(() => {
  const kept = new Map<string, string>();
  vi.stubGlobal('localStorage', { getItem: (k: string) => kept.get(k) ?? null, setItem: (k: string, v: string) => void kept.set(k, v) });
  vi.stubGlobal('navigator', { userAgent: 'ReaperIOS/2.10.0', language: 'de-DE' });
});

/** Things you tell or ask a friend: no order, no weather report, no search. */
it.each([
  'Ich hab gestern Mama angerufen', 'Ich hab heute ein neues Handy gekauft', 'Max hat mir geschrieben dass er kommt', 'Mein Wecker hat heute nicht geklingelt', 'Der Timer ist abgelaufen',
  'Die Musik war zu laut', 'Warum ist das Licht rot', 'Wie stellt man einen Wecker auf einem iPhone', 'Was passiert wenn ich 112 anrufe', 'Soll ich Max anrufen', 'Was soll ich Max antworten',
  'Wie lange hält ein Akku', 'Wer hat den Wecker erfunden', 'Warum schneit es im Winter', 'Was ist der Unterschied zwischen Wetter und Klima', 'Such dir was aus', 'Zeig mir wie das geht',
  'Ruf mich nicht mehr so', 'Öffne dein Herz', 'Mach dir keine Sorgen', 'Mach das nicht nochmal', 'Spiel nicht mit mir', 'Stell mir eine Frage', 'Stell dir vor du bist ein Pirat', 'Gib mir einen Rat', 'Wo ist der Unterschied',
  'Wie alt wird ein Elefant', 'Wie weit ist der Mond entfernt', 'Wie lange dauert ein Flug nach New York', 'Ich habe eine Frage zu meinem Auto', 'Mein Bruder nervt mich', 'Ich muss morgen eine Prüfung schreiben',
  'In zwei Wochen habe ich Urlaub', 'In 5 Minuten kann man viel schaffen', 'Heute war ein guter Tag', 'Ich will mit meiner Freundin Schluss machen', 'Kann ich das Handy im Regen benutzen', 'Schreib was über Hunde',
])('%s is for the AI', (raw) => {
  const said = standard(raw);
  expect({ chain: chain(said, NOW, false), intent: intent(said, NOW), instant: instant(said, 'Boss'), quick: quick(said, true), wants: wants(said), show: wantsShow(said) || null, tip: tip(said) }).toEqual({ chain: null, intent: null, instant: null, quick: null, wants: null, show: null, tip: null });
});
it('looks up the word itself', () => expect(wikiAsked('Was bedeutet das Wort Termin')).toBe('Termin'));
