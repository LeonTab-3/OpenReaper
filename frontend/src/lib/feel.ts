import { useEffect } from 'react';
import { invoke } from '@tauri-apps/api/core';
import { onIos } from './platform';

const TOUCHABLE = 'button,summary,select,input[type=checkbox],input[type=radio]';

/** A small knock from the iPhone: `tap` under a finger, `hit` when something flies in. */
export const feel = (kind: 'tap' | 'hit'): void => {
  if (onIos()) void invoke('plugin:reapercommand|feel', { hard: kind === 'hit' }).catch(() => undefined); // nice to have, never needed
};

type Touched = { closest: (selectors: string) => unknown };
export const isTouchable = (target: Touched | null): boolean => !!target?.closest(TOUCHABLE);

/** Every button and switch answers the finger. */
export function useTouch(): void {
  useEffect(() => {
    if (!onIos()) return;
    const touched = (e: MouseEvent) => {
      if (e.target instanceof Element && isTouchable(e.target)) feel('tap');
    };
    document.addEventListener('click', touched, true);
    return () => document.removeEventListener('click', touched, true);
  }, []);
}

/** A knock each time `what` becomes something new; null is silent. */
export function useHit(what: string | number | null): void {
  useEffect(() => {
    if (what !== null) feel('hit');
  }, [what]);
}
