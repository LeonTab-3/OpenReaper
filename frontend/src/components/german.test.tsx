import { renderToStaticMarkup } from 'react-dom/server';
import type { ComponentProps, ReactNode } from 'react';
import { afterAll, beforeAll, expect, it, vi } from 'vitest';

const missing = vi.hoisted(() => {
  vi.stubGlobal('location', { search: '' });
  return new Set<string>();
});
vi.mock('@tauri-apps/api/core', () => ({ Channel: class {}, invoke: async () => ({}) }));
vi.mock('../i18n/de', async (load) => {
  const { DE } = await load<typeof import('../i18n/de')>();
  const seen = (_: object, key: string) => (key in DE || missing.add(key), DE[key]);
  return { DE: new Proxy(DE, { get: seen }) };
});

import { DE } from '../i18n/de';
import { setGerman, t } from '../i18n/translate';
import { loadLink, type PhoneLink } from '../lib/phone';
import { PhoneHud } from './PhoneHud';
import { PhoneScan } from './PhoneLink';
import { PhoneSettings, type SettingsPage } from './PhoneSettings';
import { KeyStep, PhoneSetup } from './PhoneSetup';
import { PhoneVision } from './PhoneVision';

const no = () => undefined;
const IPHONE = 'ReaperIOS/1.2.0';
// Names, values and samples stay as they are.
const SAME = /^(?:REAPER|Reaper(?: 1\.2\.0)?|Groq|Google|OpenRouter|NVIDIA|Claude|OpenAI|Version|Version 1\.2\.0|Boss|Create.*|Generate.*|https?:.*|PRO1.*|[\d.,·× ]+|\p{P}+|English.*|Deutsch|Hindi|Português.*|Pilot)$/u;
// Put together from German parts before they reach the page.
const READY = /^(?:Männlich, |Kurze Antworten, |Totenkopf, |Schlüssel drin, |Verbunden mit |Ohne PC: |Bereit: |Bau mir ein Business|Zeig mir 5|Guten Morgen, mein|Recherchiere die)|benutzen$/;

type Settings = ComponentProps<typeof PhoneSettings>;
const settings = { accent: 'ultron', lang: 'de-DE', engine: 'ultron', browserVoice: '', kokoroVoice: 'bm_george', rate: 1, model: 'ultron-free', replyStyle: 'short', callMe: 'Boss', wakeWord: false, look: 'orb', orb: 'skull' } as Settings['settings'];
const updates = { mine: '1.2.0', update: null, step: 'none', percent: 0, error: '', open: false, close: no, go: no, show: no, check: no } as unknown as Settings['updates'];
const accents = Object.fromEntries(['Reaper red', 'Neon blue', 'Arc cyan', 'Crimson', 'Gold', 'Emerald', 'Violet'].map((label, i) => [['ultron', 'neon', 'arc', 'crimson', 'gold', 'emerald', 'violet'][i], { label, c: '#f00' }])) as Settings['accents'];
const draw = (x: ReactNode) => renderToStaticMarkup(x).replace(/<style>.*?<\/style>/gs, '');
const page = (at: SettingsPage, link: PhoneLink, linked: boolean) =>
  draw(<PhoneSettings page={at} onPage={no} settings={settings} update={no} onReset={no} onLook={no} accents={accents} pcVoices={[]} phoneVoices={[]} link={link} linked={linked} onLink={no} onSave={no} onScan={no} onForget={no} adhd={linked ? true : null} onAdhd={no} onSupport={no} onTry={no} updates={updates} />);
const hud = (phase: 'idle' | 'listening' | 'thinking' | 'speaking', more: Partial<ComponentProps<typeof PhoneHud>> = {}) =>
  draw(<PhoneHud phase={phase} linked={false} brain="" local={false} log={[]} heard="" callMe="Boss" look="orb" waking update={false} vision={false} windows={[]} onCloseWindows={no} pilot={false} pilotCard={null} onPilot={no} onPilotCard={no} draft="" orb={null} activity={null} pc={null} sheet={null} onSheet={no} onLook={no} onVision={no} onSettings={no} onCore={no} onDraft={no} onAsk={no} {...more} />);

beforeAll(() => {
  vi.stubGlobal('localStorage', { getItem: () => null, setItem: no, removeItem: no });
  vi.stubGlobal('document', { hidden: false, addEventListener: no });
  vi.stubGlobal('window', { __TAURI_INTERNALS__: {} });
  vi.stubGlobal('navigator', { userAgent: IPHONE, onLine: true });
  setGerman(true);
});
afterAll(() => (setGerman(false), vi.unstubAllGlobals()));

it('shows the whole phone app in German', () => {
  const alone = loadLink();
  const paired = { ...alone, address: 'https://pc.tail1.ts.net', key: 'k', groq: 'gsk_1', openai: 'sk-1', cloudKey: 'x' };
  const pages: SettingsPage[] = ['menu', 'ai', 'other', 'pc', 'voice', 'talk', 'everywhere', 'look', 'support', 'about', 'help'];
  const all = [
    ...pages.flatMap((p) => [page(p, alone, false), page(p, { ...alone, standalone: true }, false), page(p, paired, true)]),
    ...(['idle', 'listening', 'thinking', 'speaking'] as const).map((p) => hud(p)),
    hud('idle', { linked: true, look: 'humanoid', update: true, vision: true, draft: 'x', sheet: 'chat' }),
    hud('idle', { sheet: 'pc', pilotCard: 'off' }),
    ...(['start', 'key'] as const).flatMap((step) => [alone, paired].map((link) => draw(<PhoneSetup step={step} onStep={no} link={link} onSave={no} onScan={no} onClose={no} />))),
    draw(<KeyStep link={paired} onSave={no} />),
    draw(<PhoneScan onLink={no} onExit={no} />),
    draw(<PhoneVision cam="back" onCam={no} onExit={no} onAsk={no} />),
  ].join('');
  expect([...missing].filter((x) => !SAME.test(x) && !READY.test(x))).toEqual([]);
  expect(all).toMatch(/Einstellungen/);
  expect(all).not.toMatch(/Apple Intelligence|Gemma/);
});

it('leaves your own words alone', () => {
  expect(hud('idle', { sheet: 'chat', log: [{ role: 'user', text: 'Stop' }] })).toMatch(/ph-user">Stop</);
});

// Whatever only shows after a tap or an error is found by reading the code.
const code = import.meta.glob<string>(['../{components,lib,pages}/**/*.{ts,tsx}', '!../**/*.test.*'], { eager: true, query: '?raw', import: 'default' });
it('has German words for every t(…) in the code', () => {
  const asked = Object.values(code).flatMap((file) => [...file.matchAll(/\bt\(\s*'((?:[^'\\]|\\.)+)'/g)].map((m) => m[1]));
  expect(asked.length).toBeGreaterThan(20);
  expect(asked.filter((x) => !(x in DE))).toEqual([]);
});

it('fills in values', () => {
  expect(t('Without the PC: {}.', 'Groq, $&')).toBe('Ohne PC: Groq, $&.');
});
