import type { Plan } from './plan';

/** Used when no AI answers in time, and to fill gaps in an answer. */
const NEON: Plan = {
  idea: 'Personalisierte LED-Neonschilder', brand: 'NAMENLICHT', slogan: 'Dein Name. Dein Licht.',
  headline: ['Dein Name.', 'Leuchtet.'], pitch: 'Name, Spruch oder Logo als LED-Schild für Zimmer, Gaming-Setup und Café.',
  audience: '16 bis 35, Zimmer-Deko und Gaming', price: 49.9, cost: 14, shipping: 4.9, adCost: 9,
  products: [{ name: 'Name bis 6 Zeichen', price: 49.9 }, { name: 'Wunschspruch', price: 79.9 }, { name: 'Logo für Studio und Café', price: 129 }],
  categories: ['LED-Neonschilder', 'Gaming-Zimmerdeko', 'Persönliche Geschenke', 'Hochzeit und Events', 'Café- und Studio-Deko'],
  videos: ['Dein Name. Licht.', 'Zimmer-Makeover', 'Gaming-Setup', 'Geschenkidee', 'Vorher / Nachher'],
  hooks: ['Dein Zimmer ist langweilig. Noch.', 'Dein Name. Als Licht.', 'Setup-Upgrade in 30 Sekunden.', 'Das Geschenk, das niemand vergisst.', 'Warum hat das noch keiner?', 'Vorher: grau. Nachher: Neon.'],
  ads: ['Dein Name als Neonschild', '10 % auf dein erstes Schild', 'Das perfekte Geschenk'],
  mails: ['Tag 0: Willkommen + 10 %', 'Tag 2: So pflegst du dein Schild', 'Tag 5: Bilder von Kunden', 'Warenkorb-Erinnerung nach 1 Stunde'],
};

const capital = (s: string): string => s.charAt(0).toUpperCase() + s.slice(1);

export function templateFor(idea: string): Plan {
  const what = idea.trim().slice(0, 40);
  if (!what || /neon|led-?schild/i.test(what)) return NEON;
  const word = what.split(/[\s-]+/).pop()!.replace(/[^\p{L}]/gu, '').slice(0, 9);
  return {
    idea: capital(what), brand: `${word}werk`.toUpperCase(), slogan: `${capital(what)}, die bleiben.`,
    headline: [`${capital(word)}.`, 'Neu gedacht.'], pitch: `${capital(what)} in kleiner Auflage, persönlich und schnell geliefert.`,
    audience: '20 bis 45, kauft gern online', price: 34.9, cost: 9.5, shipping: 4.9, adCost: 7,
    products: [{ name: 'Starter', price: 34.9 }, { name: 'Bestseller-Set', price: 59.9 }, { name: 'Geschenkbox', price: 79.9 }],
    categories: [capital(what), 'Geschenksets', 'Limitierte Auflage', 'Nachfüllen und Zubehör', 'Für Firmen'],
    videos: ['Auspacken', 'So wird es gemacht', '3 Gründe dafür', 'Geschenkidee', 'Vorher / Nachher'],
    hooks: ['Das kennst du so noch nicht.', 'Stopp. Das brauchst du.', 'Warum alle danach fragen.', 'Klein, aber fein gemacht.', 'Das Geschenk, das gut ankommt.', 'Nur in kleiner Auflage.'],
    ads: [`${capital(what)}, neu gedacht`, '10 % auf die erste Bestellung', 'Das perfekte Geschenk'],
    mails: ['Tag 0: Willkommen + 10 %', 'Tag 2: Die Geschichte dahinter', 'Tag 5: Das sagen Kunden', 'Warenkorb-Erinnerung nach 1 Stunde'],
  };
}
