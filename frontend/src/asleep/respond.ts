/** One answer without a page: the same steps as pages/ReaperPage.tsx, without windows, camera and settings pages. */
import { answer, ownAnswer, ownAnswers, pcKeys, quickest, routes, type Msg } from '../lib/brain';
import { again } from '../lib/again';
import { completed } from '../lib/completed';
import { chain, runAll } from '../lib/chain';
import { nextClause } from '../lib/clauses';
import { runCommand } from '../lib/commands';
import { answered } from '../lib/confirm';
import { wantsEyes } from '../lib/everydaySaid';
import { wantsAi, wantsOwn, aiNow, asksAi, switchAi, switchOwn } from '../lib/firstAi';
import type { Manner } from '../lib/instant/manner';
import { intent } from '../lib/intent';
import { replyIn } from '../lib/language';
import { live } from '../lib/live';
import { wantsLook } from '../lib/look';
import { memoryCommand, memoryNote } from '../lib/memory';
import { onlyName } from '../lib/names';
import { aiCommand, askedDo, ownArgs, startsDo } from '../lib/ownAi';
import { ownPage } from '../lib/ownPages';
import { cleanForSpeech, personaExample, systemPrompt } from '../lib/persona';
import { loadLink, type PhoneLink } from '../lib/phone';
import { withoutAi } from '../lib/plain';
import { quick } from '../lib/quick';
import { routineCommand } from '../lib/routines';
import { bySelf } from '../lib/self';
import { DO_NOTE, facts } from '../lib/skills';
import { wantsFace } from '../lib/skullMoves';
import { buildRequest, opensProjects } from '../lib/workshop/request';
import { standard } from '../lib/slang';
import type { Settings } from '../pages/ReaperPage';

/** Which AI answers: the page saves it when it wakes up. The keys stay out of it. */
export type Choice = Pick<PhoneLink, 'gemmaFirst' | 'ownOff' | 'first' | 'paid' | 'off'>;
export type Patch = Omit<Manner, 'said'> & { accent?: Settings['accent']; choice?: Choice };
export type Mind = { settings: Settings; talk: Msg[]; change: (patch: Patch) => void; say: (line: string) => void };
/** `front`: only the page can do it. */
export type Reply = { said: string; front?: boolean };
/** A password is only shown, so what is heard may differ. */
type Known = { said: string; aloud?: string };

const spokenLines = (talk: Msg[]): { role: string; text: string }[] => talk.map((m) => ({ role: m.role === 'assistant' ? 'ultron' : 'user', text: m.content }));
const MOST_LINES = 8;
const LONGEST = { short: 220, detailed: 500 };
const LONGEST_OWN = 160; // behind another app its own AI thinks slowly
const SLOW_MS = 3500;

/** These need the page: its look, its settings, its workshop. */
const needsPage = (text: string): boolean => !!(wantsEyes(text) || wantsLook(text) || wantsFace(text) || ownPage(text) || opensProjects(text) || buildRequest(text));

const LINK = 'ultron.phone';
/** "Wechsel auf Groq", "Mach die Augen grün": counts at once here, and the page takes it over. */
async function turned(text: string, mind: Mind): Promise<string | null> {
  const face = wantsFace(text);
  if (face?.tint) mind.change({ accent: face.tint });
  if (face?.tint) return face.said;
  const [want, isOn] = [wantsAi(text), wantsOwn(text)];
  if (!want && isOn === null) return null;
  const [link, german] = [loadLink(), mind.settings.lang === 'de-DE'];
  const hasOwn = await ownAnswers({ ...link, ownOff: false });
  const { said, link: next } = want ? switchAi(want, link, pcKeys(), hasOwn, german) : switchOwn(isOn === true, link, pcKeys(), hasOwn, german);
  if (!next) return said;
  const choice: Choice = { gemmaFirst: next.gemmaFirst, ownOff: next.ownOff, first: next.first, paid: next.paid, off: next.off };
  localStorage.setItem(LINK, JSON.stringify({ ...(JSON.parse(localStorage.getItem(LINK) ?? '{}') as object), ...choice }));
  mind.change({ choice });
  return said;
}

