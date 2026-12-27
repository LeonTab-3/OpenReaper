/**
 * Routines: one phrase that does several instant commands.
 * "When I say movie time, volume 40, turn off the flashlight and open Netflix." Later: "Movie time."
 * Understood here without an AI. The phone can't notice by itself yet that you got home, so "when I
 * get home, …" waits for you to say "I'm home". Only what commands.ts understands can be a step.
 */
import { isGerman } from '../i18n/translate';
import { parseCommand, runCommand } from './commands';
import { ENGLISH_ROUTINES, GERMAN_ROUTINES } from './routineWords';

export type Routine = { say: string; steps: string[] };

const ROUTINES = 'ultron.phone.routines';
const MOST = 30;
const load = (): Routine[] => {
  try {
    const kept = JSON.parse(localStorage.getItem(ROUTINES) || '[]');
    return Array.isArray(kept) ? kept.filter((r) => typeof r?.say === 'string' && Array.isArray(r.steps) && r.steps.every((s: unknown) => typeof s === 'string')) : [];
  } catch {
    return [];
  }
};
const save = (items: Routine[]) => localStorage.setItem(ROUTINES, JSON.stringify(items));

/** What was said without "hey Reaper, please", as typed. */
const clean = (s: string) =>
  s.trim().replace(/’/g, "'").replace(/^(?:(?:hey|ok|okay)\s+)?(?:reaper[\s,.!]+)?(?:(?:please|can you|could you)\s+)*/i, '').replace(/(?:[\s,]+(?:please|reaper))?[\s.!?]+$|[\s,]+(?:please|reaper)$/i, '');
/** Two ways to say or write the same phrase give the same key. */
const key = (s: string) => clean(s).toLowerCase().replace(/\bi am\b/g, "i'm").replace(/[^\p{L}\p{M}\p{N}]+/gu, ' ').trim();

