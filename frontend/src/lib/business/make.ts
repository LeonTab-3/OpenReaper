import { complete } from '../complete';
import { parsePlan, type Plan } from './plan';
import type { MissionRequest } from './request';
import { templateFor } from './templates';

const ORDER = `Du planst kleine Online-Geschäfte in Deutschland. Antworte nur mit einem JSON-Objekt auf Deutsch, ohne Erklärung:
{"idea":"Geschäftsidee in 2 bis 4 Wörtern","brand":"erfundener Markenname, höchstens 12 Zeichen, keine bekannte Marke","slogan":"","headline":["2 bis 3 Wörter","1 bis 2 Wörter"],
"pitch":"ein Satz","audience":"Zielgruppe kurz","price":49.9,"cost":14,"shipping":4.9,"adCost":9,"products":[{"name":"","price":0}],
"categories":["5 kurze Produktgruppen"],"videos":["5 kurze Videotitel"],"hooks":["6 kurze Werbesätze"],"ads":["3 Anzeigentitel"],"mails":["4 E-Mails, z.B. Tag 0: Willkommen"]}
Preise in Euro und realistisch: price ist der Verkaufspreis mit MwSt., cost der Einkauf pro Stück, adCost Werbung pro Bestellung. Genau 3 products. Nur legale Produkte ohne Erlaubnispflicht.`;

export type Made = { plan: Plan; byAi: boolean };

/** Asks each AI you set up until one gives a usable plan. Without one, or when time runs out, the template stands in. */
export async function makePlan(request: MissionRequest, signal: AbortSignal): Promise<Made> {
  const ask = `Budget: ${request.budget} Euro. ${request.idea ? `Das Geschäft: ${request.idea}.` : 'Such selbst eine Idee aus, die sich klein testen lässt.'}`;
  const messages = [{ role: 'system', content: ORDER }, { role: 'user', content: ask }];
  const plan = await complete(messages, signal, { temperature: 0.9, max_tokens: 1400 }, parsePlan);
  return plan ? { plan, byAi: true } : { plan: templateFor(request.idea), byAi: false };
}

export type DomainState = 'free' | 'taken' | 'unknown';
/** Asks the public DNS whether the name is in use. A name without an entry can still belong to someone. */
export async function domainState(name: string, signal: AbortSignal): Promise<DomainState> {
  try {
    const r = await fetch(`https://dns.google/resolve?name=${encodeURIComponent(name)}&type=NS`, { signal });
    const found: unknown = r.ok ? await r.json() : null;
    const status = typeof found === 'object' && found !== null && 'Status' in found ? found.Status : null;
    return status === 3 ? 'free' : status === 0 ? 'taken' : 'unknown';
  } catch {
    return 'unknown';
  }
}
