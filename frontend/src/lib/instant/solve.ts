/** "3x plus 5 gleich 20": one unknown, worked out. A small AI guesses at it. */
import { asked } from './asked';

const NUMBER = '\\d+(?:[.,]\\d+)?';
const TERM = new RegExp(`([+-]?)(${NUMBER})?\\*?(x)?`, 'gi');
const SIDE = new RegExp(`^(?:[+-]?(?:${NUMBER}\\*?x|x|${NUMBER}))(?:[+-](?:${NUMBER}\\*?x|x|${NUMBER}))*$`, 'i');

type Line = { x: number; n: number };
function side(text: string): Line | null {
  if (!SIDE.test(text)) return null;
  return [...text.matchAll(TERM)].filter((m) => m[0]).reduce<Line>((sum, [, sign, digits, x]) => {
    const value = (sign === '-' ? -1 : 1) * (digits ? Number(digits.replace(',', '.')) : 1);
    return x ? { ...sum, x: sum.x + value } : { ...sum, n: sum.n + value };
  }, { x: 0, n: 0 });
}
const german = (n: number): string => n.toLocaleString('de-DE', { maximumFractionDigits: 3 }).replace('-', 'minus ');

export function solve(said: string): string | null {
  const text = asked(said)
    .replace(/^(?:(?:löse?|berechne?|was ist x(?: bei| wenn|,)?|rechne?|wie viel ist x(?: bei| wenn)?|was ist) )+(?:die gleichung )?/i, '')
    .replace(/(?:nach x )?(?: auf)?$/i, '').replace(/\bix\b/gi, 'x').replace(/\bplus\b/gi, '+').replace(/\bminus\b|[–−]/gi, '-').replace(/\bmal\b|·/gi, '*').replace(/\b(?:ist |ist gleich|gleich|ergibt)\b/gi, '=').replace(/\s+/g, '');
  if (!/x/i.test(text)) return null;
  const parts = text.split('=');
  const [left, right] = parts.length === 2 ? parts.map(side) : [null, null];
  if (!left || !right) return null;
  const [x, n] = [left.x - right.x, right.n - left.n];
  if (x === 0) return n === 0 ? 'Das stimmt für jedes x.' : 'Dafür gibt es kein x.';
  return `x ist ${german(n / x)}.`;
}
