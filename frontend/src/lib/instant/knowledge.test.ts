import { expect, it } from 'vitest';
import { knowledge } from './knowledge';

it.each([
  ['Welche Planeten gibt es', 'Merkur, Venus, Erde, Mars, Jupiter, Saturn, Uranus und Neptun'], ['Wie schnell ist Licht', '300.000 Kilometer pro Sekunde'], ['Wie weit ist die Sonne weg', '150 Millionen'], ['Wie weit ist der Mond entfernt', '384.000'],
  ['Was ist H2O', 'Wasser'], ['Welche Währung hat Japan', 'Yen'], ['Mit was bezahlt man in der Schweiz', 'Franken'], ['Vorwahl von Italien', '0039'], ['Welches Land hat die Vorwahl 0043', 'Österreich'], ['Notruf in Spanien', '112'], ['Notruf in den USA', '911'],
  ['Welche Farbe entsteht aus Blau und Gelb', 'Grün'], ['Was ergibt Rot und Weiß', 'Rosa'], ['Was bedeutet lol', 'laut lachen'], ['Was heißt AFK', 'nicht am Gerät'], ['Welche Sprache spricht man in Brasilien', 'Portugiesisch'],
  ['Wann war der zweite Weltkrieg', '1939 bis 1945'], ['Wann fiel die Mauer', '9. November 1989'], ['Wie hoch ist der Eiffelturm', '330 Meter'], ['Was ist der höchste Berg der Welt', 'Mount Everest'], ['Längster Fluss der Welt', 'Nil'],
  ['Wie viele Bundesländer hat Deutschland', '16'], ['Wie viele Knochen hat der Mensch', '206'], ['Wie viele Schritte sind 5 Kilometer', '6.700'], ['Wie viel ist ein Dutzend', '12'], ['Wie viele Gramm hat ein Esslöffel Mehl', '10 Gramm'],
  ['Wie viel Wasser soll ich trinken', 'anderthalb Liter'], ['Wie viel Schlaf brauche ich', 'sieben bis neun'], ['Was ist größer 3/4 oder 2/3', '3/4'], ['Schaltjahr 2028', 'Ja'], ['Ist 2027 ein Schaltjahr', 'Nein'], ['Wie groß sind 6 Fuß', '183 Zentimeter'],
  ['Gegenteil von heiß', 'kalt'], ['Synonym für schnell', 'flott'], ['Sag mir einen Zungenbrecher', ''], ['Ich brauche einen Benutzernamen', ''], ['Atemübung', 'vier'],
])('%s', (said, part) => expect(knowledge(said) ?? 'NICHTS').toContain(part));
it.each(['Welche Währung hat Max', 'Was bedeutet das', 'Was heißt Hund', 'Notruf', 'Wie hoch ist die Miete', 'Wie viele Freunde habe ich', 'Rot und Weiß', 'Wann war ich beim Arzt'])('leaves "%s" to others', (said) => expect(knowledge(said)).toBeNull());
