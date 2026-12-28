/** How finely the skull is computed: as fine as this phone manages without stuttering. */
export const [COARSEST, START, SHARPEST] = [300, 720, 1080]; // pixels a side
const SLOW_FRAME = 0.048; // seconds: under about 21 pictures a second
const SMOOTH_FRAME = 0.038; // the page asks for 30 a second
const PAUSE = 0.5; // longer than this it wasn't drawing at all
const [SLOW_ONES, SMOOTH_ONES] = [20, 90];
const STEP = 1.2;

export type Sharpness = { size: number; /** Too fine for this phone, found out by trying. */ tooFine: number; slow: number; smooth: number };
export const FIRST: Sharpness = { size: START, tooFine: Infinity, slow: 0, smooth: 0 };

/** After one more picture that took `dt` seconds. */
export function sharper(s: Sharpness, dt: number): Sharpness {
  if (dt <= 0 || dt >= PAUSE) return s;
  const slow = dt > SLOW_FRAME ? s.slow + 1 : Math.max(0, s.slow - 1);
  const smooth = dt < SMOOTH_FRAME ? s.smooth + 1 : 0;
  if (slow >= SLOW_ONES) {
    const size = Math.max(COARSEST, Math.round(s.size / STEP));
    return { size, tooFine: Math.min(s.tooFine, s.size), slow: 0, smooth: 0 };
  }
  const next = Math.min(SHARPEST, Math.round(s.size * STEP));
  const mayGrow = smooth >= SMOOTH_ONES && next > s.size && next < s.tooFine;
  return mayGrow ? { ...s, size: next, slow: 0, smooth: 0 } : { ...s, slow, smooth };
}
