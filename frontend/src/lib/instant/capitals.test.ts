import { expect, it } from 'vitest';
import { capitals } from './capitals';

it.each([
  ['Hauptstadt von Frankreich', 'Die Hauptstadt von Frankreich ist Paris.'],
  ['Was ist die Hauptstadt von der Schweiz?', 'Die Hauptstadt von der Schweiz ist Bern.'],
  ['Wie heißt die Hauptstadt der Türkei', 'Die Hauptstadt von der Türkei ist Ankara.'],
  ['was ist die hauptstadt von england', 'Die Hauptstadt von Großbritannien ist London.'],
  ['Reaper, Hauptstadt der USA', 'Die Hauptstadt von den USA ist Washington.'],
  ['Was ist Australiens Hauptstadt', 'Die Hauptstadt von Australien ist Canberra.'],
  ['Wovon ist Oslo die Hauptstadt', 'Oslo ist die Hauptstadt von Norwegen.'],
  ['Hauptstadt von Bayern', null],
  ['Welches Land ist am größten', null],
  ['Erzähl mir von Frankreich', null],
])('%s', (said, want) => expect(capitals(said)).toBe(want));
