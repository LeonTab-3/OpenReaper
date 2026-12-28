import { isKind, KINDS, type Kind } from './kinds';
import { mended } from './mended';
import { templateFor } from './templates';

export type Product = { name: string; price: number };
/** What the AI thinks up. Everything the screens show is worked out from this. Prices in euros, before any order. */
export type Plan = {
  kind: Kind;
  idea: string;
  brand: string;
  slogan: string;
  headline: [string, string];
  pitch: string;
  audience: string;
  price: number;
  cost: number;
  shipping: number;
  adCost: number;
  products: Product[];
  categories: string[];
  videos: string[];
  hooks: string[];
  ads: string[];
  mails: string[];
};

const VAT = 0.19;
const FIXED_COSTS = 100;
const LISTS = { categories: 5, videos: 5, hooks: 6, ads: 3, mails: 4 } as const;
const cents = (x: number): number => Math.round(x * 100) / 100;

export const money = (x: number): string => `${x.toLocaleString('de-DE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} €`;

export type Numbers = { vat: number; fee: number; margin: number; afterAds: number; percent: number; breakEven: number | null };
export function numbers(p: Pick<Plan, 'price' | 'cost' | 'shipping' | 'adCost'>): Numbers {
  const vat = cents(p.price - p.price / (1 + VAT));
  const fee = cents(p.price * 0.029 + 0.3);
  const margin = cents(p.price - vat - p.cost - p.shipping - fee);
  const afterAds = cents(margin - p.adCost);
  return { vat, fee, margin, afterAds, percent: Math.round((afterAds / p.price) * 100), breakEven: margin > 0 ? Math.ceil(FIXED_COSTS / margin) : null };
}

/** How the budget is split. The reserve takes what rounding leaves over. */
export function budgetPlan(budget: number, kind: Kind = 'product'): { name: string; amount: number }[] {
  const parts = ([[kind === 'product' ? 'Gewerbe, Domain, Shop' : 'Gewerbe, Domain, Seite', 0.16], [KINDS[kind].tools, 0.15], ['Branding und Content', 0.08], ['Werbung zum Testen', 0.5]] as const)
    .map(([name, share]) => ({ name, amount: Math.round(budget * share) }));
  return [...parts, { name: 'Reserve', amount: budget - parts.reduce((sum, x) => sum + x.amount, 0) }];
}

export function domainNames(brand: string): string[] {
  const name = brand.toLowerCase()
    .replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss')
    .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40);
  return name ? ['de', 'com', 'shop'].map((end) => `${name}.${end}`) : [];
}

// ---------------------------------------------------------------- the AI's answer
const isRecord = (x: unknown): x is Record<string, unknown> => typeof x === 'object' && x !== null && !Array.isArray(x);
const text = (x: unknown, longest: number, otherwise: string): string => {
  const s = typeof x === 'string' ? x.replace(/\s+/g, ' ').trim() : '';
  return s ? s.slice(0, longest).trim() : otherwise;
};
const amount = (x: unknown, otherwise: number): number => (typeof x === 'number' && x >= 0 && x < 100_000 ? cents(x) : otherwise);

/** The first {…} in the answer, as a plan, also when it was cut off. Missing or odd parts come from the template for `wanted`, your idea. */
export function parsePlan(answer: string, wanted = ''): Plan | null {
  const raw = mended(answer);
  if (!isRecord(raw) || typeof raw.brand !== 'string' || typeof raw.idea !== 'string') return null;
  const kind = isKind(raw.kind) ? raw.kind : undefined;
  const base = templateFor(wanted || raw.idea, kind);
  const ships = base.kind === 'product';
  const list = (key: keyof typeof LISTS): string[] => {
    const given = Array.isArray(raw[key]) ? raw[key].map((x: unknown) => text(x, 90, '')).filter(Boolean) : [];
    return [...given, ...base[key]].slice(0, LISTS[key]);
  };
  const products = (Array.isArray(raw.products) ? raw.products : []).filter(isRecord)
    .map((x) => ({ name: text(x.name, 40, ''), price: amount(x.price, base.price) })).filter((x) => x.name);
  const headline = Array.isArray(raw.headline) ? raw.headline : [];
  const price = amount(raw.price, base.price) || base.price;
  return {
    kind: base.kind, idea: text(raw.idea, 50, base.idea), brand: text(raw.brand, 18, base.brand), slogan: text(raw.slogan, 60, base.slogan),
    headline: [text(headline[0], 28, base.headline[0]), text(headline[1], 28, base.headline[1])],
    pitch: text(raw.pitch, 200, base.pitch), audience: text(raw.audience, 60, base.audience),
    price, cost: amount(raw.cost, base.cost), shipping: ships ? amount(raw.shipping, base.shipping) : 0, adCost: amount(raw.adCost, base.adCost),
    products: [...products, ...base.products].slice(0, 3),
    categories: list('categories'), videos: list('videos'), hooks: list('hooks'), ads: list('ads'), mails: list('mails'),
  };
}

const FIRST_STEP: Record<Kind, string> = {
  product: '- Preise bei echten Lieferanten anfragen und ein Muster bestellen',
  service: '- Drei erste Kunden in deiner Nähe fragen und den Preis testen',
  digital: '- Zehn Leute die Idee zeigen, dann eine kleine erste Version bauen',
};

/** The plan as text, to share or keep. */
export function planText(p: Plan, budget: number): string {
  const n = numbers(p);
  const w = KINDS[p.kind];
  const rows = (items: string[]): string => items.map((x) => `- ${x}`).join('\n');
  return `${p.brand}: ${p.slogan}

Entwurf von Reaper. Alle Zahlen sind Annahmen. Es ist noch nichts gekauft, angemeldet oder veröffentlicht.

GESCHÄFTSIDEE
${p.idea}. ${p.pitch}
Zielgruppe: ${p.audience}

RECHNUNG ${w.unit.toUpperCase()}
Verkaufspreis ${money(p.price)}, MwSt. ${money(n.vat)}, ${w.cost} ${money(p.cost)}${p.shipping ? `, Versand ${money(p.shipping)}` : ''}, Zahlungsgebühr ${money(n.fee)}
Bleibt vor Werbung: ${money(n.margin)}, nach Werbung: ${money(n.afterAds)}

BUDGET (${money(budget)})
${rows(budgetPlan(budget, p.kind).map((x) => `${x.name}: ${money(x.amount)}`))}

PRODUKTE
${rows(p.products.map((x) => `${x.name}, ${money(x.price)}`))}

VIDEOS
${rows(p.videos)}

WERBE-HOOKS
${rows(p.hooks)}

ANZEIGEN
${rows(p.ads)}

E-MAILS
${rows(p.mails)}

DEINE NÄCHSTEN SCHRITTE
${FIRST_STEP[p.kind]}
- Name und Domain auf Markenrechte prüfen
- Gewerbe anmelden
- Impressum, Datenschutz und Widerruf für den Shop erstellen lassen
- Mit kleinem Werbebudget testen
`;
}
