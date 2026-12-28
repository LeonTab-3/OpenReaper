import { describe, expect, it } from 'vitest';
import { quick } from './quick';

const NOW = new Date(2026, 11, 27, 9, 5);
describe('answers that need no AI', () => {
  it.each([
    ['Wie spät ist es?', 'Es ist 9:05 Uhr.'],
    ['Wie viel Uhr haben wir?', 'Es ist 9:05 Uhr.'],
    ['Welcher Tag ist heute?', 'Heute ist Sonntag, der 27. Dezember 2026.'],
    ['Wie viel ist 17 mal 23?', 'Das ist 391.'],
    ['was ist 10 geteilt durch 4', 'Das ist 2,5.'],
    ['Rechne 2 + 3 * 4', 'Das ist 14.'],
    ['Was sind 20 Prozent von 350?', 'Das ist 70.'],
    ['Wurzel aus 144', 'Das ist 12.'],
    ['Was ist (2 + 3) hoch 2', 'Das ist 25.'],
    ['wie viel ist 1.250,50 plus 10', 'Das ist 1.260,5.'],
    ['Wie viel ist 0,1 plus 0,2', 'Das ist 0,3.'],
    ['Was ist 5 durch 0?', 'Durch null teilen? Das schaffe nicht mal ich.'],
  ])('%s', (said, answer) => expect(quick(said, true, NOW)).toBe(answer));

  it('speaks English too', () => {
    expect(quick('What time is it?', false, NOW)).toBe('It is 9:05 AM.');
    expect(quick('what is 12 times 12', false, NOW)).toBe('That is 144.');
  });

  it('leaves everything else to the AI', () => {
    for (const said of ['Was ist Inflation?', 'Was ist 5G?', 'Wie spät ist es in Kleinkleckersdorf?', 'Was ist 24', 'Rechne damit, dass es regnet', 'Was ist 3 plus', 'was ist der 24.12.'])
      expect(quick(said, true, NOW), said).toBeNull();
  });

  it('throws a coin and dice', () => {
    expect(quick('Wirf eine Münze', true)).toMatch(/^(Kopf|Zahl)\.$/);
    expect(quick('Würfel mal', true)).toMatch(/^Eine [1-6]\.$/);
  });
});

it('knows a clock for every place it lists', () => {
  for (const place of ['Rom', 'der Schweiz', 'den Philippinen', 'Rio de Janeiro', 'Kiew', 'Teneriffa', 'Hawaii', 'Marokko']) expect(quick(`Wie spät ist es in ${place}`, true)).toMatch(new RegExp(`^In ${place.replace(' de ', ' De ')} ist es \\d{1,2}:\\d\\d Uhr`));
});
