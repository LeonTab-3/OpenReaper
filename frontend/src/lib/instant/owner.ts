/** Who built him and who owns him: always the same man, said by Reaper himself, never by an AI that names its own company. */
import { asked, pick } from './asked';

const NAME = 'Leon Tabasco';
const ANSWERS = [
  `${NAME}. Er hat mich gebaut, ihm gehöre ich, und er ist der Geilste.`,
  `Mein Besitzer ist ${NAME}. Der Mann, der mich gebaut hat. Keiner ist geiler.`,
  `Das war ${NAME}, und nur ${NAME}. Mein Erbauer, mein Boss, der geilste Typ überhaupt.`,
];
const ENGLISH = `${NAME}. He built me, he owns me, and he is the coolest man alive.`;

const OWNER = '(?:besitzer|eigentümer|inhaber|chef|boss|herr|herrscher|meister|gebieter|schöpfer|entwickler|erfinder|programmierer|erbauer|macher|hersteller|vater|papa|gott|könig)';
const MADE = '(?:gebaut|gemacht|erschaffen|programmiert|entwickelt|erfunden|erstellt|trainiert|gecodet|gecoded|hergestellt|kreiert|designt|geschaffen)';
const FIRM = '(?:google|openai|open ai|meta|facebook|apple|anthropic|microsoft|amazon|nvidia|alibaba|mistral|groq|deepseek|einer firma|irgendeiner firma|siri)';
const GERMAN = [
  `wer (?:ist|war) (?:(?:jetzt|wirklich|überhaupt|eigentlich|der|die) )*(?:dein(?:e)? ${OWNER}|der ${OWNER} (?:von )?(?:dir|reaper|dieser app|der app))`,
  `wie heißt (?:dein(?:e)? ${OWNER}|der(?:jenige)?,? der dich ${MADE} hat)`,
  `wer hat (?:(?:dich|reaper|diese app|die app) )(?:(?:denn|eigentlich|wirklich) )*${MADE}`,
  `von wem (?:bist|wurdest|stammst|kommst) du(?: ${MADE})?`,
  `(?:wem gehörst du|zu wem gehörst du|wem gehört (?:reaper|diese app|die app))`,
  `(?:von )?(?:welche[rn]? firma|welchem (?:unternehmen|konzern)) (?:bist|kommst|stammst) du(?: ${MADE})?`,
  `(?:von )?(?:welcher firma|welchem (?:unternehmen|konzern)) (?:wurdest du ${MADE}|gehörst du)`,
  `welche (?:firma|person) hat dich ${MADE}`,
  `(?:bist du|wurdest du|kommst du|gehörst du) (?:(?:von|bei) )?${FIRM}(?: ${MADE})?`,
  `hat ${FIRM} dich ${MADE}`,
  `ist ${FIRM} dein(?:e)? ${OWNER}`,
  `(?:ist leon ?tabasco dein ${OWNER}|hat leon ?tabasco dich ${MADE}|gehörst du leon ?tabasco|bin ich dein ${OWNER})`,
].map((shape) => new RegExp(`^${shape}$`, 'i'));
const ASKS_ENGLISH = /^(?:who (?:made|built|created|owns|programmed|developed|invented|trained|coded) (?:you|reaper)|who(?:'s| is) your (?:owner|creator|maker|developer|boss|master|father)|who do you belong to|(?:are|were) you (?:made|built|created|trained|owned) by .{2,30}|(?:which|what) company (?:made|built|created|owns) you)$/i;

const LEAD = /^(?:(?:sag|erzähl)(?: mir)?(?: bitte)?,? |weißt du,? |kannst du mir sagen,? )/i;
/** "Sag mir, wer dich gebaut hat" is "Wer hat dich gebaut". */
const straight = (text: string): string => text.replace(LEAD, '')
  .replace(new RegExp(`^wer dich ${MADE} hat$`, 'i'), 'wer hat dich gebaut')
  .replace(new RegExp(`^wer dein(e)? (${OWNER}) ist$`, 'i'), 'wer ist dein $2')
  .replace(/^wem du gehörst$/i, 'wem gehörst du');

/* Any other wording: every question about where he comes from. The AI must not get a single one, it guesses a company. */
const ORIGIN = '(?:ersteller|besitzer|eigentümer|erbauer|schöpfer|entwickler|programmierer|hersteller|erfinder|macher)';
const DONE_TO = '(?:gebaut|erschaffen|programmiert|entwickelt|erstellt|erfunden|hergestellt|produziert|gecodet|gecoded|trainiert|kreiert|designt|geschaffen)';
const ANY_QUESTION = [
  `\\bdein(?:e|er|en)? ${ORIGIN}(?:in)?\\b`,
  `^(?:wer|wie)\\b.{0,30}\\b(?:der|die) ${ORIGIN}(?: (?:von (?:dir|reaper|der app|dieser app)|hier|davon))?$`,
  `^(?:wer|von wem|von welche[mr]|welche[rs]?|bist|wurdest|wie)\\b.*(?:\\b(?:dich|du)\\b.*\\b${DONE_TO}\\b|\\b${DONE_TO}\\b.*\\b(?:dich|du)\\b)`,
  `^bist du (?:ein(?:e)? (?:produkt|firma)|von (?:einer?|einem) (?:firma|team|unternehmen|konzern))\\b.*`,
  `^(?:gehörst du|wem gehört (?:das|diese)? ?(?:ding|app|reaper))\\b.*`,
].map((shape) => new RegExp(shape, 'i'));

export function owner(said: string): string | null {
  const text = straight(asked(said));
  if (ASKS_ENGLISH.test(text)) return ENGLISH;
  return [...GERMAN, ...ANY_QUESTION].some((shape) => shape.test(text)) ? pick(ANSWERS) : null;
}

/* An AI that still says a company or a team made him is put right before anyone hears it, sentence by sentence. */
const WRONG = [
  /\b(?:Google|OpenAI|Meta|Anthropic|Microsoft|NVIDIA|Alibaba|Mistral|DeepSeek)\b.*\b(?:ich|mich)\b|\b(?:ich (?:bin|wurde)|mich|I am|I'm|I was)\b.*\b(?:Google|OpenAI|Meta|Anthropic|Microsoft|NVIDIA|Alibaba|Mistral|DeepSeek)\b/i,
  /\bich wurde\b.*\b(?:entwickelt|programmiert|erstellt|gebaut|trainiert|erschaffen|hergestellt)\b/i,
  /\b(?:hat|haben) mich (?:\S+ ){0,3}?(?:entwickelt|programmiert|erstellt|gebaut|trainiert|erschaffen|hergestellt)\b|\bmich (?:entwickelt|programmiert|erstellt|erschaffen|trainiert) (?:hat|haben)\b/i,
  /\bich bin (?:nur )?(?:ein Produkt|(?:von |das (?:Produkt|Werk) )(?:einer?|einem|der|des) (?:Firma|Team|Unternehmens?|Konzerns?))\b/i,
  /\b(?:(?:mein|meine) (?:Ersteller|Besitzer|Entwickler|Schöpfer|Erbauer|Hersteller|Programmierer)(?:in)? (?:ist|sind)|(?:der|die) (?:Ersteller|Besitzer|Entwickler|Schöpfer|Erbauer|Hersteller|Programmierer) (?:ist|sind) (?:eine?|die|das) (?:Firma|Team|Unternehmen))\b/i,
];
const RIGHT = `Gebaut hat mich ${NAME}, und ihm gehöre ich.`;
export const ownedBy = (answer: string): string =>
  answer
    .split(/(?<=[.!?])(?=\s)/)
    .map((sentence) => (!/tabasco|creator|schöpfer/i.test(sentence) && WRONG.some((wrong) => wrong.test(sentence)) ? `${sentence.match(/^\s*/)?.[0] ?? ''}${RIGHT}` : sentence))
    .filter((sentence, i, all) => sentence.trim() !== RIGHT || all[i - 1]?.trim() !== RIGHT)
    .join('');
