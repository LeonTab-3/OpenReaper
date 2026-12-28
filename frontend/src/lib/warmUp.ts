/** The first sentence after opening the app had to load every rule and came late: load them before you speak. */
import { chain } from './chain';
import { handover } from './handover';
import { instant } from './instant';
import { intent } from './intent';
import { quick } from './quick';
import { wants } from './skills';
import { tip } from './tips';
import { wantsShow } from './windows/show';

const NOTHING = 'Warum ist der Himmel eigentlich blau'; // no rule means this, so nothing happens
export const STEPS: (() => unknown)[] = [
  () => chain(NOTHING),
  () => intent(NOTHING),
  () => instant(NOTHING, ''),
  () => quick(NOTHING, true),
  () => wants(NOTHING),
  () => tip(NOTHING),
  () => wantsShow(NOTHING),
  () => handover(NOTHING, ''),
];
const BETWEEN_MS = 60;

/** One step after the other, so the skull keeps moving. Returns how to stop. */
export function warmUp(later: (step: () => void) => void = (step) => void setTimeout(step, BETWEEN_MS)): () => void {
  let stopped = false;
  const from = (i: number): void => {
    if (i >= STEPS.length) return;
    later(() => {
      if (stopped) return;
      STEPS[i]();
      from(i + 1);
    });
  };
  from(0);
  return () => { stopped = true; };
}
