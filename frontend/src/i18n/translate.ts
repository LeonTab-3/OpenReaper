import { DE } from './de';

/** The phone speaks German to you when German is the language you chose. English is the text in the code. */
let german = false;
export const setGerman = (on: boolean): void => {
  german = on;
};
export const isGerman = (): boolean => german;

/** The sentence in your language. Each {} takes the next value. */
export function t(english: string, ...values: (string | number)[]): string {
  const left = [...values];
  return ((german && DE[english]) || english).replace(/\{\}/g, () => String(left.shift() ?? ''));
}

/** One piece of a page: the spaces around it stay. */
export function piece(text: string): string {
  const words = text.trim();
  const found = german && words ? DE[words] : undefined;
  return found === undefined ? text : text.replace(words, () => found);
}
