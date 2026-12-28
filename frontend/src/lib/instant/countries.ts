/** How many live there, the colours of a flag, the calories of a meal: rounded facts a small AI makes up. */
import { asked } from './asked';

/** Millions of people, rounded. */
const LANDS: [shape: string, name: string, millions: number, flag: string][] = [
  ['deutschlands?', 'Deutschland', 84, 'Schwarz, Rot und Gold, quer übereinander'], ['österreichs?', 'Österreich', 9, 'Rot, Weiß und Rot, quer übereinander'], ['schweiz', 'der Schweiz', 9, 'Rot mit einem weißen Kreuz, und sie ist quadratisch'],
  ['frankreichs?', 'Frankreich', 68, 'Blau, Weiß und Rot, senkrecht nebeneinander'], ['italiens?', 'Italien', 59, 'Grün, Weiß und Rot, senkrecht nebeneinander'], ['spaniens?', 'Spanien', 49, 'Rot, Gelb und Rot, quer, mit einem Wappen'],
  ['portugals?', 'Portugal', 10.5, 'Grün und Rot mit einem Wappen'], ['niederlanden?|holland', 'den Niederlanden', 18, 'Rot, Weiß und Blau, quer übereinander'], ['belgiens?', 'Belgien', 12, 'Schwarz, Gelb und Rot, senkrecht nebeneinander'],
  ['polens?', 'Polen', 37, 'Weiß oben und Rot unten'], ['tschechiens?', 'Tschechien', 11, 'Weiß oben, Rot unten und links ein blaues Dreieck'], ['ungarns?', 'Ungarn', 9.5, 'Rot, Weiß und Grün, quer übereinander'],
  ['rumäniens?', 'Rumänien', 19, 'Blau, Gelb und Rot, senkrecht nebeneinander'], ['griechenlands?', 'Griechenland', 10, 'Blau und Weiß gestreift, oben links ein weißes Kreuz'], ['kroatiens?', 'Kroatien', 4, 'Rot, Weiß und Blau mit einem Schachbrett-Wappen'],
  ['türkei', 'der Türkei', 85, 'Rot mit weißem Halbmond und Stern'], ['ukraine', 'der Ukraine', 38, 'Blau oben und Gelb unten'], ['russlands?', 'Russland', 144, 'Weiß, Blau und Rot, quer übereinander'],
  ['schwedens?', 'Schweden', 10.5, 'Blau mit einem gelben Kreuz'], ['norwegens?', 'Norwegen', 5.5, 'Rot mit einem blauen Kreuz, das weiß umrandet ist'], ['dänemarks?', 'Dänemark', 6, 'Rot mit einem weißen Kreuz'], ['finnlands?', 'Finnland', 5.5, 'Weiß mit einem blauen Kreuz'],
  ['großbritanniens?|vereinigten königreich', 'Großbritannien', 68, 'Blau, Rot und Weiß, der Union Jack'], ['irlands?', 'Irland', 5, 'Grün, Weiß und Orange, senkrecht nebeneinander'],
  ['usa|vereinigten staaten|amerika', 'den USA', 340, 'Rote und weiße Streifen, oben links ein blaues Feld mit 50 weißen Sternen'], ['kanadas?', 'Kanada', 40, 'Rot und Weiß mit einem roten Ahornblatt'], ['mexikos?', 'Mexiko', 130, 'Grün, Weiß und Rot mit einem Adler'],
  ['brasiliens?', 'Brasilien', 212, 'Grün mit einer gelben Raute und einem blauen Kreis'], ['argentiniens?', 'Argentinien', 46, 'Hellblau, Weiß und Hellblau mit einer Sonne'],
  ['chinas?', 'China', 1410, 'Rot mit fünf gelben Sternen'], ['indiens?', 'Indien', 1450, 'Orange, Weiß und Grün mit einem blauen Rad'], ['japans?', 'Japan', 124, 'Weiß, in der Mitte ein roter Kreis'], ['südkoreas?', 'Südkorea', 52, 'Weiß mit einem rot-blauen Kreis und schwarzen Strichen'],
  ['australiens?', 'Australien', 27, 'Blau mit weißen Sternen und dem Union Jack'], ['ägyptens?', 'Ägypten', 115, 'Rot, Weiß und Schwarz mit einem Adler'], ['marokkos?', 'Marokko', 38, 'Rot mit einem grünen Stern'], ['syriens?', 'Syrien', 24, 'Grün, Weiß und Schwarz mit drei roten Sternen'],
];
const ADJECTIVES: Record<string, string> = { deutsch: 'deutschland', österreichisch: 'österreich', schweizer: 'schweiz', französisch: 'frankreich', italienisch: 'italien', spanisch: 'spanien', polnisch: 'polen', türkisch: 'türkei', ukrainisch: 'ukraine', russisch: 'russland', amerikanisch: 'usa', japanisch: 'japan', chinesisch: 'china', brasilianisch: 'brasilien', kroatisch: 'kroatien', griechisch: 'griechenland', schwedisch: 'schweden', britisch: 'großbritannien', kanadisch: 'kanada' };
/** One piece or a usual portion, in kilocalories, rounded. */
const MEALS: [shape: RegExp, one: string, calories: number][] = [
  [/^äpfel$|^apfel$/, 'Ein Apfel', 95], [/^bananen?$/, 'Eine Banane', 105], [/^eie?r?$/, 'Ein Ei', 75], [/^brötchen$/, 'Ein Brötchen', 150], [/^(?:scheiben? )?(?:brot|toast)$/, 'Eine Scheibe Brot', 100], [/^pizz(?:a|en|as)$/, 'Eine ganze Pizza', 800],
  [/^döner$/, 'Ein Döner', 700], [/^burger$|^cheeseburger$/, 'Ein Burger', 500], [/^(?:portion(?:en)? )?pommes$/, 'Eine Portion Pommes', 400], [/^(?:currywurst|currywürste)$/, 'Eine Currywurst', 500], [/^(?:dosen? )?cola$/, 'Eine Dose Cola', 140],
  [/^energy(?:s|drinks?)?$/, 'Eine kleine Dose Energy', 115], [/^bier$/, 'Ein halber Liter Bier', 215], [/^(?:tafeln? )?schokolade$/, 'Eine Tafel Schokolade', 540], [/^croissants?$/, 'Ein Croissant', 270], [/^kugeln? eis$|^eis$/, 'Eine Kugel Eis', 130],
  [/^orangen?$/, 'Eine Orange', 65], [/^kiwis?$/, 'Eine Kiwi', 45], [/^avocados?$/, 'Eine Avocado', 300], [/^tomaten?$/, 'Eine Tomate', 20], [/^(?:portion(?:en)? )?(?:reis|nudeln)$/, 'Eine Portion, gekocht', 300], [/^kartoffeln?$/, 'Eine Kartoffel', 75],
];
const COUNT: Record<string, number> = { zwei: 2, drei: 3, vier: 4, fünf: 5, sechs: 6 };

