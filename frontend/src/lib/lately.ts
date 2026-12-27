/** Whom you called or wrote to last: "Schreib ihr, dass ich später komme" and "Ruf ihn nochmal an". Kept in memory only. */
const LASTS_MS = 15 * 60_000;
export const SOMEONE = 'Zusammen';
let last: { who: string; at: number } | null = null;

export const remember = (who: string, now = Date.now()): void => {
  last = { who, at: now };
};
/** "" when it is too long ago: then Reaper asks. */
export const lately = (now = Date.now()): string => (last && now - last.at < LASTS_MS ? last.who : '');

const THEM = '(?:ihr|ihm|ihnen|sie|ihn)';
const SAID = [
  new RegExp(`^((?:(?:kannst|könntest) du )?(?:schreibe?|sage?|frage?|antworte?|schicke?|sende?|texte?|rufe?)(?: an| mal| bitte)*) ${THEM}(?=[ ,]|$)`, 'i'),
  new RegExp(`^((?:kannst|könntest) du|ich (?:will|muss|möchte)) ${THEM}(?= .*\\b(?:schreiben|sagen|fragen|anrufen|zurückrufen|schicken|senden|antworten)\\b)`, 'i'),
  /^(rufe?)(?= (?:(?:noch ?mal|wieder) an|(?:noch ?mal |wieder )?zurück)$)/i,
];

/** The sentence with a name in the place of "ihr" or "ihm", or null when there is none. */
export function named(said: string): string | null {
  const shape = SAID.find((p) => p.test(said));
  return shape ? said.replace(shape, `$1 ${SOMEONE}`) : null;
}
