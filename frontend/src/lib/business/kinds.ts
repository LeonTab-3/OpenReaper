/** Not every idea is a shop: an app has no supplier, and nobody ships a haircut. What each kind of business calls its things. */
export type Kind = 'product' | 'service' | 'digital';
type Offer = { name: string; cost: number; time: string; from: string };
type Words = {
  unit: string; cost: string; trade: string; tools: string; button: string; costTitle: string; costLine: string; ready: string;
  offers: Offer[]; letterTitle: string; letter: (brand: string) => string; flow: string[]; jobs: [title: string, what: string, rules: string][]; test: string;
};

const DIGITAL = /(?<!\p{L})(?:apps?|software|web(?:site|seite)|spiele?|games?|(?:online-?)?kurse?|ki|ai|bots?|plattform|newsletter|podcast|e-?books?|programm|tool|kanal|blog|community|vorlagen|youtube|tiktok)(?!\p{L})|\p{L}-?(?:app|software|plattform|kurs|bot)(?!\p{L})/iu;
const SERVICE = /service|dienst|reinig|pflege(?!produkt)|reparatur|reparier|nachhilfe|berat|coach|training|trainer|waschen|wäsche|putz|fotogra|friseur|barber|sitt(?:er|ing)|gassi|umzug|umzüge|transport|liefer(?:n|ung)|garten|rasen|handwerk|agentur|café|restaurant|imbiss|döner|foodtruck|laden(?!\p{L})|salon|studio|vermiet|verleih|unterricht|hochzeit|(?<!\p{L})(?:dj|events?|partys?)(?!\p{L})/iu;
/** "Kerzen für Hochzeiten" are goods: what comes after "für" says who buys. */
export function kindOf(idea: string): Kind {
  const what = idea.replace(/(?<=\S{3}) für .*$/i, '');
  return DIGITAL.test(what) ? 'digital' : SERVICE.test(what) ? 'service' : 'product';
}
export const isKind = (x: unknown): x is Kind => x === 'product' || x === 'service' || x === 'digital';

export const KINDS: Record<Kind, Words> = {
  product: {
    unit: 'pro Stück', cost: 'Einkauf', trade: 'Handel', tools: 'Muster und Versand', button: 'Jetzt bestellen', costTitle: 'Lieferanten & Produkt', ready: 'Gewerbe, Domain, Shop, Lieferanten',
    costLine: 'Ich vergleiche, was Lieferanten kosten dürfen. Die Anfrage für Muster liegt als Entwurf bereit.',
    offers: [
      { name: 'Hersteller Asien', cost: 1, time: '15–22 Tage', from: '20 Stück' }, { name: 'Hersteller Polen', cost: 1.35, time: '4–6 Tage', from: '10 Stück' }, { name: 'Hersteller Tschechien', cost: 1.25, time: '5–8 Tage', from: '25 Stück' },
      { name: 'Hersteller Deutschland', cost: 1.7, time: '2–4 Tage', from: '5 Stück' }, { name: 'Hersteller Türkei', cost: 1.15, time: '7–10 Tage', from: '30 Stück' },
    ],
    letterTitle: 'Musterbestellung · Anfrage', letter: (brand) => `Guten Tag,\nwir starten die Marke ${brand}\nund bitten um 2 Muster sowie\nPreise ab 20 Stück.`,
    flow: ['Shop', 'Bestellung', 'Lieferant', 'Versand', 'Kunde'], jobs: [['Versandnachricht', 'mit Sendungsnummer', '1 Auslöser'], ['Lieferant', 'Bestellung weitergeben', '2 Regeln']], test: 'Testbestellungen',
  },
  service: {
    unit: 'pro Auftrag', cost: 'Material und Fahrt', trade: 'Dienstleistung', tools: 'Ausstattung', button: 'Termin anfragen', costTitle: 'Ablauf & Kosten', ready: 'Gewerbe, Domain, Buchungsseite, Ablauf',
    costLine: 'Ich rechne durch, wer die Arbeit macht und was ein Auftrag kosten darf. Der Text für die ersten Kunden liegt bereit.',
    offers: [
      { name: 'Du selbst', cost: 1, time: 'sofort', from: '1 Auftrag' }, { name: 'Zu zweit', cost: 1.5, time: 'ab Woche 2', from: '3 Aufträgen' }, { name: 'Mit Aushilfe', cost: 1.9, time: 'ab Monat 2', from: '8 Aufträgen' },
      { name: 'Mit Partnerfirma', cost: 2.4, time: '1–2 Wochen', from: '5 Aufträgen' }, { name: 'Geräte leihen', cost: 1.3, time: '1–3 Tage', from: '1 Auftrag' },
    ],
    letterTitle: 'Erste Kunden · Nachricht', letter: (brand) => `Hallo,\nich starte gerade ${brand}\nund suche 3 erste Kunden\nzum Einführungspreis.`,
    flow: ['Anfrage', 'Termin', 'Auftrag', 'Rechnung', 'Bewertung'], jobs: [['Terminerinnerung', '1 Tag vorher', '1 Auslöser'], ['Bewertung', 'nach dem Auftrag fragen', '2 Regeln']], test: 'Testbuchungen',
  },
  digital: {
    unit: 'pro Kunde', cost: 'Server und Dienste', trade: 'Software und Inhalte', tools: 'Prototyp und Server', button: 'Jetzt testen', costTitle: 'Entwicklung & Kosten', ready: 'Gewerbe, Domain, Startseite, Bauplan',
    costLine: 'Ich vergleiche, wie die erste Version am billigsten entsteht. Der Text für die ersten Tester liegt bereit.',
    offers: [
      { name: 'Selbst mit KI', cost: 1, time: '1–3 Wochen', from: '1 Kunde' }, { name: 'Baukasten', cost: 1.4, time: '3–7 Tage', from: '10 Kunden' }, { name: 'Freelancer', cost: 2.2, time: '3–6 Wochen', from: '100 Kunden' },
      { name: 'Mit Partner', cost: 1.6, time: '4–8 Wochen', from: '30 Kunden' }, { name: 'Agentur', cost: 3.5, time: '2–4 Monate', from: '500 Kunden' },
    ],
    letterTitle: 'Erste Tester · Nachricht', letter: (brand) => `Hallo,\nich baue gerade ${brand}\nund suche 10 Leute, die es\nkostenlos testen.`,
    flow: ['Werbung', 'Startseite', 'Testphase', 'Abo', 'Empfehlung'], jobs: [['Testphase', 'erinnert vor dem Ende', '2 Regeln'], ['Rückmeldungen', 'sammeln und sortieren', '2 Regeln']], test: 'Test-Anmeldungen',
  },
};
