/** What the page gives the page-less copy of Reaper's mind before it may fall asleep, and what it takes back. */
import type { Patch } from './respond';

const SHARED = /^(?:reaper\.|ultron\.phone(?:$|\.(?:memory|city|routines)$)|ultron\.settings$)/;
type Line = { role: string; content: string };

/** Keys and passwords are not in here: they lie in the vault. */
export function packed(talk: Line[]): string {
  const items: Record<string, string> = {};
  for (let i = 0; i < localStorage.length; i++) {
    const key = localStorage.key(i);
    if (key && SHARED.test(key)) items[key] = localStorage.getItem(key) ?? '';
  }
  return JSON.stringify({ items, talk });
}

/** Writes down what was learnt meanwhile. Gives the settings that changed. */
export function unpacked(json: string): Patch {
  try {
    const { items = {}, patch = {} } = JSON.parse(json) as { items?: Record<string, string | null>; patch?: Patch };
    for (const [key, value] of Object.entries(items)) {
      if (!SHARED.test(key) || key === 'ultron.phone' || key === 'ultron.settings') continue;
      if (value === null) localStorage.removeItem(key);
      else localStorage.setItem(key, value);
    }
    return patch;
  } catch {
    return {}; // nothing learnt
  }
}
