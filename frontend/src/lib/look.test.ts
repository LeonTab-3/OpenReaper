import { describe, expect, it } from 'vitest';
import { lookSaid, wantsLook } from './look';

describe('wantsLook', () => {
  it.each([
    ['Totenkopf', 'skull'], ['Mach den Totenkopf an', 'skull'], ['Totenkopf-Modus', 'skull'], ['zeig mir den Schädel', 'skull'],
    ['skull mode', 'skull'], ['Reaper, switch to the skull please', 'skull'], ['zurück zum Totenkopf', 'skull'],
    ['orb mode', 'orb'], ['Orb Modus', 'orb'], ['humanoid mode', 'humanoid'], ['Humanoid Modus', 'humanoid'],
    ['turn off the humanoid', 'default'], ['exit sentinel mode', 'default'],
  ])('%s -> %s', (said, want) => expect(wantsLook(said)).toBe(want));

  it.each(['Was bedeutet ein Totenkopf auf einer Flasche?', 'Suche nach Totenkopf Tattoos', 'why do pirates use a skull', 'draw a skull', 'Wie heißt der Knochen im Schädel?', 'Hallo'])(
    'leaves other requests alone: %s',
    (said) => expect(wantsLook(said)).toBeNull(),
  );
});

it('says it in your language', () => {
  expect(lookSaid('skull', true)).toMatch(/[Tt]otenkopf/);
  expect(lookSaid('skull', false)).toMatch(/skull/i);
  expect(lookSaid('orb', false)).toBe('Back to the orb.');
});
