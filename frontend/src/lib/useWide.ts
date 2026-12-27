import { useSyncExternalStore } from 'react';

const query = (): MediaQueryList | null => (typeof matchMedia === 'function' ? matchMedia('(min-width:700px)') : null);
const watch = (changed: () => void): (() => void) => {
  const wide = query();
  wide?.addEventListener('change', changed);
  return () => wide?.removeEventListener('change', changed);
};
/** Room for two columns: an iPad, or an iPhone on its side. */
export const useWide = (): boolean => useSyncExternalStore(watch, () => query()?.matches ?? false, () => false);
