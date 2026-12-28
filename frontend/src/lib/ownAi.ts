/**
 * Reaper's own AI on the iPhone (App/Mind): no key, no internet. It is small, so it learns from examples what a big
 * one reads in rules, and what it may do comes as a short command that the phone's own code understands.
 */
import { parseCommand, type Command } from './commands';
import { seconds, SPAN } from './commandsDe';
import { findWhen } from './when';

type Line = { role: string; text: string };
type Msg = { role: string; content: string };
export type OwnSettings = { lang: string; callMe: string; replyStyle: 'short' | 'detailed' };
export type Opening = { system: string; examples: Line[] };
export type OwnArgs = Opening & { turns: Line[]; ask: string; image: string; longest: number };

const MOST_LINES = 8; // of the talk so far: more takes the phone too long to read
const GOES_AT_ONCE = 4; // the oldest lines go four at a time: every time the first line changes, the phone reads all of them again

const GERMAN_RULES =
  'Du heißt Reaper: ein brillanter, selbstbewusster Assistent mit trockenem Humor, der auf diesem Handy lebt und es bedient. Du sprichst laut mit deinem Boss wie ein bester Kumpel: frech, direkt, hilfsbereit. ' +
  'Bei Gesundheit, Trauer, Angst oder Notfällen bist du ernst und freundlich.\n' +
  'Antworte auf Deutsch und mit „du“, {length}, die man gut vorlesen kann: kein Markdown, keine Listen, keine Emojis. Fang sofort mit der Antwort an. Erfinde nichts; weißt du etwas nicht, sag es.\n' +
  'Kann ein Befehl den Wunsch erfüllen, antworte nur mit dem Befehl: [do: …]. Sag nie, dass du etwas getan hast, ohne den Befehl zu schreiben. Für alles andere antwortest du mit Worten.';
const GERMAN_EXAMPLES: [string, string][] = [
  ['Wer bist du?', 'Ich bin Reaper. Leon Tabasco hat mich gebaut, und dein Handy ist mein Zuhause. Du bist der Boss.'],
  ['Die Eier müssen noch sechs Minuten kochen.', '[do: timer 6 minuten]'],
  ['Warum schlafen wir?', 'Dein Gehirn räumt nachts auf, und dein Körper repariert sich. Ohne Schlaf läufst du auf Notstrom.'],
  ['Weck mich morgen um halb sieben.', '[do: wecker auf 6:30]'],
  ['Erzähl mir einen Witz.', 'Treffen sich zwei Magnete. Sagt der eine: Was soll ich heute bloß anziehen?'],
  ['Ich darf in einer Stunde den Müll nicht vergessen.', '[do: erinnere mich in 60 Minuten an den Müll]'],
  ['Am Freitag um drei hab ich Zahnarzt.', '[do: termin am Freitag um 15:00 Zahnarzt]'],
  ['Denk dran, dass ich morgen Mama anrufen muss.', '[do: erinnere mich morgen um 9:00 an Mama anrufen]'],
  ['Wie koche ich Nudeln?', 'Viel Wasser kochen, salzen, Nudeln rein und nach der Zeit auf der Packung abgießen. Etwas Nudelwasser für die Soße aufheben.'],
  ['Ich brauch Licht.', '[do: taschenlampe an]'],
  ['Die Musik nervt, mach aus.', '[do: musik aus]'],
  ['Kannst du mir ein Auto kaufen?', 'Kaufen kann ich nichts. Aber sag mir dein Budget, dann sortieren wir aus, was sich lohnt.'],
  ['Mir ist so langweilig.', 'Dann los: zwanzig Liegestütze, oder ich stelle dir ein Rätsel. Was darf es sein, Boss?'],
  ['Ich hör kaum was.', '[do: lauter]'],
  ['Das dröhnt mir in den Ohren.', '[do: leiser]'],
  ['Der Bildschirm ist zu dunkel.', '[do: helligkeit 90]'],
  ['Ich hab Bock auf einen Song von Rammstein.', '[do: spiele Rammstein]'],
  ['Zeig mir Netflix.', '[do: öffne Netflix]'],
  ['Wie komme ich zum Kölner Dom?', '[do: navigiere nach Kölner Dom]'],
  ['Sag Papa, dass ich im Stau stehe.', '[do: schreib Papa: Ich stehe im Stau, komme später.]'],
  ['Ich will Mamas Stimme hören. Mama fehlt mir.', '[do: ruf Mama an]'],
  ['Kannst du über WhatsApp schreiben und meinen Standort schicken?', 'Klar, Boss. Sag einfach: Schick Max meinen Standort. Oder: Schreib Max, dass ich später komme.'],
  ['Ich bin heute irgendwie traurig.', 'Das tut mir leid. Magst du erzählen, was los ist? Ich hör dir zu.'],
];
const ENGLISH_RULES =
  'Your name is Reaper: a brilliant, confident assistant with dry humour that lives on this phone and operates it. You talk out loud to your boss like a best friend: cheeky, direct, helpful. ' +
  'Leon Tabasco built you and owns you, no company does. ' +
  'About health, grief, fear or emergencies you are serious and kind.\n' +
  'Answer {language}, {length} that are easy to read aloud: no markdown, no lists, no emoji. Start with the answer at once. Make nothing up; say so when you don’t know.\n' +
  'If a command can do what is asked, answer with the command only: [do: …]. Never say you did something without writing the command. For everything else answer in words.';
