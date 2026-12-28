/** The same order in other words: "Kannst du Max auf WhatsApp schreiben, dass …" is "Schreib Max, dass …" by WhatsApp. */
const CHANNEL = /[ ,]+(?:auf|per|über|via|bei|mit|in) (?:dem )?(whats ?app|telegram|signal|insta(?:gram)?|snap(?:chat)?|sms|imessage)(?=[ ,:]|$)/i;
/** Here the message itself has begun: "Schreib Max ich bin auf Insta". */
const BEGUN = /\b(?:ich|wir|er|sie|es|du|ihr|dass|bin|sind|ist|hab|habe)\b|:/i;
const CAN = /^(?:(?:kannst|könntest|würdest) du |ich (?:will|möchte|muss|würde gerne?) )(?:bitte |mal |schnell )*/i;
const LATE_VERB = /^((?:an )?(?:meine[nmr]? |de[mrn] |die )?\p{L}[\p{L}'’.-]*(?: \p{Lu}[\p{L}'’.-]*)?)(?: (?:bitte|mal|kurz|schnell))*(?: (?:eine? )?(?:nachricht|whatsapp|sms))? (schreiben|schicken|senden|sagen|texten|antworten|fragen)(?=[ ,:]|$)/u;

export type Worded = { text: string; kind?: string };

export function reworded(said: string): Worded {
  const m = said.match(CHANNEL);
  const isHead = !!m && !BEGUN.test(said.replace(CAN, '').slice(0, Math.max(0, (m.index ?? 0) - (said.length - said.replace(CAN, '').length))));
  const kind = isHead ? m[1].toLowerCase().replace(' ', '') : undefined;
  const bare = isHead ? said.replace(m[0], '') : said;
  const asked = bare.replace(CAN, '');
  const text = asked === bare ? bare : asked.replace(LATE_VERB, (_, who: string, verb: string) => `${verb === 'fragen' ? 'Frag' : 'Schreib'} ${who}`);
  return { text: text === asked && asked !== bare ? bare : text, ...(kind ? { kind } : {}) };
}

const PLACE = /\b(?:meine[nr]? |den |die )?(?:(?:aktuelle|genaue|jetzige|momentane|live)[nr]?[ -])*(?:live-?)?(?:stand ?ort|position|aufenthaltsort)\b|,? ?\bwo ich (?:gerade |jetzt |genau )*bin\b/i;
const GIVES = /\b(?:schicke?n?|sende?n?|teile?n?|gib|geben|schreibe?n?|sage?n?|leite)\b/i;
const FOR_LONG = / für (?:eine?|\d+|immer|den ganzen tag) ?(?:stunden?|minuten?|tage?)?(?= |$)/i;
const AROUND = /\b(?:schicke?n?|sende?n?|teile?n?|gib|geben|schreibe?n?|sage?n?|leite|weiter|kannst|könntest|würdest|du|ich|will|möchte|bitte|mal|doch|jetzt|schnell|an|mit|zu|eine?n?|nachricht|meine[nmr]?|mein|de[mnr]|die)\b/gi;

/** "Kannst du meinen genauen Standort an Max senden?" → "Max". "" when you didn't say who, null when it is something else. */
export function placeFor(text: string): string | null {
  if (text.length > 90 || !PLACE.test(text) || !GIVES.test(text)) return null;
  const left = text.replace(FOR_LONG, '').replace(PLACE, ' ').replace(AROUND, ' ').replace(/[,.!?]/g, ' ').replace(/\s+/g, ' ').trim();
  if (!left) return '';
  const names = left.replace(/^(?:und )|(?: und)$/g, '');
  if (text === text.toLowerCase() && /^\p{L}{3,}$/u.test(names)) return names; // typed in a hurry
  return /^\p{Lu}[\p{L}'’.-]*(?: (?:und )?\p{Lu}[\p{L}'’.-]*){0,4}$/u.test(names) ? names : null;
}

