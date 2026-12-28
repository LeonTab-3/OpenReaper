import { describe, expect, it } from 'vitest';
import { moved, moveFor, moveNow, startMove, wantsFace, type Move } from './skullMoves';

const MOVES: Move[] = ['nod', 'shake', 'laugh', 'dance', 'lookaway', 'growl'];
describe('the skull moves', () => {
  it.each(MOVES)('%s starts and ends at rest and never jumps', (move) => {
    let before = moved(move, 0);
    expect(Object.values(before).every((v) => Math.abs(v) < 1e-9)).toBe(true);
    let most = 0;
    for (let age = 1 / 60; age < 8; age += 1 / 60) {
      const now = moved(move, age);
      expect(Math.abs(now.yaw - before.yaw), `${move} ${age}`).toBeLessThan(0.12);
      expect(Math.abs(now.yaw)).toBeLessThan(0.8);
      most = Math.max(most, ...Object.values(now).map(Math.abs));
      before = now;
    }
    expect(most).toBeGreaterThan(0.1);
    expect(moved(move, 7)).toEqual({ yaw: 0, pitch: 0, jaw: 0, eyes: 0 });
  });
  it('runs from when it was started', () => {
    startMove('shake', 1000);
    expect(moveNow(1150).yaw).toBeGreaterThan(0.1);
    expect(moveNow(9000).yaw).toBe(0);
  });
});
it.each([['Nicke mal', 'nod'], ['Reaper, schüttel mal den Kopf!', 'shake'], ['Lach mal', 'laugh'], ['Tanz', 'dance'], ['Dreh dich um', 'lookaway'], ['Erschreck mich', 'growl']])('%s', (said, move) => expect(wantsFace(said)?.move).toBe(move));
it.each([['Mach die Augen blau', 'neon'], ['Mach deine Augen wieder rot', 'ultron'], ['Mach dich grün', 'emerald'], ['Stell die Augenfarbe auf lila', 'violet']])('%s', (said, tint) => expect(wantsFace(said)?.tint).toBe(tint));
it.each(['Mach die Webseite blau', 'Mach die Musik an', 'Mach die Augen zu', 'Lach nicht', 'Mach das Licht an'])('%s is no face', (said) => expect(wantsFace(said)).toBeNull());
it('nods to yes and shakes to no', () => expect([moveFor('Okay, Leon.'), moveFor('Nein, kein Feiertag.'), moveFor('Es sind 5 Grad.'), moveFor('Jahr 2026')]).toEqual(['nod', 'shake', null, null]));
