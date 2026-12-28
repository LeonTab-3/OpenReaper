/** Reaper asked "Abschicken?" or "Wen meinst du?". The iPhone app holds the message (App/Hands.swift); here is only your answer. */
import type { Command } from './commands';

const YES = /^(?:(?:ja|jo|jap|jawohl|klar|okay|ok|yes|yeah|sure|bitte|mach|passt|genau)[\s,]*)*(?:(?:schicke?|sende?)(?: (?:es|sie|die nachricht|it))?(?: ab| los| raus)?|abschicken|absenden|senden|raus damit|send|lösche?n?(?: (?:ihn|es|den))?|verschiebe?n?(?: (?:ihn|es|den))?)?$/i;
const NO = /^(?:nein|nee|ne|nö|stopp?|abbrechen|abbruch|lass(?: es| das)?|doch nicht|nicht (?:ab)?(?:schicken|senden)|no|nope|cancel|don['’]t(?: send(?: it)?)?)(?:[\s,].*)?$/i;
const COUNTED = [/^(?:der |die |den )?(?:erste[nr]?|first|eins)$/i, /^(?:der |die |den )?(?:zweite[nr]?|second|zwei)$/i, /^(?:der |die |den )?(?:dritte[nr]?|third|drei)$/i, /^(?:der |die |den )?(?:vierte[nr]?|fourth|vier)$/i];
const SEND_NOW = 'reaper.send.now';

type Question = { choices: string[]; order: Command | null; wantsWords?: boolean; wantsWho?: boolean };
const ASKED = 'reaper.asked';
const OPEN_MS = 300_000;
let here: Question | null = null; // when nothing can be stored
/** Stored, because the page and its copy behind another app (asleep/main.ts) must know of the same question. */
const wait = (question: Question | null): void => {
  here = question;
  try {
    if (question) localStorage.setItem(ASKED, JSON.stringify({ question, at: Date.now() }));
    else if (localStorage.getItem(ASKED)) localStorage.setItem(ASKED, 'null');
  } catch {
    // private mode: `here` has it
  }
};
function open(): Question | null {
  try {
    const kept = JSON.parse(localStorage.getItem(ASKED) ?? 'null') as { question: Question; at: number } | null;
    return kept && Math.abs(Date.now() - kept.at) < OPEN_MS ? kept.question : null;
  } catch {
    return here;
  }
}

export const awaitAnswer = (): void => {
  wait({ choices: [], order: null });
};
export const awaitChoice = (order: Command, choices: string[]): void => {
  wait({ choices, order });
};

/** You said who, not what: the next thing you say is the message. */
export const awaitWords = (order: Command): void => {
  wait({ choices: [], order, wantsWords: true });
};

/** You said what, not who: a name comes next. */
export const awaitWho = (order: Command): void => {
  wait({ choices: [], order, wantsWho: true });
};
const NAME = /^(?:(?:[Aa]n|[Dd]e[nmr]|[Dd]ie|[Mm]eine[nmr]?|[Mm]ein) )*(\p{L}[\p{L}'’.-]*(?:(?:,| und)? \p{L}[\p{L}'’.-]*){0,5})$/u;

/** Your own switch: what you dictate leaves without the "Abschicken?". Never what an AI wants to send. */
export const sendsNow = (): boolean => localStorage.getItem(SEND_NOW) === '1';
export const setSendsNow = (on: boolean): void => localStorage.setItem(SEND_NOW, on ? '1' : '0');

const words = (text: string): string[] => text.toLowerCase().replace(/[^\p{L}\p{M}\p{N} ]/gu, ' ').split(/\s+/).filter((w) => w && !/^(?:der|die|den|dem|ich|meine?n?|an)$/.test(w));

function picked(text: string, choices: string[]): string | null {
  const at = COUNTED.findIndex((p) => p.test(text));
  if (at >= 0) return choices[at] ?? null;
  const said = words(text);
  const exact = choices.find((c) => words(c).join(' ') === said.join(' '));
  const fits = said.length ? choices.filter((c) => said.every((w) => words(c).includes(w))) : [];
  return exact ?? (fits.length === 1 ? fits[0] : null);
}

/** Your answer as a command. Anything else you say drops the question, so nothing is sent by a later "ja". */
export function answered(said: string, german: boolean): Command | null {
  const question = open();
  wait(null);
  if (!question) return null;
  const text = said.trim().replace(/^(?:reaper|jarvis)[\s,.!]+/i, '').replace(/[\s.!]+$/, '').replace(/\s+(?:reaper|bitte)$/i, '');
  if (question.order && question.wantsWords) return text && !NO.test(text) && !/^(?:egal|vergiss es|schon gut)$/i.test(text) ? { ...question.order, action: 'message', text: said.trim() } : null;
  if (question.order && question.wantsWho) {
    const who = NO.test(text) || /^(?:egal|vergiss es|schon gut|niemand(?:en|em)?|was|wie|wer|mach|öffne|stell)\b/i.test(text) ? null : text.match(NAME)?.[1];
    return who ? { ...question.order, who, ...(question.order.action === 'call' ? { text: who } : {}) } : null;
  }
  if (question.order) {
    const who = picked(text, question.choices);
    return who ? { ...question.order, who, ...(question.order.action === 'call' ? { text: who } : {}) } : null;
  }
  const yes = !!text && YES.test(text);
  return yes || NO.test(text) ? { action: 'confirm', number: yes ? 1 : 0, ...(german ? { lang: 'de' as const } : {}) } : null;
}
