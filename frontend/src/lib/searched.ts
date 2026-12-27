const ASKED_FOR: [RegExp, string][] = [
  [/^(?:was|etwas) (\p{L}+)es$/iu, '$1e Musik'],
  [/^(?:den|das) (?:neueste[ns]?|aktuelle[ns]?|letzte[ns]?) (?:song|lied|track|album) von (.+)$/i, '$1 neuester Song'],
  [/^(?:den|das|die) (podcast|hörbuch|hörspiel) (.+)$/i, '$2 $1'],
  [/^ein(?:e|en)? (hörbuch|hörspiel|playlist)$/i, '$1'],
  [/^(?:das lied|den song|den titel|den track|das album) (?!von )(.+)$/i, '$1'],
];
/** "den neuesten Song von Drake" as one types it into a search. */
export const searched = (said: string): string => ASKED_FOR.reduce((text, [shape, plain]) => text.replace(shape, plain), said.trim());
