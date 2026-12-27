import { PARAM_INDEX } from './orbStates';
import type { OrbFrame } from './neuralOrb';

/** How the hooded skull holds itself in one frame. */
export type SkullPose = { yaw: number; pitch: number; jaw: number; eyes: number; glitch: number; flash: number };

const BLINK_EVERY = 5.3;
const BLINK_FOR = 0.16;
const clamp01 = (x: number): number => Math.min(1, Math.max(0, x));

/** Dark for a moment every few seconds, sometimes twice. */
function blink(t: number): number {
  const at = t % BLINK_EVERY;
  const twice = Math.floor(t / BLINK_EVERY) % 3 === 1;
  const shut = (from: number): boolean => at >= from && at < from + BLINK_FOR;
  return shut(1) || (twice && shut(1.3)) ? 0.12 : 1;
}

/** The same state row that drives the orb, read as a face: it talks, listens, thinks, and shows an error. */
export function skullPose(f: Pick<OrbFrame, 't' | 'params' | 'amp' | 'listen' | 'sinceWake' | 'sinceDone'>, still = false): SkullPose {
  const get = (name: keyof typeof PARAM_INDEX): number => f.params[PARAM_INDEX[name]];
  const t = still ? 0 : f.t;
  const work = clamp01(get('morph')); // 0 resting, 1 thinking hard
  const pulse = 0.5 + 0.5 * Math.sin(t * (2 + get('pulse') * 2.2));
  const wake = Math.exp(-Math.max(0, f.sinceWake) * 3);
  const done = Math.exp(-Math.max(0, f.sinceDone) * 2.5);
  const glitch = clamp01(get('glitch'));
  return {
    yaw: still ? 0 : 0.2 * Math.sin(t * 0.42) + 0.07 * Math.sin(t * 1.13 + 1) + 0.05 * f.amp * Math.sin(t * 3.1),
    pitch: 0.02 * Math.sin(t * 0.61) + 0.06 * clamp01(f.amp) * Math.sin(t * 2.3) + 0.09 * work * (1 - clamp01(f.amp * 3)) - 0.03 * clamp01(f.listen),
    jaw: clamp01(f.amp * 1.25 + wake * 0.25),
    eyes: clamp01(0.62 + 0.3 * get('bright') * 0.6 + work * 0.25 * pulse + f.listen * 0.5 + f.amp * 0.35 + wake * 0.6) * (still ? 1 : blink(t)) * (1 - glitch * 0.45 * pulse) * 1.15,
    glitch: still ? 0 : glitch,
    flash: Math.max(wake, done),
  };
}
