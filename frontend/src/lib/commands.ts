/**
 * Instant phone commands, understood here without an AI: they work at once, offline and with no key.
 * Each pattern must cover the whole sentence; anything longer goes to the AI or to Pilot.
 * Adapted from Vikas Kashyap's Ultron phone app (mobile/src/phone/commands.ts). CommandPlugin.kt does them.
 */
import { plainNote } from './instant/notes';
import { invoke } from '@tauri-apps/api/core';
import { remember } from './lately';
import { keepKin } from './memory';
import { imperative, tidy } from './wording';
import { awaitAnswer, awaitChoice, awaitWho, awaitWords, sendsNow, setSendsNow } from './confirm';
import { GERMAN, ON_IPHONE_DE, plainGerman } from './commandsDe';
import { ON_IOS, ON_IOS_DE } from './commandsIos';
import { onAndroid, onIos } from './platform';
import { SWITCHES, SWITCHES_DE } from './switches';

export type Command = { action: string; text?: string; number?: number; hour?: number; minute?: number; date?: string; from?: string; kind?: string; who?: string; days?: number[]; lang?: 'de'; fromAi?: boolean; steps?: Command[] };

/** "7", "7:30 am", "19:05", "noon": the next time the clock shows that. */
export function nextClock(text: string, now: Date, morning = false): Date | null {
  const t = text.trim().toLowerCase().replace(/\./g, '').replace(/\s*o'?clock/, '');
  let h: number, mi = 0, half = '';
  if (t === 'noon' || t === 'midnight') h = t === 'noon' ? 12 : 0;
  else {
    const m = t.match(/^(\d{1,2})(?:[: ](\d{2}))?\s*(am|pm)?$/);
    if (!m) return null;
    h = Number(m[1]);
    mi = Number(m[2] ?? 0);
    half = m[3] ?? '';
    if (h > 23 || mi > 59 || (half && (h < 1 || h > 12))) return null;
    if (half) h = (h % 12) + (half === 'pm' ? 12 : 0);
  }
  const at = new Date(now);
  at.setHours(h, mi, 0, 0);
  // A bare "7" may mean the evening, whichever comes first; "wake me at 7" never does.
  const vague = !half && h >= 1 && h <= 12 && t !== 'noon' && !morning;
  while (at <= now) at.setTime(at.getTime() + (vague ? 12 : 24) * 3600_000);
  return at;
}

const UNIT: Record<string, number> = { s: 1, m: 60, h: 3600 };
const WORDS: Record<string, number> = { a: 1, an: 1, one: 1, two: 2, three: 3, five: 5, ten: 10, fifteen: 15, twenty: 20, thirty: 30 };
const SPAN = String.raw`(\d{1,4}|an?|one|two|three|five|ten|fifteen|twenty|thirty)\s*-?\s*(seconds?|secs?|minutes?|mins?|hours?|hrs?)`;
const seconds = (n: string, unit: string) => (WORDS[n.toLowerCase()] ?? Number(n)) * UNIT[unit[0].toLowerCase()];
const CLOCK = String.raw`([\d:. ]+(?:[ap]\.?m\.?)?|noon|midnight)`;
const NAME = String.raw`([\p{L}\p{M}\p{N} .'&+-]{1,40}?)(?: app)?`;
const PIECE = String.raw`(?:(?:the|this|my) )?(?:song|track|music|video|playback|audio)`;

const alarm = (at: Date | null, text = ''): Command | null =>
  at && { action: 'alarm', hour: at.getHours(), minute: at.getMinutes(), text: text.trim() };
// A reminder is an alarm or timer with your words on it: the clock app rings on time, also after a restart.
// ponytail: so it reaches 24 hours ahead; later days need the calendar.
const DAY = 24 * 3600_000;
const remindIn = (what: string, s: number): Command => (s >= 1 && s * 1000 <= DAY ? { action: 'remindin', number: s, text: what.trim() } : { action: 'toofar' });
function remindAt(what: string, clock: string, tomorrow: boolean, now: Date): Command | null {
  // "tomorrow at 9" is its morning; read it from midnight.
  const from = tomorrow ? new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 0, 0, -1) : now;
  const at = nextClock(clock, from, tomorrow);
  if (!at) return null;
  return at.getTime() - now.getTime() > DAY ? { action: 'toofar' } : { action: 'remindat', hour: at.getHours(), minute: at.getMinutes(), text: what.trim() };
}
const torch = (how: string): Command => ({ action: 'torch', number: /on|enable/i.test(how) ? 1 : 0 });
const LIGHT = String.raw`(?:the |my )?(?:flash ?light|torch(?: ?light)?)`;

