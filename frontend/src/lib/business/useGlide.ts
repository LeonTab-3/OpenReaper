import { useEffect, useRef, type RefObject } from 'react';

const HOLD_MS = 2000; // the first windows open
const REST_MS = 1200; // time to see the last ones

/** How far down to be, 0 to 1. */
export function glide(at: number, length: number): number {
  const x = Math.min(1, Math.max(0, (at - HOLD_MS) / Math.max(1, length - HOLD_MS - REST_MS)));
  return x * x * (3 - 2 * x);
}

/** Held upright, not every window fits: the picture glides down past them all by itself, until you touch it. */
export function useGlide(seconds: number): RefObject<HTMLDivElement | null> {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el || matchMedia('(prefers-reduced-motion:reduce)').matches) return;
    const start = performance.now();
    let frame = 0;
    const move = (now: number): void => {
      el.scrollTop = glide(now - start, seconds * 1000) * (el.scrollHeight - el.clientHeight);
      if (now - start < seconds * 1000) frame = requestAnimationFrame(move);
    };
    const stop = (): void => cancelAnimationFrame(frame);
    frame = requestAnimationFrame(move);
    el.addEventListener('pointerdown', stop, { once: true, passive: true });
    return () => (stop(), el.removeEventListener('pointerdown', stop));
  }, [seconds]);
  return ref;
}
