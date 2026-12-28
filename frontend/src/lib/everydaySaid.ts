/** What people say when they don't know the right words. Used by everydayMore.ts, before the wider rules. */
import { wake } from './alarms';
import type { Command } from './commands';

type Rule = [string, (m: RegExpMatchArray, now: Date) => Command | null];
const hint = (text: string): (() => Command) => () => ({ action: 'hint', text });
const [LOUDEST, QUIET] = [100, 10];
const NAME = "(\\p{Lu}[\\p{L}'’.-]*(?: \\p{Lu}[\\p{L}'’.-]*)?)";
const FINGER = 'Tippen und wischen darf auf dem iPhone nur dein Finger. Sag mir lieber, was du haben willst, dann öffne ich es.';

export const SAID: Rule[] = [
  ['ich (?:brauche?|will|möchte|hätte gerne?) (?:einen |nen |mal )*wecker (?:für|auf|um) (.{1,60})', (m, now) => wake(m[1], now)],
  [`(?:ich (?:will|möchte|muss|würde gerne?) )(?:mal |kurz )*mit ${NAME} (?:telefonieren|sprechen|reden)`, (m) => ({ action: 'call', who: m[1], text: m[1] })],
  [`(?:schicke?|sende?|mache?) (?:mal )?(?:eine |ne )?(?:sprachnachricht|sprachmemo|voice) (?:an|für) ${NAME}`, (m) => ({ action: 'call', kind: 'chat', who: m[1], text: m[1] })],
  ['(?:lautstärke |ton )?(?:ganz laut|(?:auf )?(?:maximal|maximum|volle pulle|voll)|volle lautstärke)(?: lautstärke)?', () => ({ action: 'volume', number: LOUDEST })],
  ['(?:lautstärke |ton )?(?:ganz leise|(?:auf )?(?:minimal|minimum))', () => ({ action: 'volume', number: QUIET })],
  ['(?:mache?|schließe?|beende?) (?:die app )?(?:snapchat|instagram|tiktok|youtube|whatsapp|spotify|safari|netflix|discord|telegram|facebook|die app|diese app)(?: zu| aus)?', hint('Andere Apps schließen darf nur dein Finger: Wisch von unten bis zur Mitte hoch und dann die App nach oben weg.')],
  ['(?:gehe?|geh) (?:mal )?(?:zurück|eine seite zurück)|(?:scrolle?|wische?) (?:mal )?(?:nach )?(?:runter|hoch|unten|oben|links|rechts|weiter)|(?:tippe?|klicke?) (?:mal )?(?:auf|da) .{1,40}', hint(FINGER)],
  ['(?:wie heißt|was ist das für) (?:die|eine) straße(?: hier)?|in welcher (?:straße|stadt) bin ich(?: hier| gerade)?', () => ({ action: 'whereami' })],
  ['(?:hast du|sind) (?:meine |die )?erinnerung(?:en)? (?:gespeichert|gestellt|drin)|woran (?:musst|sollst|wolltest) du mich (?:noch )?erinnern', () => ({ action: 'pending', kind: 'reminder' })],
];

/** "Was siehst du?": wants eyes, so the camera goes on by itself. */
const EYES = /^(?:was siehst du(?: (?:da|hier|gerade|vor dir))*|(?:schaue?|guck|sieh) (?:dir )?(?:mal )?(?:das (?:mal )?an|durch die kamera|hier(?: hin)?|(?:mal )?her)|was ist das hier|was (?:halte|habe?) ich (?:da |hier |gerade )*in der hand|erkennst du (?:das|was das ist)|was ist das für (?:ein|eine) (?:pflanze|blume|baum|tier|hund|vogel|auto|käfer|pilz|gebäude)|(?:öffne|starte?|mache?|schalte?) (?:mal )?(?:die )?kamera (?:an |auf )?und (?:sag|sage|erklär|erkläre|schau|guck)(?: mir)?,? .{3,60})$/i;
export const wantsEyes = (said: string): boolean => EYES.test(said.trim().replace(/^(?:(?:hey|ok|okay)\s+)?(?:reaper|jarvis)[\s,.!]+/i, '').replace(/\b(?:bitte|jetzt)\b\s?/gi, '').replace(/[\s.!?]+$/, ''));
