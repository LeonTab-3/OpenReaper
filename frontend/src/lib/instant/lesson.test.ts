import { beforeEach, expect, it, vi } from 'vitest';
import { instant } from '.';
import { endsLesson, lesson } from './lesson';
import { translated } from './vocabulary';

const first = () => 0;
beforeEach(() => {
  const kept = new Map<string, string>();
  vi.stubGlobal('localStorage', { getItem: (k: string) => kept.get(k) ?? null, setItem: (k: string, v: string) => void kept.set(k, v) });
});
const say = (text: string) => instant(text, 'Boss')?.text ?? null;

it.each([['Lern mit mir Vokabeln', 'dog'], ['Vokabeltrainer', 'dog'], ['Frag mich spanische Vokabeln ab', 'el perro'], ['Vokabeln auf Französisch', 'le chien']])('%s asks %s', (text, word) => {
  expect(lesson(text, first)?.text).toContain(`Was heißt „${word}“?`);
});
it('counts right and wrong answers and goes on by itself', () => {
  lesson('Englisch Vokabeln', first);
  expect(lesson('Der Hund', first)?.text).toBe('Richtig. Was heißt „cat“?');
  expect(say('Kartoffel')).toMatch(/^„cat“ heißt Katze\. Was heißt/);
  expect(say('Weiß ich nicht')).toMatch(/heißt .+ Was heißt/);
  expect(say('Stopp')).toBe('1 von 3 richtig. Morgen sitzt es besser.');
  expect(say('Kartoffel')).toBeNull();
});
it('leaves other things alone while it asks', () => {
  lesson('Vokabeln', first);
  expect(String(say('Danke'))).not.toMatch(/heißt/);
  expect(String(say('Warum ist der Himmel eigentlich so blau heute'))).not.toMatch(/heißt/);
});
it('makes room for the other games', () => {
  lesson('Vokabeln', first);
  expect(say('Galgenmännchen')).toContain('Buchstaben');
  expect(String(say('E'))).not.toContain('heißt');
});
it('translates the words it knows both ways', () => {
  expect(translated('Was heißt Hund auf Englisch')).toBe('Hund heißt auf Englisch: dog.');
  expect(translated('Was heißt water auf Deutsch')).toBe('„Water“ heißt Wasser.');
  expect(translated('Was heißt Kugelschreiber auf Englisch')).toBeNull();
});
it('a stop word belongs to the lesson only while it runs', () => {
  expect(endsLesson('Stopp')).toBe(false);
  lesson('Vokabeln', first);
  expect(endsLesson('Stopp!')).toBe(true);
  expect(endsLesson('Warte')).toBe(false);
  say('Stopp');
  expect(endsLesson('Stopp')).toBe(false);
});

it('trains mental arithmetic', () => {
  const ask = lesson('Lass uns Kopfrechnen üben', () => 0.99)?.text ?? '';
  expect(ask).toBe('Kopfrechnen. Mit „Stopp“ hören wir auf. 10 mal 10?');
  expect(say('100')).toMatch(/^Richtig\. \d+ \p{L}+ \d+\?$/u);
  expect(say('999')).toMatch(/^Es sind \d+\./);
  expect(lesson('Frag mich das Einmaleins ab', first)?.text).toContain('2 mal 2?');
  expect(say('vier')).toMatch(/^Richtig/);
});
it('trains capitals', () => {
  expect(lesson('Hauptstädte Quiz', first)?.text).toContain('Hauptstadt von Deutschland?');
  expect(lesson('Berlin', first)?.text).toBe('Richtig. Hauptstadt von Frankreich?');
  expect(say('Marseille')).toMatch(/^Es ist Paris\./);
});
