/** Pollen and how clean the air is, from Open-Meteo: free, no key. */
import type { Spot } from '../weather';

export type AirAsked = { about: 'pollen' | 'air'; place: string };
type Air = Record<string, number | null | undefined>;

const WHERE = String.raw`(?: (?:in|für|bei) (?!der |den |dem )(\p{L}[\p{L} .'-]{1,40}?))?(?: (?:heute|gerade|jetzt|draußen|aktuell))*`;
const POLLEN = new RegExp(`^(?:(?:wie (?:ist|stark ist|hoch ist)|gibt es) (?:heute |gerade )?(?:der |viele? )?)?(?:pollen(?:flug|belastung|warnung)?|fliegen (?:heute |gerade )?(?:viele )?pollen)${WHERE}$`, 'iu');
const AIR = new RegExp(`^(?:(?:wie (?:ist|gut ist)) (?:heute |gerade )?(?:die )?)?(?:luftqualität|luftverschmutzung|feinstaub(?:belastung)?|ist die luft (?:heute |gerade )?(?:gut|schlecht|sauber))${WHERE}$`, 'iu');
const KINDS: [key: string, name: string][] = [['birch_pollen', 'Birkenpollen'], ['grass_pollen', 'Gräserpollen'], ['alder_pollen', 'Erlenpollen'], ['mugwort_pollen', 'Beifußpollen'], ['ragweed_pollen', 'Ambrosiapollen'], ['olive_pollen', 'Olivenpollen']];
const [FEW, SOME, MANY] = [1, 10, 50]; // grains in a cubic metre
const INDEX: [below: number, said: string][] = [[20, 'gut'], [40, 'in Ordnung'], [60, 'mäßig'], [80, 'schlecht'], [100, 'sehr schlecht'], [Infinity, 'extrem schlecht']];

export function airAsked(text: string): AirAsked | null {
  const plain = text.trim().replace(/[\s.!?]+$/, '');
  const pollen = plain.match(POLLEN);
  const m = pollen ?? plain.match(AIR);
  return m && { about: pollen ? 'pollen' : 'air', place: m[1] ?? '' };
}

const listed = (words: string[]): string => (words.length > 1 ? `${words.slice(0, -1).join(', ')} und ${words[words.length - 1]}` : words[0]);

/** Null when the service has no values there: pollen are only counted in Europe. */
export function airSaid(about: AirAsked['about'], name: string, now: Air): string | null {
  if (about === 'air') {
    const index = now.european_aqi;
    if (typeof index !== 'number') return null;
    const dust = typeof now.pm2_5 === 'number' ? `, Feinstaub bei ${Math.round(now.pm2_5)} Mikrogramm` : '';
    return `In ${name} ist die Luft ${INDEX.find(([below]) => index < below)?.[1]}. Der Index steht bei ${Math.round(index)}${dust}.`;
  }
  const known = KINDS.flatMap(([key, kind]) => (typeof now[key] === 'number' ? [{ kind, count: now[key] as number }] : []));
  if (!known.length) return null;
  const flying = known.filter(({ count }) => count >= FEW).sort((a, b) => b.count - a.count).slice(0, 3);
  if (!flying.length) return `In ${name} fliegen gerade kaum Pollen.`;
  return `In ${name} fliegen gerade ${listed(flying.map(({ kind, count }) => `${count >= MANY ? 'viele' : count >= SOME ? 'einige' : 'wenige'} ${kind}`))}.`;
}

export async function airAt(spot: Spot, signal: AbortSignal): Promise<Air> {
  const answer = await fetch(`https://air-quality-api.open-meteo.com/v1/air-quality?latitude=${spot.latitude}&longitude=${spot.longitude}&current=european_aqi,pm2_5,${KINDS.map(([key]) => key).join(',')}&timezone=auto`, { signal });
  if (!answer.ok) throw new Error(`air ${answer.status}`);
  return ((await answer.json()) as { current?: Air }).current ?? {};
}