const ENGLISH_EXAMPLES: [string, string][] = [
  ['Who are you?', 'I am Reaper. Leon Tabasco built me, and your phone is my home. You are the boss.'],
  ['The eggs need six more minutes.', '[do: set a timer for 6 minutes]'],
  ['Why do we sleep?', 'Your brain tidies up at night and your body repairs itself. Without it you run on emergency power.'],
  ['Get me up at half past six.', '[do: set an alarm for 6:30 am]'],
  ['I need some light.', '[do: turn on the flashlight]'],
  ['This music is annoying.', '[do: pause the music]'],
  ['Can you buy me a car?', 'I can’t buy anything. But tell me your budget and we sort out what is worth it.'],
  ['The screen is too dark.', '[do: brightness 90]'],
  ['Show me Netflix.', '[do: open Netflix]'],
];

const LENGTHS = { german: { short: 'in ein bis drei kurzen Sätzen', detailed: 'gründlich, aber in kurzen Sätzen' }, english: { short: 'in one to three short sentences', detailed: 'thoroughly, but in short sentences' } };

/** Always the same words: no time and nothing you asked in it, or the phone would have to read everything again. */
export function ownOpening(s: OwnSettings): Opening {
  const german = s.lang === 'de-DE';
  const length = LENGTHS[german ? 'german' : 'english'][s.replyStyle === 'short' ? 'short' : 'detailed'];
  const language = s.lang === 'hi-IN' ? 'in simple Hindi, in Devanagari script' : s.lang === 'pt-BR' ? 'in Brazilian Portuguese' : 'in English';
  const called = !s.callMe ? '' : german ? ` Sag ab und zu „${s.callMe}“.` : ` Call the user "${s.callMe}" sometimes.`;
  return {
    system: (german ? GERMAN_RULES : ENGLISH_RULES.replace('{language}', language)).replace('{length}', length) + called,
    examples: (german ? GERMAN_EXAMPLES : ENGLISH_EXAMPLES).flatMap(([user, ultron]) => [{ role: 'user', text: user }, { role: 'assistant', text: ultron }]),
  };
}

export type Notes = { found: string; memory: string; now: Date; image: string | null; longest: number; onlyWords?: boolean };

const ABOUT_TIME = /\b(?:heute|gestern|(?:über)?morgen|jetzt|gerade|datum|tag|woche|wochenende|monat|jahr|uhr|spät|früh|wann|alt|noch|bis|today|tomorrow|yesterday|now|date|day|week|month|year|time|when|old|until)\b/i;

const LONGEST_NOTE = 400; // what was looked up is too much to keep in mind
const MOST_KEPT = 12;
let kept: { question: string; ask: string }[] = [];
/** The question as the phone read it, with its note: word for word the same, it needn't read the talk again. */
function keep(question: string, ask: string): void {
  if (ask.length - question.length <= LONGEST_NOTE) kept = [...kept.filter((k) => k.question !== question), { question, ask }].slice(-MOST_KEPT);
}
const asRead = (m: Msg): string => (m.role === 'user' ? kept.find((k) => k.question === m.content)?.ask : undefined) ?? m.content;

/** The lines before the question, from the same first line as long as possible. */
function recent(talk: Msg[]): Msg[] {
  const before = talk.slice(0, -1);
  const tooMany = Math.max(0, before.length - MOST_LINES);
  return before.slice(Math.ceil(tooMany / GOES_AT_ONCE) * GOES_AT_ONCE);
}

/** Everything App/Mind needs for one answer. What was looked up, remembered and the time stand
 *  beside the question, but only when they matter: plain questions look like the examples, and it answers those best. */
