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

/** What is said, and what is only shown: a password is nothing to read out. */
export type Told = { text: string; aloud?: string; windows?: Win[] };
export const pick = <T>(from: readonly T[], random = Math.random): T => from[Math.floor(random() * from.length)];
export const big = (text: string): string => text.charAt(0).toUpperCase() + text.slice(1);
