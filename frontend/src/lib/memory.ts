/** What you asked Reaper to remember. It stays on the phone and goes to your AI with each question. */
import { german } from './memoryDe';

const MEMORY = 'ultron.phone.memory';
const load = (): string[] => {
  try {
    const kept = JSON.parse(localStorage.getItem(MEMORY) || '[]');
    return Array.isArray(kept) ? kept.filter((x) => typeof x === 'string') : [];
  } catch {
    return [];
  }
};
const save = (items: string[]) => localStorage.setItem(MEMORY, JSON.stringify(items.slice(-50)));
/** Everything it remembers, newest first. */
export const memories = (): string[] => [...new Set(load())].reverse();
/** Keeps one line, in the place of what `instead` finds: you live in one city. */
export const keepMemory = (line: string, instead: RegExp): void => save([...load().filter((x) => !instead.test(x) && x !== line), line]);
const HERS = /(?:in|mutter|mama|schwester|oma|tante|cousine|tochter|frau)$/i;
const KIN = /^(?:beste[rn]? )?(?:freund|kumpel|mutter|mama|vater|papa|bruder|schwester|oma|opa|onkel|tante|cousine?|chef|lehrer|trainer|nachbar|mann|frau|sohn|tochter|arzt|zahnarzt)(?:in)?$/i;
/** "Lisa ist meine Schwester": so he also knows her name when you ask. */
export const keepKin = (who: string, name: string): void => KIN.test(who) ? keepMemory(`${HERS.test(who) ? 'Meine' : 'Mein'} ${who} heißt ${name}`, new RegExp(`^Meine? ${who} heißt `, 'i')) : undefined;
export const forgetMemory = (what: string): void => save(load().filter((x) => x !== what));
export const wordsOf = (s: string): string[] => s.toLowerCase().match(/[\p{L}\p{M}\p{N}]+/gu) ?? [];
// What Reaper remembers goes to your AI with each question, so these never get in.
const SECRET = /\b(passwords?|passwort|kennwort|kartennummer|geheimzahl|passcode|pin|otp|cvv|card number)\b|पासवर्ड|पिन|(?:\d[ -]?){12,}/iu;

const SMALL = /^(?:where|when|what|who|how|i|my|the|a|an|is|are|was|that|about|of|for|wo|wann|wer|wie|ich|mein|meine|meinen|der|die|das|den|dass|ein|eine|ist|bin|sind|von|über|mit|dem|sache|zu|zum)$/;
/** The remembered things that hold every word that matters. */
function hits(items: string[], what: string): string[] {
  const want = wordsOf(what).filter((w) => !SMALL.test(w));
  return want.length ? items.filter((x) => want.every((w) => wordsOf(x).includes(w))) : [];
}

/** "Remember that …", "what do you remember", "forget …": done here, no AI. Null when it is something else. */
export function memoryCommand(said: string): string | null {
  const text = said.trim().replace(/^(?:(?:hey|ok|okay)\s+)?(?:reaper[\s,.!]+)?(?:please\s+)?/i, '').replace(/[\s.!?]+$/, '');
  const items = load();
  const inGerman = german(text, { items, save, secret: (x) => SECRET.test(x), find: (x) => hits(items, x) });
  if (inGerman) return inGerman;
  let m = text.match(/^remember (?:that |this:? )?(.{3,200})$/i);
  if (m && !/^(?:me|when|how|the time|what|who|where|it|this|that)\b/i.test(m[1])) {
    if (SECRET.test(m[1])) return 'I don’t keep passwords, codes or card numbers.';
    save([...items.filter((x) => x.toLowerCase() !== m![1].toLowerCase()), m[1]]);
    return `I’ll remember: ${m[1]}.`;
  }
  if (/^(?:what (?:do|did) you (?:know|remember)(?: about me)?|what have i (?:told|asked) you to remember)$/i.test(text))
    return items.length ? `You asked me to remember: ${items.join('; ')}.` : 'You haven’t asked me to remember anything yet.';
  if (/^delete all my memories$/i.test(text)) {
    save([]);
    return 'Done. I’ve forgotten everything you asked me to remember.';
  }
  if (/^forget (?:everything|all(?: of it)?|it all)(?: (?:about me|you know.*))?$/i.test(text))
    return items.length ? `That would delete ${items.length === 1 ? 'the one thing' : `all ${items.length} things`} I remember. To do it, say: delete all my memories.` : 'There is nothing to forget.';
  m = text.match(/^forget (?:that |about |what i said about )?(.{3,100})$/i);
  if (m && !/^(?:it|this|that)$/i.test(m[1])) {
    const found = hits(items, m[1]);
    if (!found.length) return null;
    if (found.length > 1) return `I remember ${found.length} things like that: ${found.join('; ')}. Which one?`;
    save(items.filter((x) => x !== found[0]));
    return `Forgotten: ${found[0]}.`;
  }
  return null;
}

/** For the AI's rules. */
export const memoryNote = (): string => {
  const items = load();
  return items.length ? ` The user asked you to remember, use it only when it matters: ${items.join('; ')}.` : '';
};