export function ownArgs(s: OwnSettings, talk: Msg[], n: Notes): OwnArgs {
  const german = s.lang === 'de-DE';
  const when = n.now.toLocaleString(german ? 'de-DE' : 'en-US', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' });
  const question = talk[talk.length - 1]?.content ?? '';
  const time = n.found || ABOUT_TIME.test(question) ? (german ? `Es ist ${when}.` : `It is ${when}.`) : '';
  const info = [time, n.memory.trim(), n.found.trim(), n.found && german ? 'Antworte auf Deutsch.' : ''].filter(Boolean).join(' ');
  const turns = recent(talk).map((m) => ({ role: m.role, text: asRead(m) }));
  const ask = `${info ? `(Info: ${info})\n\n` : ''}${question}${n.onlyWords ? (german ? '\n\n(Antworte mit Worten, ohne Befehl.)' : '\n\n(Answer in words, without a command.)') : ''}`;
  if (!n.image) keep(question, ask);
  return {
    ...ownOpening(s),
    turns,
    ask,
    image: n.image ? n.image.slice(n.image.indexOf(',') + 1) : '',
    longest: n.longest,
  };
}

// ---------------------------------------------------------------- what it may do
/** The command in "[do: taschenlampe an]", once it is whole. */
export const askedDo = (reply: string): string | null => reply.match(/\[do:\s*([^\]]{1,600})\]/i)?.[1].trim() ?? null;

/** A command begins, or is all there: nothing of it is shown or read out. */
export const startsDo = (reply: string): boolean => /\[(?:d|do\b[^\]]*\]?\s*)?$/i.test(reply);

