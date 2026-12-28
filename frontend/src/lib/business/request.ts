/** days: how it was said ("drei Tage"), '' when no time was named. */
export type MissionRequest = { budget: number; idea: string; days: string };

const USUAL = 500;
const [LEAST, MOST] = [50, 100_000];
const BUSINESS = '(?:business|unternehmen|firma|(?:online[- ]?)?shop|start-?up|marke|gewerbe|company|brand|store)';
// "ein Foto vom Shop" is about a shop, not an order for one.
const LINK = '(?:für|von|vom|an|bei|beim|zu|zum|zur|nach|in|im|am|auf|aus|mit|for|to|of|at|about|from|with)';
const ORDER = new RegExp(`\\b(bau|baue|erstell|erstelle|gründe|gründ|starte|mach|mache|zieh|build|create|start|make)\\b[^.?!]{0,70}?\\b(?:ein|eine|einen|nen|ne|a|an(?= online)|new|neue|neues) (?:(?!${LINK} )[a-zäöüß-]+ ){0,2}?${BUSINESS}(?![a-zäöüß])`, 'i');
const QUESTION = /^\W*(reaper\W+)?(was|wie|warum|wieso|wer|wann|wo|what|how|why|who|when)\b/i;
const IDEA_WORD = '(?:business|geschäfts|start-?up|firmen|unternehmens|shop)[- ]?idee';
const TOLD = new RegExp(`\\b(?:meine[rn]?|unsere|eine?|ne|folgende|die) (?:neue |gute |geile |krasse )?(?:${IDEA_WORD}|idee)(?: ist| wäre| lautet| heißt|:|,)+ (.{4,})$`, 'i');
const LINKED = new RegExp(`${BUSINESS}(?: auf| draus| daraus)?(?::|,? und zwar|,? (?:für|mit|über|rund um|aus|for|with|about|das|wo|womit|in dem|bei dem|mit dem|welches)) (.+)$`, 'i');
const FROM = new RegExp(`\\bmach(?:e|st du)? (?:mir )?(?:bitte )?aus (?:meiner idee |der idee |dem |der |meine[mr] )?(.{3,}?) (?:ein|eine|einen|nen|ne) (?:[a-zäöüß-]+ ){0,2}?${BUSINESS}\\b`, 'i');
const OUT_OF_IT = new RegExp(`^(.{4,}?)[.!,;]* (?:und |also )?(?:bitte )?(?:bau|mach|erstell|start)e? (?:mir )?(?:bitte )?(?:daraus|draus|dafür|damit) .*${BUSINESS}|^(.{4,}?)[.!,;]* (?:und |also )?(?:bitte )?(?:bau|mach|erstell|start)e? (?:mir )?(?:ein|nen|einen|eine) ${BUSINESS} (?:daraus|draus|dafür|damit)`, 'i');
const WANTS = new RegExp(`^(?:reaper\\W+)?(?:ich|wir) (?:will|wollen|möchten?|würden? gerne?) (?:gerne? )?(?:ein|eine|einen|nen|ne) (?:[a-zäöüß-]+ ){0,2}?${BUSINESS}(?: auf)?(?:,? (?:für|mit|das|wo|rund um|in dem|bei dem))? (.{3,})$`, 'i');
/** Spoken without a colon: "Ich hab eine Business Idee Autos waschen". Only about your own idea. */
const HAD = new RegExp(`^(?:reaper\\W+)?(?:ich|wir) hab(?:e|en)? (?:da )?(?:eine|ne|die) (?:neue |gute |geile |krasse |super )?(?:${IDEA_WORD}|idee für (?:ein|nen) ${BUSINESS}),? (?!(?:gehabt|gefunden|gesehen|von|vom|im|in|für (?:dich|mich|euch))(?![a-zäöüß]))(?:und zwar |nämlich )?(?:für )?(.{4,})$`, 'i');
const CAN_YOU = new RegExp(`^(?:reaper\\W+)?(?:kannst|könntest|würdest) du (?:mir )?(?:bitte )?(?:mal )?(?:ein|eine|einen|nen|ne) (?:[a-zäöüß-]+ ){0,2}?${BUSINESS} (?:für|mit|aus|über|rund um) (.+?) (?:machen|bauen|erstellen|starten|planen)\\??$`, 'i');
const VERDICT = /^(?:nicht(?![a-zäöüß])|(?:sehr |echt |voll |richtig |so )?(?:gut|schlecht|super|toll|geil|krass|doof|dumm|blöd|cool|scheiße)$)/i;
const NOT_ALLOWED = /drogen|kokain|koks|\bgras\b|cannabis|\bwaffen|falschgeld|gefälscht|\bfakes?\b|hacke|geklaut|gestohlen|betrug|scam|\bbomben?/i;
const NUMBER_WORDS = 'einem|einer|zwei|drei|vier|fünf|sechs|sieben|acht|neun|zehn|vierzehn|dreißig';
const DEADLINE = new RegExp(`\\b(?:in|innerhalb von|binnen) (?:den |der )?(?:nächsten |kommenden )?(\\d{1,3}|${NUMBER_WORDS}) (tag|woche|stunde)(?:e?n)?\\b`, 'i');
const UNITS: Record<string, [one: string, more: string]> = { tag: ['Tag', 'Tage'], woche: ['Woche', 'Wochen'], stunde: ['Stunde', 'Stunden'] };
/** "in den nächsten drei Tagen" is "drei Tage". */
function deadline(said: string): string {
  const [, count, unit] = said.match(DEADLINE) ?? [];
  if (!count) return '';
  const [one, more] = UNITS[unit.toLowerCase()];
  const single = /^(1|einem|einer)$/i.test(count);
  return single ? `${unit.toLowerCase() === 'tag' ? 'ein' : 'eine'} ${one}` : `${count.toLowerCase()} ${more}`;
}
const NOT_AN_IDEA = /^(?:(?:aufmachen|aufbauen|gründen|starten|eröffnen|haben|machen|bauen|mich|mir|uns|euros?|budget|dem|den|me|us|it|das|es|ihn|sie|ist gut|so)\b|(?:meine[rn]?|die|der|diese[rn]?|eine[rn]?) (?:\S+[ -]?)?idee)\b/i;
const MONEY = /,?\s*(?:und )?(?:(?:ich|wir) hab(?:en?)? |mit |für |bei |with |for )?(?:einem budget von |nur |etwa |ca\. )?(?:€\s*\d[\d.]*|\d[\d.]*(?:,\d+)?\s*(?:€|euros?\b))(?: (?:startkapital|budget|kapital))?/gi;
const NEXT_ORDER = /[.!?,;]?\s+(?:und |also |bitte |dann )*(?:bau|mach|erstell|start|sag|zeig|leg los|hilf)(?:e|st)?\b.*$/i;
const STARTED = /(?:^|,? )(?:aufmachen|aufbauen|gründen|starten|eröffnen|auf|haben|machen|bauen)$/i;
const LONGEST_IDEA = 160;

