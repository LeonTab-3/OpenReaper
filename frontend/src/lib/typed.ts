/** Said marks and forgotten ones: "… Fragezeichen", "wo bist du". The recognizer writes no question mark, and you would. */
const MARKS: [RegExp, string][] = [[/\s*\bfragezeichen\b/gi, '?'], [/\s*\bausrufezeichen\b/gi, '!'], [/\s+komma\b/gi, ','], [/\s+doppelpunkt\b/gi, ':'], [/\s+punkt$/i, '.']];
const WHO = '(?:du|ihr|es|er|sie|wir|ich|(?:de[rin]|die|das|dein\\p{L}{0,2}|mein\\p{L}{0,2}|euer|eure) \\p{L}+)';
const ASKS = [
  new RegExp(`^(?:wann|wo|wie|was|warum|wieso|weshalb|wohin|woher|wer|mit wem|um wie ?viel uhr)(?: (?:viele?|lange|spät|alt|oft|weit)(?: \\p{L}+)?)? \\p{L}+(?:st|t|en|e|bin|ist|sind|war|kann|soll|muss|darf|will) ${WHO}(?!\\p{L})(?!.*\\b(?:egal|weiß ich)\\b)`, 'iu'),
  /^wie (?:wars|war|gehts|geht['’]s|läufts|siehts) /i, /^wie (?:gehts|wars|läufts|siehts aus)$/i,
  /^(?:kommst|hast|bist|kannst|könntest|willst|möchtest|magst|musst|darfst|weißt|gehst|machst|fährst|brauchst|warst|spielst|holst|bringst|schaffst) du (?!.*\b(?:gut|super|toll|schön) gemacht\b)/i,
  /^(?:kommt|habt|seid|könnt|wollt|müsst|geht|macht) ihr /i,
];
const SMILE = /^(?:mit )?(?:einem |nem )?(?:smiley|smilie|lachendem gesicht) /i;

export function typed(text: string): string {
  const marked = MARKS.reduce((line, [said, mark]) => line.replace(said, mark), text).trim();
  const plain = marked.replace(SMILE, '');
  const line = plain === marked ? plain : plain.charAt(0).toUpperCase() + plain.slice(1);
  const ended = !/[.!?…,;:]/.test(line) && ASKS.some((shape) => shape.test(line)) ? `${line}?` : line;
  return plain === marked ? ended : `${ended} 😊`;
}
