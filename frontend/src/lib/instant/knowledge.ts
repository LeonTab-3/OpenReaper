/** Facts that stay the same, known offline: a small AI likes to get them wrong. */
import { asked, big, pick } from './asked';

/** Places as people say them, currency, dialling code, language, emergency number (112 when empty). */
const LANDS: [places: string, money: string, code: string, speech: string, help?: string][] = [
  ['deutschland', 'Euro', '49', 'Deutsch'], ['österreich', 'Euro', '43', 'Deutsch'], ['schweiz', 'Schweizer Franken', '41', 'Deutsch, Französisch, Italienisch und Rätoromanisch'], ['frankreich', 'Euro', '33', 'Französisch'], ['italien', 'Euro', '39', 'Italienisch'],
  ['spanien|mallorca', 'Euro', '34', 'Spanisch'], ['portugal', 'Euro', '351', 'Portugiesisch'], ['niederlande|niederlanden|holland', 'Euro', '31', 'Niederländisch'], ['belgien', 'Euro', '32', 'Niederländisch, Französisch und Deutsch'], ['griechenland', 'Euro', '30', 'Griechisch'],
  ['kroatien', 'Euro', '385', 'Kroatisch'], ['polen', 'Złoty', '48', 'Polnisch'], ['tschechien', 'Tschechische Kronen', '420', 'Tschechisch'], ['ungarn', 'Forint', '36', 'Ungarisch'], ['rumänien', 'Leu', '40', 'Rumänisch'], ['dänemark', 'Dänische Kronen', '45', 'Dänisch'],
  ['schweden', 'Schwedische Kronen', '46', 'Schwedisch'], ['norwegen', 'Norwegische Kronen', '47', 'Norwegisch'], ['england|großbritannien|schottland', 'Pfund', '44', 'Englisch', '999 oder 112'], ['irland', 'Euro', '353', 'Englisch und Irisch'], ['türkei', 'Türkische Lira', '90', 'Türkisch'],
  ['russland', 'Rubel', '7', 'Russisch'], ['ukraine', 'Hrywnja', '380', 'Ukrainisch'], ['serbien', 'Serbische Dinar', '381', 'Serbisch'], ['albanien', 'Lek', '355', 'Albanisch'], ['kosovo', 'Euro', '383', 'Albanisch und Serbisch'],
  ['usa|amerika', 'US-Dollar', '1', 'Englisch', '911'], ['kanada', 'Kanadische Dollar', '1', 'Englisch und Französisch', '911'], ['mexiko', 'Mexikanische Pesos', '52', 'Spanisch', '911'], ['brasilien', 'Real', '55', 'Portugiesisch', '190 für die Polizei, 192 für den Krankenwagen'], ['argentinien', 'Argentinische Pesos', '54', 'Spanisch', '911'],
  ['japan', 'Yen', '81', 'Japanisch', '110 für die Polizei, 119 für Feuerwehr und Krankenwagen'], ['china', 'Yuan', '86', 'Chinesisch', '110 für die Polizei, 120 für den Krankenwagen'], ['südkorea', 'Won', '82', 'Koreanisch', '112 für die Polizei, 119 für Feuerwehr und Krankenwagen'], ['indien', 'Rupien', '91', 'Hindi, Englisch und viele mehr', '112'],
  ['thailand', 'Baht', '66', 'Thailändisch', '191 für die Polizei, 1669 für den Krankenwagen'], ['australien', 'Australische Dollar', '61', 'Englisch', '000'], ['ägypten', 'Ägyptische Pfund', '20', 'Arabisch', '122 für die Polizei, 123 für den Krankenwagen'], ['marokko', 'Dirham', '212', 'Arabisch und Tamazight', '19 für die Polizei, 15 für den Krankenwagen'],
];
const MIXED: [string, string, string][] = [
  ['blau', 'gelb', 'Grün'], ['rot', 'gelb', 'Orange'], ['rot', 'blau', 'Lila'], ['rot', 'weiß', 'Rosa'], ['schwarz', 'weiß', 'Grau'], ['rot', 'grün', 'Braun'], ['blau', 'weiß', 'Hellblau'], ['blau', 'orange', 'Braun'], ['gelb', 'lila', 'Braun'],
];
const SHORT: Record<string, string> = {
  lol: ', dass jemand laut lachen muss', rofl: ', dass sich jemand vor Lachen am Boden rollt', omg: '„Oh mein Gott“', wtf: '„Was zum Teufel“, nur unhöflicher', afk: ', dass jemand gerade nicht am Gerät ist', brb: '„Bin gleich wieder da“', idk: '„Ich weiß nicht“', btw: '„Übrigens“', asap: '„So schnell wie möglich“', fyi: '„Zu deiner Info“',
  tbh: '„Ehrlich gesagt“', imo: '„Meiner Meinung nach“', gg: '„Gutes Spiel“', ily: '„Ich liebe dich“', hdl: '„Hab dich lieb“', hdgdl: '„Hab dich ganz doll lieb“', lg: '„Liebe Grüße“', mfg: '„Mit freundlichen Grüßen“', vg: '„Viele Grüße“', ngl: '„Ganz ehrlich“', dm: 'eine private Nachricht', goat: 'der Beste aller Zeiten', yolo: '„Man lebt nur einmal“', fomo: 'die Angst, etwas zu verpassen',
};
const OPPOSITES: Record<string, string> = { heiß: 'kalt', warm: 'kalt', groß: 'klein', schnell: 'langsam', laut: 'leise', hell: 'dunkel', schwer: 'leicht', hart: 'weich', alt: 'neu oder jung', gut: 'schlecht', reich: 'arm', stark: 'schwach', nass: 'trocken', hoch: 'tief', lang: 'kurz', voll: 'leer', mutig: 'feige', fleißig: 'faul', glücklich: 'traurig', sauber: 'schmutzig', früh: 'spät', nah: 'fern', eng: 'weit', dick: 'dünn', krieg: 'Frieden', liebe: 'Hass' };
const ALIKE: Record<string, string> = { schnell: 'flott, rasch, zügig', schön: 'hübsch, attraktiv, bezaubernd', gut: 'prima, klasse, hervorragend', groß: 'riesig, gewaltig, enorm', klein: 'winzig, gering, zierlich', traurig: 'betrübt, bedrückt, niedergeschlagen', glücklich: 'froh, zufrieden, selig', wichtig: 'bedeutend, wesentlich, entscheidend', schwierig: 'knifflig, anspruchsvoll, kompliziert', sagen: 'äußern, erwähnen, mitteilen', gehen: 'laufen, schreiten, spazieren', machen: 'erledigen, durchführen, anfertigen', interessant: 'spannend, fesselnd, aufschlussreich', böse: 'gemein, fies, niederträchtig', müde: 'erschöpft, schläfrig, matt', viel: 'reichlich, etliches, jede Menge' };
const TWISTERS = ['Fischers Fritz fischt frische Fische, frische Fische fischt Fischers Fritz.', 'Blaukraut bleibt Blaukraut, und Brautkleid bleibt Brautkleid.', 'Zwischen zwei Zwetschgenzweigen zwitschern zwei Schwalben.', 'Der Cottbuser Postkutscher putzt den Cottbuser Postkutschkasten.'];
const NICKS = [['Schatten', 'Neon', 'Turbo', 'Nacht', 'Eis', 'Donner', 'Pixel', 'Ghost'], ['Wolf', 'Reiter', 'Falke', 'Fuchs', 'Jäger', 'Pilot', 'Viper', 'Rabe']];

