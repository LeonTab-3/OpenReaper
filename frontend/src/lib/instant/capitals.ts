/** Capitals and whose they are: a small AI mixes them up. */
import { asked, pick } from './asked';
import type { Card } from './lesson';

const CAPITALS: [land: string, city: string, other?: string][] = [
  ['Deutschland', 'Berlin'], ['Frankreich', 'Paris'], ['Italien', 'Rom'], ['Spanien', 'Madrid'], ['Portugal', 'Lissabon'], ['Österreich', 'Wien'], ['der Schweiz', 'Bern', 'schweiz'],
  ['Polen', 'Warschau'], ['Tschechien', 'Prag'], ['der Slowakei', 'Bratislava', 'slowakei'], ['Ungarn', 'Budapest'], ['Rumänien', 'Bukarest'], ['Bulgarien', 'Sofia'], ['Griechenland', 'Athen'],
  ['der Türkei', 'Ankara', 'türkei'], ['Kroatien', 'Zagreb'], ['Serbien', 'Belgrad'], ['Slowenien', 'Ljubljana'], ['Bosnien und Herzegowina', 'Sarajevo', 'bosnien'], ['Albanien', 'Tirana'], ['dem Kosovo', 'Pristina', 'kosovo'],
  ['Nordmazedonien', 'Skopje'], ['Montenegro', 'Podgorica'], ['den Niederlanden', 'Amsterdam', 'niederlande|holland'], ['Belgien', 'Brüssel'], ['Luxemburg', 'Luxemburg'], ['Dänemark', 'Kopenhagen'], ['Schweden', 'Stockholm'],
  ['Norwegen', 'Oslo'], ['Finnland', 'Helsinki'], ['Island', 'Reykjavik'], ['Irland', 'Dublin'], ['Großbritannien', 'London', 'england|vereinigtes königreich|vereinigten königreich'], ['Schottland', 'Edinburgh'], ['Wales', 'Cardiff'],
  ['Estland', 'Tallinn'], ['Lettland', 'Riga'], ['Litauen', 'Vilnius'], ['der Ukraine', 'Kiew', 'ukraine'], ['Russland', 'Moskau'], ['Belarus', 'Minsk', 'weißrussland'], ['Georgien', 'Tiflis'], ['Armenien', 'Jerewan'], ['Aserbaidschan', 'Baku'],
  ['den USA', 'Washington', 'usa|amerika|vereinigten staaten'], ['Kanada', 'Ottawa'], ['Mexiko', 'Mexiko-Stadt'], ['Brasilien', 'Brasília'], ['Argentinien', 'Buenos Aires'], ['Chile', 'Santiago'], ['Kolumbien', 'Bogotá'], ['Peru', 'Lima'], ['Kuba', 'Havanna'],
  ['China', 'Peking'], ['Japan', 'Tokio'], ['Südkorea', 'Seoul'], ['Nordkorea', 'Pjöngjang'], ['Indien', 'Neu-Delhi'], ['Pakistan', 'Islamabad'], ['Afghanistan', 'Kabul'], ['Thailand', 'Bangkok'], ['Vietnam', 'Hanoi'], ['den Philippinen', 'Manila', 'philippinen'],
  ['Australien', 'Canberra'], ['Neuseeland', 'Wellington'], ['Ägypten', 'Kairo'], ['Marokko', 'Rabat'], ['Tunesien', 'Tunis'], ['Algerien', 'Algier'], ['Nigeria', 'Abuja'], ['Ghana', 'Accra'], ['Kenia', 'Nairobi'], ['Äthiopien', 'Addis Abeba'],
  ['dem Iran', 'Teheran', 'iran'], ['dem Irak', 'Bagdad', 'irak'], ['Syrien', 'Damaskus'], ['dem Libanon', 'Beirut', 'libanon'], ['Jordanien', 'Amman'], ['Saudi-Arabien', 'Riad', 'saudi arabien'], ['den Vereinigten Arabischen Emiraten', 'Abu Dhabi', 'vereinigten arabischen emirate|emirate'], ['Katar', 'Doha'],
];
const OF = /^(?:(?:was|welche|wie) (?:ist|heißt|lautet) )?(?:die )?hauptstadt (?:von|vom) (?:den |dem |der )?(.{3,40})$/i;
const GENITIVE = /^(?:(?:was|wie) (?:ist|heißt|lautet) )?(?:die )?hauptstadt (?:der|des) (.{3,40})$/i;
const POSSESSIVE = /^(?:(?:was|wie) (?:ist|heißt|lautet) )?(\p{Lu}[\p{L}-]{2,30})s hauptstadt$/iu;
const WHOSE = /^(?:(?:von )?welche[ms]? land(?:es)? (?:hat|ist|gehört) (?:die hauptstadt )?|(?:wovon|von was|von welchem land) ist )(.{3,30}?)(?: als hauptstadt| (?:die )?hauptstadt)?$/i;

const same = (a: string, b: string): boolean => a.toLowerCase() === b.toLowerCase();
const plain = (land: string): string => land.replace(/^(?:der|dem|den) /, '');
const knows = (land: string, other: string | undefined, name: string): boolean => same(plain(land), name) || (other ?? '').split('|').some((word) => word !== '' && same(word, name));

export function capitals(said: string): string | null {
  const text = asked(said);
  const land = (text.match(OF) ?? text.match(GENITIVE) ?? text.match(POSSESSIVE))?.[1];
  const found = land && CAPITALS.find(([name, , other]) => knows(name, other, land) || knows(name, other, land.replace(/s$/i, '')));
  if (found) return `Die Hauptstadt von ${found[0]} ist ${found[1]}.`;
  const city = text.match(WHOSE)?.[1];
  const home = city && CAPITALS.find(([, capital]) => same(capital, city));
  return home ? `${home[1]} ist die Hauptstadt von ${home[0]}.` : null;
}

export function capitalCard(random: () => number, not: string): Card {
  const [land, city] = pick(CAPITALS.filter(([name, town]) => name !== town && `Hauptstadt von ${name}?` !== not), random);
  return { ask: `Hauptstadt von ${land}?`, right: [city, city.replace(/-/g, ' ')], tell: `Es ist ${city}.` };
}
