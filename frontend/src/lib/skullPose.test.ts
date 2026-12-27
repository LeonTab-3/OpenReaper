import { expect, test } from 'vitest';
import { ORB_PARAMS, type OrbState } from './orbStates';
import { skullPose } from './skullPose';

const frame = (state: OrbState, over: object = {}) => ({
  t: 3, params: Float32Array.from(ORB_PARAMS[state]), amp: 0, listen: 0, sinceWake: Infinity, sinceDone: Infinity, ...over,
});

test('the mouth is shut until Reaper speaks, and opens with its voice', () => {
  expect(skullPose(frame('idle')).jaw).toBe(0);
  expect(skullPose(frame('listen', { listen: 1 })).jaw).toBe(0);
  const quiet = skullPose(frame('speak', { amp: 0.2 })).jaw;
  expect(quiet).toBeGreaterThan(0);
  expect(skullPose(frame('speak', { amp: 0.7 })).jaw).toBeGreaterThan(quiet);
  expect(skullPose(frame('speak', { amp: 9 })).jaw).toBe(1);
});

test('the eyes get brighter when it hears you', () => {
  expect(skullPose(frame('listen', { listen: 0.5 })).eyes).toBeGreaterThan(skullPose(frame('idle')).eyes);
});

test('it blinks', () => {
  expect(skullPose(frame('idle', { t: 1.05 })).eyes).toBeLessThan(0.3);
});

test('only an error breaks the picture up', () => {
  expect(skullPose(frame('error')).glitch).toBe(1);
  expect(skullPose(frame('hard')).glitch).toBe(0);
});

test('with reduced motion the head keeps still, but still talks', () => {
  const pose = skullPose(frame('speak', { t: 1.05, amp: 0.5 }), true);
  expect(pose.yaw).toBe(0);
  expect(pose.glitch).toBe(0);
  expect(pose.jaw).toBeGreaterThan(0);
  expect(pose.eyes).toBeGreaterThan(0.5);
});
