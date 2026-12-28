/**
 * What answers when the phone works without the PC: cloud keys, free and paid (yours, or
 * the PC's, copied when you link), and on Android Google's Gemma running on the phone itself.
 * One that fails hands over to the next, which on the PC is OmniRoute's job.
 */
import { failed, rested } from './resting';
import { Channel, invoke } from '@tauri-apps/api/core';
import { t } from '../i18n/translate';
import { onAndroid, onIos } from './platform';
import { ownOpening, type OwnArgs, type OwnSettings } from './ownAi';
import { withImage, type PhoneLink } from './phone';
import { clearVaultPcKeys, readVaultPcKeys, writeVaultPcKeys, type VaultPcKeys } from './vault';

export type Msg = { role: string; content: string };
type Other = { base: string; key: string; model: string };
export type Provider = 'groq' | 'nvidia' | 'openrouter' | 'google' | 'claude' | 'openai';
/** The ones that cost you money. They answer only after you switch one on; 'other' is any AI you or the PC set up by address. */
export type Paid = 'claude' | 'openai' | 'other';
export const FREE: Provider[] = ['groq', 'nvidia', 'openrouter', 'google'];
export const NAMES: Record<Provider, string> = { groq: 'Groq', openrouter: 'OpenRouter', nvidia: 'NVIDIA', google: 'Google', claude: 'Claude', openai: 'OpenAI' };
export type AiKeys = VaultPcKeys;
export type Route = { name: string; url: string; key: string; body: Record<string, unknown> } | { name: 'Gemma' };

// Checked 2026-12-21. The free ones are tried in this order. `sees`: the ones for pictures.
// reasoning_effort none: answer now instead of thinking silently first.
// `drives`: the ones that find their way around a phone for Pilot (tested 2026-12-22; the light ones tap at random).
// `each`: what one model needs on top of `more`.
const CLOUDS: Record<Provider, { name: string; base: string; text: string[]; sees: string[]; drives?: string[]; more: object; each?: Record<string, object> }> = {
  groq: {
    name: 'Groq',
    base: 'https://api.groq.com/openai/v1',
    text: ['qwen/qwen3.8-27b', 'openai/gpt-oss-120b'], // the quickest of all, so it comes first
    sees: [],
    more: {},
    each: { 'qwen/qwen3.8-27b': { reasoning_effort: 'none' }, 'openai/gpt-oss-120b': { reasoning_effort: 'low', include_reasoning: false } },
  },
  nvidia: {
    name: 'NVIDIA',
    base: 'https://integrate.api.nvidia.com/v1',
    text: ['nvidia/nemotron-3.5-lightning-30b-a3b'],
    sees: ['nvidia/nemotron-3-nano-omni-30b-a3b-reasoning', 'nvidia/nemotron-3.5-super-vl-120b-a12b'],
    drives: ['nvidia/nemotron-3.5-super-vl-120b-a12b'],
    more: { reasoning_effort: 'none' },
  },
  openrouter: {
    name: 'OpenRouter',
    base: 'https://openrouter.ai/api/v1',
    text: ['nvidia/nemotron-3.5-lightning:free', 'z-ai/glm-5.3:free'],
    sees: ['google/gemma-4-26b-a4b-it:free', 'google/gemma-4-31b-it:free', 'nvidia/nemotron-3.5-super-vl:free'],
    drives: ['nvidia/nemotron-3.5-super-vl:free', 'z-ai/glm-5.3:free'],
    more: { reasoning_effort: 'none' },
  },
  google: {
    name: 'Google',
    base: 'https://generativelanguage.googleapis.com/v1beta/openai',
    text: ['gemini-3.5-flash-lite', 'gemini-3.8-flash'],
    sees: ['gemini-3.5-flash-lite', 'gemini-3.8-flash'],
    drives: ['gemini-3.8-flash', 'gemini-3.5-flash-lite'], // lite: when flash is overloaded (issue #312)
    more: { reasoning_effort: 'low', max_tokens: 2000 }, // it can't stop thinking, and that counts as length
  },
  claude: {
    name: 'Claude',
    base: 'https://api.anthropic.com/v1',
    text: ['claude-haiku-5-5'],
    sees: ['claude-haiku-5-5'],
    more: {},
  },
  openai: {
    name: 'OpenAI',
    base: 'https://api.openai.com/v1',
    text: ['gpt-6-luna'],
    sees: ['gpt-6-luna'],
    more: { reasoning_effort: 'none' },
  },
};