/** Android settings pages, by what people call them. CommandPlugin.kt has the same names. */
const PAGES: Record<string, string> = {
  '': 'main', phone: 'main', wifi: 'wifi', 'wi-fi': 'wifi', bluetooth: 'bluetooth', display: 'display', screen: 'display', sound: 'sound',
  volume: 'sound', battery: 'battery', storage: 'storage', apps: 'apps', app: 'apps', location: 'location', notification: 'notifications', notifications: 'notifications',
};

type Rule = [string, (m: RegExpMatchArray, now: Date) => Command | null];
const RULES: Rule[] = [
  [`(?:pause|stop|halt)(?: playing)? ${PIECE}|pause|stop playing`, () => ({ action: 'pause' })],
  [`(?:resume|continue|unpause)(?: playing)? ${PIECE}|play (?:some |the |my )?music`, () => ({ action: 'play' })],
  ['(?:(?:play|skip to|go to) )?(?:the )?next (?:song|track|video)|skip (?:this |the )?(?:song|track|video)', () => ({ action: 'next' })],
  ['(?:(?:play|go (?:back )?to) )?(?:the )?(?:previous|last) (?:song|track|video)', () => ({ action: 'previous' })],
  ['(?:turn )?(?:the )?volume (up|down)|turn (up|down) (?:the )?volume|(?:make it |play it )?(louder|quieter)', (m) => ({ action: /up|louder/i.test(m[1] ?? m[2] ?? m[3]) ? 'louder' : 'quieter' })],
  ['(?:set (?:the |my )?|turn (?:the |my )?)?volume (?:to |at )?(\\d{1,3})\\s*(?:%|percent)?', (m) => (Number(m[1]) <= 100 ? { action: 'volume', number: Number(m[1]) } : null)],
  ['mute(?: (?:the )?(?:sound|volume|music|phone))?', () => ({ action: 'volume', number: 0 })],
  [`(?:turn|switch) (on|off) ${LIGHT}|(enable|disable) ${LIGHT}|(?:turn |switch )?${LIGHT} (on|off)`, (m) => torch(m[1] ?? m[2] ?? m[3])],
  [`(?:set|create|make) (?:an |my )?alarm (?:for |at )?${CLOCK}(?: (?:called|named|for|to) (.{1,60}))?`, (m, now) => alarm(nextClock(m[1], now), m[2])],
  [`wake me(?: up)? at ${CLOCK}`, (m, now) => alarm(nextClock(m[1], now, true), 'Wake up')],
  [
    `(?:(?:set|start) (?:a |an )?)?(?:timer (?:for |of )?${SPAN}|${SPAN} timer)`,
    (m) => {
      const s = seconds(m[1] ?? m[3], m[2] ?? m[4]);
      return s >= 1 && s <= 86400 ? { action: 'timer', number: s } : null;
    },
  ],
  [`remind me (?:in|after) ${SPAN} (?:to|about|that) (.{2,100})`, (m) => remindIn(m[3], seconds(m[1], m[2]))],
  [`remind me (?:to|about|that) (.{2,100}?) (?:in|after) ${SPAN}`, (m) => remindIn(m[1], seconds(m[2], m[3]))],
  [`remind me (tomorrow )?at ${CLOCK}( tomorrow)? (?:to|about|that) (.{2,100})`, (m, now) => remindAt(m[4], m[2], !!(m[1] || m[3]), now)],
  [`remind me (tomorrow )?(?:to|about|that) (.{2,100}?)( tomorrow)? at ${CLOCK}( tomorrow)?`, (m, now) => remindAt(m[2], m[4], !!(m[1] || m[3] || m[5]), now)],
  ["what(?:'?s| is) (?:my |the )?battery(?: level| status| percentage)?|how much battery (?:do i have|is left)(?: left)?|(?:my )?battery (?:level|status|percentage)", () => ({ action: 'battery' })],
  ['(?:open|show|go to) (?:the |my )?(?:([\\p{L}-]+) )?settings', (m) => {
    const page = PAGES[(m[1] ?? '').toLowerCase()];
    return page ? { action: 'settings', text: page } : null;
  }],
  // A number only: names need the contacts permission, which comes later.
  ['(?:call|dial|phone) (\\+?[\\d ()-]{3,20})', (m) => ({ action: 'call', text: m[1].replace(/[^\d+]/g, '') })],
  ['play (?!(?:me |a |an |the |some |any |my )*(?:games?|quiz|chess|cards|trivia|music|songs?|videos?|something|anything|along|with|it|that|this|them|one|store)$)(?!.*\\b(?:game|quiz|chess|with me|and then)\\b)(.{2,80})', (m) => {
    const what = m[1].replace(/^(?:me )?(?:(?:a|the|this|some) )?(?:(?:song|track|video)s? (?:called|named|of|by) )?/i, '').trim();
    const on = what.match(/^(.{2,}) (?:on|in|with) (youtube|spotify)$/i);
    return what.split(/\s+/).length > 10 ? null : { action: 'playthis', text: on ? on[1] : what };
  }],
  // Last, and only when the phone really has such an app: "open the door" goes to the AI.
  [`(?:open|launch|start) (?:the |my )?${NAME}`, (m) => ({ action: 'open', text: m[1].trim() })],
];

