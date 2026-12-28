/**
 * The Android app's link to the desktop Reaper.
 *
 * Synced: the PC answered at the saved Tailscale address with the pairing key,
 * so the phone uses the PC's brain, tools, voice and shared history.
 * Standalone: no PC in reach, so the phone talks to a cloud model with the
 * user's own key, speaks with Android's voice, and queues chat lines to upload
 * to the PC's history on the next sync.
 *
 * On the PC (browser HUD or desktop app) none of this applies: hub() is '' and
 * every call stays same-origin, exactly as before.
 */
import { invoke } from '@tauri-apps/api/core';
import { authHeaders, isTauri } from './api';
import { onIos, PHONE_AGENT } from './platform';
import { copyPcKeys, type Paid, type Provider } from './brain';
import { parseTailnetAddress } from './qr';
import { getLinkSecrets, LINK_SECRET_KEYS, saveLinkSecrets, useVault, type LinkSecrets } from './vault';

export type PhoneLink = {
  address: string; // https://my-pc.tail1234.ts.net (from Settings on the PC)
  key: string; // pairing key shown on the PC
  cloudBase: string; // OpenAI-compatible endpoint for standalone mode
  cloudKey: string;
  cloudModel: string;
  standalone: boolean; // chosen in Settings: never use the PC
  groq: string; // free keys, added in the setup screen (lib/brain.ts)
  nvidia: string;
  openrouter: string;
  google: string;
  claude: string;
  openai: string;
  paid: Paid | ''; // the one paid AI you switched on, if any
  off: Provider[]; // free ones you switched off
  gemmaFirst: boolean;
  ownOff: boolean; // the phone's own AI stays loaded but doesn't answer
  first: Provider | ''; // the free one you want to answer first
};

const LINK = 'ultron.phone';
const QUEUE = 'ultron.phone.queue';
const DEFAULTS: PhoneLink = {
  address: '',
  key: '',
  cloudBase: 'https://openrouter.ai/api/v1',
  cloudKey: '',
  cloudModel: 'google/gemini-2.5-flash',
  standalone: false,
  groq: '',
  nvidia: '',
  openrouter: '',
  google: '',
  claude: '',
  openai: '',
  paid: '',
  off: [],
  gemmaFirst: false,
  ownOff: false,
  first: '',
};

export const onPhone = (): boolean => isTauri() && PHONE_AGENT.test(navigator.userAgent);

export function loadLink(): PhoneLink {
  try {
    const raw = JSON.parse(localStorage.getItem(LINK) || '{}') as Partial<PhoneLink>;
    return useVault() ? { ...DEFAULTS, ...raw, ...getLinkSecrets() } : { ...DEFAULTS, ...raw };
  } catch {
    return DEFAULTS;
  }
}

export function saveLink(l: PhoneLink): void {
  const cleanAddress = l.address.trim().replace(/\/+$/, '');
  const full = { ...l, address: cleanAddress };
  if (useVault()) {
    const publicPart: Record<string, unknown> = { ...full };
    const secrets: LinkSecrets = {};
    for (const k of LINK_SECRET_KEYS) {
      if (l[k]) secrets[k] = l[k];
      delete publicPart[k];
    }
    void saveLinkSecrets(secrets, publicPart, full);
    return;
  }
  localStorage.setItem(LINK, JSON.stringify(full));
}

let synced = false;
export const isSynced = (): boolean => !onPhone() || synced;

/** Prefix for Reaper API calls: '' on the PC, the PC's address on a synced phone. */
export const hub = (): string => (onPhone() && synced ? loadLink().address : '');

/** Is the PC reachable right now? Updates hub(). On sync, uploads queued chat. */
export async function checkLink(): Promise<boolean> {
  if (!onPhone()) return true;
  const { address, key, standalone, paid } = loadLink();
  const safeAddress = parseTailnetAddress(address);
  let ok = false;
  if (safeAddress && key && !standalone) {
    try {
      const r = await fetch(`${safeAddress}/v1/ultron/phone`, {
        headers: { 'X-Reaper-Phone': key },
        signal: AbortSignal.timeout(3000),
      });
      ok = r.ok;
    } catch {
      ok = false;
    }
  }
  const was = synced;
  synced = ok;
  if (ok && !was && safeAddress) await Promise.all([flushQueue(), copyPcKeys(safeAddress, key, !!paid)]);
  return ok;
}

