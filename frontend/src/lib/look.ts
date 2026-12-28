import { LOOK_SAID, lookCommand } from './phone';

/** What you can ask for by voice. "default" is the one Reaper opens with, when you only switch the humanoid off. */
export type WantedLook = 'skull' | 'orb' | 'humanoid' | 'default';

const SKULL = /\b(skull|totenkopf|totenschädel|schädel)(?![a-zäöüß]*[- ]?(tattoo|knochen))/i;
const OTHER_JOB =
  /\b(what|why|how|who|when|is|are|does|do|did|explain|tell|about|search|find|play|draw|picture|photo|video|buy|was|warum|wieso|wie|wer|wann|ist|sind|erkläre?|such|suche|finde|spiele?|male?|zeichne|bild|foto|kaufe?|über|bedeutet)\b/i;

/** "Totenkopf-Modus", "switch to the skull", "orb mode": which look, or null when the sentence means something else. */
export function wantsLook(said: string): WantedLook | null {
  if (SKULL.test(said)) return said.length < 60 && !OTHER_JOB.test(said) ? 'skull' : null;
  if (GERMAN_QUESTION.test(said)) return null;
  if (/^(?:(?:hey )?reaper[\s,]+)?(?:zeig(?:e)? dich als|(?:werd(?:e)?|sei)|verwandle? dich in|mach dich zu[rm]?) (?:(?:die|der|eine[rm]?|wieder|zu[mr]?) )*(?:kugel|orb)[\s.!]*$/i.test(said.trim())) return 'orb';
  const look = lookCommand(said);
  return look === 'orb' && /human|hologram|sentinel/i.test(said) && !/\borb/i.test(said) ? 'default' : look;
}

const GERMAN_QUESTION = /\b(was|warum|wieso|wie|wer|wann|ist|sind|erkläre?|bedeutet|über)\b/i;
const GERMAN: Record<WantedLook, string> = {
  skull: 'Hier ist der Totenkopf.', orb: 'Zurück zum Orb.', humanoid: 'Ich wechsle in meine humanoide Form.', default: 'Bin wieder da.',
};
const ENGLISH: Record<WantedLook, string> = { ...LOOK_SAID, skull: 'Here is the skull.', default: 'I am back.' };
export const lookSaid = (look: WantedLook, german: boolean): string => (german ? GERMAN : ENGLISH)[look];
