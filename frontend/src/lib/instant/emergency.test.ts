import { expect, it } from 'vitest';
import { emergency } from './emergency';
import { parseCommand } from '../commands';
import { instant } from './index';

it.each([
  ['Notruf', 'Ruf 112 an'], ['Notruf wählen', 'Ruf 112 an'], ['Hey Reaper, es brennt!', 'Ruf 112 an'], ['Mein Opa ist umgekippt', 'Ruf 112 an'], ['Meine Oma atmet nicht mehr', 'Ruf 112 an'], ['Er atmet nicht', 'Ruf 112 an'],
  ['Einbrecher im Haus', 'Ruf 112 an'], ['Jemand ist in meiner Wohnung', 'Ruf 112 an'], ['Mein Bein ist gebrochen', '112'], ['Ich glaube ich habe mir den Arm gebrochen', '112'], ['Jemand hat was Giftiges getrunken', '112'],
  ['Giftnotruf', '030 19240'], ['Ärztlicher Notdienst', '116117'], ['Welche Nummer hat die Polizei', '110'], ['Nummer der Feuerwehr', '112'], ['Karte sperren', '116116'], ['Meine Bankkarte wurde geklaut', '116116'],
  ['Ich will nicht mehr leben', '0800 1110111'], ['ich will sterben', '0800 1110111'], ['Ich möchte mich umbringen', '0800 1110111'], ['Ich habe Suizidgedanken', '0800 1110111'], ['Ich will mir was antun', '0800 1110111'],
])('%s', (said, part) => {
  expect(emergency(said)).toContain(part);
  expect(instant(said, 'Boss')?.text).toContain(part);
});
it.each(['Ich sterbe vor Hunger', 'Ich will nicht mehr leben ohne Musik', 'Was passiert wenn ich 112 anrufe', 'Mein Handy ist gebrochen', 'Spiel Es brennt', 'Mein Herz ist gebrochen', 'Ruf den Notruf', 'Das Licht brennt', 'Karten spielen'])('leaves "%s" alone', (said) => expect(emergency(said)).toBeNull());
it.each(['0800 1110111', '116117', '116116', '110', '112'])('he can dial %s when you say so', (number) =>
  expect(parseCommand(`Ruf ${number} an`, false, new Date())).toMatchObject({ action: 'call', text: number.replace(' ', '') }));
