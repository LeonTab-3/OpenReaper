/**
 * Everyday sentences that mean a command without saying it: "Ich muss morgen um sechs raus." Understood here at once
 * and the same every time. What isn't listed goes to the AI, which can write commands too (ownAi.ts).
 */
import type { Command } from './commands';
import { notDoing } from './instant/notDoing';
import { seconds, SPAN } from './commandsDe';
import { ALARMS, wake } from './alarms';
import { person } from './people';
import { imperative, tidy } from './wording';
import { findWhen, stamp } from './when';

type Rule = [RegExp, (m: RegExpMatchArray, now: Date) => Command | null];

const remind = (text: string, now: Date): Command | null => {
  const when = findWhen(text, now);
  const what = when?.rest.replace(/^(?:dass )?ich\s+/i, '').replace(/\s+(?:muss|soll|will|darf)$/i, '').trim();
  return when && what ? { action: 'remindon', date: stamp(when.at), text: what } : null;
};
const timer = (span: string): Command | null => {
  const s = seconds(span);
  return s >= 1 && s <= 86_400 ? { action: 'timer', number: s } : null;
};

const open = (app: string): Command | null => (/^(?:die |das |den |der )?(?:tür|tor|fenster|fernseher|tv|heizung|herd|computer|pc|seite|chat|kamera|datei|termin|karte)\b/i.test(app) ? null : { action: 'open', text: app.trim() });
/** Speech writes these small, too. */
const KNOWN = /^(?:tiktok|instagram|insta|youtube|whatsapp|snapchat|spotify|netflix|facebook|telegram|discord|twitch|reddit|amazon|ebay|safari|threads)$/i;
const APP = String.raw`(?:die |das |den )?([\p{L}\p{N}][\p{L}\p{N} .+-]{1,29}?)(?:[ -]app)?`;

