import { describe, expect, it, test } from 'vitest';
import { templateFor } from './templates';
import { glide } from './useGlide';
import { allocated, assigned, clock, doneLine, introLine, MISSION_SECONDS, sceneAt, SCENES, seconds, stages } from './timeline';

describe('sceneAt', () => {
  it.each([[60, 'market'], [52.1, 'market'], [52, 'brand'], [39, 'suppliers'], [30, 'marketing'], [19, 'automation'], [11, 'finale'], [0, 'finale'], [-3, 'finale'], [99, 'market']] as const)(
    '%d seconds left', (left, id) => expect(sceneAt(left).id).toBe(id));
  it('tells how far the scene is', () => {
    expect(sceneAt(60).progress).toBe(0);
    expect(sceneAt(56).progress).toBeCloseTo(0.5);
    expect(sceneAt(0).progress).toBe(1);
  });
});

test('the scenes fill the mission without a gap', () => {
  expect(SCENES[0].from).toBe(MISSION_SECONDS);
  expect(SCENES.map((s) => s.from)).toEqual([...SCENES.map((s) => s.from)].sort((a, b) => b - a));
});

test('the budget is assigned step by step and ends up whole', () => {
  const steps = SCENES.map((s) => allocated(500, s.id));
  expect(steps[0]).toBe(0);
  expect(steps).toEqual([...steps].sort((a, b) => a - b));
  expect(steps[steps.length - 1]).toBe(500);
});

test('the last scene flies back into the skull while the next one opens', () => {
  expect(stages(60).map((s) => [s.id, s.role])).toEqual([['market', 'now']]);
  expect(stages(51.9).map((s) => [s.id, s.role])).toEqual([['market', 'away'], ['brand', 'now']]);
  expect(stages(51).map((s) => [s.id, s.role])).toEqual([['brand', 'now']]);
  expect(stages(51.9)[0].progress).toBe(1);
});

test('the automations stay behind the last check', () => {
  expect(stages(5).map((s) => [s.id, s.role])).toEqual([['automation', 'behind'], ['finale', 'now']]);
});

test('says what the budget was just given to', () => {
  expect(assigned(500, 'market')).toBeNull();
  expect(assigned(500, 'brand')).toEqual({ sum: 120, names: 'Gewerbe, Domain, Shop · Branding und Content' });
  expect(assigned(500, 'suppliers')).toEqual({ sum: 75, names: 'Muster und Versand' });
  expect(assigned(500, 'automation')).toBeNull();
});

test('glides past all windows: first still, then down, still again at the end', () => {
  expect([0, 2000, 6800, 8000].map((at) => glide(at, 8000))).toEqual([0, 0, 1, 1]);
  expect(glide(4400, 8000)).toBeCloseTo(0.5);
});

test('every scene knows how long it lasts', () => {
  expect(SCENES.map((s) => seconds(s.id))).toEqual([8, 13, 9, 11, 8, 11]);
});

test('the clock', () => {
  expect([60, 59.2, 9.01, 0, -1].map(clock)).toEqual(['00:60', '00:60', '00:10', '00:00', '00:00']);
});

test('every scene names what the plan holds', () => {
  const plan = templateFor('Kerzen');
  const said = [...SCENES.map((s) => s.line(plan, 500)), doneLine(plan, 500)].join(' ');
  expect(said).toContain('Kerzen');
  expect(said).toContain(plan.brand.toLowerCase());
  expect(said).toContain('500 Euro');
  expect(said).not.toContain('undefined');
});

it('is shocked by the deadline you named', () => {
  expect(introLine({ days: 'drei Tage' })).toMatch(/^Was\? Drei Tage\? Boss, bist du komplett verrückt geworden\?/);
  expect(introLine({ days: '' })).toMatch(/^Boss, bist du/);
});
