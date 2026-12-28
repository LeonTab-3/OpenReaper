import { complete } from '../complete';
import { parsePlan, type Plan } from './plan';
import type { MissionRequest } from './request';
import { built, builtLately } from './lately';
import { freshIdea, templateFor } from './templates';

const ORDER = `Du planst kleine Geschäfte in Deutschland. Nennt der Nutzer eine Idee, planst du genau diese Idee, keine andere. Antworte nur mit einem JSON-Objekt auf Deutsch, ohne Erklärung, jede Angabe passend zur Idee:
{"kind":"product, service oder digital","idea":"Geschäftsidee in 2 bis 4 Wörtern","brand":"erfundener Markenname, höchstens 12 Zeichen, keine bekannte Marke","slogan":"","headline":["2 bis 3 Wörter","1 bis 2 Wörter"],
"pitch":"ein Satz","audience":"Zielgruppe kurz","price":0,"cost":0,"shipping":0,"adCost":0,"products":[{"name":"","price":0}],
"hooks":["6 kurze Werbesätze"],"videos":["5 kurze Videotitel"],"ads":["3 Anzeigentitel"],"categories":["5 kurze Angebotsgruppen"],"mails":["4 E-Mails, z.B. Tag 0: Willkommen"]}
Preise in Euro und realistisch: price ist der Verkaufspreis mit MwSt., cost was ein Verkauf dich kostet, adCost Werbung pro Kunde. kind ist product für Waren, service für Arbeit bei Kunden, digital für Apps, Kurse und Inhalte. Genau 3 products mit echten Namen. Nur Legales.`;

export type Made = { plan: Plan; byAi: boolean };

const over = (signal: AbortSignal): Promise<null> => new Promise((done) => (signal.aborted ? done(null) : signal.addEventListener('abort', () => done(null), { once: true })));

/** Asks each AI you set up until one gives a usable plan. When time runs out, what it wrote so far counts. Without any, a template for your idea stands in. */
export async function makePlan(request: MissionRequest, signal: AbortSignal): Promise<Made> {
  const lately = builtLately();
  const own = request.idea || freshIdea(lately);
  const ask = `Budget: ${request.budget} Euro. ${request.idea ? `Meine Idee: ${request.idea}. Plane genau dieses Geschäft.` : `Such selbst eine Idee aus, die sich klein testen lässt, zum Beispiel in dieser Richtung: ${own}.${lately.length ? ` Nimm nicht: ${lately.join(', ')}.` : ''}`}`;
  const messages = [{ role: 'system', content: ORDER }, { role: 'user', content: ask }];
  let soFar = '';
  const read = (answer: string): Plan | null => parsePlan(answer, request.idea);
  const whole = complete(messages, signal, { temperature: 0.9, max_tokens: 1400 }, read, (text) => (soFar = text));
  const plan = (await Promise.race([whole, over(signal)])) ?? read(soFar);
  const made = plan ? { plan, byAi: true } : { plan: templateFor(own), byAi: false };
  built(made.plan.idea);
  return made;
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