async function known(text: string, mind: Mind, signal: AbortSignal): Promise<Known | null> {
  const german = mind.settings.lang === 'de-DE';
  const last = [...mind.talk].reverse().find((m) => m.role === 'assistant')?.content ?? '';
  const reply = answered(text, german);
  if (!reply && onlyName(text)) return { said: german ? `Ja, ${mind.settings.callMe || 'Boss'}?` : `Yes, ${mind.settings.callMe || 'sir'}?` };
  if (!reply && asksAi(text)) {
    const link = loadLink();
    return { said: aiNow(link, pcKeys(), await ownAnswers(link), german) };
  }
  const routine = reply ? null : await routineCommand(text);
  if (routine) return { said: routine };
  const guess = reply ?? intent(text);
  const commands = reply ? [reply] : chain(text) ?? (guess && [guess]);
  const settled = german && !reply ? await bySelf(text, { boss: mind.settings.callMe || 'Boss', last, rate: mind.settings.rate, change: mind.change }) : null;
  if (settled) return { said: settled.text, aloud: settled.aloud };
  const did = memoryCommand(text) ?? (commands && (await runAll(commands))) ?? again(text, spokenLines(mind.talk)) ?? quick(text, german);
  const told = did || (german && !commands ? (await live(text, signal))?.say : null);
  return told ? { said: told } : null;
}

type Routes = ReturnType<typeof routes>;
/** A small AI writes a command for things no phone can do: asked once more, it has to use words. */
async function inWords(all: Routes, ask: (route: Routes[number], stop: AbortSignal) => AsyncGenerator<string>, signal: AbortSignal): Promise<string> {
  let full = '';
  try {
    for await (const delta of quickest(all, ask, signal, () => undefined, () => undefined)) full += delta;
  } catch {
    return ''; // then he says that it can't be done
  }
  return startsDo(full) || askedDo(full) ? '' : full;
}

/** With an AI, spoken sentence by sentence as it comes. */
async function thought(text: string, mind: Mind, signal: AbortSignal): Promise<string> {
  const s = mind.settings;
  const found = await facts(text, signal);
  const talk: Msg[] = [...mind.talk.slice(-MOST_LINES), { role: 'user', content: text }];
  const longest = LONGEST[s.replyStyle === 'short' ? 'short' : 'detailed'];
  const messages: Msg[] = [{ role: 'system', content: systemPrompt(s) + (found ? '' : DO_NOTE) + memoryNote() + found + replyIn(text, s.lang) }, ...personaExample(s), ...talk];
  const link = loadLink();
  const all = routes(link, pcKeys(), messages, null, await ownAnswers(link), { temperature: 0.6, max_tokens: longest });
  let full = '';
  let pending = '';
  const feed = (delta: string): void => {
    full += delta;
    pending += delta;
    if (!found && startsDo(full)) return; // a command isn't read out
    for (let next = nextClause(pending, false); next; next = nextClause(pending, false)) {
      mind.say(cleanForSpeech(next.say));
      pending = next.rest;
    }
  };
  const ask = (route: (typeof all)[number], stop: AbortSignal, onlyWords = false): AsyncGenerator<string> =>
    route.name === 'Gemma' ? ownAnswer(ownArgs(s, [...mind.talk, { role: 'user', content: text }], { found, memory: memoryNote(), now: new Date(), image: null, longest: LONGEST_OWN, onlyWords }), stop) : answer(route, messages, null, stop);
  const slow = setTimeout(() => !full && mind.say(s.lang === 'de-DE' ? 'Moment, Boss.' : 'One moment, Boss.'), SLOW_MS);
  try {
    for await (const delta of quickest(all, ask, signal, () => undefined, () => undefined)) {
      feed(delta);
      if (!found && askedDo(full)) break;
    }
  } catch {
    // nobody answered: what was said so far counts, or the next line below
  }
  clearTimeout(slow);
  const order = !found && startsDo(full) ? askedDo(`${full}]`) : null;
  if (order) {
    const wanted = aiCommand(order, text);
    const done = wanted && (await runCommand(wanted));
    const said = done || cleanForSpeech(await inWords(all, (route, stop) => ask(route, stop, true), signal)) || (s.lang === 'de-DE' ? 'Das geht auf dem iPhone nicht.' : 'The iPhone can’t do that.');
    mind.say(said);
    return said;
  }
  if (pending.trim()) mind.say(cleanForSpeech(pending));
  if (full) return cleanForSpeech(full);
  const plain = withoutAi(found, s.lang);
  if (plain) mind.say(plain);
  return plain;
}

export async function respond(heard: string, mind: Mind, signal: AbortSignal): Promise<Reply> {
  const text = standard(completed(heard, spokenLines(mind.talk)));
  const switched = await turned(text, mind);
  if (switched) mind.say(switched);
  if (switched) return { said: switched };
  if (needsPage(text)) return { said: '', front: true };
  const done = await known(text, mind, signal);
  if (done) {
    mind.say(done.aloud ?? done.said);
    return { said: done.said };
  }
  const said = await thought(text, mind, signal);
  return said ? { said } : { said: '', front: true };
}