/** Moments the phone can't notice by itself yet, and what you say instead. */
const MOMENTS: [RegExp, string][] = [
  [/^(?:get|come|arrive|reach|am|'m)(?: back)? home$/i, "I'm home"],
  [/^leave(?: (?:home|the house|for work))?$/i, "I'm leaving"],
  [/^(?:get to|arrive at|reach|am at) (?:the )?(?:work|office)$/i, "I'm at work"],
  [/^(?:get (?:in|into) (?:the|my) car|start driving|drive)$/i, "I'm driving"],
  [/^(?:go to (?:bed|sleep)|am going to (?:bed|sleep))$/i, 'good night'],
  [/^(?:wake up|get up)$/i, 'good morning'],
  [/^(?:nach hause komme|heimkomme|zuhause bin|zu hause bin)$/i, 'Ich bin zuhause'],
  [/^(?:losfahre|auto fahre|ins auto steige)$/i, 'Ich fahre los'],
  [/^(?:ins bett gehe|schlafen gehe)$/i, 'Gute Nacht'],
  [/^(?:zur arbeit gehe|aus dem haus gehe|losgehe)$/i, 'Ich gehe los'],
];
// These put another app in front of Reaper, and Android lets nothing in the background open a second one.
const LEAVES = /^(?:open|settings|playthis|call|route|web|message)$/;

/**
 * The instant commands in one sentence, or null when part of it is none. Speech has no commas, so any
 * word may start the next one; the shortest reading wins ("open netflix volume 40" is two).
 */
export function splitSteps(text: string): string[] | null {
  const all = text.trim().split(/\s+/);
  if (all.length > 40) return null;
  const dead = new Set<number>();
  const from = (i: number): string[] | null => {
    while (i < all.length && /^(?:and|then|also|und|dann|,|;)$/i.test(all[i])) i++;
    if (i >= all.length) return [];
    if (dead.has(i)) return null;
    for (let j = i + 1; j <= Math.min(all.length, i + 24); j++) {
      const step = all.slice(i, j).join(' ').replace(/[,;.]+$/, '');
      const rest = parseCommand(step) && from(j);
      if (rest) return [step, ...rest];
    }
    dead.add(i);
    return null;
  };
  const steps = from(0);
  return steps?.length ? steps : null;
}

/** "When I say X, do Y and Z" in its forms: the phrase and what follows it. */
function define(text: string): { say: string; steps: string[] } | { bad: string } | null {
  const after = text.match(/^(.+?),? when(?:ever)? i say (?:"|“)?(.{2,40}?)(?:"|”)?$/i);
  if (after && !/^when/i.test(text)) {
    const steps = splitSteps(after[1]);
    if (steps) return { say: after[2], steps };
  }
  const german = text.match(/^(?:immer |jedes mal,? )?wenn ich (?:(?:"|„|“)?(.{2,40}?)(?:"|“|”)? sage|(.{0,26}?(?:komme|bin|fahre|steige|gehe))),? (?:dann |mach(?:e)? |soll(?:st)? du )?(.+)$/i);
  const titled = text.match(/^(?:(?:neue|erstelle?(?: eine)?(?: neue)?|mache?(?: mir)?(?: eine)?(?: neue)?|speichere?(?: eine)?) )routine (?:namens |mit dem namen )?(?:"|„|“)?(.{2,40}?)(?:"|“|”)?(?::|,| mit| macht| die)+ (.+)$/i);
  const titledSteps = titled && splitSteps(titled[2]);
  if (titled && titledSteps) return { say: titled[1], steps: titledSteps };
  const [germanSay, germanSteps] = german ? [german[1] ?? MOMENTS.find(([r]) => r.test(german[2]))?.[1], splitSteps(german[3])] : [];
  if (germanSay && germanSteps) return { say: germanSay, steps: germanSteps };
  let say: ((phrase: string) => string | null) | null = null, rest = '';
  let m = text.match(/^(?:when(?:ever)?|if|every time) i say (.+)$/i) ?? text.match(/^(?:make|create|add|set up) (?:a |an )?(?:new )?routine (?:called |named |for )?(.+)$/i);
  if (m) [say, rest] = [(x) => x, m[1]];
  else if ((m = text.match(/^(?:when(?:ever)?|every time) i(?: |(?='m))(.+)$/i))) [say, rest] = [(x) => MOMENTS.find(([r]) => r.test(x))?.[1] ?? null, m[1]];
  if (!say) return null;
  // The phrase ends at the first place where everything after it is commands.
  const all = rest.split(/\s+/);
  for (let i = 1; i <= Math.min(8, all.length - 1); i++) {
    const phrase = say(all.slice(0, i).join(' ').replace(/^["“]|["”]?[,:;]?["”]?$/g, ''));
    const steps = phrase && splitSteps(all.slice(i).join(' ').replace(/^(?:to|do|that does)\s+/i, ''));
    if (phrase && steps) return { say: phrase, steps };
  }
  // With commas we can tell which part is no command. Only then: other sentences like this are for the AI.
  const parts = rest.split(/\s*[,;]\s*(?:and |then )*/).filter(Boolean);
  const phrase = say(parts[0].replace(/["“”]/g, ''));
  const wrong = parts.slice(1).flatMap((x) => (splitSteps(x) ? [x] : x.split(/\s+(?:and|then)\s+/)));
  if (!phrase || wrong.length < 2 || !wrong.some((x) => splitSteps(x))) return null;
  return { bad: wrong.find((x) => !splitSteps(x)) ?? '' };
}

const leaves = (step: string) => LEAVES.test(parseCommand(step)?.action ?? '');

/** Makes, runs, lists and deletes routines. What Reaper says, or null when the sentence is something else. */
export async function routineCommand(said: string, still = () => true): Promise<string | null> {
  const text = clean(said), items = load();
  const w = isGerman() ? GERMAN_ROUTINES : ENGLISH_ROUTINES;
  const same = (phrase: string) => items.find((r) => key(r.say) === key(phrase));

  const run = same(text) ?? same(text.match(/^(?:starte?|mache?|führe?|run|start) (?:(?:die|meine|the|my) )?(?:routine (.+?)|(.+?)[- ]routine)(?: aus| an)?$/i)?.slice(1).find(Boolean) ?? '');
  if (run) {
    const answers: string[] = [];
    for (const step of run.steps) {
      if (!still()) break; // you spoke again or tapped stop
      const command = parseCommand(step);
      answers.push((command && (await runCommand(command))) || w.failed(step));
    }
    return answers.join(' ');
  }

  if (/^(?:(?:what(?:'s| are)|list|show(?: me)?|read) )?(?:all )?my routines$/i.test(text) || /^what routines (?:do i have|are there)$/i.test(text) || /^(?:(?:zeig(?:e)?(?: mir)?|nenn(?:e)?(?: mir)?|was sind) )?(?:alle )?meine routinen$|^welche routinen (?:habe ich|gibt es)$/i.test(text))
    return items.length ? w.all(items.map((r) => r.say)) : w.none;
  if (/^(?:delete|remove|forget) all(?: of)?(?: my)? routines$|^(?:lösche?|vergiss) alle(?: meine)? routinen$/i.test(text)) {
    save([]);
    return items.length ? w.wiped : w.empty;
  }
  let m = text.match(/^(?:delete|remove|forget) (?:the |my )?(?:routine (.+)|(.+?) routine)$/i) ?? text.match(/^(?:lösche?|vergiss) (?:die |meine )?(?:routine (.+)|(.+?)[- ]routine)$/i);
  if (m) {
    const gone = same(m[1] ?? m[2]);
    if (!gone) return items.length ? w.unknown(m[1] ?? m[2], items.map((r) => r.say)) : w.empty;
    save(items.filter((r) => r !== gone));
    return w.deleted(gone.say);
  }
  m = text.match(/^what (?:does|do|happens when i say|is in|'s in) (?:the |my )?(.+?)(?: routine)?(?: do)?$/i) ?? text.match(/^was (?:macht|passiert bei) (?:die (?:routine )?)?(.+?)(?:[- ]routine)?$/i);
  const about = m && same(m[1]);
  if (about) return w.does(about.say, about.steps);

  const made = define(text);
  if (!made) return null;
  if ('bad' in made) return w.bad(made.bad);
  const { say } = made;
  if (key(say).length < 2 || parseCommand(say)) return w.taken(say);
  const last = made.steps.filter(leaves);
  if (last.length > 1) return w.oneApp(last);
  const steps = [...made.steps.filter((s) => !leaves(s)), ...last];
  const old = same(say);
  if (!old && items.length >= MOST) return w.full(MOST);
  save([...items.filter((r) => r !== old), { say, steps }]);
  return w.saved(!!old, say, steps);
}
