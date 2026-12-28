/** German number words, as people say them. */
const UNDER_20 = ['null', 'ein', 'zwei', 'drei', 'vier', 'fünf', 'sechs', 'sieben', 'acht', 'neun', 'zehn', 'elf', 'zwölf', 'dreizehn', 'vierzehn', 'fünfzehn', 'sechzehn', 'siebzehn', 'achtzehn', 'neunzehn'];
const TENS = ['zwanzig', 'dreißig', 'vierzig', 'fünfzig', 'sechzig', 'siebzig', 'achtzig', 'neunzig'];
/** Every number up to 99 the way Germans say it: "fünfundvierzig". */
export const NUMBERS: Record<string, number> = Object.fromEntries([
  ...UNDER_20.map((word, n) => [word, n]),
  ...TENS.flatMap((ten, t) => UNDER_20.slice(0, 10).map((word, n) => [n ? `${word}und${ten}` : ten, (t + 2) * 10 + n])),
  ...['eine', 'einen', 'einer'].map((word) => [word, 1]),
  ['anderthalb', 1.5],
  ...UNDER_20.slice(1, 10).map((word, n) => [`${word}einhalb`, n + 1.5]),
]);
/** The same words for a pattern. Listed one by one they made every timer rule thousands of letters long, and the first answer late. */
const DIGITS = UNDER_20.slice(1, 10).join('|');
export const NUMBER_WORDS = `null|${UNDER_20.slice(10).join('|')}|anderthalb|eine[nr]?|(?:(?:${DIGITS})und)?(?:${TENS.join('|')})|(?:${DIGITS})(?:einhalb)?`;