// Not \W: that also strips Hindi letters and vowel signs.
const FILLER = /^[^\p{L}\p{M}\p{N}+]*((hey|ok|okay)\s+)?(reaper[\s,.!]+)?((please|can you|could you)\s+)*|([\s,]+(please|reaper|sir))*[^\p{L}\p{M}\p{N}%]*$/giu;
const ON_PHONE = /\s+(on|in) (my |the |this )?(phone|iphone|mobile)$/i;

/** The command *said* is, or null when it is for the AI. *linked*: the PC does these, unless you say "on my phone". */
const shapes = new Map<string, RegExp>();
/** Each rule is loaded once, not again for every sentence. */
function whole(pattern: string): RegExp {
  const known = shapes.get(pattern);
  if (known) return known;
  const shape = new RegExp(`^(?:${pattern})$`, 'iu');
  shapes.set(pattern, shape);
  return shape;
}
const REMINDS = /^(?:remind(?:on|at|in)|every)$/;
/** "ich die Wäsche aufhängen muss" is read out as "die Wäsche aufhängen". */
const reminded = (c: Command): Command => (REMINDS.test(c.action) && c.text ? { ...c, text: plainNote(c.text) } : c);

export function parseCommand(said: string, linked = false, now = new Date()): Command | null {
  const words = tidy(said.trim().replace(FILLER, ''));
  if (linked && !ON_PHONE.test(words) && !ON_IPHONE_DE.test(words)) return null;
  const text = words.replace(ON_PHONE, '').trim();
  for (const [pattern, act] of onIos() ? [...SWITCHES, ...ON_IOS, ...RULES] : onAndroid() ? [...ON_IOS, ...RULES] : RULES) {
    const m = text.match(whole(pattern));
    const command = m && act(m, now);
    if (command) return command;
  }
  const german = plainGerman(words.replace(ON_IPHONE_DE, ''));
  for (const [pattern, act] of onIos() ? [...SWITCHES_DE, ...ON_IOS_DE, ...GERMAN] : onAndroid() ? [...ON_IOS_DE, ...GERMAN] : GERMAN) {
    const m = german.match(whole(pattern));
    const command = m && act(m, now);
    if (command) return { ...reminded(command), lang: 'de' };
  }
  const other = onIos() || onAndroid() ? imperative(words) : null;
  return other ? parseCommand(other, false, now) : null;
}

