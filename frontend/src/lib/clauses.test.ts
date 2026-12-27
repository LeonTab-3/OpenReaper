import { expect, it } from 'vitest';
import { nextClause } from './clauses';

it('waits until a piece is complete', () => {
  expect(nextClause('Das Wetter ist', true)).toBeNull();
  expect(nextClause('Das Wetter ist gut.', true)).toBeNull(); // more may follow without a space: "3.5"
  expect(nextClause('Das Wetter ist gut. Nimm', false)).toEqual({ say: 'Das Wetter ist gut.', rest: 'Nimm' });
});

it('starts with half a sentence, but only once', () => {
  const text = 'Morgen wird es in Berlin sonnig, am Nachmittag';
  expect(nextClause(text, true)).toEqual({ say: 'Morgen wird es in Berlin sonnig,', rest: 'am Nachmittag' });
  expect(nextClause(text, false)).toBeNull();
  expect(nextClause('Klar, Boss, mach ich', true)).toBeNull(); // too short to sound right
  expect(nextClause('Morgen wird es in Berlin sonnig, am Abend kühl. Und', true)?.say).toBe('Morgen wird es in Berlin sonnig,');
});

it('does not stop at a date or a short form', () => {
  expect(nextClause('Am 3. Mai ist frei. Und', false)?.say).toBe('Am 3. Mai ist frei.');
  expect(nextClause('Nimm z. B. Holz. Oder', false)?.say).toBe('Nimm z. B. Holz.');
  expect(nextClause('Am 3. ', false)).toBeNull();
});
