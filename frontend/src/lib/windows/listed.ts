import { t } from '../../i18n/translate';
import { MOST_WINDOWS, type Win } from './window';

/** For the small AI on the phone: a plain list it can write at once, instead of windows as JSON, which takes it minutes. */
export const asList = (question: string, german: boolean): string =>
  `${question}\n\n${german ? '(Antworte als nummerierte Liste mit höchstens 6 Punkten, jeder in einer Zeile so: 1. Kurzer Name: ein kurzer Satz. Kein Befehl.)' : '(Answer as a numbered list of at most 6 points, each on one line like this: 1. Short name: one short sentence. No command.)'}`;

const POINT = /^\s*(?:[-*•]\s*)?\d{1,2}[.)]\s+(.+)$/;
const NAMED = /^(.{2,48}?)(?::| [–—-]) +(.+)$/;
const LONGEST_TEXT = 320;

/** Every point of a numbered list as its own window, also while the answer is still being written. */
export function windowsFromList(answer: string): Win[] {
  const points = answer.replace(/[*_`#]/g, '').split('\n').flatMap((line) => line.match(POINT)?.[1].trim() ?? []);
  return points.slice(0, MOST_WINDOWS).flatMap((point, i) => {
    const [, name, text] = point.match(NAMED) ?? [];
    return point.length < 4 ? [] : [{ title: name ?? `${i + 1}`, tag: t('AI'), text: (text ?? point).slice(0, LONGEST_TEXT) }];
  });
}
