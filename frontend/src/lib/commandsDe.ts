/**
 * The instant commands in German (commands.ts has the English ones). Each pattern covers the whole
 * sentence; anything else goes to the AI. `lang: 'de'` makes the phone answer in German.
 */
import { searched } from './searched';
import type { Command } from './commands';

type Rule = [string, (m: RegExpMatchArray, now: Date) => Command | null];

const UNDER_20 = ['null', 'ein', 'zwei', 'drei', 'vier', 'fünf', 'sechs', 'sieben', 'acht', 'neun', 'zehn', 'elf', 'zwölf', 'dreizehn', 'vierzehn', 'fünfzehn', 'sechzehn', 'siebzehn', 'achtzehn', 'neunzehn'];
const TENS = ['zwanzig', 'dreißig', 'vierzig', 'fünfzig', 'sechzig', 'siebzig', 'achtzig', 'neunzig'];
/** Every number up to 99 the way Germans say it: "fünfundvierzig". */
export const NUMBERS: Record<string, number> = Object.fromEntries([
  ...UNDER_20.map((word, n) => [word, n]),
  ...TENS.flatMap((ten, t) => UNDER_20.slice(0, 10).map((word, n) => [n ? `${word}und${ten}` : ten, (t + 2) * 10 + n])),
  ...['eine', 'einen', 'einer'].map((word) => [word, 1]),
  ['anderthalb', 1.5],
  ...UNDER_20.slice(1, 10).map((word, n) => [`${word}einhalb`, n + 1.5]),
]);
/** The same words for a pattern. Listed one by one they made every timer rule thousands of letters long, and the first answer late. */
const DIGITS = UNDER_20.slice(1, 10).join('|');
const NUMBER_WORDS = `null|${UNDER_20.slice(10).join('|')}|anderthalb|eine[nr]?|(?:(?:${DIGITS})und)?(?:${TENS.join('|')})|(?:${DIGITS})(?:einhalb)?`;
const UNITS: Record<string, number> = { s: 1, m: 60, h: 3600 };
const DAY_SECONDS = 24 * 3600;
const ONE_SPAN = String.raw`(?:(?:(?:eine |einer )?(?:halbe[nr]? |viertel ?|dreiviertel ?)stunde)|(?:\d{1,4}(?:,\d)?|${NUMBER_WORDS})\s*-?\s*(?:sekunden?|minuten?|stunden?))`;
export const SPAN = `(${ONE_SPAN}(?:(?: und|,)? ${ONE_SPAN})?)`;
const CLOCK = String.raw`(\d{1,2})(?:[:.](\d{2}))?(?: uhr(?: (\d{1,2}))?)?`;
const PUT = '(?:(?:stelle?|starte?|mache?|setze?) (?:bitte )?(?:mir )?(?:bitte )?)';
const THAT = '(?:daran,? |dran,? )?(?:dass |an )?';

export function seconds(span: string): number {
  return [...span.toLowerCase().matchAll(new RegExp(ONE_SPAN, 'giu'))].reduce((sum, [one]) => sum + secondsOf(one), 0);
}

function secondsOf(span: string): number {
  if (span.includes('halbe')) return UNITS.h / 2;
  if (span.includes('viertel')) return (UNITS.h / 4) * (span.includes('drei') ? 3 : 1);
  const [, n, unit] = span.match(/^(\S+?)\s*-?\s*(sekunde|minute|stunde)/) ?? [];
  if (!unit) return 0;
  return (NUMBERS[n] ?? Number(n.replace(',', '.'))) * (unit === 'stunde' ? UNITS.h : UNITS[unit[0]]);
}

type Clock = { hour: number; minute: number };
/** German times are on the 24-hour clock: "7 Uhr" is always the morning. */
function clock(h: string, colon?: string, after?: string): Clock | null {
  const [hour, minute] = [Number(h), Number(colon ?? after ?? 0)];
  return hour <= 23 && minute <= 59 ? { hour, minute } : null;
}

const alarm = (at: Clock | null): Command | null => at && { action: 'alarm', ...at, text: '' };

function remindAt(at: Clock | null, tomorrow: boolean, what: string, now: Date): Command | null {
  if (!at) return null;
  const due = new Date(now.getFullYear(), now.getMonth(), now.getDate() + (tomorrow ? 1 : 0), at.hour, at.minute);
  return due.getTime() - now.getTime() > DAY_SECONDS * 1000 ? { action: 'toofar' } : { action: 'remindat', ...at, text: what.trim() };
}

const timer = (span: string): Command | null => {
  const s = seconds(span);
  return s >= 1 && s <= DAY_SECONDS ? { action: 'timer', number: s } : null;
};
const torch = (how: string): Command => ({ action: 'torch', number: /aus/i.test(how) ? 0 : 1 });

