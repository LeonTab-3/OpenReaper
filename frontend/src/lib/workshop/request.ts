/** "Bau mir eine Webseite über Hunde": what you want built. */
export type BuildRequest = { wish: string; name: string; isPage: boolean };

const ASK = '(?:(?:hey |ok |okay )?(?:reaper|jarvis)[\\s,.!]+)?(?:bitte )?';
const PAGE = 'web ?seiten?|web ?sites?|home ?page|internet ?seite|landing ?page|web ?app|app|online ?shop|spiel|game|taschenrechner|rechner|quiz|portfolio';
const CODE = 'programm|skript|script|code|bot|(?:python|java|javascript|html|css|php|swift|sql|c\\+\\+)(?:[ -](?:code|programm|skript|script))?';
const FILL = '(?:(?:mir|uns|mal|bitte|jetzt|schnell) )*';
const KIND = `((?:[\\p{L}-]+(?:e|en|er|es) ){0,3}?(?:[\\p{L}]+-?)?(?:(${PAGE})|${CODE}))`;
const FIRST = new RegExp(`^${ASK}(?:baue?|erstelle?|programmiere?|code|mache?|schreibe?|entwickle|entwickel|entwirf|generiere?) ${FILL}(ein(?:e|en)? |ne[n]? )?${KIND}(?:[ ,]+(.*))?$`, 'iu');
const LAST = new RegExp(`^${ASK}(?:kannst|könntest) du ${FILL}(ein(?:e|en)? |ne[n]? )?${KIND}(?:[ ,]+(.*?))? (?:bauen|erstellen|programmieren|machen|schreiben|coden|entwickeln)$`, 'iu');
/** "Mach das Spiel an", "Mach ein Spiel mit mir": that is no building. */
const NOT = /^(?:an|aus|auf|zu|lauter|leiser|weiter|mit mir|gegen mich|mit uns)\b/i;
const SMALL = /^(?:über|für|zu[mr]?|mit|von|vom|in|im|der|die|das|dem|den|ein|eine|einen|einem|einer|meine?[nmrs]?|unsere?[nmrs]?|und|wo|man|bitte|namens|thema)$/i;

const big = (word: string): string => word.charAt(0).toUpperCase() + word.slice(1);

/** "Mach die Webseite blau": that one is there already. */
const THERE = /^(?:die|das|den|diese[rsn]?|meine?[nr]?|unsere?[nr]?) /i;

export function buildRequest(said: string): BuildRequest | null {
  const text = said.trim().replace(/[\s.!?]+$/, '');
  const m = text.match(FIRST) ?? text.match(LAST);
  if (!m || THERE.test(m[2]) || (m[4] && NOT.test(m[4])) || /\bqr[- ]?code\b/i.test(m[2])) return null; // instant/code.ts draws those
  if (!m[1] && !/^(?:[\p{L}-]+ )?(?:python|java|html|css|php|code|web)/iu.test(m[2]) && !/\b(?:mir|uns)\b/i.test(text)) return null;
  const topic = (m[4] ?? '').split(/[\s,.:]+/).filter((w) => w && !SMALL.test(w)).slice(0, 2);
  return { wish: text, name: [...topic, m[2].split(' ').pop() ?? ''].map(big).join(' ').slice(0, 40), isPage: !!m[3] };
}

const HERE = '(?:auf|in|an|bei|zu|von|aus) (?:der|die|dem|das|den|meine[rnm]?|unsere[rnm]?) (?:web ?seite|web ?site|home ?page|landing ?page|web ?app|spiel|projekt|app|rechner|quiz|code|programm|skript|shop)|(?:im|am|ins|beim|vom) (?:spiel|projekt|code|programm|shop|quiz|rechner|skript)';
const CHANGE = new RegExp(`^${ASK}(?:ändere?|änder|mache?|setze?|füge?|baue?|tausche?|entferne?|lösche?|schreibe?|färbe?|verschiebe?|repariere?|verbessere?) (?=.*\\b(?:${HERE})\\b).{8,}$`, 'iu');
const BETTER = new RegExp(`^${ASK}(?:ändere?|verbessere?|repariere?|überarbeite) (?:die|das|mein|meine) (?:web ?seite|web ?site|home ?page|spiel|projekt|code|programm|shop|quiz|rechner|skript)(?:[:,]? .+)?$`, 'iu');
const LOOK = '(?:schwarz|weiß|rot|blau|grün|gelb|orange|lila|rosa|pink|türkis|grau|gold(?:en)?|silber|braun|bunt|dunkel|hell|dunkler|heller|größer|kleiner|breiter|schmaler|schöner|cooler|moderner|besser|schneller|schwerer|leichter|einfacher|länger|kürzer)';
const PAINT = new RegExp(`^${ASK}mache? (?:die|das|den|mein|meine) (?:web ?seite|web ?site|home ?page|spiel|quiz|rechner|taschenrechner|shop) (?:etwas |viel |noch |ein bisschen )*${LOOK}[.!]*$`, 'iu');
/** Parts that only something you built has. */
const PART = new RegExp(`^${ASK}(?:ändere?|änder|mache?|setze?|tausche?|entferne?|verschiebe?) (?:die |den |das |alle )(?:haupt|unter)?(?:überschrift|hintergrund|hintergrundfarbe|schriftart|schriftfarbe|navigation|menüleiste|buttons?|knöpfe|fußzeile|kopfzeile)\\b.{3,}$`, 'iu');
/** "Mach die Überschrift auf der Webseite blau": meant for the project you built last. */
export const changeRequest = (said: string): string | null => {
  const text = said.trim();
  return CHANGE.test(text) || BETTER.test(text) || PAINT.test(text) || PART.test(text) ? text : null;
};

const OPENS = new RegExp(`^${ASK}(?:zeige?|öffne|wo (?:sind|ist)|starte?) (?:mir )?(?:mal )?(?:meine?|alle|die|das|unsere?) (projekte|dateien|projektordner|(?:letztes? )?projekt|web ?seite|web ?site|home ?page)[.!?]*$`, 'iu');
/** "Zeig meine Projekte". */
export const opensProjects = (said: string): boolean => OPENS.test(said.trim());
