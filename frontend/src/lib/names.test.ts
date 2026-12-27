import { expect, it } from 'vitest';

import { onlyName, toReaper } from './names';

it.each([
  ['Reaper, mach das Licht an', 'mach das Licht an'],
  ['Hey Jarvis wie spät ist es', 'wie spät ist es'],
  ['ähm reaper wie wird das Wetter', 'wie wird das Wetter'],
  ['Wie spät ist es, Reaper?', 'Wie spät ist es'],
  ['Hey Reaper!', ''],
  ['Järvis wer bist du', 'wer bist du'],
])('hears that %s is for Reaper', (said, order) => expect(toReaper(said)).toBe(order));

it.each(['Mach das Licht an', 'Der Reaperfilm läuft', ''])('%s is not', (said) => expect(toReaper(said)).toBeNull());

it('knows a call without a question', () => expect(onlyName('Hey Reaper?')).toBe(true));
