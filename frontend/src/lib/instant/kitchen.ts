/** How long things cook: asked with wet hands, so without any AI. */
import { asked } from './asked';

const FOOD: [RegExp, string][] = [
  [/^(?:ein |das |die |mein )?(?:frühstücks)?ei(?:er)?$/i, 'Ab dem Kochen: weich fünf Minuten, wachsweich sieben, hart zehn. Sag „Timer 7 Minuten“.'],
  [/^(?:die )?(?:nudeln?|pasta|spaghetti|penne)$/i, 'Meistens acht bis elf Minuten, es steht auf der Packung. Probier eine Minute vorher. Sag „Timer 9 Minuten“.'],
  [/^(?:der )?reis$/i, 'Weißer Reis etwa 15 Minuten bei kleiner Hitze, Vollkornreis 30 bis 40. Danach fünf Minuten ruhen lassen.'],
  [/^(?:die )?(?:salz|pell)?kartoffeln?$/i, 'Geschält und in Stücken etwa 20 Minuten, ganz mit Schale 25 bis 30. Fertig, wenn das Messer leicht reingeht.'],
  [/^(?:der )?brokkoli$/i, 'Vier bis sechs Minuten, dann ist er noch bissfest.'],
  [/^(?:die )?(?:möhren?|karotten?)$/i, 'In Scheiben acht bis zehn Minuten.'],
  [/^(?:die )?linsen?$/i, 'Rote Linsen etwa zehn Minuten, braune und grüne 30 bis 45.'],
  [/^(?:die )?(?:würstchen|wiener)$/i, 'Zehn Minuten in heißem Wasser ziehen lassen, nicht kochen, sonst platzen sie.'],
  [/^(?:eine |die )?(?:tiefkühl|tk[- ]?)?pizza$/i, 'Tiefgekühlt meistens zehn bis 14 Minuten bei 220 Grad, die Packung weiß es genau.'],
];
const ASKS = /^wie (?:lange|viele minuten) (?:muss|müssen|kocht|kochen|braucht|brauchen|koche ich|soll|sollen)(?: ich)? (.{2,40}?)(?: (?:kochen|gekocht werden|ziehen|in den ofen|im ofen|backen))?$/i;

const FOR_FOOD = /^(?:(?:stelle?|mache?) (?:mir )?)?(?:einen |den )?timer für (.{2,30})$|^wie (?:koche|kocht|mache) (?:ich|man) (.{2,30})$/i;

export function kitchen(said: string): string | null {
  const text = asked(said);
  const plain = text.match(FOR_FOOD);
  const food = text.match(ASKS)?.[1] ?? plain?.[1] ?? plain?.[2];
  return food ? (FOOD.find(([shape]) => shape.test(food))?.[1] ?? null) : null;
}