// ------------------------------------------------------------- shared history
export type HistoryEntry = { id: string; ts: number; role: 'user' | 'ultron'; text: string; from?: string };

function readQueue(): HistoryEntry[] {
  try {
    return JSON.parse(localStorage.getItem(QUEUE) || '[]');
  } catch {
    return [];
  }
}

async function postHistory(entries: HistoryEntry[], headers: Record<string, string>): Promise<boolean> {
  try {
    const r = await fetch(`${hub()}/v1/ultron/history`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...headers },
      body: JSON.stringify({ entries }),
    });
    return r.ok;
  } catch {
    return false;
  }
}

async function flushQueue(): Promise<void> {
  const q = readQueue();
  if (q.length && (await postHistory(q, authHeaders()))) localStorage.removeItem(QUEUE);
}

/** Store one exchange in the shared history (or queue it until the PC is back). */
export async function logTurn(user: string, reply: string): Promise<void> {
  const ts = Date.now() / 1000;
  const from = onPhone() ? 'phone' : 'pc';
  const id = () => `${from}-${crypto.randomUUID()}`;
  const entries: HistoryEntry[] = [
    { id: id(), ts, role: 'user', text: user, from },
    { id: id(), ts: ts + 0.001, role: 'ultron', text: reply, from },
  ];
  if (isSynced() && (await postHistory(entries, authHeaders()))) return;
  if (onPhone()) localStorage.setItem(QUEUE, JSON.stringify([...readQueue(), ...entries].slice(-400)));
}

export async function fetchHistory(limit = 30): Promise<HistoryEntry[]> {
  if (!isSynced()) return readQueue().slice(-limit);
  try {
    const r = await fetch(`${hub()}/v1/ultron/history?limit=${limit}`, { headers: authHeaders() });
    return r.ok ? (((await r.json()).entries as HistoryEntry[] | undefined) ?? []) : [];
  } catch {
    return [];
  }
}

// ------------------------------------------------- Android speech in and out
// Android's WebView has no Web Speech API, so the app's VoicePlugin (Kotlin)
// uses the phone's own recognizer and text-to-speech.

/** Listen for one sentence. Resolves '' on silence or no match. */
export async function listenOnce(lang: string): Promise<string> {
  const r = await invoke<{ text?: string }>('plugin:reapervoice|listen', { lang });
  return r?.text ?? '';
}

/** What the app answered itself while iOS had this page asleep (App/StandIn.swift). */
export type Missed = { asked: string; said: string };
/** iPhone: waits, also behind other apps, until somebody says "Reaper". '' when it was told to stop. */
export async function waitForName(lang: string, onMissed: (talk: Missed[], learned: string) => void = () => undefined, kept = ''): Promise<string> {
  const r = await invoke<{ text?: string; missed?: Missed[]; learned?: string }>('plugin:reapervoice|wake', { lang, kept });
  if (r?.missed?.length) onMissed(r.missed, r.learned ?? '');
  return r?.text ?? '';
}

export async function setHandsFree(on: boolean): Promise<void> {
  await invoke('plugin:reapervoice|handsfree', { on });
}

/** What Siri or a shortcut asked: '' means "just listen", null means nobody did. */
export async function takeCall(): Promise<string | null> {
  const r = await invoke<{ question?: string }>('plugin:reapercommand|called').catch(() => null);
  return r?.question ?? null;
}

export async function speakNative(text: string, lang: string, male: boolean, rate: number): Promise<void> {
  await invoke('plugin:reapervoice|speak', { text, lang, male, rate });
}

