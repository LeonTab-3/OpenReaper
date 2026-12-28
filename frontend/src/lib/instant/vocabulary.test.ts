import { beforeEach, expect, it, vi } from 'vitest';
import { instant } from '.';
import { endsLesson, translated, vocabulary } from './vocabulary';

const first = () => 0;
beforeEach(() => {
  const kept = new Map<string, string>();
  vi.stubGlobal('localStorage', { getItem: (k: string) => kept.get(k) ?? null, setItem: (k: string, v: string) => void kept.set(k, v) });
});
const say = (text: string) => instant(text, 'Boss')?.text ?? null;

it.each([['Lern mit mir Vokabeln', 'dog'], ['Vokabeltrainer', 'dog'], ['Frag mich spanische Vokabeln ab', 'el perro'], ['Vokabeln auf Französisch', 'le chien']])('%s asks %s', (text, word) => {
  expect(vocabulary(text, first)?.text).toContain(`Was heißt „${word}“?`);
});
it('counts right and wrong answers and goes on by itself', () => {
  vocabulary('Englisch Vokabeln', first);
  expect(vocabulary('Der Hund', first)?.text).toBe('Richtig. Was heißt „cat“?');
  expect(say('Kartoffel')).toMatch(/^„cat“ heißt Katze\. Was heißt/);
  expect(say('Weiß ich nicht')).toMatch(/heißt .+ Was heißt/);
  expect(say('Stopp')).toBe('1 von 3 richtig. Morgen sitzt es besser.');
  expect(say('Kartoffel')).toBeNull();
});
it('leaves other things alone while it asks', () => {
  vocabulary('Vokabeln', first);
  expect(String(say('Danke'))).not.toMatch(/heißt/);
  expect(String(say('Warum ist der Himmel eigentlich so blau heute'))).not.toMatch(/heißt/);
});
it('makes room for the other games', () => {
  vocabulary('Vokabeln', first);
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
  vocabulary('Vokabeln', first);
  expect(endsLesson('Stopp!')).toBe(true);
  expect(endsLesson('Warte')).toBe(false);
  say('Stopp');
  expect(endsLesson('Stopp')).toBe(false);
});