// ----------------------------------------------------- the PC's keys on the phone
export function pcKeys(): AiKeys {
  return readVaultPcKeys();
}

export const forgetPcKeys = (): void => {
  void clearVaultPcKeys();
};

export const forgetPaidPcKeys = (): void => {
  const next = { ...readVaultPcKeys() };
  delete next.claude;
  delete next.openai;
  delete next.other;
  void writeVaultPcKeys(next);
};

/** Copy the PC's AI keys, each time the phone links. Paid keys stay on the PC unless requested. */
export async function copyPcKeys(address: string, key: string, includePaid = false): Promise<boolean> {
  try {
    const query = includePaid ? '?paid=1' : '';
    const r = await fetch(`${address}/v1/ultron/phone/keys${query}`, {
      headers: { 'X-Reaper-Phone': key },
      signal: AbortSignal.timeout(5000),
    });
    if (!r.ok) return false;
    const data = (await r.json()) as AiKeys;
    if (includePaid) {
      await writeVaultPcKeys(data);
      return true;
    }
    const next: AiKeys = { ...data };
    const paidAvail = new Set<string>(next.paid_available ?? []);
    for (const p of ['claude', 'openai', 'other'] as const) {
      if (next[p]) paidAvail.add(p);
      delete next[p];
    }
    if (paidAvail.size) next.paid_available = [...paidAvail];
    await writeVaultPcKeys(next);
    return true;
  } catch {
    return false;
  }
}

/** "gsk_…", "nvapi-…", "sk-or-…", "AQ.…", "AIza…", "sk-ant-api…", "sk-proj-…": whose key it is, so nobody has to choose. */
export function keyOwner(key: string): Provider | null {
  const k = key.trim();
  if (/^gsk_\S{20,}$/.test(k)) return 'groq';
  if (/^sk-ant-api\S{20,}$/.test(k)) return 'claude';
  if (/^sk-(proj|svcacct)-\S{20,}$/.test(k)) return 'openai';
  return /^nvapi-\S{20,}$/.test(k) ? 'nvidia' : /^sk-or-\S{20,}$/.test(k) ? 'openrouter' : /^(AQ\.|AIza)\S{20,}$/.test(k) ? 'google' : null;
}

/** Names of the clouds the phone can use now. */
export const cloudNames = (link: PhoneLink, pc: AiKeys = pcKeys()): string[] => [...new Set(routes(link, pc, [], null, false).map((r) => r.name))];

/** Everything that may answer, in the order to try it. Your own key wins over the PC's. Never a paid AI you didn't switch on. */
export function routes(link: PhoneLink, pc: AiKeys, messages: Msg[], image: string | null, gemma: boolean, extra: object = {}, pilot = false): Route[] {
  const cloud: Route[] = [];
  const add = (name: string, o: Other, more: object = {}) => {
    const body: Record<string, unknown> = { ...extra, ...more, model: o.model, messages: withImage(messages, image) };
    if (/^https:\/\/api\.(anthropic|openai)\.com\//.test(o.base)) {
      // Their new models refuse a temperature, and count silent thinking as length.
      delete body.temperature;
      delete body.max_tokens;
      body.max_completion_tokens = 2000;
    }
    cloud.push({ name, key: o.key, url: `${o.base.replace(/\/+$/, '')}/chat/completions`, body });
  };
  if (link.paid === 'other') {
    if (link.cloudKey) add('Your AI', { base: link.cloudBase, key: link.cloudKey, model: link.cloudModel });
    else if (pc.other) add('Your PC’s AI', pc.other);
  }
  const free = FREE.filter((p) => !link.off.includes(p)).sort((a, b) => Number(b === link.first) - Number(a === link.first));
  for (const p of link.paid && link.paid !== 'other' ? [link.paid, ...free] : free) {
    const key = link[p] || pc[p];
    const models = (pilot && CLOUDS[p].drives) || (image ? CLOUDS[p].sees : CLOUDS[p].text);
    if (key) for (const model of models) add(CLOUDS[p].name, { base: CLOUDS[p].base, key, model }, { ...CLOUDS[p].more, ...CLOUDS[p].each?.[model] });
  }
  if (!gemma || link.ownOff) return cloud;
  return link.gemmaFirst ? [{ name: 'Gemma' }, ...cloud] : [...cloud, { name: 'Gemma' }];
}

