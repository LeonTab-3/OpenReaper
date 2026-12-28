import { beforeEach, expect, it, vi } from 'vitest';
import { intent } from './intent';
import { chain } from './chain';
import { standard } from './slang';

beforeEach(() => {
  vi.stubGlobal('localStorage', { getItem: () => null, setItem: () => undefined });
  vi.stubGlobal('navigator', { userAgent: 'ReaperIOS/2.11.0', language: 'de-DE' });
});
const written = (raw: string) => { const said = standard(raw); const c = chain(said)?.[0] ?? intent(said); return c?.action === 'message' ? `${c.who}: ${c.text}` : c; };
it.each([
  ['Schreib Tim wo bist du', 'Tim: Wo bist du?'], ['Schreib Lisa kommst du heute', 'Lisa: Kommst du heute?'], ['Schreib Max wie wars gestern', 'Max: Wie wars gestern?'], ['Schreib Max wie geht es dir', 'Max: Wie geht es dir?'],
  ['Schreib Max wann kommst du Fragezeichen', 'Max: Wann kommst du?'], ['Schreib Max ich freu mich Ausrufezeichen', 'Max: Ich freu mich!'], ['Schreib Max ja Komma ich komme', 'Max: Ja, ich komme'],
  ['Schreib Max wann du kommst ist mir egal', 'Max: Wann du kommst ist mir egal'], ['Schreib Max hast du gut gemacht', 'Max: Hast du gut gemacht'], ['Schreib Max du bist toll', 'Max: Du bist toll'],
  ['Schreib der Klasse dass morgen frei ist', 'Klasse: Morgen ist frei'], ['Schreib Max dass heute Training ist', 'Max: Heute ist Training'], ['Schreib Max dass am Montag die Schule ausfällt', 'Max: Am Montag fällt die Schule aus'],
  ['Schreib Max ob er Zeit hat und ob er Lisa mitbringt', 'Max: Hast du Zeit? Bringst du Lisa mit?'], ['Schreib Max wann er kommt und was er mitbringt', 'Max: Wann kommst du? Was bringst du mit?'],
  ['Schreib Tim mit Smiley ich freu mich', 'Tim: Ich freu mich 😊'],
  ['Wünsch Mama ein frohes neues Jahr', 'Mama: Ich wünsche dir ein frohes neues Jahr!'], ['Wünsch Oma und Opa einen guten Rutsch', 'Oma und Opa: Ich wünsche euch einen guten Rutsch!'],
  ['Entschuldige dich bei Lisa', 'Lisa: Tut mir leid!'], ['Entschuldige dich bei Lisa für gestern', 'Lisa: Tut mir leid für gestern!'],
])('%s', (said, text) => expect(written(said)).toBe(text));
