/** "Sprich langsamer", "Antworte kürzer": changes his own settings. */
import { cleanName } from '../callMe';
import { asked, big } from './asked';

export type Manner = { rate?: number; replyStyle?: 'short' | 'detailed'; callMe?: string; autoListen?: boolean; said: string };
const [SLOWEST, FASTEST, STEP] = [0.7, 1.5, 0.15];

const DEAF = /^(?:hör(?:e)? (?:auf (?:zu ?zuhören|mich abzuhören|mitzuhören)|(?:mir )?nicht mehr zu)|(?:schalt(?:e)?|mach(?:e)?) dich (?:aus|ab)|geh schlafen|mikro(?:fon)? aus)$/i;

export function manner(said: string, rate: number): Manner | null {
  const text = asked(said);
  const speed = text.match(/^(?:sprich|rede?|sprech|lies|lese)(?: (?:etwas|ein bisschen|viel|noch))* (schneller|langsamer|normal)(?: mit mir)?$/i)?.[1]?.toLowerCase();
  if (speed) {
    const next = speed === 'normal' ? 1.05 : Math.min(FASTEST, Math.max(SLOWEST, Math.round((rate + (speed === 'schneller' ? STEP : -STEP)) * 100) / 100));
    if (next === rate) return { said: speed === 'normal' ? 'Das ist schon mein normales Tempo.' : 'Mehr geht nicht.' };
    return { rate: next, said: speed === 'normal' ? 'Normales Tempo.' : `Okay, ich rede ${speed}.` };
  }
  const name = text.match(/^nenn(?:e)? mich (?:ab jetzt |bitte )?(\p{L}[\p{L} -]{1,20})$/iu)?.[1];
  if (name) return { callMe: big(cleanName(name, 'Boss')), said: `Okay, ${big(cleanName(name, 'Boss'))}.` };
  if (/^(?:vergiss (?:meinen|den) namen|nenn(?:e)? mich nicht (?:mehr )?(?:so|\p{L}+))$/iu.test(text)) return { callMe: 'Boss', said: 'Okay, dann bleibst du für mich Boss.' };
  if (DEAF.test(text)) return { autoListen: false, said: 'Okay, ich höre nicht mehr zu. Tipp mich an, wenn du mich brauchst.' };
  if (/^(?:hör(?:e)? (?:mir )?(?:immer|dauerhaft|ab jetzt) zu|immer zuhören|hör(?:e)? (?:mir )?wieder zu|wach (?:wieder )?auf|mikro(?:fon)? an)$/i.test(text)) return { autoListen: true, said: 'Ab jetzt höre ich immer zu. Sag einfach Reaper.' };
  if (/^(?:rede?|laber|quatsch|sprich) (?:nicht so viel|weniger|kürzer)$/i.test(text)) return { replyStyle: 'short', said: 'Okay, ab jetzt kurz.' };
  const length = text.match(/^(?:antworte|antwort|fass dich|erklär(?:e)?)(?: mir)?(?: (?:etwas|ab jetzt|immer|bitte|alles))* (kürzer|kurz|ausführlicher|ausführlich|länger|genauer)$/i)?.[1];
  if (!length) return null;
  return /^kurz|^kürz/i.test(length) ? { replyStyle: 'short', said: 'Okay, ab jetzt kurz.' } : { replyStyle: 'detailed', said: 'Okay, ab jetzt ausführlicher.' };
}