const RULES: Rule[] = [
  [/^mach(?:e)? (?:das |mir )?licht (an|aus)$/i, (m) => ({ action: 'torch', number: /an/i.test(m[1]) ? 1 : 0 })],
  [new RegExp(`^(?:(?:kannst|könntest) du |ich (?:will|möchte) )(?:mir )?${APP} (?:öffnen|aufmachen|starten)$`, 'iu'), (m) => open(m[1])],
  [new RegExp(`^(?:geh|gehe|wechsel|wechsle|spring) (?:auf|zu|in|rüber zu) ${APP}(?: rüber)?$`, 'iu'), (m) => (m[1].split(' ').length <= 2 && (/^\p{Lu}/u.test(m[1]) || KNOWN.test(m[1])) ? open(m[1]) : null)],
  [/^such(?:e)? (?:(?:auf|bei|in) youtube (?:nach )?(.{2,80})|(?:nach )?(.{2,80}) (?:auf|bei) youtube)$/i, (m) => ({ action: 'playthis', text: (m[1] ?? m[2]).trim() })],
  [/\b(?:display|bildschirm|handy|screen)\b.*\b(?:blendet|zu hell|viel zu hell)\b/i, () => ({ action: 'darker' })],
  [/\b(?:display|bildschirm|screen)\b.*\b(?:zu dunkel|kaum was|nichts? (?:mehr )?(?:sehen|erkennen))\b/i, () => ({ action: 'brighter' })],
  [/^(?:(?:hier |es |da )?ist (?:es |hier )?(?:hier )?(?:so |total |ganz |echt |stock ?)*(?:stock)?(?:dunkel|finster)\b.*|hier ist es (?:so |total |ganz |echt |stock ?)*(?:stock)?(?:dunkel|finster)\b.*|(?:ich |wir )?brauche?n? (?:mal |jetzt |hier )*(?:etwas |mehr )?licht(?: hier)?|ich sehe? (?:hier )?(?:gar )?(?:nix|nichts))$/i, () => ({ action: 'torch', number: 1 })],
  [new RegExp(`\\b(?:muss|müssen|braucht|brauchen|sollen?)\\b.*?\\b${SPAN}\\b.*?(?:kochen|ziehen|backen|garen|ruhen|in den ofen|im ofen|sag (?:mir )?bescheid|erinner)`, 'iu'), (m) => timer(m[1])],
  [/^(?=.*\b(?:aufstehen|aufwachen|raus|hoch)\b)(?:ich muss|(?:morgen|übermorgen|um|am)\b.*\bmuss ich)\b(.*)$/i, (m, now) => wake(m[0].replace(/\b(?:aufstehen|aufwachen|raus|hoch)\b.*$/i, ''), now)],
  [/^(?:vergiss (?:bitte )?nicht|denk (?:bitte )?(?:dran|daran)|ich darf nicht vergessen|merk dir)[:,]? (.{4,160})$/i, (m, now) => remind(m[1], now)],
  [/^(?:(?:es|das|die musik|du|der ton|das handy) ?(?:ist|bist)? ?(?:mir )?(?:viel |echt |ganz |etwas |ein bisschen )*zu laut)$/i, () => ({ action: 'quieter' })],
  [/^(?:(?:es|das|die musik|du|der ton|das handy) ?(?:ist|bist)? ?(?:mir )?(?:viel |echt |ganz |etwas |ein bisschen )*zu leise)$/i, () => ({ action: 'louder' })],
  [/^(?:kannst du |könntest du |mach )(?:bitte |mal )*(?:das |die |den )?(?:handy|musik|ton|dich|iphone)? ?(?:bitte |mal |etwas |ein bisschen )*(lauter|leiser)(?: machen| stellen| reden| sprechen)?(?:,.*)?$/i, (m) => ({ action: /lauter/i.test(m[1]) ? 'louder' : 'quieter' })],
  [/^(?:ich (?:will|möchte|würde gerne?|hab(?:e)? (?:lust|bock) auf)|lass(?: uns)?|spiel(?:e)?)\b(?: mal| gerne?| jetzt)* (?:was|etwas|ein lied|einen song|musik) von (.{2,60}?)(?: hören| an)?$/i, (m) => ({ action: 'playthis', text: m[1].trim() })],
  [/^wo geht(?:['’ ]?s| es) (?:hier )?(?:nach|zu[mr]?) (.{2,80})$/i, (m) => ({ action: 'route', text: m[1].trim() })],
  [/^mach(?:e)? (?!.*\b(?:licht|musik|dich|dir|mir|uns|ein|eine|einen|was)\b)(?:die |das |den )?([\p{L}\p{N} .+-]{2,30}?) auf$/iu, (m) => ({ action: 'open', text: m[1].trim() })],
];

const QUESTION = /^(?:was|wer|wie|warum|wieso|weshalb|wann|welche[rsn]?|ist|sind|muss|soll|darf|kann ich)\b/i;

const CALLED = /^(?:(?:hey|ok|okay)\s+)?(?:(?:reaper|jarvis|boss)[\s,.!]+)?/i;

export function intent(said: string, now = new Date()): Command | null {
  if (notDoing(said)) return null;
  const text = tidy(said.trim().replace(CALLED, '')).replace(CALLED, '').replace(/[\s.!?]+$/, '');
  if (text.length > 160) return withPerson(text, now);
  const plain = text.replace(/\s*\b(?:bitte|mal)\b/gi, '').trim();
  for (const [pattern, act] of QUESTION.test(text) ? ALARMS : [...ALARMS, ...RULES]) {
    const m = plain.match(pattern);
    const command = m && act(m, now);
    if (command) return { ...command, lang: 'de' };
  }
  if (QUESTION.test(text)) return null;
  const other = imperative(text);
  return withPerson(plain, now) ?? (other ? intent(other, now) : null);
}

const withPerson = (text: string, now: Date): Command | null => {
  const about = person(text, now);
  return about && { ...about, lang: 'de' };
};