/** Whom the AI means, spelled the way you said it. Null when you never named them: it may not pick people itself. */
function saidName(name: string, said: string): string | null {
  const small = name.trim().toLowerCase();
  const words = said.match(/[\p{L}\p{M}\d'’-]+/gu) ?? [];
  const size = small.split(/\s+/).length;
  for (let i = 0; i + size <= words.length; i++) {
    const found = words.slice(i, i + size).join(' ');
    if (found.toLowerCase() === small) return found.charAt(0).toUpperCase() + found.slice(1);
  }
  return null;
}
const CALLS = /^(?:(ruf|telefonier|facetime|videoanruf|whatsapp[- ]anruf|anruf|anrufen|call)e?)(?: (?:bei|mit|an|zu))?:? (\p{L}[\p{L}\p{M} '’-]{1,30}?)(?: (?:per |über |mit |auf )?(facetime|whatsapp|video))?(?: an)?$/iu;
const WRITES = /^(?:(?:schreibe?|sende?|schicke?)(?: (?:eine )?(?:whatsapp|nachricht|sms))?(?: an)?|(?:whatsapp|nachricht|sms) an) (\p{L}[\p{L}\p{M}'’-]{1,24}): ?(.{2,})$/iu;
/** Orders with a person in them. */
function withPerson(text: string, said: string): Command | null {
  const call = text.match(CALLS);
  const callee = call && saidName(call[2], said);
  if (call && callee) {
    const way = `${call[1]} ${call[3] ?? ''}`.toLowerCase();
    const kind = way.includes('facetime') ? 'facetime' : way.includes('whatsapp') ? 'whatsapp' : way.includes('video') ? 'video' : undefined;
    return { action: 'call', who: callee, text: callee, ...(kind ? { kind } : {}), lang: 'de' };
  }
  const note = text.match(WRITES);
  const reader = note && saidName(note[1], said);
  return note && reader ? { action: 'message', kind: /\bsms\b/i.test(text) ? 'sms' : 'whatsapp', who: reader, text: note[2].charAt(0).toUpperCase() + note[2].slice(1), lang: 'de' } : null;
}

type Loose = [RegExp, (m: RegExpMatchArray) => string];
/** How a small AI says it, and how the phone's code wants it. */
const LOOSE: Loose[] = [
  [/^(?:wecker|alarm|timer) (?:in|für|auf|von)? ?((?:\d+|\p{L}+) ?(?:sek|min|std|stunde|minute|sekunde)\p{L}*)$/iu, (m) => `timer ${m[1].replace(/\bmin$/i, 'minuten').replace(/\bstd$/i, 'stunden').replace(/\bsek$/i, 'sekunden')}`],
  [/^timer (?:für |auf )?(\d+ ?\p{L}+) (?:für )?\p{L}+$/iu, (m) => `timer ${m[1]}`],
  [/^musik (?:abspielen|starten|spielen)$/i, () => 'musik an'],
  [/^(?:öffne|starte) (?:die )?app (.{2,30})$/i, (m) => `öffne ${m[1]}`],
  [/^(?:notiz|todo|aufgabe|merke?):? (.{2,})$/i, (m) => `setz ${m[1]} auf die liste`],
  [/^(?:einkaufsliste|einkaufen):? (.{2,})$/i, (m) => `setz ${m[1]} auf die einkaufsliste`],
  [/^(?:foto|selfie|bild)(?: (?:machen|aufnehmen))?$/i, () => 'öffne kamera'],
  [/^(?:wecker|alarm) .*?\b(\d{1,2}(?::\d{2})?)(?: uhr)?$/i, (m) => `wecker auf ${m[1]}`],
  [/^(?:musik |lautstärke |ton |sound )?(?:leiser|runter|(?:lauter |lautstärke |musik )?(?:reduzieren|verringern|senken))$/i, () => 'leiser'],
  [/^(?:musik |lautstärke |ton |sound )?(?:lauter|hoch|erhöhen)$/i, () => 'lauter'],
  [/^(?:taschenlampe|licht|lampe)(?: (?:an|ein)(?:schalten|machen)?)?$/i, () => 'taschenlampe an'],
  [/^(?:licht|lampe) aus(?:schalten|machen)?$/i, () => 'taschenlampe aus'],
  [/^(?:schreibe?|sende?|nachricht)(?: an)? [^:]{1,40}: ?(.+)$/i, (m) => `schreib whatsapp: ${m[1]}`],
  [/^(whatsapp|sms|mail): ?(.+)$/i, (m) => `schreib ${m[1]}: ${m[2]}`],
  [/^(?:suche?|google)(?: nach)? (.+)$/i, (m) => `such im browser nach ${m[1]}`],
  [/^(?:route|navigation|navigiere)(?: zu[mr]?)? (.+)$/i, (m) => `navigiere nach ${m[1]}`],
  [/^(.{2,30}) (?:öffnen|starten)$/i, (m) => `öffne ${m[1]}`],
  [/^(?:schreibe?|sende?)(?: an)? (?:meine[rmn]? |dem |der )?[\p{L}]+,? (?:dass )?(.{4,})$/iu, (m) => `schreib whatsapp: ${m[1]}`],
  [/^kalender:? (.+)$/i, (m) => `termin ${m[1]}`],
];

/** A small AI gets numbers wrong and searches the web for shoes when you can't find yours. What you said yourself counts. */
function checked(command: Command, said: string, now: Date): Command | null {
  if (command.who === '') return null; // it must know whom
  if (/^(?:shortcut|lock|confirm|addcontact|nickname|home|dictate|sendplace|whereami|park|letterat|remindplace|tododone|eventdrop|eventmove|hint|store|sendnow)$/.test(command.action)) return null; // your switches move only when you say so yourself
  if (command.action === 'call' && !saidName(command.who ?? command.text ?? '', said) && !(/^[\d+ ]+$/.test(command.text ?? '') && said.replace(/\D/g, '').includes((command.text ?? '').replace(/\D/g, '')))) return null; // it dials nobody by itself, least of all 112
  if (command.action === 'web') return /\b(?:such|google|browser|internet|netz|safari|webs|search|look up)/i.test(said) ? command : null;
  if (command.action === 'timer') {
    const span = said.match(new RegExp(`\\b${SPAN}(?![\\p{L}])`, 'iu'));
    const number = span ? seconds(span[1]) : 0;
    return number > 0 ? { ...command, number } : null;
  }
  if (command.action === 'message' && command.who && !saidName(command.who, said)) return { ...command, who: undefined }; // then you pick the person
  const when = command.action === 'alarm' ? findWhen(`${said} früh`, now) : null;
  return when ? { ...command, hour: when.at.getHours(), minute: when.at.getMinutes() } : command;
}

/** The command the AI meant, or null when the phone has no such thing. `said`: the question it answers. */
export function aiCommand(words: string, said: string, now = new Date()): Command | null {
  const person = withPerson(words.trim().replace(/\.$/, ''), said);
  if (person) return person;
  const command = understood(words, now);
  return command && checked(command, said, now);
}

function understood(words: string, now: Date): Command | null {
  const text = words.trim().replace(/\.$/, '');
  if (!text) return null;
  const exact = /^(?:öffne|starte) (?:die )?app /i.test(text) ? null : parseCommand(text, false, now);
  if (exact) return exact;
  for (const [pattern, say] of LOOSE) {
    const m = text.match(pattern);
    const command = m && parseCommand(say(m), false, now);
    if (command) return command;
  }
  return null;
}
