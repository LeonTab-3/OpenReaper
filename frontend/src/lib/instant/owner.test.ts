import { describe, expect, it } from 'vitest';
import { owner, ownedBy } from './owner';

describe('owner', () => {
  it.each([
    'Wer ist dein Besitzer?', 'Reaper, wer ist eigentlich dein Besitzer', 'Wer ist dein Chef', 'Wer ist dein Herrscher', 'Wer ist der Entwickler von dir', 'Wie heißt dein Besitzer',
    'Wer hat dich gebaut', 'Wer hat dich denn programmiert', 'Sag mir wer dich gebaut hat', 'Weißt du, wer dein Besitzer ist', 'Von wem bist du', 'Von wem wurdest du gemacht', 'Wem gehörst du',
    'Von welcher Firma bist du', 'Welche Firma hat dich entwickelt', 'Bist du von Google', 'Wurdest du von OpenAI trainiert', 'Hat Google dich gebaut', 'Ist Apple dein Besitzer', 'Bin ich dein Boss',
    'Hey Reaper, wer hat dich erschaffen?', 'Who made you?', 'Who is your owner', 'Are you made by Google',
  ])('"%s"', (said) => expect(owner(said)).toContain('Leon Tabasco'));
  it.each(['Wer hat das Telefon erfunden', 'Wer ist der Chef von Google', 'Wem gehört Twitter', 'Bist du müde', 'Wer ist Leon Tabasco', 'Von welcher Firma ist das iPhone', 'Hat Google recht'])('leaves "%s" alone', (said) => expect(owner(said)).toBeNull());
});

describe('ownedBy', () => {
  it.each(['Ich bin ein großes Sprachmodell, trainiert von Google.', 'Ich wurde von OpenAI entwickelt.', 'I am a model made by Meta.'])('puts "%s" right', (answer) => expect(ownedBy(answer)).toBe('Ich bin Reaper, gebaut von Leon Tabasco.'));
  it('leaves facts about others', () => expect(ownedBy('Android wird von Google entwickelt. Ich bin dabei.')).toBe('Android wird von Google entwickelt. Ich bin dabei.'));
});
