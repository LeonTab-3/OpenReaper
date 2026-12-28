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
  it.each(['Ich bin ein großes Sprachmodell, trainiert von Google.', 'Ich wurde von OpenAI entwickelt.', 'I am a model made by Meta.'])('puts "%s" right', (answer) => expect(ownedBy(answer)).toBe('Gebaut hat mich Leon Tabasco, und ihm gehöre ich.'));
  it('leaves facts about others', () => expect(ownedBy('Android wird von Google entwickelt. Ich bin dabei.')).toBe('Android wird von Google entwickelt. Ich bin dabei.'));
});

describe('other wordings', () => {
  it.each(['Wer ist der Ersteller', 'Wer ist dein Ersteller', 'Und wie heißt dein Erbauer', 'Nenn mir deinen Entwickler', 'Wer ist der Entwickler hier', 'Wer hat dich erstellt', 'Wer war das, der dich programmiert hat', 'Wie wurdest du entwickelt', 'Bist du ein Produkt', 'Bist du von einer Firma', 'Wurdest du von einem Team gebaut', 'Gehörst du jemandem'])('"%s"', (said) =>
    expect(owner(said)).toContain('Leon Tabasco'));
  it.each(['Wer ist der Besitzer von Twitter', 'Wer ist der Erfinder vom Auto', 'Wie wird Käse hergestellt', 'Hast du den Timer gemacht', 'Was hast du gemacht', 'Wer hat das Telefon entwickelt', 'Bau mir eine Website', 'Kannst du mir sagen wie Glas hergestellt wird'])('leaves "%s" alone', (said) => expect(owner(said)).toBeNull());
  it('corrects what the AI said on the iPhone', () => {
    expect(ownedBy('Ich bin ein Produkt, Boss. Ich wurde von einem Team entwickelt.')).not.toMatch(/Team|Produkt/);
    expect(ownedBy('Der Ersteller ist die Firma, Boss. Sie haben mich programmiert und ich bin dein Werkzeug.')).toBe('Gebaut hat mich Leon Tabasco, und ihm gehöre ich.');
  });
  it.each(['Ich habe dir die Seite gebaut.', 'Der Entwickler von Minecraft ist Notch.', 'Ich bin Reaper, gebaut von Leon Tabasco.', 'Google hat Android entwickelt.', 'Ich bin dein Werkzeug.'])('leaves "%s"', (said) => expect(ownedBy(said)).toBe(said));
});
