import { beforeEach, expect, it, vi } from 'vitest';
import { instant } from './index';
import { standard } from '../slang';
import { school } from './school';
import { quick } from '../quick';
import { wikiAsked } from '../live/wiki';

beforeEach(() => vi.stubGlobal('localStorage', { getItem: () => null, setItem: () => undefined }));
it.each([
  ['Fläche von einem Kreis mit Radius 5', '78,54'], ['Umfang von einem Kreis mit Durchmesser 10', '31,42'], ['Fläche eines Rechtecks mit 4 mal 5', '20'], ['Fläche eines Rechtecks 4 und 5', '20'], ['Umfang eines Quadrats mit Seite 3', '12'], ['Fläche von einem Dreieck mit Grundseite 6 und Höhe 4', '12'],
  ['Volumen eines Würfels mit 3 cm', '27 Kubikzentimeter'], ['Volumen einer Kugel mit Radius 3', '113,1'], ['Volumen eines Zylinders mit Radius 2 und Höhe 5', '62,83'], ['Volumen eines Quaders mit 2 mal 3 mal 4', '24'],
  ['Satz des Pythagoras', 'a² plus b² gleich c²'], ['Pythagoras mit 3 und 4', 'ist 5'], ['Wie viel sind 3/4 in Prozent', '75 Prozent'], ['1000 Euro mit 3 Prozent Zinsen in 5 Jahren', '1.159,27 Euro'], ['Notendurchschnitt 1 2 3 3', '2,25'],
  ['Primfaktoren von 60', '2 mal 2 mal 3 mal 5'], ['Größter gemeinsamer Teiler von 12 und 18', 'ist 6'], ['Kleinstes gemeinsames Vielfaches von 4 und 6', 'ist 12'], ['Kürze 12/18', '2/3'], ['1/2 plus 1/3', '5/6'], ['3/4 mal 2/3', '1/2'], ['1/2 minus 1/2', 'Das ist 0'],
  ['Römische Zahl für 14', 'XIV'], ['Was ist XIV', '14'], ['Was ist MMXXVI', '2.026'], ['Binär von 10', '1010'], ['Was ist 1010 in dezimal', '10'], ['Wie viel Benzin für 300 km bei 6 Litern', '18 Liter'], ['Mein BMI bei 180 cm und 75 kg', '23,1'],
  ['Geschwindigkeit 100 km in 2 Stunden', '50 Kilometer pro Stunde'], ['Pi auf 5 Stellen', '3,14159'], ['Was ist Pi', '3,14159'], ['Wie lange ist es noch bis Mitternacht', 'Noch'], ['Ableitung von x hoch 2', '2x'], ['Was ist die Ableitung von 3x hoch 4', '12x hoch 3'],
  ['Zeitverschiebung nach New York', '6 Stunden zurück'], ['Zeitverschiebung nach Tokio', '8 Stunden voraus'],
])('%s', (said, part) => expect(instant(standard(said), 'Boss')?.text ?? 'NICHTS').toContain(part));
it.each(['Was ist MIX', 'Was ist CD', 'Was ist DM', 'Fläche von Berlin', 'Volumen lauter', 'Was ist CIVIC', 'Kürze den Text', 'Ableitung einer Familie'])('leaves "%s"', (said) => expect(school(said)).toBeNull());
it.each([['Was ist 80 minus 20 Prozent', '64'], ['100 Euro plus 19 Prozent', '119 Euro'], ['49,99 Euro minus 30 Prozent', '34,99 Euro'], ['20 Prozent Rabatt auf 60 Euro', '48 Euro'], ['Wie viele Stunden bis Mitternacht', 'Noch'], ['Wie viel ist ein Zoll in cm', '2,54'],
  ['Wann beginnt der Sommer', '21. Juni'], ['Wann ist Winteranfang', 'Dezember'], ['Was soll ich zocken', '.'], ['Rap was für mich', 'Kapuze'], ['Bell wie ein Hund', 'Wuff']])('%s', (said, part) => {
  const text = standard(said);
  expect(instant(text, 'Boss')?.text ?? quick(text, true) ?? 'NICHTS').toContain(part);
});
it('who is in office is looked up, not taken from the word', () => {
  expect(wikiAsked('Wer ist Bundeskanzler')).toBeNull();
  expect(wikiAsked('Wer ist Papst')).toBeNull();
  expect(wikiAsked('Wer war Albert Einstein')).not.toBeNull();
});
