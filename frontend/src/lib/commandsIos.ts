/** Instant commands only the iPhone app has (App/PhoneActions.swift does them): what Reaper does on the PC, as far as iOS allows it. */
import type { Command } from './commands';
import { repeats } from './alarms';
import { EVERYDAY } from './everyday';
import { MORE } from './everydayMore';
import { APPOINTMENTS } from './appointments';
import { direct } from './relayed';
import { WAYS } from './ways';
import { findWhen, stamp } from './when';

type Rule = [string, (m: RegExpMatchArray, now: Date) => Command | null];

/** What is left of "an die Milch", "daran, dass ich …" once the time is out. */
const thing = (text: string): string =>
  text
    .replace(/^(?:(?:bitte|mal)\s+)*(?:(?:daran|dran),?\s*)?(?:dass\s+|an\s+(?:(?:die|den|das|meine[nm]?|mein)\s+)?|zu[mr]?\s+|für\s+|to\s+|about\s+|that\s+|wegen\s+)?/i, '')
    .replace(/^[\s,:.-]+|[\s,:.-]+$/g, '');

/** "Urlaub vom 3. bis 10. August" starts on the third, and its title says until when. */
const fromTo = (text: string): string =>
  text.replace(/^(.*?)\s*\bvom (\d{1,2}\.)\s?(\p{L}{3,9}|\d{1,2}\.)? ?bis (?:zum )?(\d{1,2}\. ?(?:\d{1,2}\.|\p{L}{3,9}))(.*)$/iu, (_, what: string, from: string, month: string | undefined, to: string, rest: string) => `am ${from} ${month ?? to.replace(/^\d{1,2}\. ?/, '')} ${what} (bis ${to.replace('.', '')})${rest}`);

function dated(action: 'event' | 'remindon', text: string, now: Date): Command | null {
  if (repeats(text)) return null; // alarms.ts knows "every day"
  const when = findWhen(fromTo(text), now);
  const what = when && thing(when.rest).replace(action === 'event' ? /^bei(?:m| der| dem)? / : /^$/, '');
  return when && what ? { action, date: stamp(when.at), text: action === 'remindon' ? what.replace(/^ich los(?:muss| muss)$/i, 'Du musst los').replace(/^ich (.+) (?:soll|muss|will|sollte|wollte)$/i, '$1') : what } : null;
}

const light = (percent: string): Command | null => (Number(percent) <= 100 ? { action: 'brightness', number: Number(percent) } : null);
const MESSENGERS: Record<string, string> = { telegram: 'telegram', signal: 'signal', instagram: 'instagram', snapchat: 'snapchat', sms: 'sms', nachricht: 'sms', message: 'sms', text: 'sms', whatsapp: 'whatsapp', 'whatsapp-nachricht': 'whatsapp', mail: 'mail', 'e-mail': 'mail', email: 'mail' };
export const message = (kind: string, text: string, who?: string): Command | null =>
  text.trim() ? { action: 'message', kind: MESSENGERS[kind.toLowerCase().replace(/\s+nachricht$/, '')] ?? 'whatsapp', text: text.trim(), ...(who ? { who: who.trim() } : {}) } : null;
const KIND = 'whatsapp(?:[ -]nachricht)?|sms|nachricht|e-?mail|mail';
const DARKEST = 5; // percent: you still see where to touch
const PAGE = String.raw`(?:https?:\/\/)?(?:[a-z0-9-]+\.)+[a-z]{2,}(?:\/\S*)?`;

