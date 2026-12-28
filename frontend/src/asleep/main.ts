/** The whole of Reaper's understanding in one file without a page: App/SleepMind.swift runs it while iOS keeps the page asleep. */
import { changes, fill } from './world';
import { setGerman } from '../i18n/translate';
import { hydrateVault } from '../lib/vault';
import type { Msg } from '../lib/brain';
import type { Settings } from '../pages/ReaperPage';
import { STEPS } from '../lib/warmUp';
import { respond, type Patch } from './respond';

const SETTINGS = 'ultron.settings';
const LONGEST_MS = 45_000;
const [MOST_TALK, KEEPS] = [24, 12]; // half goes at once, so the own AI needn't read the talk again after every answer
type Kept = { items?: Record<string, string>; talk?: Msg[] };
declare const __reaperSay: (line: string) => void;
declare const __reaperDone: (id: number, json: string) => void;

const PLAIN = { lang: 'de-DE', callMe: 'Boss', rate: 1, replyStyle: 'short' } as Settings;
let talk: Msg[] = [];
let patch: Patch = {};
let opened: Promise<void> = Promise.resolve();
let isWarm = false;

/** Loads the rules once, before you speak. A rule that fails here only fails again when it is asked. */
function warm(): void {
  if (isWarm) return;
  isWarm = true;
  STEPS.forEach((step) => step());
}

function settings(): Settings {
  try {
    return { ...PLAIN, ...(JSON.parse(localStorage.getItem(SETTINGS) ?? '{}') as Partial<Settings>), ...patch };
  } catch {
    return { ...PLAIN, ...patch };
  }
}

/** The page fell asleep: what it knew. */
function open(json: string): void {
  const kept = JSON.parse(json) as Kept;
  fill(kept.items ?? {});
  talk = kept.talk ?? [];
  patch = {};
  opened = hydrateVault().catch(() => undefined); // the keys
  void opened.then(warm).catch(() => undefined);
}

/** Says the answer line by line, and tells what the page has to learn from it. */
async function hear(id: number, text: string): Promise<void> {
  await opened;
  setGerman(settings().lang === 'de-DE');
  const mind = { settings: settings(), talk, say: (line: string) => { if (line.trim()) __reaperSay(line); }, change: (more: Patch) => { patch = { ...patch, ...more }; } };
  try {
    const reply = await respond(text, mind, AbortSignal.timeout(LONGEST_MS));
    if (reply.said) {
      const longer = [...talk, { role: 'user', content: text } as Msg, { role: 'assistant', content: reply.said } as Msg];
      talk = longer.length > MOST_TALK ? longer.slice(-KEEPS) : longer;
    }
    __reaperDone(id, JSON.stringify({ ...reply, items: changes(), patch }));
  } catch {
    __reaperDone(id, '{}');
  }
}

Object.assign(globalThis, { reaperMind: { open, hear } });
