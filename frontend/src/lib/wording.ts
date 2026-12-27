/** The same order in other words: "Kannst du Max auf WhatsApp schreiben, dass …" is "Schreib Max, dass …" by WhatsApp. */
const CHANNEL = /[ ,]+(?:auf|per|über|via|bei|mit|in) (?:dem )?(whats ?app|telegram|signal|insta(?:gram)?|snap(?:chat)?|sms|imessage)(?=[ ,:]|$)/i;
/** Here the message itself has begun: "Schreib Max ich bin auf Insta". */
const BEGUN = /\b(?:ich|wir|er|sie|es|du|ihr|dass|bin|sind|ist|hab|habe)\b|:/i;
const CAN = /^(?:(?:kannst|könntest|würdest) du |ich (?:will|möchte|muss|würde gerne?) )(?:bitte |mal |schnell )*/i;
const LATE_VERB = /^((?:an )?(?:meine[nmr]? |de[mrn] |die )?\p{L}[\p{L}'’.-]*(?: \p{Lu}[\p{L}'’.-]*)?)(?: (?:bitte|mal|kurz|schnell))*(?: (?:eine? )?(?:nachricht|whatsapp|sms))? (?:schreiben|schicken|senden|sagen|texten|antworten)(?=[ ,:]|$)/u;

export type Worded = { text: string; kind?: string };

export function reworded(said: string): Worded {
  const m = said.match(CHANNEL);
  const isHead = !!m && !BEGUN.test(said.replace(CAN, '').slice(0, Math.max(0, (m.index ?? 0) - (said.length - said.replace(CAN, '').length))));
  const kind = isHead ? m[1].toLowerCase().replace(' ', '') : undefined;
  const bare = isHead ? said.replace(m[0], '') : said;
  const asked = bare.replace(CAN, '');
  const text = asked === bare ? bare : asked.replace(LATE_VERB, 'Schreib $1');
  return { text: text === asked && asked !== bare ? bare : text, ...(kind ? { kind } : {}) };
}

const PLACE = /\b(?:meine[nr]? |den |die )?(?:(?:aktuelle|genaue|jetzige|momentane|live)[nr]?[ -])*(?:live-?)?(?:stand ?ort|position|aufenthaltsort)\b|,? ?\bwo ich (?:gerade |jetzt |genau )*bin\b/i;
const GIVES = /\b(?:schicke?n?|sende?n?|teile?n?|gib|geben|schreibe?n?|sage?n?|leite)\b/i;
const AROUND = /\b(?:schicke?n?|sende?n?|teile?n?|gib|geben|schreibe?n?|sage?n?|leite|weiter|kannst|könntest|würdest|du|ich|will|möchte|bitte|mal|doch|jetzt|schnell|an|mit|zu|eine?n?|nachricht|meine[nmr]?|mein|de[mnr]|die)\b/gi;

/** "Kannst du meinen genauen Standort an Max senden?" → "Max". "" when you didn't say who, null when it is something else. */
export function placeFor(text: string): string | null {
  if (text.length > 90 || !PLACE.test(text) || !GIVES.test(text)) return null;
  const left = text.replace(PLACE, ' ').replace(AROUND, ' ').replace(/[,.!?]/g, ' ').replace(/\s+/g, ' ').trim();
  if (!left) return '';
  const names = left.replace(/^(?:und )|(?: und)$/g, '');
  return /^\p{Lu}[\p{L}'’.-]*(?: (?:und )?\p{Lu}[\p{L}'’.-]*){0,4}$/u.test(names) ? names : null;
}
