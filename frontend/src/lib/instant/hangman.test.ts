import { beforeEach, describe, expect, it, vi } from 'vitest';
import { hangman } from './hangman';
import { quiz } from './quiz';

const first = (): number => 0; // the first word: TOTENKOPF
beforeEach(() => {
  const kept = new Map<string, string>();
  vi.stubGlobal('localStorage', { getItem: (k: string) => kept.get(k) ?? null, setItem: (k: string, v: string) => void kept.set(k, v) });
});
const start = () => hangman('Lass uns Galgenmännchen spielen', first);

describe('hangman', () => {
  it('starts with an empty word', () => {
    expect(start()).toEqual({ text: '_ _ _ _ _ _ _ _ _ (9 Buchstaben)', aloud: 'Ich denke an ein Wort mit 9 Buchstaben. Du hast 8 Fehlversuche. Sag einen Buchstaben, am besten so: E wie Emil.' });
  });
  it('fills in a letter and says where it is', () => {
    start();
    expect(hangman('E wie Emil')).toEqual({ text: '_ _ _ E _ _ _ _ _', aloud: 'E ist drin, an Stelle 4.' });
    expect(hangman('Buchstabe T')).toEqual({ text: 'T _ T E _ _ _ _ _', aloud: 'T ist drin, an Stelle 1 und 3.' });
  });
  it('hears letters the way speech writes them', () => {
    start();
    expect(hangman('eff')?.text).toBe('_ _ _ _ _ _ _ _ F');
    expect(hangman('ein Ka')?.text).toBe('_ _ _ _ _ K _ _ F');
  });
  it('counts what is wrong, and a letter only once', () => {
    start();
    expect(hangman('X')?.aloud).toBe('X ist nicht drin. Noch 7 Fehlversuche.');
    expect(hangman('X')?.aloud).toBe('X hattest du schon.');
  });
  it('is won with the word or the last letter', () => {
    start();
    expect(hangman('Totenkopf')?.aloud).toBe('Richtig, TOTENKOPF! Du lebst noch. Noch eine Runde?');
    expect(hangman('Totenkopf')).toBeNull();
    expect(hangman('Noch eine Runde', first)?.text).toContain('9 Buchstaben');
    for (const letter of ['T', 'O', 'E', 'N', 'K', 'P']) hangman(letter);
    expect(hangman('F')?.aloud).toContain('Du lebst noch');
  });
  it('is lost after eight, and ends when you give up', () => {
    start();
    for (const letter of ['X', 'Y', 'Z', 'Q', 'W', 'A', 'I']) hangman(letter);
    expect(hangman('U')?.aloud).toBe('Vorbei, du hängst. Es war TOTENKOPF. Noch eine Runde?');
    start();
    expect(hangman('Ich gebe auf')?.aloud).toBe('Es war TOTENKOPF. Noch eine Runde?');
  });
  it('lets everything else through', () => {
    expect(hangman('E')).toBeNull();
    start();
    for (const said of ['Wie wird das Wetter', 'Ruf Mama an', 'Danke']) expect(hangman(said)).toBeNull();
    quiz('Quiz');
    expect(hangman('A')).toBeNull();
  });
});