/** Has the next sentence ready before its turn comes. Only the iPhone app makes its own voice. */
export function prepareNative(text: string, lang: string, male: boolean, rate: number): void {
  if (onIos()) void invoke('plugin:reapervoice|prepare', { text, lang, male, rate }).catch(() => undefined);
}

export function stopNative(): void {
  void invoke('plugin:reapervoice|stop').catch(() => undefined);
}

/** The text of a QR code in the camera's picture, or ''. Only the middle square is read. */
export async function readQr(v: HTMLVideoElement): Promise<string> {
  const side = Math.min(v.videoWidth, v.videoHeight);
  if (!side) return '';
  const n = Math.min(side, 720);
  const c = document.createElement('canvas');
  c.width = c.height = n;
  const g = c.getContext('2d', { willReadFrequently: true })!;
  g.drawImage(v, (v.videoWidth - side) / 2, (v.videoHeight - side) / 2, side, side, 0, 0, n, n);
  const px = g.getImageData(0, 0, n, n).data;
  let gray = '';
  for (let i = 0; i < px.length; i += 4) gray += String.fromCharCode((px[i] * 77 + px[i + 1] * 150 + px[i + 2] * 29) >> 8);
  const r = await invoke<{ text?: string }>('plugin:reapervoice|qr', { gray: btoa(gray), width: n });
  return r?.text ?? '';
}

// ------------------------------------------------------------------- cameras
export type Cam = 'back' | 'front' | 'both';

/** "Kamera an", "öffne die Frontkamera", "dreh die Kamera um", "Kamera aus". */
function germanCamera(said: string, now: Cam): Cam | 'on' | 'off' | null {
  const s = said.toLowerCase().replace(/[^a-zäöüß ]/g, ' ').replace(/\b(reaper|bitte|mal|die|der|deine|meine|kannst|du)\b/g, ' ').replace(/\s+/g, ' ').trim();
  if (/^(kamera (aus|zu|schließen|ausschalten|ausmachen)|(schließe?|beende?|stoppe?) kamera|(mache?|schalte?) kamera (aus|zu))$/.test(s)) return 'off';
  if (/^((drehe?|wechsle|wechsel|tausche?) kamera( um)?|kamera (drehen|wechseln|umdrehen)|andere kamera)$/.test(s)) return now === 'back' ? 'front' : 'back';
  if (/^((öffne|starte?|zeige?|nimm|nutze?) )?(front ?kamera|selfie ?kamera|vordere kamera|kamera vorne)( (an|öffnen|starten))?$/.test(s)) return 'front';
  if (/^((öffne|starte?|zeige?|nimm|nutze?) )?(rück ?kamera|hintere kamera|haupt ?kamera|kamera hinten)( (an|öffnen|starten))?$/.test(s)) return 'back';
  return /^((öffne|starte?|mache?|schalte?) )?kamera( (an|ein|auf|öffnen|starten|anmachen|einschalten))?$/.test(s) ? 'on' : null;
}

