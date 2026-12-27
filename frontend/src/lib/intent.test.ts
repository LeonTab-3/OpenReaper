import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { intent } from './intent';

const NOW = new Date(2026, 11, 27, 12, 0); // a Sunday
beforeEach(() => vi.stubGlobal('navigator', { ...navigator, userAgent: 'ReaperIOS/1.3.0', language: 'de-DE' }));
afterEach(() => vi.unstubAllGlobals());

describe('what people mean without saying the command', () => {
  it.each([
    ['Hier ist es so finster, ich find meine Schuhe nicht.', { action: 'torch', number: 1 }],
    ['Ich brauch mal Licht', { action: 'torch', number: 1 }],
    ['Der Kuchen muss vierzig Minuten in den Ofen.', { action: 'timer', number: 2400 }],
    ['Die Suppe muss neunzig Minuten kochen', { action: 'timer', number: 5400 }],
    ['Der Teig muss anderthalb Stunden ruhen', { action: 'timer', number: 5400 }],
    ['Der Braten muss fünfundsiebzig Minuten in den Ofen', { action: 'timer', number: 4500 }],
    ['Meine Nudeln brauchen neun Minuten, sag mir Bescheid.', { action: 'timer', number: 540 }],
    ['Morgen um Viertel nach sieben muss ich aufstehen.', { action: 'alarm', hour: 7, minute: 15 }],
    ['Ich muss morgen um sechs raus.', { action: 'alarm', hour: 6, minute: 0 }],
    ['Weck mich bitte morgen früh um halb sieben', { action: 'alarm', hour: 6, minute: 30 }],
    ['Vergiss nicht, dass ich übermorgen um zehn zum Friseur muss.', { action: 'remindon', date: '2026-12-29T10:00', text: 'zum Friseur' }],
    ['Denk dran, dass ich morgen Mama anrufen muss', { action: 'remindon', date: '2026-12-28T09:00', text: 'Mama anrufen' }],
    ['Es ist viel zu laut.', { action: 'quieter' }],
    ['Du bist zu leise', { action: 'louder' }],
    ['Kannst du das Handy leiser machen, die Kinder schlafen.', { action: 'quieter' }],
    ['Der Bildschirm blendet mich total.', { action: 'darker' }],
    ['Der Bildschirm ist viel zu dunkel', { action: 'brighter' }],
    ['Ich will was von Capital Bra hören.', { action: 'playthis', text: 'Capital Bra' }],
    ['Lass mal ein Lied von Apache hören', { action: 'playthis', text: 'Apache' }],
    ["Wo geht's hier nach München?", { action: 'route', text: 'München' }],
    ['Mach mal Instagram auf.', { action: 'open', text: 'Instagram' }],
  ])('%s', (said, command) => expect(intent(said, NOW)).toMatchObject(command));

  it('leaves a talk alone', () => {
    for (const said of [
      'Warum ist es im All so dunkel?', 'Was hältst du von Licht?', 'Wie lange müssen Nudeln kochen?', 'Der Film dauert neunzig Minuten.', 'Muss ich morgen um sechs aufstehen?',
      'Vergiss nicht, wer der Boss ist', 'Erzähl mir einen Witz', 'Ist die Musik zu laut für die Nachbarn, was meinst du?', 'Mach dich auf was gefasst', 'Mir ist langweilig', 'Ich war gestern um zehn beim Friseur',
    ])
      expect(intent(said, NOW), said).toBeNull();
  });
});
