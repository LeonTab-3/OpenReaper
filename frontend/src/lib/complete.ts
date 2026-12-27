import { answer, gemmaState, pcKeys, routes, type Route } from './brain';
import { loadLink } from './phone';

type Messages = { role: string; content: string }[];
const LONGEST_ANSWER = 12_000;
/** `cloudOnly`: too much for the small AI on the phone. */
type Limits = { longest?: number; cloudOnly?: boolean };

/** Asks each AI you set up until `read` can use an answer. `watch` sees it grow. Null when none could, or when time ran out. */
export async function complete<T>(messages: Messages, signal: AbortSignal, settings: { temperature: number; max_tokens: number }, read: (answer: string) => T | null, watch?: (soFar: string) => void, limits: Limits = {}): Promise<T | null> {
  try {
    const ready = !limits.cloudOnly && (await gemmaState()).state === 'ready';
    for (const route of routes(loadLink(), pcKeys(), messages, null, ready, settings)) {
      if (signal.aborted) return null;
      const got = read(await whole(route, messages, signal, watch, limits.longest));
      if (got !== null) return got;
    }
  } catch {
    // No AI on this phone: the caller has its own way out.
  }
  return null;
}

async function whole(route: Route, messages: Messages, signal: AbortSignal, watch?: (soFar: string) => void, longest = LONGEST_ANSWER): Promise<string> {
  let full = '';
  try {
    for await (const part of answer(route, messages, null, signal)) {
      full += part;
      watch?.(full);
      if (full.length > longest) break;
    }
  } catch {
    return ''; // out of credit, offline, too slow: the next one gets its turn
  }
  return full;
}