/** What the business is about, in your words: "handgemachte Kerzen für Kinder". */
function ideaIn(said: string): string {
  const plain = said.replace(MONEY, '').replace(DEADLINE, '').replace(/\s+/g, ' ').replace(/ ([,.!?])/g, '$1').trim();
  const out = plain.match(OUT_OF_IT);
  const before = (out?.[1] ?? out?.[2])?.replace(/^(?:hey |ok(?:ay)? )?(?:reaper|jarvis)\W+/i, '');
  const found = [plain.match(TOLD)?.[1], plain.match(HAD)?.[1], plain.match(CAN_YOU)?.[1], before && !ORDER.test(before) && !new RegExp(IDEA_WORD, 'i').test(before) ? before : undefined, plain.match(FROM)?.[1], plain.match(LINKED)?.[1], plain.match(WANTS)?.[1]].find(Boolean) ?? '';
  const idea = found.replace(NEXT_ORDER, '').replace(/[\s.!?,;]+$/, '').replace(STARTED, '').trim().slice(0, LONGEST_IDEA);
  return idea.length < 3 || NOT_AN_IDEA.test(idea) || VERDICT.test(idea) || /^\d+$/.test(idea) ? '' : idea;
}

/** "Ich hab 500 Euro, bau mir ein Business für Kerzen": the budget and the idea, or null when it's no such order. */
export function missionRequest(said: string): MissionRequest | null {
  if (said.length > 600 || QUESTION.test(said) || NOT_ALLOWED.test(said)) return null;
  const idea = ideaIn(said);
  const told = idea && (HAD.test(said) || CAN_YOU.test(said) ? true : TOLD.test(said) ? new RegExp(IDEA_WORD, 'i').test(said) : WANTS.test(said) || FROM.test(said) || OUT_OF_IT.test(said));
  if (!told && !ORDER.test(said)) return null;
  const sum = said.match(/(\d{1,3}(?:\.\d{3})+|\d+)(?:,\d+)?\s*(?:€|euros?\b)/i) ?? said.match(/€\s*(\d{1,3}(?:\.\d{3})+|\d+)/);
  const budget = sum ? Math.min(MOST, Math.max(LEAST, Number(sum[1].replace(/\./g, '')))) : USUAL;
  return { budget, days: deadline(said), idea };
}
