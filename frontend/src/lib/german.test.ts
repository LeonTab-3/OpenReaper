import { afterEach, beforeEach, expect, it, vi } from 'vitest';

const phone = vi.hoisted(() => ({ ran: [] as string[] }));
vi.mock('@tauri-apps/api/core', () => ({
  Channel: class {},
  invoke: async (_: string, c: { action?: string; text?: string }) => {
    phone.ran.push(`${c.action}`);
    return { said: 'Läuft.' };
  },
}));

import { setGerman, t } from '../i18n/translate';
import type { Settings } from '../pages/ReaperPage';
import { errorText } from './brain';
import { why } from './brain';
import { wantsLook } from './look';
import { memoryCommand, memoryNote } from './memory';
import { cleanForSpeech, personaExample, systemPrompt } from './persona';
import { cameraCommand } from './phone';
import { routineCommand } from './routines';

beforeEach(() => {
  const kept = new Map<string, string>();
  vi.stubGlobal('localStorage', { getItem: (k: string) => kept.get(k) ?? null, setItem: (k: string, v: string) => void kept.set(k, v) });
  phone.ran = [];
  setGerman(true);
});
afterEach(() => setGerman(false));

it('remembers and forgets in German', () => {
  expect(memoryCommand('Was weißt du über mich?')).toMatch(/noch nichts/);
  expect(memoryCommand('Reaper, merk dir, dass ich auf Ebene 3 parke.')).toBe('Ist gemerkt.');
  expect(memoryCommand('Merke dir bitte meine Schwester heißt Asha')).toBe('Ist gemerkt.');
  expect(memoryCommand('Was hast du dir gemerkt?')).toBe('Das habe ich mir gemerkt: dass ich auf Ebene 3 parke; meine Schwester heißt Asha.');
  expect(memoryNote()).toContain('meine Schwester heißt Asha');
  expect(memoryCommand('Merk dir mein Passwort ist hallo')).toMatch(/nicht/);
  expect(memoryCommand('Vergiss, wo ich parke')).toMatch(/Ebene 3/);
  expect(memoryCommand('Vergiss alles')).toMatch(/das Einzige/);
  expect(memoryCommand('Lösche alle Erinnerungen')).toMatch(/Erledigt/);
  expect(memoryCommand('Vergiss das Gespräch')).toBeNull();
  expect(memoryCommand('Merk dir das')).toBeNull();
  expect(memoryCommand('Vergiss nicht, mich morgen anzurufen')).toBeNull();
  expect(memoryCommand('Vergiss nicht, das Auto steht am Bahnhof')).toBe('Ist gemerkt.');
});

it('puts native errors into German and keeps their number', () => {
  expect(errorText(new Error('Keychain -34018'))).toBe('Der Schlüsselbund macht gerade nicht mit (-34018).');
  expect(errorText('something odd 7')).toBe('something odd 7');
});

it.each([
  ['Kamera an', 'on'], ['Öffne bitte die Kamera', 'on'], ['Mach die Kamera aus', 'off'], ['Kamera schließen', 'off'],
  ['Öffne die Frontkamera', 'front'], ['Hintere Kamera', 'back'], ['Dreh die Kamera um', 'front'], ['Welche Kamera hat das iPhone?', null], ['Kauf mir eine Kamera', null],
])('camera: %s', (said, want) => expect(cameraCommand(said, 'back')).toBe(want));

it('changes its look only when asked to', () => {
  expect([wantsLook('Totenkopf-Modus'), wantsLook('Zurück zum Orb'), wantsLook('Humanoid-Modus')]).toEqual(['skull', 'orb', 'humanoid']);
  expect([wantsLook('Was ist ein Orb?'), wantsLook('Wie sieht ein Humanoid aus?')]).toEqual([null, null]);
});

it('makes and runs a routine in German', async () => {
  expect(await routineCommand('Wenn ich Filmabend sage, Lautstärke 40 und öffne Netflix')).toBe('Gespeichert. „Filmabend“ macht ab jetzt: Lautstärke 40 und öffne Netflix.');
  expect(await routineCommand('Filmabend')).toBe('Läuft. Läuft.');
  expect(phone.ran).toEqual(['volume', 'open']);
  expect(await routineCommand('Wenn ich nach Hause komme, Musik an')).toMatch(/„Ich bin zuhause“/);
  expect(await routineCommand('Zeig mir meine Routinen')).toBe('Du hast 2 Routinen: „Filmabend“, „Ich bin zuhause“.');
  expect(await routineCommand('Was macht die Routine Filmabend')).toMatch(/Lautstärke 40/);
  expect(await routineCommand('Lösche die Routine Filmabend')).toBe('Routine „Filmabend“ gelöscht.');
  expect(await routineCommand('Lösche alle Routinen')).toMatch(/weg/);
  expect(await routineCommand('Wenn ich groß bin, werde ich Astronaut')).toBeNull();
});

it('thinks in German and stays Reaper', () => {
  const s = { lang: 'de-DE', callMe: 'Boss', replyStyle: 'short' } as Settings;
  expect(systemPrompt(s)).toMatch(/^Du heißt Reaper[\s\S]*Antworte immer auf Deutsch[\s\S]*„Boss“/);
  expect(personaExample(s)[1].content).toMatch(/^Ich bin Reaper, Boss/);
  expect(systemPrompt({ ...s, lang: 'en-US' })).toMatch(/^Your name is Reaper/);
  expect(cleanForSpeech('Ich bin **ein großes Sprachmodell**, gebaut von meinem Schöpfer.')).toBe('Ich bin ein großes Sprachmodell, gebaut von Leon Tabasco.'.replace('ein großes Sprachmodell', 'eine künstliche Intelligenz'));
});

it('says what went wrong in German', () => {
  expect(why('Groq', new Error('429'))).toBe('Das Limit bei Groq ist gerade aufgebraucht. Versuch es später oder füge einen zweiten Schlüssel ein.');
  expect(why('Groq', new Error('418'))).toMatch(/nicht verstanden \(418\)/);
  expect(t('Not translated')).toBe('Not translated');
});
