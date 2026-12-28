/**
 * What a browser would give, for the copy of Reaper's mind that runs without a page: iOS puts the page to sleep behind
 * another app, and App/SleepMind.swift runs this instead. Must be imported before anything else.
 */
type Settle = { resolve: (value: unknown) => void; reject: (why: unknown) => void };
/** What App/SleepMind.swift puts into the empty context. Each asks for its answer with an id: reaperWorld.settle(id, …). */
export type Native = {
  __reaperCall: (command: string, args: string, id: number) => void;
  __reaperLoad: (url: string, id: number) => void;
  __reaperWait: (ms: number, id: number) => void;
  __reaperRandom: (count: number) => number[];
};
type Loaded = { status: number; body: string };
type Stop = () => void;

const world = globalThis as unknown as Native & Record<string, unknown>;
/** Far from the page's own numbers: Bridge.swift sees from the number whose answer it is. */
const FIRST_CHANNEL = 1_000_000;
/** Keys may be read here, never written, and nothing here downloads or deletes. */
const MAY = /^plugin:(?:reapercommand\|(?:run|lookup|here|agenda|copy)|reaperbrain\|(?:vaultget|cloud|gemma|gemmastatus|aistop))$/;

let next = 1;
const waiting = new Map<number, Settle>();
const ask = <T>(start: (id: number) => void): Promise<T> =>
  new Promise<T>((resolve, reject) => {
    const id = next++;
    waiting.set(id, { resolve: resolve as (value: unknown) => void, reject });
    start(id);
  });

function settle(id: number, ok: boolean, json: string): void {
  const one = waiting.get(id);
  waiting.delete(id);
  const value: unknown = json ? JSON.parse(json) : null;
  if (ok) one?.resolve(value);
  else one?.reject(value);
}

const kept = new Map<string, string>();
const touched = new Set<string>();
const storage = {
  getItem: (key: string): string | null => kept.get(key) ?? null,
  setItem: (key: string, value: string): void => { kept.set(key, String(value)); touched.add(key); },
  removeItem: (key: string): void => { kept.delete(key); touched.add(key); },
};
/** What the page knew when it fell asleep. */
export function fill(items: Record<string, string>): void {
  kept.clear();
  touched.clear();
  for (const [key, value] of Object.entries(items)) kept.set(key, value);
}
/** What changed meanwhile: null means it is gone. */
export function changes(): Record<string, string | null> {
  return Object.fromEntries([...touched].map((key) => [key, kept.get(key) ?? null]));
}

class Signal {
  aborted = false;
  reason: unknown = undefined;
  private readonly heard = new Set<Stop>();
  addEventListener(_: string, stop: Stop): void { this.heard.add(stop); }
  removeEventListener(_: string, stop: Stop): void { this.heard.delete(stop); }
  throwIfAborted(): void { if (this.aborted) throw this.reason; }
  stop(reason: unknown): void {
    if (this.aborted) return;
    this.aborted = true;
    this.reason = reason ?? new Error('Stopped');
    for (const stop of [...this.heard]) stop();
  }
  static any(signals: Signal[]): Signal {
    const both = new Signal();
    for (const one of signals) {
      if (one.aborted) both.stop(one.reason);
      else one.addEventListener('abort', () => both.stop(one.reason));
    }
    return both;
  }
  static timeout(ms: number): Signal {
    const signal = new Signal();
    later(() => signal.stop(new Error('Timeout')), ms);
    return signal;
  }
}
class Controller {
  readonly signal = new Signal();
  abort(reason?: unknown): void { this.signal.stop(reason); }
}

const cancelled = new Set<number>();
let timers = 1;
function later(run: () => void, ms = 0): number {
  const mine = timers++;
  void ask((id) => world.__reaperWait(Math.max(0, ms), id)).then(() => (cancelled.delete(mine) ? undefined : run()));
  return mine;
}

async function load(url: unknown, options: { signal?: Signal } = {}): Promise<unknown> {
  options.signal?.throwIfAborted();
  const stopped = new Promise<never>((_, reject) => options.signal?.addEventListener('abort', () => reject(options.signal?.reason)));
  const { status, body } = await Promise.race([ask<Loaded>((id) => world.__reaperLoad(String(url), id)), stopped]);
  return { ok: status >= 200 && status < 300, status, text: async () => body, json: async () => JSON.parse(body) as unknown };
}

const callbacks = new Map<number, (data: unknown) => void>();
let channels = FIRST_CHANNEL;
const internals = {
  transformCallback(callback: (data: unknown) => void, once = false): number {
    const id = channels++;
    callbacks.set(id, (data) => { if (once) callbacks.delete(id); callback(data); });
    return id;
  },
  unregisterCallback: (id: number): void => void callbacks.delete(id),
  runCallback: (id: number, data: unknown): void => callbacks.get(id)?.(data),
  invoke: (command: string, args: object = {}): Promise<unknown> =>
    MAY.test(command) ? ask((id) => world.__reaperCall(command, JSON.stringify(args), id)) : Promise.reject(new Error('asleep')),
};

const quiet = (): void => undefined;
const given: Record<string, unknown> = {
  window: globalThis,
  self: globalThis,
  navigator: { userAgent: 'ReaperIOS', language: 'de-DE', onLine: true },
  localStorage: storage,
  AbortSignal: Signal,
  AbortController: Controller,
  setTimeout: later,
  clearTimeout: (id: number) => void (id && cancelled.add(id)),
  fetch: load,
  console: { log: quiet, info: quiet, warn: quiet, error: quiet, debug: quiet },
  crypto: { getRandomValues: (into: Uint32Array) => { into.set(world.__reaperRandom(into.length)); return into; } },
  performance: { now: () => Date.now() },
  addEventListener: quiet,
  removeEventListener: quiet,
  __TAURI_INTERNALS__: internals,
  reaperWorld: { settle },
};
/** Only in the empty context: in a test or a browser everything is there already. */
if ('__reaperCall' in globalThis) for (const [name, value] of Object.entries(given)) Object.defineProperty(globalThis, name, { value, configurable: true, writable: true });
