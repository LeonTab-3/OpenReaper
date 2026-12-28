import { expect, it } from 'vitest';
import { completed } from '../completed';
import { offered } from '../instant/offers';
import { ASK_IDEA } from './pickup';
import { missionRequest } from './request';

const after = (prev: string, reply: string) => [{ role: 'user', text: prev }, { role: 'ultron', text: reply }];
const LIST = 'Hier, Boss:\n1. Handyreparatur: Displays tauschen, kleines Startgeld.\n2. **Autopflege**: Du kommst zum Kunden.\n3. Nachhilfe: Kostet dich nur Zeit.';

it.each(['Ich hab eine Business Idee', 'Ich habe eine geile Geschäftsidee!'])('asks for it: "%s"', (said) => {
  expect(offered(said)).toBe(ASK_IDEA);
  expect(missionRequest(completed('Eine App, die Hausaufgaben erklärt', after(said, ASK_IDEA)))?.idea).toContain('App, die Hausaufgaben erklärt');
});
it('lets go when you say no', () => expect(completed('Vergiss es', after('Ich hab eine Business Idee', ASK_IDEA))).toBe('Vergiss es'));
it.each(['Stell einen Timer auf 5 Minuten', 'Wie spät ist es', 'Mach das Licht an', 'Ruf Mama an', 'Weiß ich noch nicht'])('"%s" is no idea', (said) =>
  expect(completed(said, after('Ich hab eine Business Idee', ASK_IDEA))).toBe(said));
it.each(['Spiele entwickeln', 'Kuchen nach Hause liefern', 'Musik für Hochzeiten machen'])('"%s" is one', (said) =>
  expect(completed(said, after('Ich hab eine Business Idee', ASK_IDEA))).toContain(said));
it.each([['Bau mir die zweite', 'Autopflege'], ['Mach Nummer 3', 'Nachhilfe'], ['Nimm die erste Idee', 'Handyreparatur'], ['Bau mir ein Business aus Nummer 2', 'Autopflege']])('"%s" after a list', (said, idea) =>
  expect(missionRequest(completed(said, after('Gib mir 5 Business Ideen', LIST)))?.idea).toContain(idea));
it('finds it in one line too', () => expect(completed('Bau mir die zweite', after('Gib mir 5 Business Ideen', LIST.replace(/\n/g, ' ')))).toBe('Bau mir ein Business: Autopflege: Du kommst zum Kunden.'));
it('makes one of what you just said', () => expect(missionRequest(completed('Bau daraus ein Business', after('Ich will Sneaker reinigen', 'Gute Sache, Boss.')))?.idea).toContain('Sneaker reinigen'));
it('leaves other lists alone', () => expect(completed('Nimm die zweite', after('Zeig mir Filme', LIST))).toBe('Nimm die zweite'));
