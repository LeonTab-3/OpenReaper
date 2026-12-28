import { beforeEach, expect, it, vi } from 'vitest';

const kept = vi.hoisted(() => ({ lines: [] as string[] }));
vi.mock('../memory', async (all) => ({ ...(await all<object>()), memories: () => kept.lines }));
import { toldMe } from './toldMe';

beforeEach(() => { kept.lines = ['der Schlüssel liegt bei Oma', 'dass Lisa keine Nüsse mag', 'Ich wohne in Köln', 'ich habe am Montag Training', 'Lisa hat am 3. März Geburtstag', 'Mein Hund heißt Rex']; });

it.each([
  ['Wo liegt der Schlüssel?', 'Du hast mir gesagt: der Schlüssel liegt bei Oma.'],
  ['Reaper, wo ist mein Schlüssel', 'Du hast mir gesagt: der Schlüssel liegt bei Oma.'],
  ['Was mag Lisa nicht', 'Du hast mir gesagt, dass Lisa keine Nüsse mag.'],
  ['Wann habe ich Training', 'Du hast mir gesagt: ich habe am Montag Training.'],
  ['Was weißt du über Lisa', 'Du hast mir gesagt, dass Lisa keine Nüsse mag; Lisa hat am 3. März Geburtstag.'],
])('%s', (question, answer) => expect(toldMe(question)).toBe(answer));

it.each(['Wo ist Köln', 'Was weißt du über mich', 'Wo ist der Hund', 'Was weißt du über Napoleon', 'Wann ist Weihnachten', 'Wer ist Max', 'Wo ist die nächste Tankstelle'])('leaves "%s" to others', (question) => expect(toldMe(question)).toBeNull());
