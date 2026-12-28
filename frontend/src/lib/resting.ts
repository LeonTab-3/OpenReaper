/** An AI that just said no is asked last for a while, so the next answer doesn't wait for the same no again. */
import type { Route } from './brain';

const MINUTE = 60_000;
// Limits count by the minute, and a 400 may be about that one question. A model that is gone, or a key that is refused, stays that way for longer.
const RESTS: [RegExp, number][] = [[/^(?:400|429)$/, MINUTE], [/^(?:401|403|404|410)$/, 60 * MINUTE]];
let until: ReadonlyMap<string, number> = new Map();

const idOf = (route: Route): string | null => ('url' in route ? `${route.url} ${String(route.body.model)} ${route.key}` : null);

export function failed(route: Route, error: unknown): void {
  const id = idOf(route);
  const message = String((error as Error)?.message ?? error);
  const rest = RESTS.find(([shape]) => shape.test(message))?.[1];
  if (id && rest) until = new Map([...until, [id, Date.now() + rest]]);
}

export function rested(routes: Route[]): Route[] {
  const isResting = (route: Route): boolean => (until.get(idOf(route) ?? '') ?? 0) > Date.now();
  return [...routes.filter((r) => !isResting(r)), ...routes.filter(isResting)];
}

export const wakeAll = (): void => void (until = new Map());
