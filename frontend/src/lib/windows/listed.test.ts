import { expect, it } from 'vitest';
import { asList, windowsFromList } from './listed';

it('turns every point into a window', () => {
  const got = windowsFromList('Hier, Boss:\n1. **Handyreparatur**: Displays tauschen, kleines Startgeld.\n2) Autopflege – Du kommst zum Kunden.\n3. Nachhilfe geben');
  expect(got.map((w) => [w.title, w.text])).toEqual([['Handyreparatur', 'Displays tauschen, kleines Startgeld.'], ['Autopflege', 'Du kommst zum Kunden.'], ['3', 'Nachhilfe geben']]);
});
it('shows nothing for plain talk or a point that only begins', () => {
  expect(windowsFromList('Das sind 5 Ideen. Viel Spaß.')).toEqual([]);
  expect(windowsFromList('1. A')).toEqual([]);
});
it('opens six at most', () => expect(windowsFromList(Array.from({ length: 9 }, (_, i) => `${i + 1}. Idee ${i}: Text`).join('\n'))).toHaveLength(6));
it('keeps the question in front', () => expect(asList('Zeig mir 5 Ideen', true)).toMatch(/^Zeig mir 5 Ideen\n/));