const WHO = String.raw`(?:(?:meine[nmr]?|mein) )?([\p{L}\p{M}][\p{L}\p{M}'’.-]*(?: [\p{L}\p{M}][\p{L}\p{M}'’.-]*){0,2})`;
const NUMBER = String.raw`(\+?\d[\d /-]{4,20}\d)`;
const save = (name: string, number: string): Command => ({ action: 'addcontact', who: name.replace(/(?:['’]s?)? (?:nummer|handynummer)$/i, '').replace(/ (?:unter|mit)$/i, '').trim(), text: number.replace(/[^\d+]/g, '') });

export const ON_IOS_DE: Rule[] = [
  ...WAYS,
  ...APPOINTMENTS,
  ...MORE,
  ...EVERYDAY,
  ['wo bin ich(?: hier| gerade| eigentlich)*|(?:wie|was) ist (?:hier die|meine) adresse|(?:sage?|zeige?) mir,? wo ich (?:gerade )?bin', () => ({ action: 'whereami' })],
  ['(?:merke?|speicher[en]?)(?: dir)?,? (?:wo ich (?:gerade )?(?:parke|geparkt habe|stehe)|wo (?:mein|das) auto (?:steht|ist)|(?:meinen|den) parkplatz)|ich (?:parke|habe) hier(?: geparkt)?', () => ({ action: 'park' })],
  ['wo (?:steht|ist|parkt) (?:mein|das) auto|wo (?:habe ich|hab ich) (?:geparkt|mein auto (?:geparkt|abgestellt))|(?:bringe?|führe?) mich zu(?:m| meinem) auto', () => ({ action: 'findcar' })],
  [`(?:(?:wie (?:ist|lautet)|was ist|sage? mir|zeige?(?: mir)?|gib mir|such(?: mir)?) )?die (?:handy|telefon)?nummer von ${WHO}|welche (?:handy|telefon)?nummer hat ${WHO}`, (m) => ({ action: 'contact', kind: 'number', who: m[1] ?? m[2] })],
  [`(?:öffne|zeige?(?: mir)?)(?: den| meinen)?(?: whatsapp)?[ -]?chat (?:mit|von) ${WHO}`, (m) => ({ action: 'call', kind: 'chat', who: m[1], text: m[1] })],
  ['(?:mein zuhause ist|ich wohne|meine adresse ist)(?: in der| in| am)? (.{4,120}\\d.{0,60})', (m) => ({ action: 'home', text: m[1].trim() })],
  ['(?:setze?|schreibe?|pack(?:e)?|tu(?:e)?|füge?) (.{2,120}?) (?:auf|zu) (?:die|meine[rn]?|der) (einkaufsliste|to-?do-?liste|liste)(?: hinzu)?', (m) => ({ action: 'todo', text: m[1], ...(/einkauf/i.test(m[2]) ? { kind: 'shopping' } : {}) })],
  ['trage? (?:mir )?(?:bitte )?ein[:,]? (.{4,160})', (m, now) => dated('event', m[1], now)],
  ['(?:notiere?(?: dir| mir)?|schreibe? (?:mir )?auf)[:,]? (?!(?:dir |mir )?(?:das$|es$|wie |warum |was |auf |whats|telegram|signal|insta|snap|sms|imessage))(.{2,200})', (m) => ({ action: 'todo', text: m[1].replace(/^dass /i, '') })],
  ['(?:was (?:steht|ist) (?:noch )?auf|zeige?(?: mir)?|lies(?: mir)?) (?:der|die|meine[rn]?) (einkaufsliste|to-?do-?liste)(?: vor)?', (m) => ({ action: 'todos', ...(/einkauf/i.test(m[1]) ? { kind: 'shopping' } : {}) })],
  ['(?:suche?|such) (?:nach )?(.{2,150}) (?:im (?:internet|netz|web)|online)', (m) => ({ action: 'web', text: m[1].trim() })],
  ['(?:lied|song) zurück|(?:vorheriges|letztes) (?:lied|song)', () => ({ action: 'previous' })],
  [`wann (?:hat ${WHO} geburtstag|ist der geburtstag von ${WHO})`, (m) => ({ action: 'contact', kind: 'birthday', who: m[1] ?? m[2] })],
  [`(?:speicher[en]?|merke? dir) (?:die nummer )?${NUMBER} (?:als|unter|für|von) ${WHO}(?: ab| ein)?`, (m) => save(m[2], m[1])],
  [`speicher[en]? (?:die )?(?:nummer von )?${WHO}(?:['’]?s?)? (?:nummer )?(?:ab |ein )?(?:mit |unter )?${NUMBER}`, (m) => save(m[1], m[2])],
  ['sag mir (.{3,30}?) bescheid,? (?:dass|zu[mr]?|wegen) (.{2,120})', (m, now) => dated('remindon', `${m[1]} dass ${m[2]}`, now)],
  [`(?:(?:erstelle?|lege?|mache?|speicher[en]?) )?(?:einen )?neue[nr]? kontakt(?: an)?[:,]? ${WHO}[,:]? (?:mit (?:der )?(?:nummer )?)?${NUMBER}`, (m) => save(m[1], m[2])],
  [`(?:wenn ich ${WHO} sage,? (?:dann )?meine ich|mit ${WHO} meine ich) ${WHO}`, (m) => ({ action: 'nickname', who: m[1] ?? m[2], text: m[3] })],
  ['(?:(?:stelle?|mache?) )?(?:den |das )?(?:bildschirm|display|helligkeit) (?:auf )?(?:volle helligkeit|ganz hell|voll|maximum|(ganz dunkel|minimum))|(?:volle|maximale) helligkeit', (m) => ({ action: 'brightness', number: m[1] ? DARKEST : 100 })],
  ['(?:suche?|such) (?:im (?:internet|netz|web)|online) (?:nach )?(.{2,150})|googe?le? (?:nach )?(?!maps|drive|chrome)(.{2,150})', (m) => ({ action: 'web', text: (m[1] ?? m[2]).trim() })],
  ['(?:zeige?(?: mir)? (?:den weg|die route) (?:nach|zu[mr]?)(?: nächste[nrm]?)?|(?:bringe?|fahre?|navigiere?) mich zu[mr]? nächste[nrm]?|wo ist (?:hier )?(?:der|die|das) nächste) (.{2,80})', (m) => ({ action: 'route', text: m[1].trim() })],
  ['(?:(?:stelle?|setze?|mache?) )?(?:die |den )?(?:helligkeit|bildschirm) (?:auf )?(\\d{1,3})\\s*(?:%|prozent)?(?: hell)?', (m) => light(m[1])],
  ['(?:(?:mache?|drehe?|stelle?) )?(?:den |das |die )?(?:bildschirm|display|handy|helligkeit)?\\s*(heller|höher|dunkler|runter)', (m) => (/runter|höher/i.test(m[1]) && !/bildschirm|display|helligkeit/i.test(m[0]) ? null : { action: /heller|höher/i.test(m[1]) ? 'brighter' : 'darker' })],
  ['(?:system ?status|status ?bericht|(?:wie ist )?(?:der |dein )?(?:system|handy|geräte) ?-?status|wie (?:geht es|gehts) (?:dem|meinem) (?:handy|iphone|telefon)|wie ?viel (?:speicher|speicherplatz|platz) (?:habe? ich|ist)(?: noch)?(?: frei)?)', () => ({ action: 'status' })],
  ['(?:lies|zeige?|was (?:ist|steht) in) (?:mir )?(?:die |der |meiner |meine )?zwischenablage(?: vor)?', () => ({ action: 'clipboard' })],
  ['(?:(?:trage?|mache?|erstelle?|setze?|lege?|plane?)(?: mir)? )?(?:einen |den |nen )?(?:neue[nr] )?(?:kalender)?(?:termin|kalendereintrag)[:,]? (.{4,160}?)(?: ein| an)?', (m, now) => dated('event', m[1], now)],
  ['trage? (.{4,160}?) (?:in (?:den|meinen) kalender )?ein', (m, now) => dated('event', m[1].replace(/ in (?:den|meinen) kalender$/i, ''), now)],
  ['ich (?:muss|soll) ((?:heute|morgen|übermorgen|am \\p{L}+tag|um )(?=.*\\d).{0,30}(?:zu[mr]?|nach) \\p{Lu}.{2,40})', (m, now) => dated('remindon', m[1], now)],
  ['((?:heute|morgen|übermorgen)(?: früh| abend| mittag| nachmittag)? um \\d{1,2}(?::\\d\\d)?(?: uhr)?(?: \\d\\d)? (?:\\p{Lu}\\p{L}+ )(?!komm|habe|bin|ist|geh|kann|muss|soll)\\p{Ll}+en)', (m, now) => dated('remindon', m[1], now)],
  ['(?:erinner[en]? mich|erinnerung|vergiss nicht)[:,]? (?!um \\d|in (?:\\S+ ){0,2}(?:sekunde|minute|(?:viertel)?stunde))(.{4,160})', (m, now) => dated('remindon', m[1], now)],
  ['(?:navigiere?(?: mich)?|route|weg|bring(?:e)? mich|fahre?(?: mich)?) (?:nach|zu[mr]?|in) (.{2,80})', (m) => ({ action: 'route', text: m[1].trim() })],
  ['wie komme? ich (?:am besten )?(?:nach|zu[mr]?) (?!mehr\\b|geld\\b|dir\\b|euch\\b)(.{2,80})', (m) => ({ action: 'route', text: m[1].trim() })],
  [`(?:öffne|zeige?|gehe? auf|besuche?)(?: mir)?(?: die (?:seite|webseite|website))? (${PAGE})`, (m) => ({ action: 'web', text: m[1] })],
  ['(?:suche?|such|google|zeige?)(?: mir)? (?:im (?:browser|safari)|auf google)(?: nach)? (.{2,150})|(?:suche?|such) (?:nach )?(.{2,150}) im browser', (m) => ({ action: 'web', text: (m[1] ?? m[2]).trim() })],
  [`(?:schreibe?|sende?|schicke?|verfasse?)(?: mir)?(?: (?:eine?|ne))? (${KIND})(?: an ([\\p{L}\\p{M} -]{2,40}?))?(:|, dass| dass| mit(?: dem text)?) ?(.{1,600})`, (m) => message(m[1], /dass$/i.test(m[3]) ? direct(m[4]) : m[4], m[2])],
  ['kopiere?[: ]+(?!(?:das|es|dies|alles)$)(.{1,600})', (m) => ({ action: 'copy', text: m[1].trim() })],
];

export const ON_IOS: Rule[] = [
  ['(?:set (?:the )?)?(?:screen )?brightness (?:to |at )?(\\d{1,3})\\s*(?:%|percent)?', (m) => light(m[1])],
  ['(?:make (?:the |my )?(?:screen|display) )(brighter|darker|dimmer)|(?:turn )?(?:the )?brightness (up|down)', (m) => ({ action: /brighter|up/i.test(m[1] ?? m[2]) ? 'brighter' : 'darker' })],
  ['(?:system|phone|device) status|how much (?:storage|space) (?:do i have|is) (?:left|free)', () => ({ action: 'status' })],
  ['(?:read|show me|what(?:\'?s| is) (?:in|on)) (?:my |the )?clipboard', () => ({ action: 'clipboard' })],
  ['(?:add|create|make|schedule) (?:an? )?(?:appointment|event|meeting)[:,]? (.{4,160})', (m, now) => dated('event', m[1], now)],
  ['(?:navigate|directions|take me|route) to (.{2,80})', (m) => ({ action: 'route', text: m[1].trim() })],
  [`(?:open|go to|visit) (${PAGE})`, (m) => ({ action: 'web', text: m[1] })],
  ['(?:write|send)(?: me)?(?: an?)? (whatsapp|sms|text|message|email|e-mail|mail)(?: to [\\p{L} -]{2,40}?)?(?::| saying| that) ?(.{1,600})', (m) => message(m[1], m[2])],
];
