/** "Ruf Mama an", "Schreib Max, dass ich später komme": the name goes to the phone, which finds the number (App/AddressBook.swift). */
import type { Command } from './commands';
import { direct, question, request } from './relayed';
import { message } from './commandsIos';
import { pick } from './instant/asked';
import { JOKES } from './instant/play';
import { lately, named, SOMEONE } from './lately';
import { timed } from './timed';
import { typed } from './typed';
import { placeFor, reworded } from './wording';

export { direct };

const NAME = String.raw`(?:(?:an|den|die|der|dem|meine[nmr]?|mein) )?([\p{L}\p{M}][\p{L}\p{M}'’.-]*(?: [\p{L}\p{M}][\p{L}\p{M}'’.-]*){0,2}?)`;
/** "Max, Lisa und Papa": the last one comes after "und", and every name begins with a capital. */
const GROUP = /^((?:[\p{L}\p{M}'’.-]+ (?:mal |bitte )?)?)((?:(?:meine[nmr]?|mein) )?\p{Lu}[\p{L}\p{M}'’.-]*(?: \p{Lu}[\p{L}\p{M}'’.-]*)?(?:, (?:(?:meine[nmr]?|mein) )?\p{Lu}[\p{L}\p{M}'’.-]*(?: \p{Lu}[\p{L}\p{M}'’.-]*)?){0,5},? und (?:(?:meine[nmr]?|mein) )?\p{Lu}[\p{L}\p{M}'’.-]*(?: (?!(?:Ich|Wir|Er|Sie|Es|Du|Ihr|Bin|Wo|Wann|Was|Wie|Hallo|Hey|Hi|Alles|Guten?|Danke|Heute|Morgen|Das|Der|Die|Bitte|Kommt|Habt|Dass)\b)\p{Lu}[\p{L}\p{M}'’.-]*(?= dass|:|,| (?:an|zurück)$))?)(?=[ :,]|$)/u;
const WANT = String.raw`(?:(?:kannst|könntest) du |ich (?:will|möchte|muss|würde gerne?) )`;
/** Words in the place of a name that are none. */
const NOBODY = /^(?:alexa|siri|mir|mich|dir|dich|uns|euch|ihn|ihm|ihr|sie|ihnen|es|das|was|etwas|alles|jemand(?:e[nm])?|niemand(?:e[nm])?|bescheid|noch|kurz|jetzt|einen?|eine[mr]?|kein.*|(?:den )?letzten?|auf|hier|an|in|für|über|mit|zu|als|wie|w-?lan|wifi|internet|bluetooth|hotspot|deutschland|gedichte?|texte?|songs?|lied(?:er)?|raps?|reime?|reden?|referate?|aufsatz|aufsätze|bewerbung(?:en)?|hausaufgaben?|briefe?|geschichten?|zusammenfassung(?:en)?|code|programme?|listen?|notiz(?:en)?|e-?mails?|witze?|.* (?:in|über|wie|mit|zu|von|für|als)$|guten?|danke|hallo|ja|nein|weiter|kürzer|länger|neu|nochmal|.* (?:auf|per|über|via|bei|einen?|eine) .*)\b/i;
/** Fire, ambulance and police: 112 reaches all of them, everywhere in Europe. iOS asks before it rings. */
const HELP = /^(?:(?:den|die|einen?) )?(?:polizei|feuerwehr|notarzt|krankenwagen|rettungswagen|rettungsdienst|notruf)$/i;
const BY = String.raw`(?: (?:per|über|auf|mit|via|bei) (?:dem )?(facetime|video|whatsapp|festnetz))?`;
const CALLS = [`(?:rufe?|klingel)(?: beim?)? (.{2,60}?)(?: jetzt| kurz| wieder| noch ?mal)*${BY}(?: jetzt| kurz| wieder| noch ?mal)* (?:an|zurück)`, `${WANT}(?:bei )?(.{2,60}?)${BY} (?:anrufen|zurückrufen)`,
  `(?:telefoniere?|verbinde? mich|anruf|starte einen anruf) (?:mit|bei|an) (.{2,60}?)${BY}`, `(?:(?:starte?|mache?) (?:einen )?)?(video(?=[ -]?(?:anruf|call))|facetime)(?:[ -]?(?:anruf|call))?(?: (?:mit|bei|an))? (.{2,60})`].map((p) => new RegExp(`^${p}$`, 'iu'));
/** "WhatsApp Videoanruf mit Max": WhatsApp opens the chat, the button for it is at the top. */
const BY_WHATSAPP = [/^(?:(?:starte?|mache?) (?:einen )?)?whatsapp[ -]?(?:video|sprach)?[ -]?(?:anruf|call)(?: (?:mit|bei|an))? (.{2,60})$/iu, /^rufe? (.{2,60}?) (?:per|über|auf|mit) whatsapp[ -]?video(?:anruf)? an$/iu];
const FETCH = /^(?:ruf|rufe|hol|hole) (.{2,40})$/iu;
const KINDS: Record<string, string> = { facetime: 'facetime', video: 'video', whatsapp: 'whatsapp', festnetz: 'landline' };
const DO = `^(?:${WANT})?`;
const WAY = String.raw`(?: (?:auf|per|über|bei|via) (whatsapp|sms|imessage|telegram|signal|insta(?:gram)?|snap(?:chat)?))?`;
const POST = '(whatsapp(?:[ -]nachricht)?|sms|nachricht|imessage|e-?mail|mail)';
/** People who speak say no colon: the message starts where a sentence starts. */
const START = String.raw`(?=(?:ja|nein|nee|jo|klar|ich|wir|er|sie|es|du|ihr|bin|sind|hab|habe|komme?|kommst|hallo|hi|hey|danke|alles|wo|wann|was|wie|warum|kannst|kommt|hast|bist|willst|ob|guten?|bitte|okay|ok|sorry|yo|ey|na|moin|servus|digga|bro|brudi|alter|lass|mach|ruf|melde?|warte|denk|vergiss|frohe|liebe|kein|keine|nicht|viel|happy|heute|morgen|das|der|die|hat|habt|kann|könnt|wer|leute)\b)`;
const SEPARATOR = `(?:(,? dass |[:,] ?| mit(?: dem text)?:? | und sag:? )| ${START})`;
const ASK = new RegExp(`${DO}frage?(?: mal)? ${NAME}${WAY},? (.{4,300})$`, 'iu');
/** Only who, not what yet: then Reaper asks. */
const EMPTY = [new RegExp(`${DO}(?:schreibe?|schicke?|sende?) ${NAME} (?:eine?|ne) ${POST}$`, 'iu'), new RegExp(`${DO}(?:schreibe?|schicke?|sende?)(?: (?:eine?|ne))? ${POST} an ${NAME}$`, 'iu'), new RegExp(`^[Ss]chreibe? (?=\\p{Lu})${NAME}${WAY}$`, 'u')];
const WRITES = [
  `(?:schreibe?|sage?|texte?|schicke?|sende?|antworte?) ${NAME}(?: bescheid)?${WAY}${SEPARATOR}(.{1,600})$`,
  `(?:schreibe?|schicke?|sende?) ${NAME} (?:eine?|ne) ${POST}${SEPARATOR}(.{1,600})$`,
  `(?:schreibe?|schicke?|sende?|mache?)(?: (?:eine?|ne))? ${POST} an ${NAME}${SEPARATOR}(.{1,600})$`,
].map((p) => new RegExp(DO + p, 'iu'));

/** What stands beside a name when you call: it always takes the mobile number, and iOS decides about the speaker. */
const BESIDE = / (?:auf (?:dem |seinem |ihrem )?handy|(?:über|auf|mit) (?:den |dem )?lautsprecher|auf laut)(?= |$)/i;

function call(spoken: string): Command | null {
  const said = spoken.replace(BESIDE, '');
  const digits = said.match(/^(?:rufe?|wähle?) (?:die (?:nummer )?)?(\+?\d[\d /()-]{2,20}?)(?: an)?$/i)?.[1];
  if (digits) return { action: 'call', text: digits.replace(/[^\d+]/g, '') };
  const chatted = BY_WHATSAPP.map((p) => said.match(p)?.[1]).find(Boolean);
  if (chatted && !NOBODY.test(chatted)) return { action: 'call', text: chatted, who: chatted, kind: 'whatsapp' };
  const fetched = said.match(FETCH)?.[1];
  const m = CALLS.map((p) => said.match(p)).find(Boolean);
  const [what, by] = m ? (/^(?:video|facetime)$/i.test(m[1]) ? [m[2], m[1]] : [m[1], m[2]]) : [fetched, undefined];
  if (what && HELP.test(what)) return { action: 'call', text: '112' };
  const name = m && what?.match(new RegExp(`^${NAME}$`, 'iu'))?.[1];
  const kind = by && KINDS[by.toLowerCase()];
  return name && !NOBODY.test(name) ? { action: 'call', text: name, who: name, ...(kind ? { kind } : {}) } : null;
}

const channel = (kind?: string): string => (/^(?:insta|snap)/i.test(kind ?? '') ? (/^insta/i.test(kind!) ? 'instagram' : 'snapchat') : /imessage/i.test(kind ?? '') ? 'sms' : (kind ?? 'whatsapp'));

function ask(said: string): Command | null {
  const m = said.match(ASK);
  const text = m && !NOBODY.test(m[1]) && question(m[3]);
  return text ? message(channel(m[2]), text, m[1]) : null;
}

function begin(said: string): Command | null {
  const [posted, addressed, bare] = EMPTY.map((p) => said.match(p));
  const [who, kind] = posted ? [posted[1], posted[2]] : addressed ? [addressed[2], addressed[1]] : bare ? [bare[1], bare[2]] : [];
  const order = who && !NOBODY.test(who) && !/mail/i.test(kind ?? '') ? message(channel(kind), '…', who) : null;
  return order && { ...order, action: 'dictate', text: '' };
}

/** "dass ich sie liebe" is meant for whoever reads it. Only with words that are about a person. */
const FEELS = /\b(ich (?:[\p{L}]+ )?)(?:sie|ihn)(?=.*\b(?:lieb\w*|vermiss\w*|brauche?|mag|hasse|abhole|besuche|umarme|anrufe)\b)|\b(ich (?:liebe|vermisse|brauche|mag|hasse|besuche) )(?:sie|ihn)(?= |$)/iu;
/** "dass ich um 8 da bin und bring Brot mit": the second half is an order already and keeps its words. */
const AND_ORDER = /^(.+?) (und (?:bring|kauf|ruf|sag|mach|komm|hol|nimm|warte?|denk|vergiss|schick|schreib|gib|lass|pass)(?:e)? .+)$/u;
function told(text: string): string {
  const both = text.match(/^(.+?),? und dass (.+)$/i);
  if (both) return `${direct(both[1])} und ${direct(both[2]).replace(/^(?:Ich|Wir|Er|Sie|Es|Du|Ihr)\b/, (word) => word.toLowerCase())}`;
  const m = text.match(AND_ORDER);
  return m ? `${direct(m[1])} ${m[2]}` : direct(text);
}
/** "ob er Zeit hat und ob er Lisa mitbringt" are two questions. */
function questions(clause: string): string | null {
  const each = clause.split(/,? und (?=(?:ob|wann|wo|wie|was|warum|wohin) (?:er|sie) )/i).map(question);
  return each.every(Boolean) ? each.join(' ') : question(clause);
}
const shaped = (said: string, isClause: boolean, isLiteral: boolean): string => typed(worded(said, isClause, isLiteral));
function worded(said: string, isClause: boolean, isLiteral: boolean): string {
  const text = said.replace(FEELS, (_, before?: string, after?: string) => `${before ?? after}dich`);
  const plain = isClause ? told(text) : text;
  if (isLiteral && !isClause) return text;
  const asks = /^(?:ob|(?:wann|wo|wie|was|warum|wohin) (?:er|sie)) /i.test(plain) ? questions(plain) : null; // "ob er mich abholen kann"
  return asks ?? request(plain) ?? plain.charAt(0).toUpperCase() + plain.slice(1);
}

function write(said: string): Command | null {
  const [direkt, posted, addressed] = WRITES.map((p) => said.match(p));
  const [who, kind, separator, text] = posted ? [posted[1], posted[2], posted[3], posted[4]] : addressed ? [addressed[2], addressed[1], addressed[3], addressed[4]] : direkt ? [direkt[1], direkt[2], direkt[3], direkt[4]] : [];
  if (!who || !text || NOBODY.test(who)) return null;
  const isClause = /dass $/i.test(separator ?? '');
  return message(channel(kind), shaped(text, isClause, !!separator), who);
}

/** Whoever reads "Schreib Max" and then small letters knows where the name ends. */
const PLAIN = /^[Ss]chreibe? ((?:de[mrn] |meine[mnr]? )?\p{Lu}[\p{L}'’.-]*(?: \p{Lu}[\p{L}'’.-]*)?) (?!eine?[nmr]? |in d|in mein|für mich|für uns|wie \p{Lu}|auf |per |über |bitte$|mal$|um$|zurück$)(\p{Ll}.{2,600})$/u;
function plainly(said: string): Command | null {
  const m = said.match(PLAIN);
  const who = m?.[1].replace(/^(?:de[mrn]|meine[mnr]?) /, '');
  return m && who && !NOBODY.test(who) && !/^(?:Python|Java|Html|Code|Deutsch|Englisch)/i.test(who) ? message('whatsapp', shaped(m[2], false, false), who) : null;
}
const sendPlace = (said: string): Command | null => {
  const who = placeFor(said);
  return who === null || (who && NOBODY.test(who)) ? null : { action: 'sendplace', who, kind: 'whatsapp' };
};
/** Things you have someone told, without saying the words. */
const NICE = ['Schön, dass es dich gibt.', 'Ich wollte nur mal sagen: Du bist super.', 'Hab gerade an dich gedacht. Ich wünsch dir einen richtig guten Tag!'];
const GREETS: [RegExp, (m: RegExpMatchArray) => string][] = [
  [/^(?:schreibe?|schicke?|sende?|erzähle?) (.{2,40}?) (?:einen|noch einen) (?:witz|flachwitz)$/i, () => pick(JOKES)],
  [/^(?:schreibe?|schicke?|sende?|sage?) (.{2,40}?) (?:(?:et)?was (?:nettes|liebes|schönes|süßes)|ein kompliment)$/i, () => pick(NICE)],
  [/^gratuliere?(?: an| bitte| mal)* (.{2,40}?)(?: zum geburtstag)?$/i, () => 'Alles Gute zum Geburtstag!'],
  [/^wünsche? (.{2,40}?) ((?:gute|viel|einen|eine|ein|schöne|frohe|frohes|alles)\b.{3,60})$/i, (m) => `Ich wünsche dir ${m[2]}!`],
  [/^entschuldige? dich (?:mal |bitte )*bei (.{2,40}?)(?: ((?:für|wegen) .{3,60}))?$/i, (m) => `Tut mir leid${m[2] ? ` ${m[2]}` : ''}!`],
  [/^bedanke? dich (?:mal |bitte )*bei (.{2,40}?)(?: (für .{3,60}))?$/i, (m) => `Danke${m[2] ? ` ${m[2]}` : ''}!`],
];
/** A number instead of a name. */
const TO_NUMBER = /^(?:schreibe?|schicke?|sende?)(?: an)?(?: die nummer)? (\+?\d[\d /-]{5,20}\d):? (?:dass (?=\p{L}))?(?!an\b)(\p{L}.{1,600})$/iu;
function greeted(said: string): Command | null {
  const number = said.match(TO_NUMBER);
  if (number) return message('whatsapp', number[2].charAt(0).toUpperCase() + number[2].slice(1), number[1]);
  for (const [shape, words] of GREETS) {
    const m = said.match(shape);
    const who = m?.[1].replace(/^(?:de[mrn]|meine[mnr]?) /i, '');
    if (m && who && !NOBODY.test(who)) return message('whatsapp', who === SOMEONE || / und /.test(who) ? words(m).replace('wünsche dir', 'wünsche euch') : words(m), who);
  }
  const asked = said.match(/^[Ff]rage?(?: mal| bitte)* (\p{Lu}[\p{L}'’.-]*)(?: (?:etwas|was|mal was))?$/u)?.[1];
  return asked && !NOBODY.test(asked) ? { action: 'dictate', kind: 'whatsapp', who: asked, text: '' } : null;
}
const WRITTEN = /^(?:message|dictate|sendplace)$/;
/** Calls know their own "auf WhatsApp". For all else it may stand anywhere, and "kannst du …" is an order too. */
function either(said: string): Command | null {
  const ringing = call(said);
  if (ringing) return ringing;
  const { text, kind } = reworded(said);
  const order = greeted(text) ?? sendPlace(text) ?? ask(text) ?? write(text) ?? plainly(text) ?? begin(text);
  if (!order || !kind || !WRITTEN.test(order.action)) return order;
  return { ...order, kind: channel(kind) };
}

const one = either;
const withWho = (order: Command, who: string): Command => ({ ...order, who, ...(order.action === 'call' ? { text: who } : {}) });
/** "Schreib ihr …": whom you wrote to or called last. */
function someone(said: string): Command | null {
  const text = named(said);
  const order = text ? one(text) : null;
  return order?.who === SOMEONE ? withWho(order, lately()) : null;
}
const CHAT = new RegExp(`^(?:schreibe?|schicke?|sende?)(?: mal| bitte)* (?:in|an) (?:(?:die|den|unsere[nr]?|meine[nr]?) )?(?:whatsapp[- ]?)?(?:\\p{L}*gruppe|\\p{L}+chat)(?: [\\p{L}\\d]+){0,2}?${SEPARATOR}(.{1,600})$`, 'iu');
/** No app may open a WhatsApp group from outside. Without a name WhatsApp shows your chats, with the words ready. */
function intoGroup(said: string): Command | null {
  const m = said.match(CHAT);
  return m && message('whatsapp', shaped(m[2], /dass $/i.test(m[1] ?? ''), !!m[1]));
}
/** Several people are read as one name, which then gets theirs back. */
export function person(said: string, now = new Date()): Command | null {
  const plan = timed(said, now);
  const order = plan && atOnce(plan.said);
  return order?.action === 'message' && order.who && !/^(?:instagram|snapchat)$/.test(order.kind ?? '') ? { ...order, action: 'letterat', date: plan!.date } : atOnce(said);
}
function atOnce(said: string): Command | null {
  const m = said.match(GROUP);
  const who = m?.[2].replace(/\b(?:meine[nmr]?|mein) /g, '');
  const order = who && !who.split(/, | und /).some((n) => NOBODY.test(n)) ? one(`${m![1]}${SOMEONE}${said.slice(m![0].length)}`) : null;
  if (!order || order.who !== SOMEONE) return someone(said) ?? intoGroup(said) ?? one(said);
  return withWho(order, who!);
}
