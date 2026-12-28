/** "Öffne deine Einstellungen", "Zeig die Stimmen", "Was kann ich sagen?": Reaper's own pages by voice. */
import type { SettingsPage } from '../components/PhoneSettings';
import { asked } from './instant/asked';

const OPEN = '(?:(?:öffne|zeige?(?: mir)?|geh (?:in|zu)|mache?|ich will (?:in|zu)) )?';
const YOURS = '(?:deine[nr]?|die|den|eigene[n]?|reapers?)?';
const PAGES: [RegExp, SettingsPage, string][] = [
  [new RegExp(`^${OPEN}${YOURS} ?(?:ki|schlüssel|api[- ]?key)s?(?:[- ]?(?:einstellungen|seite))?(?: auf)?$`, 'i'), 'ai', 'Hier stellst du ein, welche KI zuerst antwortet.'],
  [new RegExp(`^${OPEN}${YOURS} ?(?:stimmen?)(?:[- ]?(?:einstellungen|auswahl))?(?: auf)?$|^(?:(?:ich will |gib mir |nimm |mach )?(?:ei?ne )?andere stimme(?: bitte)?|(?:ändere?|wechsle?|wechsel) (?:deine |die )?stimme)$`, 'i'), 'voice', 'Hier sind meine Stimmen.'],
  [new RegExp(`^${OPEN}${YOURS} ?(?:aussehen|design)(?:[- ]?einstellungen)?$`, 'i'), 'look', 'Hier änderst du mein Aussehen.'],
  [/^(?:was kann ich (?:dir |alles )*sagen|welche befehle (?:gibt es|kennst du)|zeige?(?: mir)? (?:alle |die |deine )*(?:befehle|kommandos|beispiele|anleitung|hilfe)|anleitung)$/i, 'help', 'Hier steht, was du sagen kannst.'],
  [new RegExp(`^${OPEN}(?:deine |reapers? |die (?=app|einstellungen von))(?:app[- ]?)?einstellungen(?: von (?:dir|reaper))?(?: auf)?$|^einstellungen$`, 'i'), 'menu', 'Hier sind meine Einstellungen.'],
];
const NEEDS_VERB = /^(?:ki|schlüssel|stimmen?|aussehen|design|die ki)$/i;
const CLOSE = /^(?:schließe?|mach) (?:deine |die )?einstellungen(?: zu| wieder zu)?$/i;

export type OwnPage = { page: SettingsPage | null; said: string };
/** The page to show, `page: null` to close it, or null when the sentence means something else. */
export function ownPage(said: string): OwnPage | null {
  const text = asked(said);
  if (CLOSE.test(text)) return { page: null, said: 'Zu.' };
  if (NEEDS_VERB.test(text)) return null;
  const found = PAGES.find(([shape]) => shape.test(text));
  return found ? { page: found[1], said: found[2] } : null;
}