const steps = (km: number): string => `Ungefähr ${(Math.round((km * 1000) / 0.75 / 100) * 100).toLocaleString('de-DE')} Schritte.`;
const isLeap = (year: number): boolean => (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
const land = (name: string) => LANDS.find(([places]) => places.split('|').includes(name.toLowerCase().trim()));
const LAND = String.raw`(?:in |von |vom |für |nach )?(?:der |die |den |dem )?([\p{L}-]{3,20})`;
const number = (text: string): number => Number(text.replace(',', '.'));

type Rule = [RegExp, string | ((m: RegExpMatchArray) => string | null)];
const RULES: Rule[] = [
  [new RegExp(`^(?:welche währung (?:hat|gibt es|benutzt man)|(?:mit|wo)?mit? ?(?:was|welchem geld)? ?(?:bezahlt|zahlt) man|was ist die währung|währung) ${LAND}$`, 'iu'), (m) => { const x = land(m[1]); return x ? `${x[1]}.` : null; }],
  [new RegExp(`^(?:(?:was|wie) (?:ist|lautet) die )?(?:telefon)?(?:vorwahl|ländervorwahl) ${LAND}$`, 'iu'), (m) => { const x = land(m[1]); return x ? `00${x[2]}, oder plus ${x[2]}.` : null; }],
  [/^(?:welches land hat (?:die )?vorwahl|woher kommt (?:die )?(?:vorwahl|nummer)) (?:00|\+|plus )(\d{1,3})$/i, (m) => { const x = LANDS.find(([, , code]) => code === m[1]); return x ? `${m[1] === '1' ? 'USA und Kanada' : big(x[0].split('|')[0])}.` : null; }],
  [new RegExp(`^(?:was spricht man|welche sprachen? (?:spricht|sprechen) (?:man|die leute|sie)) ${LAND}$`, 'iu'), (m) => { const x = land(m[1]); return x ? `${x[3]}.` : null; }],
  [new RegExp(`^(?:(?:was|wie) ist (?:der|die) )?(?:notruf|notrufnummer) (?=in )${LAND}$`, 'iu'), (m) => { const x = land(m[1]); if (!x) return null; return x[4] ? `${x[4]}. Vom Handy geht fast überall auch die 112.` : '112, wie zu Hause.'; }],
  [/^(?:welche farbe (?:entsteht|gibt es|ergibt sich|kommt raus|bekomme ich)(?:,? wenn (?:man|ich))? ?(?:aus |mit |bei )?|was (?:ergibt|ergeben|gibt|wird aus) )(\p{L}+) (?:und|mit|plus) (\p{L}+)(?: mischt?e?| gemischt)?$/iu, (m) => { const two = [m[1].toLowerCase(), m[2].toLowerCase()]; const x = MIXED.find(([a, b]) => two.includes(a) && two.includes(b)); return x ? `${x[2]}.` : null; }],
  [/^(?:was (?:bedeutet|heißt)|wofür steht) ["„“]?([a-z]{2,6})["“”]?$/i, (m) => (SHORT[m[1].toLowerCase()] ? `${m[1].toUpperCase()} heißt ${SHORT[m[1].toLowerCase()]}.`.replace(' heißt ,', ' heißt,') : null)],
  [/^(?:was ist das )?gegenteil von (\p{L}+)$/iu, (m) => (OPPOSITES[m[1].toLowerCase()] ? `Das Gegenteil von ${m[1]} ist ${OPPOSITES[m[1].toLowerCase()]}.` : null)],
  [/^(?:(?:ein |gib mir ein |was ist ein )?(?:synonym|anderes wort) (?:für|zu))\s(\p{L}+)$/iu, (m) => (ALIKE[m[1].toLowerCase()] ? `Zum Beispiel ${ALIKE[m[1].toLowerCase()]}.` : null)],
  [/^(?:schaltjahr (\d{4})|(?:ist|war|wird) (\d{4}) ein schaltjahr)$/i, (m) => { const year = m[1] ?? m[2]; return isLeap(Number(year)) ? `Ja, ${year} hat 366 Tage.` : `Nein, ${year} hat 365 Tage.`; }],
  [/^was ist (größer|mehr|kleiner|weniger):? (\d+)\/(\d+) oder (\d+)\/(\d+)$/i, (m) => { const [a, b] = [Number(m[2]) / Number(m[3]), Number(m[4]) / Number(m[5])]; if (a === b) return 'Beide sind gleich groß.'; return `${a > b === /größer|mehr/i.test(m[1]) ? `${m[2]}/${m[3]}` : `${m[4]}/${m[5]}`}.`; }],
  [/^wie (?:groß|viel|hoch|lang) (?:sind|ist) (\d+(?:,\d+)?) fuß$/i, (m) => `Das sind ${Math.round(number(m[1]) * 30.48)} Zentimeter.`],
  [/^wie ?viele? schritte (?:sind|hat|haben) (?:ein(?:en)? )?(\d+(?:,\d+)?)? ?(?:km|kilometer)$/i, (m) => steps(m[1] ? number(m[1]) : 1)],
  [/^wie ?viel (?:gramm |wiegt )?(?:hat |sind |ist )?ein(?:en)? esslöffel (\p{L}+)$|^wie ?viele? gramm (?:hat|sind|ist) ein esslöffel (\p{L}+)$/iu, (m) => { const g = ({ mehl: 10, zucker: 15, öl: 12, butter: 15, salz: 15, honig: 20, wasser: 15 } as Record<string, number>)[(m[1] ?? m[2]).toLowerCase()]; return g ? `Etwa ${g} Gramm.` : null; }],
  [/^(?:welche|wie heißen die|nenn(?:e)? (?:mir )?(?:die|alle)) planeten(?: gibt es| haben wir)?(?: im sonnensystem| in unserem sonnensystem)?$|^wie ?viele planeten gibt es$/i, 'Acht: Merkur, Venus, Erde, Mars, Jupiter, Saturn, Uranus und Neptun.'],
  [/^wie schnell ist (?:das )?licht$|^lichtgeschwindigkeit$/i, 'Rund 300.000 Kilometer pro Sekunde. In einer Sekunde siebeneinhalb Mal um die Erde.'],
  [/^wie schnell ist (?:der )?schall$/i, 'Rund 343 Meter pro Sekunde, also gut 1.200 Kilometer pro Stunde.'],
  [/^wie weit ist (?:es )?(?:bis )?(?:die |zur )sonne(?: weg| entfernt)?$/i, 'Rund 150 Millionen Kilometer. Ihr Licht braucht gut acht Minuten.'],
  [/^wie weit ist (?:es )?(?:bis )?(?:der |zum )mond(?: weg| entfernt)?$/i, 'Im Schnitt 384.000 Kilometer.'],
  [/^was ist (?:h2o|h₂o|h zwei o)$/i, 'Wasser: zwei Teile Wasserstoff, ein Teil Sauerstoff.'],
  [/^was ist co ?(?:2|zwei)$/i, 'Kohlendioxid. Wir atmen es aus, Pflanzen brauchen es, und zu viel davon heizt die Erde auf.'],
  [/^wann (?:war|begann|endete|ging) (?:der )?(?:zweite|2\.) weltkrieg(?: zu ende)?$/i, 'Von 1939 bis 1945.'],
  [/^wann (?:war|begann|endete) (?:der )?(?:erste|1\.) weltkrieg$/i, 'Von 1914 bis 1918.'],
  [/^wann (?:fiel|ist) (?:die )?(?:berliner )?mauer(?: gefallen)?$|^wann war der mauerfall$/i, 'Am 9. November 1989.'],
  [/^wie hoch ist der eiffelturm$/i, '330 Meter mit Antenne.'],
  [/^wie hoch ist der mount everest$|^(?:was|welcher|wie heißt) ?(?:ist )?(?:der )?höchster? berg(?: ist der höchste)?(?: der welt| der erde)?$|^was ist der höchste berg(?: der welt| der erde)?$/i, 'Der Mount Everest mit 8.849 Metern.'],
  [/^wie hoch ist die zugspitze$|^(?:was ist )?(?:der )?höchster? berg (?:in |von )?deutschlands?$/i, 'Die Zugspitze mit 2.962 Metern.'],
  [/^(?:was|welcher|wie heißt) ?(?:ist )?(?:der )?längste fluss(?: der welt| der erde)?$|^längster fluss(?: der welt)?$/i, 'Meist gilt der Nil als längster, mit rund 6.650 Kilometern. Der Amazonas ist fast genauso lang.'],
  [/^(?:was|welches|wie heißt) ?(?:ist )?(?:das )?größte land(?: der welt| der erde)?$/i, 'Russland, mit rund 17 Millionen Quadratkilometern.'],
  [/^wie ?viele bundesländer hat deutschland$/i, '16.'],
  [/^wie ?viele knochen hat (?:der|ein) mensch$/i, 'Ein Erwachsener hat 206 Knochen, ein Baby rund 300.'],
  [/^wie ?viele zähne hat (?:der|ein) mensch$/i, '32 mit Weisheitszähnen, Kinder haben 20 Milchzähne.'],
  [/^(?:wie ?viel (?:ist|sind)|was ist) ein dutzend$/i, '12 Stück.'],
  [/^wie ?viel wasser (?:soll|sollte|muss) (?:ich|man) (?:am tag |täglich )?trinken$/i, 'Rund anderthalb Liter am Tag, bei Hitze oder Sport mehr.'],
  [/^wie ?viel schlaf (?:brauche ich|braucht (?:man|ein mensch))$/i, 'Erwachsene sieben bis neun Stunden, Jugendliche acht bis zehn.'],
  [/^(?:mach(?:e)? (?:mit mir )?(?:eine )?|starte? (?:eine )?|eine )?atemübung$|^hilf mir (?:beim )?(?:einschlafen|runterkommen|mich zu beruhigen)$/i, 'Atme durch die Nase ein und zähl bis vier. Halte kurz. Atme langsam aus und zähl bis sechs. Mach das zehnmal, ganz ruhig. Ich bin da.'],
  [/^(?:sag|erzähl|gib|nenn)(?:e)? (?:mir )?(?:einen )?zungenbrecher$|^zungenbrecher$/i, () => pick(TWISTERS)],
  [/^(?:gib mir|ich brauche|mach mir|nenn mir) (?:einen )?(?:coolen |guten |neuen )?(?:benutzernamen|spitznamen|gamertag|nickname|nick|username)$/i, () => `Wie wäre ${pick(NICKS[0])}${pick(NICKS[1])}? Oder ${pick(NICKS[0])}${pick(NICKS[1])}${10 + Math.floor(Math.random() * 90)}.`],
];

export function knowledge(said: string): string | null {
  const text = asked(said);
  for (const [shape, answer] of RULES) {
    const m = text.match(shape);
    const line = m && (typeof answer === 'string' ? answer : answer(m));
    if (line) return line;
  }
  return null;
}