/** "open the front camera", "use both cameras", "flip the camera", "exit vision": which one, or null. */
export function cameraCommand(said: string, now: Cam): Cam | 'on' | 'off' | null {
  const s = said
    .toLowerCase()
    .replace(/[^a-z ]/g, ' ')
    .replace(/\b(reaper|please|the|my|to|mode|now)\b/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  const german = germanCamera(said, now);
  if (german) return german;
  if (/^(exit|close|stop|end|turn off) (vision|cameras?)$/.test(s)) return 'off';
  if (/^(flip|switch|change) cameras?$/.test(s)) return now === 'back' ? 'front' : 'back';
  const m = s.match(/^(?:(?:open|start|turn on|switch|use|show) )?(back|rear|front|selfie|both|dual) cameras?$/);
  if (m) return /front|selfie/.test(m[1]) ? 'front' : /both|dual/.test(m[1]) ? 'both' : 'back';
  return /^((open|start|turn on) (vision|camera)|vision)$/.test(s) ? 'on' : null;
}

/** "switch to humanoid", "can you change to your human form", "back to the orb": which look, or null. */
export function lookCommand(said: string): 'orb' | 'humanoid' | null {
  const s = said
    .toLowerCase()
    .replace(/ऑर्ब|ओर्ब|और्ब|(ऑब|ओब|और|ऑफ)(?= मोड)/g, 'orb')
    .replace(/ह्यू?मै?नॉ?[^ ]*ड|होलोग्राम|इंसान(?= मोड)/g, 'humanoid')
    .replace(/मोड/g, 'mode')
    .replace(/[^a-z ]/g, ' ')
    .replace(/\b(orb|ob|humanoid)mode\b/g, '$1 mode')
    .replace(/\b(do|kar do|karo|kar|de do|ho jao|ban ?jao|jao|me|mein|main) *$/, '') // "orb mode kar do"
    .replace(/\b(humanoids|hologram|sentinel|human (oid|void|id|form|version|mode|look|avatar)|(humanity|humane|human eyed|android) (mode|form|look))\b/g, 'humanoid')
    // Speech recognition writes "orb" as one of these. Only before "mode", where they mean nothing else.
    .replace(/\b(orbs|ob|o b|obi|obe|or|ore|oar|arb|orp|aub|aur|org|orbit|off|of|all|op|herb|web|ball) (mode|mod|mood|form|look)\b/g, 'orb')
    .replace(/\bback to (the )?(orbs|ob|o b|obe|arb|orp|orbit)\b/g, 'orb')
    .replace(/^\s*((reaper|please|hey|ok|okay) )*((can|could|will|would) you )?/, '');
  // A short request that names the look. Questions and jobs about it go to the AI.
  if (s.length > 70 || !/\b(humanoid|orb)\b/.test(s)) return null;
  if (/\b(what|why|how|who|when|is|are|does|do|did|explain|tell|about|search|find|play|message|send|call|write|draw|picture|photo|video|buy|remind|remember|news|google|youtube|open the camera)\b/.test(s)) return null;
  return /\borb\b(?!.*humanoid)|\b(off|close|stop|exit|quit|leave|disable|hide|remove)\b/.test(s) ? 'orb' : 'humanoid';
}

/** The AI answers with this when it understood a wish for another look that lookCommand missed. Now and then it copies our own words from the talk so far: they count too, or it would claim a switch that didn't happen. */
export const askedLook = (reply: string): 'orb' | 'humanoid' | null => {
  const m = reply.match(/\[look: ?(orb|humanoid)\]|^\W*(?:back to the (?:red |neural )?(orb)|switching to my (humanoid) form)\b/i);
  return m ? ((m[1] ?? m[2] ?? m[3]).toLowerCase() as 'orb' | 'humanoid') : null;
};
export const LOOK_SAID = { orb: 'Back to the orb.', humanoid: 'Switching to my humanoid form.' };

type Msg = { role: string; content: string };
/** Standalone phone: put the camera picture into the last question (OpenAI image format). */
export function withImage(messages: Msg[], image: string | null): object[] {
  if (!image || !messages.length) return messages;
  const last = messages[messages.length - 1];
  const text =
    `${last.content}\n\n(This picture is what my phone camera sees right now. Answer from it. Name things exactly, ` +
    'read any text, and say so if you cannot tell. If two pictures are side by side, they are my back and front cameras.)';
  return [...messages.slice(0, -1), { role: last.role, content: [{ type: 'text', text }, { type: 'image_url', image_url: { url: image } }] }];
}

/** A camera that has just opened sends black pictures first. */
export function isBlack(px: Uint8ClampedArray): boolean {
  for (let i = 0; i < px.length; i += 4) if (px[i] + px[i + 1] + px[i + 2] > 36) return false;
  return true;
}

/** What the phone draws: the humanoid only once it can be seen, and never over the camera's buttons. */
export const shownLook = (look: 'orb' | 'humanoid', ready: boolean, camera: boolean): 'orb' | 'humanoid' =>
  look === 'humanoid' && ready && !camera ? 'humanoid' : 'orb';
