import { beforeEach, expect, it, vi } from 'vitest';
import type { Settings } from '../pages/ReaperPage';

const { invoke } = vi.hoisted(() => ({ invoke: vi.fn() }));
vi.mock('@tauri-apps/api/core', () => ({ invoke, Channel: class { id = 1; onmessage = () => undefined; } }));
const { quickest } = vi.hoisted(() => ({ quickest: vi.fn() }));
vi.mock('../lib/brain', async (whole) => ({ ...(await whole<object>()), quickest, ownAnswers: async () => true }));
import { setGerman } from '../i18n/translate';
import { respond } from './respond';

const store = new Map<string, string>();
const settings = { lang: 'de-DE', callMe: 'Boss', rate: 1, replyStyle: 'short' } as Settings;
const ask = async (text: string, talk: { role: string; content: string }[] = []) => {
  const lines: string[] = [];
  const changes: object[] = [];
  const reply = await respond(text, { settings, talk, say: (l) => void lines.push(l), change: (p) => void changes.push(p) }, new AbortController().signal);
  return { reply, lines, changes };
};
const answers = (...parts: string[]) => quickest.mockImplementation(async function* () { yield* parts; });

beforeEach(() => {
  store.clear();
  setGerman(true);
  invoke.mockReset().mockImplementation(async (command: string, order: { action?: string }) => (command.endsWith('|run') ? { said: `OK ${order.action}` } : {}));
  vi.stubGlobal('localStorage', { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => void store.set(k, v), removeItem: (k: string) => void store.delete(k) });
  vi.stubGlobal('navigator', { userAgent: 'ReaperIOS', onLine: true, language: 'de-DE' });
  answers();
});

it('uses words when the AI wrote a command no phone knows', async () => {
  let asked = 0;
  quickest.mockImplementation(async function* () { yield asked++ ? 'Bestellen kann ich nichts, aber ich finde dir eine Seite.' : '[do: bestelle turnschuhe]'; });
  const { reply, lines } = await ask('Besorg mir irgendwie neue Turnschuhe');
  expect([asked, reply.front, lines.join(' ')]).toEqual([2, undefined, 'Bestellen kann ich nichts, aber ich finde dir eine Seite.']);
});
it('never stays silent, whatever the AI writes', async () => {
  answers('[do: bestelle turnschuhe]');
  expect((await ask('Besorg mir irgendwie neue Turnschuhe')).lines).toEqual(['Das geht auf dem iPhone nicht.']);
});
it('does everything you asked for in one sentence', async () => {
  expect((await ask('Weck mich um 6 und mach das Licht an')).lines).toEqual(['OK alarm OK torch']);
});
it('leaves the look, the settings and the workshop to the page', async () => {
  for (const text of ['Tanz für mich', 'Öffne deine Einstellungen', 'Zeig den Totenkopf']) {
    const { reply, lines } = await ask(text);
    expect([text, reply.front, lines]).toEqual([text, true, []]);
  }
});
it('changes the AI and the eyes without the page', async () => {
  store.set('ultron.phone', JSON.stringify({ groq: 'gsk_x', gemmaFirst: true }));
  const { lines, changes } = await ask('Wechsel auf Groq');
  expect(lines).toEqual(['Okay, ab jetzt antwortet Groq zuerst.']);
  expect(changes).toEqual([{ choice: expect.objectContaining({ gemmaFirst: false, first: 'groq' }) }]);
  expect(JSON.stringify(changes)).not.toContain('gsk_x');
  expect((await ask('Welche KI benutzt du gerade')).lines[0]).toContain('Groq');
  expect((await ask('Schalte deine eigene KI aus')).changes).toEqual([{ choice: expect.objectContaining({ ownOff: true }) }]);
  expect((await ask('Mach deine Augen blau')).changes).toEqual([{ accent: 'neon' }]);
});
it('remembers how you want it to talk', async () => {
  expect((await ask('Sprich schneller')).changes).toEqual([expect.objectContaining({ rate: 1.15 })]);
});
it('speaks an AI’s answer sentence by sentence', async () => {
  answers('Der Himmel streut ', 'das blaue Licht am stärksten. Deshalb', ' ist er blau.');
  const { reply, lines } = await ask('Warum ist der Himmel blau?');
  expect(lines).toEqual(['Der Himmel streut das blaue Licht am stärksten.', 'Deshalb ist er blau.']);
  expect(reply.said).toBe(lines.join(' '));
});
it('does what the AI understood instead of reading it out', async () => {
  answers('[do: taschenlampe an]');
  expect((await ask('Hier unten im Keller sehe ich ja gar nichts mehr du')).lines).toEqual(['OK torch']);
});
it('hands over when nobody has an answer', async () => {
  expect((await ask('Warum ist der Himmel blau?')).reply.front).toBe(true);
});
it('understands the short answer to his own question', async () => {
  const talk = [{ role: 'user', content: 'Weck mich morgen' }, { role: 'assistant', content: 'Um wie viel Uhr? Sag zum Beispiel: Weck mich morgen um 7.' }];
  expect((await ask('um 7', talk)).lines).toEqual(['OK alarm']);
  expect((await ask('Erinner mich')).lines[0]).toMatch(/^Woran soll ich dich erinnern/);
  expect((await ask('Navigier mich')).lines[0]).toMatch(/^Wohin\?/);
});
