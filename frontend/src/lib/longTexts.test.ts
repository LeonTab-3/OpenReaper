import { expect, it, vi } from 'vitest';
import { chain } from './chain';
import { instant } from './instant';
import { manner } from './instant/manner';
import { intent } from './intent';
import { memoryCommand } from './memory';
import { quick } from './quick';
import { wants } from './skills';
import { standard } from './slang';
import { tip } from './tips';
import { cleanForSpeech } from './persona';
import { nextClause } from './clauses';
import { wantsShow } from './windows/show';

vi.stubGlobal('localStorage', { getItem: () => null, setItem: () => undefined });
const STORY = 'Ich habe heute in der Schule einen langen Aufsatz über das Klima geschrieben und dann noch mit Max um 5 Uhr telefoniert, weil er morgen nicht kommen kann und Mama das wissen wollte. ';
const TEXTS: Record<string, string> = {
  story: STORY.repeat(12), message: `Schreib Max ${STORY.repeat(8)}`, timers: `Timer ${'und 5 Minuten '.repeat(150)}`, spaces: `mach ${' '.repeat(3000)}an`, pleases: 'bitte '.repeat(600),
  sums: `Was ist ${'1 + '.repeat(500)}1`, names: `Ruf ${'Anna '.repeat(300)}an`, stars: '*'.repeat(3000), links: '[a]('.repeat(1000), fences: '```js\n'.repeat(400), headings: '# ä. '.repeat(700), letters: 'a'.repeat(5000), digits: '7'.repeat(4000),
};
const READERS: Record<string, (text: string) => unknown> = {
  standard, intent, wants, tip, wantsShow, memoryCommand, cleanForSpeech, chain: (s) => chain(s, new Date(), false), manner: (s) => manner(s, 1), instant: (s) => instant(s, 'Boss'), quick: (s) => quick(s, true), nextClause: (s) => nextClause(s, false),
};
const LONGEST_MS = 1000; // generous: machines that test are slow. A pattern that explodes takes minutes.

it.each(Object.keys(TEXTS))('a pasted text never freezes him: %s', (name) => {
  for (const [reader, read] of Object.entries(READERS)) {
    const from = performance.now();
    read(TEXTS[name]);
    expect(performance.now() - from, reader).toBeLessThan(LONGEST_MS);
  }
});
