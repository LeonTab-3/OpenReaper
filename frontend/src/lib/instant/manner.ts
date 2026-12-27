/** "Sprich langsamer", "Antworte kürzer": changes his own settings. */
import { asked } from './asked';

export type Manner = { rate?: number; replyStyle?: 'short' | 'detailed'; said: string };
const [SLOWEST, FASTEST, STEP] = [0.7, 1.5, 0.15];

export function manner(said: string, rate: number): Manner | null {
  const text = asked(said);
  const speed = text.match(/^(?:sprich|rede|sprech|lies|lese)(?: (?:etwas|ein bisschen|viel|noch))* (schneller|langsamer|normal)(?: mit mir)?$/i)?.[1]?.toLowerCase();
  if (speed) {
    const next = speed === 'normal' ? 1.05 : Math.min(FASTEST, Math.max(SLOWEST, Math.round((rate + (speed === 'schneller' ? STEP : -STEP)) * 100) / 100));
    if (next === rate) return { said: speed === 'normal' ? 'Das ist schon mein normales Tempo.' : 'Mehr geht nicht.' };
    return { rate: next, said: speed === 'normal' ? 'Normales Tempo.' : `Okay, ich rede ${speed}.` };
  }
  if (/^(?:rede|laber|quatsch|sprich) nicht so viel$/i.test(text)) return { replyStyle: 'short', said: 'Okay, ab jetzt kurz.' };
  const length = text.match(/^(?:antworte|antwort|fass dich|erklär(?:e)?)(?: mir)?(?: (?:etwas|ab jetzt|immer|bitte|alles))* (kürzer|kurz|ausführlicher|ausführlich|länger|genauer)$/i)?.[1];
  if (!length) return null;
  return /^kurz|^kürz/i.test(length) ? { replyStyle: 'short', said: 'Okay, ab jetzt kurz.' } : { replyStyle: 'detailed', said: 'Okay, ab jetzt ausführlicher.' };
}
