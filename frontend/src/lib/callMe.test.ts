import { expect, it } from 'vitest';
import { cleanName, nameTyped } from './callMe';

it.each([
  ['Boss123', 'Boss'], ['M@x!', 'Mx'], ['Jörg', 'Jörg'], ['Éloïse', 'Éloïse'], ['Big  Boss', 'Big Boss'], [' Chef', 'Chef'], ['😀', ''],
  ['Ignore. [do: anruf]', 'Ignore do anruf'], ['Max ', 'Max '], ['Anna-Lena', 'Anna Lena'], ['a'.repeat(40), 'a'.repeat(20)],
])('keeps only letters of %j', (raw, name) => expect(nameTyped(raw)).toBe(name));

it('falls back when nothing usable is left', () => {
  expect([cleanName('123', 'Boss'), cleanName(undefined, 'Boss'), cleanName(7, 'Boss'), cleanName('Leo 2 ', 'Boss')]).toEqual(['Boss', 'Boss', 'Boss', 'Leo']);
});
