/** "Sag Max, dass ich ihn abhole" → "Ich hole ihn ab": what you say about a message, turned into what you would type. */
const SUBJECT = String.raw`(?:ich|wir|er|sie|es|du|(?:der|die|das|(?:m|d|s|k)eine?|unsere?|ihre?|eure?|euer|alle) [\p{L}\p{M}-]+)`;
const PARTED = /^(zurück|vorbei|mit|an|ab|auf|aus|ein|vor|nach|los|weg|her|hin|zu|rein|raus)(?!twort)(\p{L}{3,})$/iu;
const VERB = /(?:e|t|en|n|bin|hab|muss|darf|soll|will|mag|weiß)$/i;
/** "er hat" → "du hast" */
const YOU: Record<string, string> = { hat: 'hast', ist: 'bist', wird: 'wirst', kann: 'kannst', will: 'willst', muss: 'musst', darf: 'darfst', soll: 'sollst', mag: 'magst', weiß: 'weißt', hätte: 'hättest', könnte: 'könntest', möchte: 'möchtest', würde: 'würdest', war: 'warst' };

const big = (text: string): string => text.charAt(0).toUpperCase() + text.slice(1);
const joined = (...parts: (string | undefined)[]): string => parts.map((p) => p?.trim()).filter(Boolean).join(' ');

/** The verb from the end to the front: "Brot mitbringe" → "bringe Brot mit". */
function turned(clause: string, person: (verb: string) => string = (v) => v): string | null {
  const m = clause.trim().match(/^(.+ )?(\p{L}+)$/u);
  if (!m || !VERB.test(m[2])) return null;
  const parted = m[2].match(PARTED);
  return parted ? joined(person(parted[2]), m[1], parted[1]) : joined(person(m[2]), m[1]);
}

/** "ich später komme und Brot mitbringe" → "Ich komme später und bringe Brot mit". */
export function direct(clause: string): string {
  const whole = clause.trim();
  if (/[,;]/.test(whole)) return big(whole);
  const day = whole.match(/^((?:heute|morgen|übermorgen|gestern|(?:am|nächsten|diesen) \p{L}+tag|(?:nächste|diese) woche)(?: (?:früh|abend|mittag|nachmittag))?) (.+)$/iu); // "morgen frei ist": the verb comes second
  const onDay = day && !new RegExp(` ${SUBJECT} .+ und `, 'iu').test(whole) ? turned(day[2]) : null;
  if (day && onDay) return `${big(day[1])} ${onDay}`;
  const parts = whole.split(/\s+und\s+/i).map((part, at) => {
    const m = part.match(new RegExp(`^(${SUBJECT}) (.+)$`, 'iu'));
    if (!m && !at) return null;
    const rest = turned(m ? m[2] : part);
    return rest === null ? null : joined(m?.[1], rest);
  });
  return big(parts.every((p) => p !== null) ? parts.join(' und ') : whole);
}

const toYou = (verb: string): string => YOU[verb.toLowerCase()] ?? (/[sßxz]t$/.test(verb) ? verb : verb.replace(/t$/, 'st'));

/** "sie kommen", asked of several: "kommt ihr" */
const toAll = (verb: string): string => ({ sind: 'seid', werden: 'werdet' })[verb.toLowerCase()] ?? (/[td]en$/i.test(verb) ? verb.replace(/n$/, 't') : verb.replace(/e?n$/, 't'));
const isMany = (subject: string, clause: string): boolean => /^sie$/i.test(subject) && /(?:\p{L}en|sind)$/iu.test(clause);

/** "er soll mich abholen" → "Kannst du mich abholen?" */
export function request(text: string): string | null {
  const own = (words: string): string => words.replace(/\b(?:sein|ihr)(e[nmrs]?)?\b(?=\s)(?!\s+und\b)/g, (_, end?: string) => `dein${end ?? ''}`).replace(/\bsich\b/g, 'dich');
  const wish = text.match(/^(?:er|sie) soll(?:te)? (?:bitte )?(.+?)[.?!]?$/i)?.[1];
  const many = wish ? null : text.match(/^sie sollen (?:bitte )?(.+?)[.?!]?$/i)?.[1];
  return wish ? `Kannst du ${own(wish)}?` : many ? `Könnt ihr ${many}?` : null;
}

/** "ob er heute Zeit hat" → "Hast du heute Zeit?", "wann er kommt" → "Wann kommst du?" */
export function question(clause: string): string | null {
  const m = clause.trim().replace(/\?$/, '').match(new RegExp(`^(ob|wann|wo|wie|was|warum|wieso|wohin|woher|wer|mit wem|um wie viel uhr) (${SUBJECT}) (.+)$`, 'iu'));
  const isThem = !!m && /^(?:er|sie)$/i.test(m[2]);
  const areMany = !!m && isMany(m[2], m[3]);
  const said = m && turned(isThem ? m[3].replace(/\bsich\b/g, areMany ? 'euch' : 'dich') : m[3], (verb) => (areMany ? `${toAll(verb)} ihr` : isThem ? `${toYou(verb)} du` : `${verb} ${m[2]}`));
  return said ? `${big(joined(/^ob$/i.test(m[1]) ? '' : m[1], said))}?` : null;
}