export const GERMAN: Rule[] = [
  ['(?:pausiere|stoppe?) (?:die |das )?(?:musik|lied|wiedergabe)|(?:mach (?:die )?)?musik (?:aus|pause|stopp?)', () => ({ action: 'pause' })],
  ['(?:spiele?|starte) (?:die |etwas )?musik(?: ab| weiter)?|(?:mach (?:die )?)?musik an', () => ({ action: 'play' })],
  ['(?:spiele? )?(?:das |den )?nächste[sn]? (?:lied|song|titel)|(?:lied|song|titel) überspringen', () => ({ action: 'next' })],
  ['(?:spiele? )?(?:das |den )?(?:vorige|vorherige|letzte)[sn]? (?:lied|song|titel)', () => ({ action: 'previous' })],
  ['(?:mache? (?:es |die musik |den ton )?)?(lauter|leiser)', (m) => ({ action: /lauter/i.test(m[1]) ? 'louder' : 'quieter' })],
  ['(?:(?:stelle?|setze?|mache?) )?(?:die )?lautstärke (?:auf )?(\\d{1,3})\\s*(?:%|prozent)?', (m) => (Number(m[1]) <= 100 ? { action: 'volume', number: Number(m[1]) } : null)],
  ['stumm(?:schalten)?|ton aus|(?:mache? )(?:den )?ton aus', () => ({ action: 'volume', number: 0 })],
  ['(?:(?:mache?|schalte?) )?(?:die |meine )?taschenlampe (an|ein|aus)(?:schalten|machen)?', (m) => torch(m[1])],
  [`${PUT}?(?:einen |den |meinen )?wecker (?:auf |für |um )*${CLOCK}`, (m) => alarm(clock(m[1], m[2], m[3]))],
  [`wecke? mich (?:morgen )?(?:früh )?um ${CLOCK}(?: auf)?`, (m) => alarm(clock(m[1], m[2], m[3]))],
  [`${PUT}?(?:einen |den )?timer (?:auf |für |von )?${SPAN}`, (m) => timer(m[1])],
  [`${PUT}?(?:einen )?${SPAN} timer`, (m) => timer(m[1])],
  [`erinner[en]? mich in ${SPAN} ${THAT}(.{2,100})`, (m) => {
    const s = seconds(m[1]);
    return s >= 1 && s <= DAY_SECONDS ? { action: 'remindin', number: s, text: m[2].trim() } : { action: 'toofar' };
  }],
  [`erinner[en]? mich (morgen )?um ${CLOCK} ${THAT}(.{2,100})`, (m, now) => remindAt(clock(m[2], m[3], m[4]), !!m[1], m[5], now)],
  ['wie voll ist (?:der|mein) akku|(?:mein )?(?:akku|batterie)(?:stand)?|wie ist (?:der|mein) akkustand|wie ?viel (?:akku|prozent(?: akku)?|batterie) (?:habe?|hat) (?:ich|das handy|mein handy)(?: noch)?', () => ({ action: 'battery' })],
  ['(?:rufe?|wähle?) (?:die )?(\\+?[\\d ()-]{3,20}?)(?: an)?', (m) => ({ action: 'call', text: m[1].replace(/[^\d+]/g, '') })],
  ['(?:öffne|zeige?)(?: mir)? (?:die )?einstellungen', () => ({ action: 'settings', text: 'main' })],
  ['(?:öffne youtube und )?spiele? (?:mir )?(?:(?:was|etwas|musik|ein lied|einen song) von )?(.{2,80}?) (?:auf|bei|mit|in) spotify', (m) => ({ action: 'playthis', text: m[1].trim(), kind: 'spotify' })],
  ['öffne youtube und (?:spiele?|suche?)(?: nach)? (.{2,80})|spiele? (?:mir )?(?:was|etwas) von (.{2,80})', (m) => ({ action: 'playthis', text: (m[1] ?? m[2]).trim() })],
  ['(?:volle|maximale|(halbe)) lautstärke|lautstärke (?:auf )?(?:voll|maximum|(halb))', (m) => ({ action: 'volume', number: m[1] || m[2] ? 50 : 100 })],
  ['weiter(?:spielen|machen)?', () => ({ action: 'play' })],
  ['spiele? (?!.*\\b(?:spiel|quiz|schach|runde|mit mir)\\b)(.{2,80}?)(?: ab)?', (m) => (m[1].split(/\s+/).length > 10 ? null : { action: 'playthis', text: searched(m[1]) })],
  ["(?:öffne|starte) (?:mir )?(?:die |das |den )?([\\p{L}\\p{M}\\p{N} .'&+-]{1,40}?)(?: app|-app)?", (m) => ({ action: 'open', text: m[1].trim() })],
];

const POLITE = /\s*\b(?:bitte|mal)\b,?/giu;
/** "Starte bitte einen Timer" is the same command as "Starte einen Timer". What you want to be reminded of stays as you said it. */
export const plainGerman = (text: string): string => (/^\s*erinner/i.test(text) ? text : text.replace(POLITE, '').replace(/(^|\s)['’]?ne?n(?=\s)/gi, '$1einen')).trim();
export const ON_IPHONE_DE = /\s+auf (?:dem|meinem) (?:handy|iphone|telefon)$/i;
