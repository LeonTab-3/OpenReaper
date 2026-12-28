import type { Win } from '../windows/window';

/** A sentence without "Hey Reaper", "bitte" and its last mark. Everything in this folder reads it like that. */
export const asked = (said: string): string =>
  said
    .trim()
    .replace(/^(?:(?:hey|hi|ok|okay|ey|yo|digga|bro)[\s,]+)*(?:(?:reaper|jarvis)(?:[\s,.!]+|$))?/i, '')
    .replace(/[\s.!?]+$/, '')
    .replace(/,?\s+(?:bitte|mal|eigentlich|denn|reaper|jarvis)(?=[\s,]|$)/gi, '')
    .replace(/^(?:bitte|und|also)\s+/i, '')
    .trim();

/** What is said, and what is only shown: a password is nothing to read out. `copy`: it is for pasting. */
export type Told = { text: string; aloud?: string; copy?: true; windows?: Win[] };
const GAME_OVER_MS = 2 * 60_000;
/** "Noch eine?" is only asked for a moment: a later yes means something else. */
export const isFresh = (at: number | undefined): boolean => at !== undefined && Date.now() - at < GAME_OVER_MS;
export const pick = <T>(from: readonly T[], random = Math.random): T => from[Math.floor(random() * from.length)];
export const big = (text: string): string => text.charAt(0).toUpperCase() + text.slice(1);
