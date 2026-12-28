import { beforeEach, expect, it, vi } from 'vitest';
import { instant } from './index';
import { standard } from '../slang';

beforeEach(() => vi.stubGlobal('localStorage', { getItem: () => null, setItem: () => undefined }));
it.each([
  ['Wie viele Einwohner hat Deutschland', '84 Millionen'], ['Wie viele Menschen leben in der Türkei', '85 Millionen'], ['Einwohnerzahl von Indien', '1,45 Milliarden'],
  ['Welche Farben hat die Flagge von Italien', 'Grün, Weiß und Rot'], ['Wie sieht die Flagge von Japan aus', 'ein roter Kreis'], ['Welche Farben hat die deutsche Flagge', 'Schwarz, Rot und Gold'],
  ['Wie viele Kalorien hat ein Apfel', '95'], ['Kalorien Banane', '105'], ['Wie viele Kalorien haben zwei Eier', '150'], ['Wie viele Kalorien hat eine Pizza', '800'],
])('%s', (said, part) => expect(instant(standard(said), 'Boss')?.text ?? 'NICHTS').toContain(part));
it.each(['Wie viele Einwohner hat Hintertupfingen', 'Wie viele Kalorien hat ein Stuhl'])('leaves "%s" to the AI', (said) => expect(instant(said, 'Boss')).toBeNull());
