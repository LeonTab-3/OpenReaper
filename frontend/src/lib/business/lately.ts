/** The ideas he built last, so that "Bau mir ein Business" brings a new one each time. */
const KEY = 'reaper.business.lately';
const MOST = 8;

export function builtLately(): string[] {
  try {
    const kept: unknown = JSON.parse(localStorage.getItem(KEY) || '[]');
    return Array.isArray(kept) ? kept.filter((x): x is string => typeof x === 'string') : [];
  } catch {
    return [];
  }
}
export const built = (idea: string): void => localStorage.setItem(KEY, JSON.stringify([...builtLately().filter((x) => x !== idea), idea].slice(-MOST)));
