import { kindOf, type Kind } from './kinds';
import type { Plan } from './plan';

/** Used when no AI answers in time, and to fill gaps in an answer. */
const NEON: Plan = {
  kind: 'product', idea: 'Personalisierte LED-Neonschilder', brand: 'NAMENLICHT', slogan: 'Dein Name. Dein Licht.',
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
const LONGEST_TITLE = 40;
const WISH = /^(?:dass )?(?:ich|wir) (?:will|wollen|möchten?|würden? gerne?) (?:gerne? )?(?:dass )?/i;
const DOING = /,? (?:zu )?(?:verkaufen|anbieten|machen|aufmachen|eröffnen|gründen|starten|bauen|entwickeln)$/i;

/** "eine App, die Hausaufgaben erklärt" is "App, die Hausaufgaben erklärt": short enough for a heading. */
export function titleOf(idea: string): string {
  const what = idea.trim().replace(/[.!?\s]+$/, '').replace(WISH, '').replace(DOING, '').replace(/^(?:einen?|ein|nen|ne|die|der|das|den|meine?n?) /i, '');
  const name = what.match(/^([^:]{4,40}): /)?.[1]; // "Autopflege: Du kommst zum Kunden"
  if (name) return capital(name);
  if (what.length <= LONGEST_TITLE) return capital(what);
  const short = what.slice(0, LONGEST_TITLE + 1).replace(/[\s,]+\S*$/, '').replace(/,? (?:und|oder|die|der|das|für|mit|aus|in|wo|zum?|zur)$/i, '');
  return capital(short || what.slice(0, LONGEST_TITLE));
}

const GENERAL = /^(?:apps?|business|service|shop|online|website|webseite|kurse?|laden|firma|marke|idee|leute|menschen|kunden|software|plattform|sachen|dinge|internet|handy|deutschland|zuhause|für|mit|von|vom|zum|zur|bei|beim|den|dem|der|die|das|des|und|oder|aus|per|vor|nach|ein|eine|einen)$/i;
const ENDINGS = ['werk', 'ly', 'heim', 'kraft', 'loft', 'ino', 'punkt', 'zeit'];
/** The word the idea is about, its first syllable and an ending: the same idea always gets the same name. */
function brandFor(title: string): string {
  const about = title.split(/ (?:für|bei|per|mit|zum|zur) /i)[0]; // what follows says who or how
  const words = about.split(/[^\p{L}]+/u).filter((w) => w.length > 2 && !GENERAL.test(w));
  const word = (words.find((w, i) => i > 0 && /^\p{Lu}/u.test(w)) ?? words[0] ?? title).replace(/[^\p{L}]/gu, '');
  const stem = word.match(/^[^aeiouyäöü]*[aeiouyäöü]+[^aeiouyäöü]{1,2}/i)?.[0] ?? word.slice(0, 6);
  const sum = [...title].reduce((n, c) => n + c.charCodeAt(0), 0);
  return `${stem}${ENDINGS[sum % ENDINGS.length]}`.toUpperCase();
}

type Filling = Pick<Plan, 'price' | 'cost' | 'shipping' | 'adCost' | 'products' | 'audience' | 'videos' | 'hooks' | 'mails'> & { pitch: string; groups: string[]; ads: string[] };
const FILLINGS: Record<Kind, Filling> = {
  product: {
    price: 34.9, cost: 9.5, shipping: 4.9, adCost: 7, audience: '20 bis 45, kauft gern online', pitch: 'in kleiner Auflage, persönlich und schnell geliefert.',
    products: [{ name: 'Starter', price: 34.9 }, { name: 'Bestseller-Set', price: 59.9 }, { name: 'Geschenkbox', price: 79.9 }], groups: ['Geschenksets', 'Limitierte Auflage', 'Nachfüllen und Zubehör', 'Für Firmen'],
    videos: ['Auspacken', 'So wird es gemacht', '3 Gründe dafür', 'Geschenkidee', 'Vorher / Nachher'],
    hooks: ['Das kennst du so noch nicht.', 'Stopp. Das brauchst du.', 'Warum alle danach fragen.', 'Klein, aber fein gemacht.', 'Das Geschenk, das gut ankommt.', 'Nur in kleiner Auflage.'],
    ads: ['10 % auf die erste Bestellung', 'Das perfekte Geschenk'], mails: ['Tag 0: Willkommen + 10 %', 'Tag 2: Die Geschichte dahinter', 'Tag 5: Das sagen Kunden', 'Warenkorb-Erinnerung nach 1 Stunde'],
  },
  service: {
    price: 59, cost: 12, shipping: 0, adCost: 10, audience: 'Haushalte und kleine Firmen in deiner Nähe', pitch: 'aus der Nachbarschaft, mit festem Preis und schnellem Termin.',
    products: [{ name: 'Kennenlern-Termin', price: 39 }, { name: 'Komplettpaket', price: 89 }, { name: 'Jeden Monat', price: 149 }], groups: ['Einmalig', 'Monatlich', 'Für Firmen', 'Gutscheine'],
    videos: ['Vorher / Nachher', 'Ein Tag mit mir', 'So läuft ein Termin', 'Was es kostet', 'Kunden erzählen'],
    hooks: ['Du hast Besseres zu tun.', 'Heute anfragen, morgen erledigt.', 'Fester Preis. Keine Überraschung.', 'Vorher. Nachher. Fertig.', 'Aus deiner Nachbarschaft.', 'Die ersten 3 Kunden sparen.'],
    ads: ['Fester Preis, schneller Termin', 'Jetzt in deiner Nähe'], mails: ['Tag 0: Danke für deine Anfrage', '1 Tag vorher: Terminerinnerung', 'Danach: Wie war es?', 'Nach 4 Wochen: Neuer Termin?'],
  },
  digital: {
    price: 9.9, cost: 1.2, shipping: 0, adCost: 3, audience: '16 bis 35, viel am Handy', pitch: 'einfach, schnell und sofort auf dem Handy.',
    products: [{ name: 'Monatsabo', price: 9.9 }, { name: 'Jahresabo', price: 79 }, { name: 'Für Gruppen', price: 24.9 }], groups: ['Kostenlos testen', 'Monatsabo', 'Jahresabo', 'Für Schulen und Firmen'],
    videos: ['In 15 Sekunden erklärt', 'Vorher / Nachher', 'Ich teste es einen Tag', '3 Tricks damit', 'Frag mich alles'],
    hooks: ['Warum hat mir das keiner gezeigt?', 'Das spart dir jeden Tag Zeit.', '7 Tage umsonst testen.', 'Einmal öffnen. Verstanden.', 'Das nutze ich jetzt täglich.', 'Ohne Anleitung. Einfach los.'],
    ads: ['7 Tage kostenlos testen', 'Sofort startklar'], mails: ['Tag 0: So fängst du an', 'Tag 2: Drei Tricks', 'Tag 5: Deine Testphase endet bald', 'Nach 2 Wochen: Was fehlt dir?'],
  },
};

export function templateFor(idea: string, kind: Kind = kindOf(idea)): Plan {
  if (!idea.trim() || /neon|led-?schild/i.test(idea)) return NEON;
  const title = titleOf(idea);
  const { groups, ads, pitch, ...fill } = FILLINGS[kind];
  const brand = brandFor(title);
  return {
    ...fill, kind, idea: title, brand, slogan: `${title}. Einfach gut.`, headline: [`${capital(brand.toLowerCase())}.`, 'Neu gedacht.'], pitch: `${title}: ${pitch}`,
    categories: [title, ...groups], ads: [`${title}, neu gedacht`, ...ads],
  };
}

const FRESH = [
  'Handyreparatur zuhause', 'Autopflege vor der Haustür', 'App, die beim Vokabellernen hilft', 'Gravierte Schlüsselanhänger', 'Gassi-Service für Berufstätige', 'Bedruckte Hoodies für Vereine', 'Pflanzen, die niemand umbringen kann',
  'Online-Kurs für Videoschnitt', 'Selbst gemachte Hundekekse', 'Social-Media-Agentur für Handwerker', 'Personalisierte LED-Neonschilder', 'Sneaker-Reinigung per Abholung', 'Vintage-Kleidung nach Größe', 'Gaming-Setups zum Mieten',
];
/** An idea he hasn't built lately. `pick`: 0 to 1. */
export function freshIdea(lately: string[], pick = Math.random()): string {
  const left = FRESH.filter((idea) => !lately.includes(titleOf(idea)));
  const from = left.length ? left : FRESH;
  return from[Math.min(from.length - 1, Math.floor(pick * from.length))];
}
