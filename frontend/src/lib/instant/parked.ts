/** "Wo steht mein Auto?" when you told him the place in words: a parking deck has no GPS. */
import { memories } from '../memory';
import { asked } from './asked';

const ASKS = /^wo (?:(?:steht|ist|parkt) (?:mein|das) auto|(?:habe? ich|hab ich) (?:geparkt|mein auto (?:geparkt|abgestellt|hingestellt)))$/i;
const PLACE = /^(?:dass )?(?:mein (?:auto|parkplatz) |ich (?:habe )?.*\b(?:geparkt|parke)\b)/i;

export function parked(said: string): string | null {
  const place = ASKS.test(asked(said)) ? memories().find((line) => PLACE.test(line)) : undefined;
  return place ? `Du hast mir gesagt: ${place.replace(/^dass /i, '').replace(/^mein/, 'Mein')}. Für den Weg sag: Bring mich zu meinem Auto.` : null;
}