// --------------------------------------------------------------------- asking
/** One line of a streamed answer: its text, or null for anything else. Throws the service's error. */
export function sseText(line: string): string | null {
  if (!line.startsWith('data:')) return null;
  let j;
  try {
    j = JSON.parse(line.slice(5));
  } catch {
    return null; // [DONE], keepalives
  }
  if (j.error) throw new Error(j.error.message || 'stream error');
  return j.choices?.[0]?.delta?.content || null;
}

/** Text as the app's own code (BrainPlugin.kt) sends it. */
async function* native(command: string, args: object, signal: AbortSignal): AsyncGenerator<string> {
  const got: string[] = [];
  let over = false;
  let failed: unknown = null;
  let wake = () => {};
  const onData = new Channel<{ text?: string; end?: boolean }>();
  onData.onmessage = (m) => {
    if (m.end) over = true;
    else if (m.text) got.push(m.text);
    wake();
  };
  const stop = () => {
    void invoke('plugin:reaperbrain|aistop', { id: onData.id }).catch(() => undefined);
    wake();
  };
  signal.addEventListener('abort', stop);
  invoke(`plugin:reaperbrain|${command}`, { ...args, onData }).catch((e) => {
    failed = e ?? 'failed';
    wake();
  });
  try {
    for (;;) {
      signal.throwIfAborted();
      while (got.length) yield got.shift()!;
      if (failed) throw new Error(rawError(failed));
      if (over) return;
      await new Promise<void>((r) => (wake = r));
    }
  } finally {
    signal.removeEventListener('abort', stop);
    if (!over && !failed && !signal.aborted) stop();
  }
}

const NO_CORS = /^https:\/\/(integrate\.api\.nvidia\.com|api\.anthropic\.com|api\.z\.ai)\//; // refuse web pages
// The iPhone app calls every AI it knows itself, so no answer depends on what a service allows a web page.
const KNOWN = /^https:\/\/(api\.groq\.com|integrate\.api\.nvidia\.com|openrouter\.ai|generativelanguage\.googleapis\.com|api\.(anthropic|openai)\.com|api\.z\.ai)\//;

