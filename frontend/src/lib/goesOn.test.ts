import { expect, it } from 'vitest';
import { completed } from './completed';
const after = (prev: string) => [{ role: 'user', text: prev }, { role: 'ultron', text: 'Okay.' }];
it.each([
  ['Setz Milch auf die Einkaufsliste', 'und Eier', 'Setz Eier auf die Einkaufsliste'], ['Setz Milch auf die Einkaufsliste', 'Und noch Butter und Käse', 'Setz Butter und Käse auf die Einkaufsliste'],
  ['Mach das Licht an', 'wieder aus', 'Mach das Licht aus'], ['Wie sagt man Hallo auf Spanisch', 'und auf Französisch', 'Wie sagt man Hallo auf Französisch'],
  ['Reaper, wie spät ist es in Tokio?', 'Und in New York?', 'Wie spät ist es in New York'], ['Was ist die Hauptstadt von Spanien', 'und von Italien', 'Was ist die Hauptstadt von Italien'],
  ['Wie viele Einwohner hat Italien', 'und Spanien', 'Wie viele Einwohner hat Spanien'], ['Wer ist Messi', 'Und Ronaldo?', 'Wer ist Ronaldo'],
])('"%s", then "%s"', (prev, said, whole) => expect(completed(said, after(prev))).toBe(whole));
it('goes on more than once', () => expect(completed('und in Tokio', [...after('Wie spät ist es in Rom'), ...after('und in Paris')])).toBe('Wie spät ist es in Tokio'));
it('leaves the rest alone', () => {
  for (const [prev, said] of [['Schreib Max ich bin in Köln', 'und in Berlin'], ['Ruf Max an', 'und Lisa'], ['Erzähl einen Witz', 'und Eier'], ['Spiel Musik', 'wieder aus'], ['Wie wird das Wetter', 'und morgen'], ['Wer ist Messi', 'und warum']]) expect(completed(said, after(prev)), said).toBe(said);
});
