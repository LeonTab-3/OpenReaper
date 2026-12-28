/** "Ist heute Vollmond?": counted from a known new moon. Right to about half a day. */
import { asked } from './asked';
import { onDay } from './dates';

const MONTH_DAYS = 29.530588853;
const NEW_MOON = Date.UTC(2000, 0, 6, 18, 14);
const DAY_MS = 86_400_000;
const NAMES = ['Neumond', 'zunehmende Sichel', 'zunehmender Halbmond', 'zunehmender Mond, bald voll', 'Vollmond', 'abnehmender Mond', 'abnehmender Halbmond', 'abnehmende Sichel'];

/** 0 is new, half a month is full. */
export const moonAge = (at: Date): number => {
  const days = (at.getTime() - NEW_MOON) / DAY_MS;
  return ((days % MONTH_DAYS) + MONTH_DAYS) % MONTH_DAYS;
};
const nextAt = (age: number, now: Date): Date => new Date(now.getTime() + ((age - moonAge(now) + MONTH_DAYS) % MONTH_DAYS) * DAY_MS);

export function moon(said: string, now = new Date()): string | null {
  const text = asked(said);
  const which = text.match(/^(?:wann ist (?:der )?(?:nächste[rn]? |wieder )?|ist (?:heute|heute nacht|gerade) |nächster )(voll|neu)mond$/i)?.[1];
  if (which) {
    const target = /voll/i.test(which) ? MONTH_DAYS / 2 : 0;
    const next = nextAt(target, now);
    const isToday = next.toDateString() === now.toDateString() || new Date(next.getTime() - MONTH_DAYS * DAY_MS).toDateString() === now.toDateString();
    const name = target ? 'Vollmond' : 'Neumond';
    if (isToday) return `Ja, heute ist ${name}.`;
    return `${/^ist/i.test(text) ? 'Nein. ' : ''}Der nächste ${name} ist ${onDay(next)}, plus minus einen Tag.`;
  }
  if (!/^(?:welche mondphase (?:ist|haben wir)(?: heute| gerade)?|mondphase|wie steht der mond(?: heute)?)$/i.test(text)) return null;
  return `Gerade: ${NAMES[Math.round((moonAge(now) / MONTH_DAYS) * NAMES.length) % NAMES.length]}.`;
}
