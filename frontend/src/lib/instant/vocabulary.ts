/** Foreign words for the trainer (lesson.ts) and for "Was heißt Hund auf Englisch?". */
import { asked, big, pick } from './asked';
import type { Card } from './lesson';

export const LANGUAGES = ['englisch', 'spanisch', 'französisch'] as const;
/** German (more than one answer with "/"), English, Spanish, French. No word that is an order, like Licht or Musik. */
const WORDS = `Hund|dog|el perro|le chien
Katze|cat|el gato|le chat
Pferd|horse|el caballo|le cheval
Vogel|bird|el pájaro|l’oiseau
Fisch|fish|el pez|le poisson
Haus|house|la casa|la maison
Tür|door|la puerta|la porte
Tisch|table|la mesa|la table
Stuhl|chair|la silla|la chaise
Bett|bed|la cama|le lit
Schlüssel|key|la llave|la clé
Buch|book|el libro|le livre
Schule|school|la escuela|l’école
Lehrer|teacher|el profesor|le professeur
Freund|friend|el amigo|l’ami
Kind|child|el niño|l’enfant
Mutter/Mama|mother|la madre|la mère
Vater/Papa|father|el padre|le père
Bruder|brother|el hermano|le frère
Schwester|sister|la hermana|la sœur
Brot|bread|el pan|le pain
Wasser|water|el agua|l’eau
Milch|milk|la leche|le lait
Käse|cheese|el queso|le fromage
Apfel|apple|la manzana|la pomme
Ei|egg|el huevo|l’œuf
Zucker|sugar|el azúcar|le sucre
Baum|tree|el árbol|l’arbre
Blume|flower|la flor|la fleur
Sonne|sun|el sol|le soleil
Mond|moon|la luna|la lune
Stern|star|la estrella|l’étoile
Regen|rain|la lluvia|la pluie
Schnee|snow|la nieve|la neige
Feuer|fire|el fuego|le feu
Meer/See|sea|el mar|la mer
Berg|mountain|la montaña|la montagne
Stadt|city|la ciudad|la ville
Straße|street|la calle|la rue
Zug|train|el tren|le train
Flugzeug/Flieger|plane|el avión|l’avion
Fahrrad/Rad|bicycle|la bicicleta|le vélo
Geld|money|el dinero|l’argent
Arbeit|work|el trabajo|le travail
Kopf|head|la cabeza|la tête
Hand|hand|la mano|la main
Herz|heart|el corazón|le cœur
Auge|eye|el ojo|l’œil
Tag|day|el día|le jour
Nacht|night|la noche|la nuit
Woche|week|la semana|la semaine
Jahr|year|el año|l’année
rot|red|rojo|rouge
blau|blue|azul|bleu
grün|green|verde|vert
schwarz|black|negro|noir
weiß|white|blanco|blanc
groß|big|grande|grand
klein|small|pequeño|petit
schnell|fast|rápido|rapide
neu|new|nuevo|nouveau
schön|beautiful|hermoso|beau
glücklich|happy|feliz|heureux
essen|to eat|comer|manger
trinken|to drink|beber|boire
schlafen|to sleep|dormir|dormir
laufen/rennen|to run|correr|courir
lesen|to read|leer|lire`.split('\n').map((line) => line.split('|'));

/** The foreign word is asked and you say it in German, because his ears listen in German. */
export function wordCard(language: (typeof LANGUAGES)[number], random: () => number, not: string): Card {
  const at = LANGUAGES.indexOf(language) + 1;
  const row = pick(WORDS.filter((words) => `Was heißt „${words[at]}“?` !== not), random);
  const right = row[0].split('/');
  return { ask: `Was heißt „${row[at]}“?`, right, tell: `„${row[at]}“ heißt ${right[0]}.` };
}

/** "Was heißt Hund auf Englisch?", also the other way round. */
export function translated(said: string): string | null {
  const text = asked(said);
  const to = text.match(/^(?:was (?:heißt|bedeutet)|wie (?:sagt man|heißt)|übersetze?) (?:der |die |das )?(.{2,20}?) (?:auf|ins?) (englisch|spanisch|französisch)e?$/i);
  if (to) {
    const row = WORDS.find((words) => words[0].toLowerCase().split('/').includes(to[1].toLowerCase()));
    return row ? `${big(to[1])} heißt auf ${big(to[2])}: ${row[LANGUAGES.indexOf(to[2].toLowerCase() as (typeof LANGUAGES)[number]) + 1]}.` : null;
  }
  const from = text.match(/^(?:was (?:heißt|bedeutet)|übersetze?) (.{2,20}?) auf deutsch$/i)?.[1].toLowerCase();
  const row = from && WORDS.find((words) => words.slice(1).some((word) => [word, word.replace(/^(?:to |el |la |le |les |l’)/, '')].includes(from)));
  return row ? `„${big(from)}“ heißt ${row[0].split('/')[0]}.` : null;
}
