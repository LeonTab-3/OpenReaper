/** What Reaper may call you: letters only, so nothing odd ends up in what it says or in the AI's rules. */
const LONGEST = 20;

/** For every key you press: whatever isn't a letter never appears. One space stays, for two names. */
export const nameTyped = (raw: string): string => raw.normalize('NFC').replace(/[-_]/g, ' ').replace(/[^\p{L} ]/gu, '').replace(/ {2,}/g, ' ').trimStart().slice(0, LONGEST);

/** A saved or spoken name, ready to use. */
export const cleanName = (raw: unknown, otherwise: string): string => (typeof raw === 'string' && nameTyped(raw).trim()) || otherwise;