async function* web(url: string, key: string, body: string, signal: AbortSignal): AsyncGenerator<string> {
  const r = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${key}` }, body, signal });
  if (!r.ok || !r.body) throw new Error(String(r.status));
  const reader = r.body.pipeThrough(new TextDecoderStream()).getReader();
  let buf = '';
  for (;;) {
    const { done, value } = await reader.read();
    if (done) return;
    const lines = (buf + value).split('\n');
    buf = lines.pop() ?? '';
    yield* lines;
  }
}

const LONGEST_OWN = 900; // tokens: App/Bridge.swift stops there too
/** Gemma's request: the rules, the talk so far (its memory is small: the last 8 lines), the question. */
export function gemmaArgs(messages: Msg[], image: string | null): OwnArgs {
  const talk = messages.filter((m) => m.role !== 'system');
  return {
    system: messages.filter((m) => m.role === 'system').map((m) => m.content).join('\n\n'),
    examples: [],
    turns: talk.slice(-9, -1).map((m) => ({ role: m.role, text: m.content })),
    ask: talk[talk.length - 1]?.content ?? '',
    image: image ? image.slice(image.indexOf(',') + 1) : '',
    longest: LONGEST_OWN,
  };
}

/** Reaper's own AI on the iPhone, asked the way it understands best (ownAi.ts). */
export const ownAnswer = (args: OwnArgs, signal: AbortSignal): AsyncGenerator<string> => native('gemma', args, signal);

const PATIENCE = 20_000; // a cloud that says nothing for this long hands over to the next

export async function* answer(route: Route, messages: Msg[], image: string | null, signal: AbortSignal): AsyncGenerator<string> {
  if (!('url' in route)) return yield* native('gemma', gemmaArgs(messages, image), signal);
  const quiet = new AbortController();
  const timer = setTimeout(() => quiet.abort(new Error('slow')), PATIENCE);
  const both = AbortSignal.any([signal, quiet.signal]);
  const body = JSON.stringify({ ...route.body, stream: true });
  try {
    for await (const line of (onIos() ? KNOWN : NO_CORS).test(route.url)
      ? native('cloud', { url: route.url, key: route.key, body }, both)
      : web(route.url, route.key, body, both)) {
      const text = sseText(line);
      if (!text) continue;
      clearTimeout(timer);
      yield text;
    }
  } finally {
    clearTimeout(timer);
  }
}

const HEAD_START = 1200; // the first choice gets this long before a second AI is asked too
const AT_ONCE = 2; // more would only use up the free limits
/** Asked by itself: Gemma keeps your question on the phone, and a paid AI is one you chose and pay for. */
const alone = ({ name }: Route): boolean => /^(Gemma|Claude|OpenAI|Your )/.test(name);

/** Asks the first AI, and when it hesitates or fails the next one as well, another service before a second model of the same one. Android's plugin answers one question at a time, so there they take turns. Whoever starts to talk first is heard, the others are stopped. */
export async function* quickest(routes: Route[], ask: (route: Route, signal: AbortSignal) => AsyncGenerator<string>, signal: AbortSignal, onFail: (route: Route, error: unknown) => void, onStart: (route: Route) => void = () => undefined): AsyncGenerator<string> {
  type Runner = { route: Route; words: AsyncGenerator<string>; stop: AbortController; first: Promise<{ runner: Runner; step?: IteratorResult<string>; error?: unknown }> };
  let running: Runner[] = [];
  let waiting = rested(routes);
  let asked: string[] = [];
  const following = (): Route => waiting.find((r) => !asked.includes(r.name)) ?? waiting[0];
  const start = (): void => {
    const route = following();
    waiting = waiting.filter((r) => r !== route);
    asked = [...asked, route.name];
    const stop = new AbortController();
    const words = ask(route, AbortSignal.any([signal, stop.signal]));
    const runner = { route, words, stop } as Runner;
    runner.first = words.next().then((step) => ({ runner, step }), (error: unknown) => ({ runner, error }));
    running = [...running, runner];
    onStart(route);
  };
  try {
    while (waiting.length || running.length) {
      if (!running.length) start();
      let timer: ReturnType<typeof setTimeout> | undefined;
      const race = onIos() && waiting.length && running.length < AT_ONCE && !running.some((r) => alone(r.route)) && !alone(following());
      const late = race ? [new Promise<null>((r) => (timer = setTimeout(() => r(null), HEAD_START)))] : [];
      const got = await Promise.race([...running.map((r) => r.first), ...late]);
      clearTimeout(timer);
      signal.throwIfAborted();
      if (!got) {
        start();
        continue;
      }
      running = running.filter((r) => r !== got.runner);
      if (!got.step || got.step.done) {
        failed(got.runner.route, got.error);
        onFail(got.runner.route, got.step ? null : got.error);
        continue;
      }
      running.forEach((r) => r.stop.abort());
      running = [got.runner];
      yield got.step.value;
      yield* got.runner.words;
      running = []; // said everything: nothing left to stop
      return;
    }
  } finally {
    running.forEach((r) => r.stop.abort());
  }
}

const STAYS_OPEN_MS = 30_000;
let opened = { url: '', at: -Infinity };
/** Opens the line to the AI that will answer while you still talk. An open line stays open a while: listening again needs no new one. */
export function warmCloud(link: PhoneLink, now = Date.now()): void {
  if (!onIos()) return;
  const [first] = routes(link, pcKeys(), [], null, false);
  if (!first || !('url' in first) || (opened.url === first.url && now - opened.at < STAYS_OPEN_MS)) return;
  opened = { url: first.url, at: now };
  void invoke('plugin:reaperbrain|warm', { url: first.url }).catch(() => undefined);
}

/** An error's own words, to compare. Android's plugins reject with an object that isn't an Error: String() of it says nothing. */
export const rawError = (e: unknown): string => String((e as Error)?.message ?? e);

/** The same to show, in your language. A number in it stays. */
export function errorText(e: unknown): string {
  const raw = rawError(e);
  const [number] = raw.match(/-?\d+/) ?? [];
  return number ? t(raw.replace(number, '{}'), number) : t(raw);
}

/** Why it didn't answer, in words that say what to do. */
export function why(name: string, e: unknown): string {
  const m = rawError(e);
  if (name === 'Gemma' && (onIos() || onAndroid())) return errorText(e); // its own words say what to do
  if (/^40[13]$/.test(m) || (name === 'Google' && m === '400')) return t('{} didn’t accept the key. Copy it again, or make a new one. A brand-new key can take a minute to start working.', name);
  if (/^4(00|29)$/.test(m) && /^(Claude|OpenAI)$/.test(name)) return t('{} refused. Check that you have enough credits there, then try again.', name);
  if (m === '402') return t('{} says this key is out of credit.', name);
  if (m === '429') return t('{}’s limit is used up for now. Try again later, or add another key.', name);
  if (/^4\d\d$/.test(m)) return t('{} didn’t understand the request ({}).', name, m);
  if (/^5\d\d$|slow|Timeout/i.test(m)) return t('{} is busy right now. Try again in a moment.', name);
  if (/fetch|network|UnknownHost|Connect|Socket/i.test(m)) return t('{} can’t be reached. Check your internet.', name);
  return m.startsWith(name) ? m : t('{} didn’t answer ({}).', name, errorText(e));
}

/** Try a new key with a tiny question. Returns '' when it works, else what to do. */
export async function tryKey(link: PhoneLink, p: Provider, key: string): Promise<string> {
  const ask = [{ role: 'user', content: 'Say OK.' }];
  const [route] = routes({ ...link, cloudKey: '', groq: '', nvidia: '', openrouter: '', google: '', claude: '', openai: '', [p]: key, off: [], paid: FREE.includes(p) ? '' : (p as Paid) }, {}, ask, null, false, { max_tokens: 8 });
  try {
    for await (const _ of answer(route, ask, null, AbortSignal.timeout(25_000))) break;
    return '';
  } catch (e) {
    // The free limit or a busy moment: the key itself is fine.
    return /^(429|5\d\d)$/.test((e as Error).message) ? '' : why(CLOUDS[p].name, e);
  }
}

// ---------------------------------------------------------------------- gemma
export type GemmaState = { state: 'none' | 'loading' | 'waiting' | 'checking' | 'ready' | 'failed'; done: number; lowMemory: boolean; bytes?: number; /** Gemma itself, also while a model of yours thinks. */ gemma?: GemmaState['state']; own?: string };
export const gemmaState = async (): Promise<GemmaState> =>
  invoke<GemmaState>('plugin:reaperbrain|gemmastatus').catch(() => ({ state: 'none', done: 0, lowMemory: false }) as GemmaState);
/** Whether the phone's own AI is there and may answer. */
export const ownAnswers = async (link: PhoneLink): Promise<boolean> => !link.ownOff && (await gemmaState()).state === 'ready';
/** You switched it off: give its memory back. */
export const restOwn = (): Promise<void> => invoke<void>('plugin:reaperbrain|gemmarest').catch(() => undefined);
/** Load Gemma before you ask, when it is the one that will answer. */
export async function warmGemma(link: PhoneLink, settings?: OwnSettings): Promise<void> {
  if (link.ownOff) return restOwn();
  const g = await gemmaState();
  if (g.state !== 'ready' || g.lowMemory) return;
  if (link.gemmaFirst || !navigator.onLine || !cloudNames(link).length) await invoke('plugin:reaperbrain|gemmawarm', settings && (onIos() || onAndroid()) ? ownOpening(settings) : {}).catch(() => undefined);
}
export const gemmaGet = (): Promise<void> => invoke('plugin:reaperbrain|gemmaget');
export const gemmaDelete = (): Promise<void> => invoke('plugin:reaperbrain|gemmadelete');
/** Your own model file (App/Mind/OwnModel.swift). False when you picked none. */
export const ownModelPick = async (): Promise<boolean> => !!(await invoke<{ picked?: boolean }>('plugin:reaperbrain|ownmodel')).picked;
export const ownModelDelete = (): Promise<void> => invoke('plugin:reaperbrain|ownmodeldelete');
export const openKeyPage = (page: Provider | 'star' | 'problem' | 'releases' | 'privacy'): Promise<void> => invoke('plugin:reaperbrain|open', { page });
export const pasteKey = async (): Promise<string> => (await invoke<{ text?: string }>('plugin:reaperbrain|paste')).text ?? '';
