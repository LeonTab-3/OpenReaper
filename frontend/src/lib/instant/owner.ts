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

export function owner(said: string): string | null {
  const text = straight(asked(said));
  if (ASKS_ENGLISH.test(text)) return ENGLISH;
  return GERMAN.some((shape) => shape.test(text)) ? pick(ANSWERS) : null;
}

const OTHERS = '(?:Google|OpenAI|Meta|Anthropic|Microsoft|NVIDIA|Alibaba|Mistral|DeepSeek)';
const CLAIMS = new RegExp(`\\b(?:Ich (?:bin|wurde)|I am|I'm|I was)\\b[^.!?]{0,90}?\\b${OTHERS}\\b[^.!?]{0,60}[.!?]?`, 'g');
/** An AI that still says "I was trained by Google" is put right before anyone hears it. */
export const ownedBy = (answer: string): string => answer.replace(CLAIMS, `Ich bin Reaper, gebaut von ${NAME}.`);