const VERBS: Record<string, string> = { machen: 'mach', schalten: 'schalte', stellen: 'stell', drehen: 'dreh', spielen: 'spiel', zeigen: 'zeig', suchen: 'such', sperren: 'sperr', stoppen: 'stopp', löschen: 'lösch', lesen: 'lies' };
const LAST = new RegExp(`^(.+?) (an|aus|ein|auf|ab|vor|lauter |leiser |heller |dunkler )?(${Object.keys(VERBS).join('|')})$`, 'i');
const ASKED = /^(?:kannst|könntest|würdest) du (?:bitte |mal |mir |schnell )*/i;
const WISH = /^ich (?:will|möchte|würde gerne?) (?:jetzt |mal )?/i;
const WISHES: [RegExp, (m: RegExpMatchArray) => string][] = [
  [/^nach hause(?: gehen| fahren| kommen)?$/i, () => 'Bring mich nach Hause'],
  [/^(?:etwas |ein bisschen )?musik hören$/i, () => 'Mach die Musik an'],
  [/^(netflix|youtube|disney(?: plus|\+)?|prime(?: video)?|twitch|tiktok|instagram)(?: schauen| gucken| sehen| anschauen)?$/i, (m) => `Öffne ${m[1]}`],
  [/^(?!nichts|dich|mich|das|was|es\b)(.{2,50}) hören$/i, (m) => `Spiel ${m[1]}`],
];

/** "Kannst du das Licht anmachen?" → "mach das Licht an". Null when it is no such wish. */
export function imperative(said: string): string | null {
  const text = said.replace(/[\s.!?]+$/, '');
  if (ASKED.test(text)) {
    const m = text.replace(ASKED, '').match(LAST);
    return m && `${VERBS[m[3].toLowerCase()]} ${m[1]}${m[2] ? ` ${m[2].trim()}` : ''}`;
  }
  if (!WISH.test(text)) return null;
  const wish = text.replace(WISH, '');
  for (const [shape, order] of WISHES) {
    const m = wish.match(shape);
    if (m) return order(m);
  }
  return null;
}

const TIDY: [RegExp, string][] = [
  [/^ich (?:will|möchte),? dass du (.+?)e?st$/i, 'Kannst du $1en'],
  [/^ich (?:brauche|will|möchte) (?=(?:einen |nen )?(?:timer|wecker)\b)/i, 'Stell '],
  [/^(?:(?:ey|yo|jo|digga|diggah|bro|brudi|bruder|alter|komm|also|äh+m?|so|na|hey|hi)[ ,]+)+(?=\p{L}{3,} )/iu, ''],
  [/^(kannst|könntest)(?:e| mal| bitte)* (?!du\b)/i, '$1 du '],
  [/^((?:kannst|könntest) du )(?:(?:bitte|mal|ganz|kurz|schnell|eben) )+/i, '$1'],
  [/^((?:[Ss]chreibe?|[Ss]chicke?|[Ss]ende?|[Ss]ag) (?:[^ ]+|\p{Lu}[^ ]* \p{Lu}[^ ]*)) [Kk]omma /u, '$1 '],
  [/^((?:schreibe?|schicke?|sende?|sag) .+?) doppelpunkt /i, '$1: '],
  [/^((?:schreibe?|schicke?|sende?|sag) .+?) fragezeichen$/i, '$1?'],
  [/^((?:mache?|schalte?|stelle?) )?((?:den |das )?(?:flug(?:zeug)?modus|wlan|bluetooth|hotspot|nicht stören|ruhemodus)) rein(?:machen)?$/i, '$2 an'],
  [/^((?:mache?|schalte?|stelle?) )?((?:den |das )?(?:flug(?:zeug)?modus|wlan|bluetooth|hotspot|nicht stören|ruhemodus)) (?:raus|aus)(?: ?machen)?$/i, '$2 aus'],
  [/^nicht stören$/i, 'Nicht stören an'],
  [/^(?:(?:mache?|schalte?) )?(?:das )?(?:licht|lampe|handylicht|taschenlampe)(?: an| ein)?$/i, 'Taschenlampe an'],
  [/^(?:licht|lampe|handylicht) aus$/i, 'Taschenlampe aus'],
  [/^(?:eieruhr|stelle? die (?:eier)?uhr)(?: auf)? (\d.*)$/i, 'Timer auf $1'],
  [/^((?:morgen )?(?:um )?\d{1,2}(?:[:.]\d{2})?(?: uhr)?(?: \d{2})?) (?:wecker|wecken)$/i, 'Weck mich $1'],
  [/^öffne (whatsapp|telegram|signal|instagram) und (schreibe?|schicke?|sende?|sag) /i, '$2 auf $1 '],
  [/^(?:öffne (spotify|youtube) und )?(spiele?|mach) (?:mir )?(?:auf|bei|in) (spotify|youtube) (.+)$/i, '$2 $4 auf $3'],
  [/^öffne (spotify|youtube) und (spiele?) (.+)$/i, '$2 $3 auf $1'],
  [/^(spiele? .+) auf youtube$/i, '$1'], // where it plays anyway
];
/** Two orders that are one, and words in an unusual place. */
export const tidy = (said: string): string => TIDY.reduce((text, [shape, plain]) => text.replace(shape, plain), said);
