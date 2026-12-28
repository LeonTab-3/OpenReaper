/** Which AI answers first: "Wechsel auf Groq", "Nimm deine eigene KI", and the choice in Settings. */
import { FREE, NAMES, type AiKeys, type Provider } from './brain';
import { asked } from './instant/asked';
import type { PhoneLink } from './phone';

export type FirstAi = 'own' | Provider;

/** The ones that could answer now, without the paid ones you haven't switched on. */
export const readyAis = (link: PhoneLink, pc: AiKeys, own: boolean): FirstAi[] => [
  ...(own ? (['own'] as const) : []),
  ...FREE.filter((p) => link[p] || pc[p]),
];

export function firstAi(link: PhoneLink, pc: AiKeys, own: boolean): FirstAi | null {
  const ready = readyAis(link, pc, own).filter((a) => (a === 'own' ? !link.ownOff : !link.off.includes(a)));
  if (ready.includes('own') && link.gemmaFirst) return 'own';
  if (link.paid) return null; // a paid one you switched on: it has its own switch
  return ready.find((a) => a === link.first) ?? ready.find((a) => a !== 'own') ?? ready[0] ?? null;
}

export const withFirst = (link: PhoneLink, first: FirstAi): PhoneLink =>
  first === 'own' ? { ...link, gemmaFirst: true, ownOff: false } : { ...link, gemmaFirst: false, first, paid: '', off: link.off.filter((p) => p !== first) };

const SWITCH = /^(?:(?:wechs(?:el|le)|schalt(?:e)?)(?: dich)?(?: jetzt| mal| bitte)*(?: um)? (?:auf|zu[mr]?)|(?:benutz(?:e)?|nimm|verwende|nutz(?:e)?|antworte mit|switch(?:e)? (?:to|auf|zu)|use)) (?:jetzt |bitte |mal )*(?:die |den |das |deine |your )?(.+?)(?: um)?(?: als ki| ki| ai)?$/i;
const HEARD: [RegExp, FirstAi][] = [
  [/^(?:groq|grok|grog|krok|crock?|grock)$/i, 'groq'], [/^n ?vidia$/i, 'nvidia'], [/^open ?router$/i, 'openrouter'],
  [/^(?:google|gemini)$/i, 'google'], [/^(?:eigene|own|gemma|lokale|interne|offline)$/i, 'own'],
];

/** The AI you asked for, or null when the sentence is about something else. */
export function wantsAi(said: string): FirstAi | null {
  const name = asked(said).match(SWITCH)?.[1]?.trim() ?? '';
  return HEARD.find(([words]) => words.test(name))?.[1] ?? null;
}

const OFF = /^(?:(?:schalt(?:e)?|mach(?:e)?|stell(?:e)?) (?:deine |die |meine )?(?:eigene |lokale |interne )(?:ki|ai)(?: jetzt| wieder)* (aus|ab|an|ein)|(?:deine |die |meine )?(?:eigene |lokale |interne )(?:ki|ai) (aus|ab|an|ein|ausschalten|abschalten|anschalten|einschalten)|turn (off|on) (?:your|my|the) own ai)$/i;

/** "Schalte deine eigene KI aus": false. "… an": true. Null for anything else. */
export function wantsOwn(said: string): boolean | null {
  const m = asked(said).match(OFF);
  return m ? !/^(?:aus|ab|off)/i.test(m[1] ?? m[2] ?? m[3]) : null;
}

const WHICH = /^(?:welche (?:ki|ai) antwortet(?: mir)?(?: gerade| jetzt)?|welches (?:ki[- ]?)?modell (?:benutzt|nutzt|verwendest|hast|bist|läuft)(?: du)?(?: gerade| jetzt)?|(?:mit )?welche[rn]? (?:ki|ai)(?: modell)? (?:benutzt|nutzt|verwendest|hast|antwortest|bist|läuft|ist)(?: du| an)?(?: gerade| jetzt)?(?: an)?|(?:wer|was) antwortet (?:mir )?(?:gerade|jetzt|da)?|(?:bist|läufst) du (?:gerade |jetzt )?(?:offline|online|lokal)|(?:benutzt|nutzt) du (?:gerade |jetzt )?(?:groq|deine eigene (?:ki|ai)))$/i;
export const asksAi = (said: string): boolean => WHICH.test(asked(said));

/** Which AI gets the next question. */
export function aiNow(link: PhoneLink, pc: AiKeys, own: boolean, german: boolean): string {
  const first = link.paid && !(own && link.gemmaFirst && !link.ownOff) ? link.paid : firstAi(link, pc, own);
  if (!first) return german ? 'Gerade gar keine. Befehle kann ich trotzdem. Für freie Fragen lade meine eigene KI in den Einstellungen unter KI und Schlüssel.' : 'None right now. Commands still work. For open questions load my own AI in Settings, AI and keys.';
  const name = first === 'other' ? (german ? 'deine eigene Adresse' : 'your own address') : first === 'own' ? '' : NAMES[first];
  if (first === 'own') return german ? 'Meine eigene KI. Sie läuft auf deinem Gerät, auch ohne Internet.' : 'My own AI. It runs on your device, even offline.';
  return german ? `Gerade antwortet ${name} zuerst, übers Internet. Wechseln geht mit: Nimm deine eigene KI.` : `${name} answers first, over the internet.`;
}

/** `own`: it is loaded on this phone. */
export function switchOwn(on: boolean, link: PhoneLink, pc: AiKeys, own: boolean, german: boolean): { said: string; link?: PhoneLink } {
  if (on) return own ? { link: { ...link, ownOff: false }, said: german ? 'Meine eigene KI ist wieder an.' : 'My own AI is on again.' } : switchAi('own', link, pc, own, german);
  const others = readyAis(link, pc, false).length > 0 || !!link.paid;
  const alone = german ? ' Ohne sie und ohne Schlüssel kann ich nur Befehle, keine freien Fragen.' : ' Without it and without a key I can only do commands, not answer questions.';
  return { link: { ...link, ownOff: true }, said: `${german ? 'Meine eigene KI ist aus.' : 'My own AI is off.'}${others ? '' : alone}` };
}

/** What he says, and the new choice when that AI is set up. */
export function switchAi(want: FirstAi, link: PhoneLink, pc: AiKeys, own: boolean, german: boolean): { said: string; link?: PhoneLink } {
  const name = want === 'own' ? (german ? 'meine eigene KI' : 'my own AI') : NAMES[want];
  if (readyAis(link, pc, own).includes(want)) return { link: withFirst(link, want), said: german ? `Okay, ab jetzt antwortet ${name} zuerst.` : `Okay, ${name} answers first from now on.` };
  if (want === 'own') return { said: german ? 'Meine eigene KI ist noch nicht geladen. Das geht in den Einstellungen unter KI und Schlüssel.' : 'My own AI isn’t loaded yet. Get it in Settings, AI and keys.' };
  return { said: german ? `Für ${name} fehlt mir noch dein Schlüssel. Füg ihn in den Einstellungen unter KI und Schlüssel ein.` : `I still need your key for ${name}. Add it in Settings, AI and keys.` };
}