const HOME = 'reaper.home';
const AT_HOME = /^(?:hause|zuhause|nach hause|home)$/i;
function setHome(address: string): string {
  localStorage.setItem(HOME, address);
  return `Gemerkt: ${address}. Sag „Bring mich nach Hause“.`;
}

const WITH_SOMEONE = /^(?:call|message|sendplace|letterat)$/;
type Done = { said?: string; asks?: boolean; sure?: boolean; choices?: string[] };

/** Does it. What Reaper says, or null when the phone can't (no such app): then the AI gets the sentence. *yours*: your own words, not an AI's. */
export async function runCommand(asked: Command, isYours = false): Promise<string | null> {
  const yours = isYours && !asked.fromAi; // picking a Max doesn't make an AI's words yours
  const c = yours ? asked : { ...asked, fromAi: true };
  if (c.action === 'toofar') return c.lang === 'de' ? 'Erinnerungen gehen im Moment höchstens 24 Stunden im Voraus.' : 'I can set reminders up to 24 hours ahead for now.';
  if (c.action === 'sendnow') {
    setSendsNow(c.number === 1);
    return c.number === 1 ? 'Alles klar. Was du diktierst, geht ab jetzt sofort raus.' : 'Alles klar. Ich frage vor dem Senden wieder nach.';
  }
  if (c.action === 'hint') return c.text ?? null;
  if (c.who === '') {
    awaitWho(c);
    if (c.action === 'call') return c.lang === 'de' ? 'Wen soll ich anrufen?' : 'Who shall I call?';
    return c.lang === 'de' ? 'An wen?' : 'To whom?';
  }
  if (c.action === 'remindplace') {
    const place = localStorage.getItem(HOME) ?? '';
    if (!place) return 'Sag mir erst, wo du wohnst: „Mein Zuhause ist“ und dann die Adresse.';
    return (await invoke<Done>('plugin:reapercommand|run', { ...c, place }).catch((): Done => ({}))).said || null;
  }
  if (c.action === 'dictate') {
    awaitWords(c);
    return c.lang === 'de' ? `Was soll ich ${c.who} schreiben?` : `What shall I write to ${c.who}?`;
  }
  if (c.action === 'home') return setHome(c.text ?? '');
  const order = c.action === 'route' && AT_HOME.test(c.text ?? '') ? { ...c, text: localStorage.getItem(HOME) ?? '' } : c;
  if (order.action === 'route' && !order.text) return c.lang === 'de' ? 'Sag mir erst, wo du wohnst: „Mein Zuhause ist“ und dann die Adresse.' : 'Tell me where you live first: “My home is” and then the address.';
  // What an AI or a routine wants never rings by itself: you press call.
  const { fromAi, ...sent } = order;
  const done = await invoke<Done>('plugin:reapercommand|run', order.action === 'call' && fromAi ? { ...sent, careful: true } : sent).catch((): Done => ({}));
  if (done.choices?.length) awaitChoice(c, done.choices);
  if (done.asks && done.sure && yours && sendsNow()) return runCommand({ action: 'confirm', number: 1, ...(c.lang ? { lang: c.lang } : {}) });
  if (done.asks) awaitAnswer();
  if (yours && done.said && c.action === 'nickname' && c.who && c.text) keepKin(c.who, c.text);
  if (yours && done.said && c.who && WITH_SOMEONE.test(c.action)) remember(c.who);
  return done.said || null;
}