const land = (name: string) => LANDS.find(([shape]) => new RegExp(`^(?:${shape})$`, 'iu').test(name));
const people = (millions: number): string => (millions >= 1000 ? `${(millions / 1000).toLocaleString('de-DE', { maximumFractionDigits: 2 })} Milliarden` : `${millions.toLocaleString('de-DE')} Millionen`);
const PEOPLE = /^(?:wie ?viele (?:einwohner|menschen|leute) (?:hat|haben|leben in|wohnen in|gibt es in)|(?:die )?einwohner(?:zahl)?(?: von| in)?) (?:der |den |die )?(\p{L}+(?: \p{L}+)?)$/iu;
const FLAG = /^(?:(?:welche farben? hat|wie sieht|was ist auf) )?(?:die )?(?:(\p{L}+?)e? )?(?:flagge|fahne)(?: (?:von |vom )?(?:der |den |dem )?(\p{L}+(?: (?!aus$)\p{L}+)?))?(?: aus)?$/iu;
const FOOD = /^(?:wie ?viele? )?kalorien(?: (?:hat|haben|sind in))?(?: (ein|eine|einen|einem|einer|\p{L}+|\d))?(?: (?:ganze[rn]? |normale[rn]? )?(\p{L}+(?: \p{L}+)?))?$/iu;

function meal(m: RegExpMatchArray): string | null {
  const count = COUNT[m[1]?.toLowerCase()] ?? (/^\d$/.test(m[1] ?? '') ? Number(m[1]) : 1);
  const isCounted = count > 1 || /^(?:ein(?:e[nmr]?)?|\d)$/i.test(m[1] ?? '');
  const name = (isCounted ? (m[2] ?? '') : [m[1], m[2]].filter(Boolean).join(' ')).toLowerCase();
  const found = MEALS.find(([shape]) => shape.test(name));
  if (!found) return null;
  return count > 1 ? `Zusammen rund ${count * found[2]} Kalorien.` : `${found[1]} hat rund ${found[2]} Kalorien.`;
}

export function countries(said: string): string | null {
  const text = asked(said);
  const home = land(text.match(PEOPLE)?.[1] ?? '');
  if (home) return `In ${home[1]} leben rund ${people(home[2])} Menschen.`;
  const flag = text.match(FLAG);
  const whose = flag && land(flag[2] ?? ADJECTIVES[flag[1]?.toLowerCase() ?? ''] ?? '');
  if (whose) return `${whose[3]}.`;
  const food = text.match(FOOD);
  return food ? meal(food) : null;
}
