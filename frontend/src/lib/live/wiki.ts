/** "Wer war Goethe?", "Was ist ein Vulkan?": the first sentences of the German Wikipedia. */
const WHO = /^[Ww]er (?:ist|war|sind|waren) (?:eigentlich )?(\p{Lu}[\p{L}.'’-]*(?: (?:von|van|der|de|zu|\p{Lu}[\p{L}.'’-]*)){0,4})$/u;
const WHAT = /^[Ww]as (?:ist|sind|war|bedeutet) (?:(?:ein|eine|einen|der|die|das) )?(?:Wort |Begriff )?(\p{Lu}[\p{L}-]{2,40}(?: \p{Lu}[\p{L}-]{1,30}){0,2})$/u;
const TELL = /^(?:[Ee]rzähle?|[Ss]ag)(?: mir)? (?:etwas |was |mehr |alles )?über (?:(?:den|die|das|einen?|eine) )?(\p{Lu}[\p{L}.'’-]*(?: (?:von|van|der|de|\p{Lu}[\p{L}.'’-]*)){0,4})$/u;
const MINE = /^(?:Los|(?:Bundes|US-)?(?:[Kk]anzler|[Pp]räsident|[Mm]inister)(?:in)?|Papst|Weltmeister|Bürgermeister(?:in)?|König(?:in)?|Liebe|Deine?|Dein|Meine?|Ihr|Sie|Du|Unterschied|Sinn|Tabellenführer|Erster|Heute|Morgen|Neues|Uhrzeit|Nachrichten|Schlagzeilen|Dich|Mich|Uns|Wetter|Datum)\b/;
const MOST = 330;

export function wikiAsked(text: string): string | null {
  const topic = text.match(WHO)?.[1] ?? text.match(WHAT)?.[1] ?? text.match(TELL)?.[1];
  return topic && !MINE.test(topic) ? topic : null;
}

type Page = { title?: string; extract?: string; pageprops?: { disambiguation?: string } };
export function wikiSaid(data: { query?: { pages?: Page[] } }, topic: string): string | null {
  const page = data.query?.pages?.[0];
  const text = page?.extract?.replace(/\s*\((?:[^()]|\([^()]*\))*\)/g, '').replace(/\[[^\]]*\]/g, '').replace(/\s+([,.;])/g, '$1').replace(/\s+/g, ' ').trim();
  const isIt = topic.split(' ').some((word) => word.length > 2 && page?.title?.toLowerCase().includes(word.toLowerCase().slice(0, 6)));
  if (!text || !isIt || page?.pageprops?.disambiguation !== undefined || text.length < 25) return null;
  const sentences = text.match(/.+?(?<!\b(?:\d{1,2}|\p{L}|Dr|St|bzw|ca|etwa|Chr))\.(?=\s\p{Lu}|$)/gu)?.map((s) => s.trim()) ?? [text];
  const two = sentences.slice(0, 2).join(' ');
  return two.length <= MOST ? two : sentences[0].length <= MOST ? sentences[0] : null;
}

export async function wiki(topic: string, signal: AbortSignal): Promise<string | null> {
  const url = `https://de.wikipedia.org/w/api.php?action=query&format=json&formatversion=2&origin=*&prop=extracts%7Cpageprops&exintro=1&explaintext=1&exsentences=4&redirects=1&titles=${encodeURIComponent(topic)}`;
  return wikiSaid(await (await fetch(url, { signal })).json(), topic);
}
