import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { aiCommand, askedDo, ownArgs, ownOpening, startsDo, type OwnSettings } from './ownAi';

const settings = { lang: 'de-DE', callMe: 'Boss', replyStyle: 'short' } satisfies OwnSettings;
const NOW = new Date(2026, 11, 27, 12, 0);

beforeEach(() => vi.stubGlobal('navigator', { ...navigator, userAgent: 'ReaperIOS/1.3.0', language: 'de-DE' }));
afterEach(() => vi.unstubAllGlobals());

describe('commands the AI writes', () => {
  it('are found once they are whole', () => {
    expect(askedDo('[do: taschenlampe an]')).toBe('taschenlampe an');
    expect(askedDo('Klar. [DO: Timer 5 Minuten] Läuft.')).toBe('Timer 5 Minuten');
    expect(askedDo('[do: taschen')).toBeNull();
    expect(askedDo('Das ist [wichtig].')).toBeNull();
  });

  it('are never read out', () => {
    for (const reply of ['[', 'Klar. [d', '[do', '[do: timer', '[do: timer 5 minuten]']) expect(startsDo(reply), reply).toBe(true);
    for (const reply of ['', 'Klar.', '[look:orb]', '[l', 'a [b] c', '[do: x] Fertig.']) expect(startsDo(reply), reply).toBe(false);
  });

  // The words a small AI really came up with
  it.each([
    ['taschenlampe an', 'torch'], ['wecker in neun minuten', 'timer'], ['timer 9 min', 'timer'], ['wecker auf 6:00', 'alarm'], ['wecker morgen um 6 uhr', 'alarm'],
    ['lauter reduzieren', 'quieter'], ['musik leiser', 'quieter'], ['lautstärke erhöhen', 'louder'], ['lautstärke runter', 'quieter'],
    ['erinnerung übermorgen um 10 Uhr friseur', 'remindon'], ['termin übermorgen um 10:00 friseur', 'event'], ['erinnere mich in einer stunde an den müll', 'remindin'],
    ['fahre zum nächsten bahnhof in hamburg', 'route'], ['navigiere zu hauptbahnhof', 'route'], ['schreib an Freundin: Ich liebe dich.', 'message'], ['whatsapp: Bin da', 'message'],
    ['suche apache', 'web'], ['spiele apache', 'playthis'], ['öffne instagram', 'open'], ['helligkeit 20', 'brightness'], ['licht an', 'torch'], ['musik an', 'play'],
  ])('%s', (words, action) => expect(aiCommand(words, `such ${words}, neun Minuten`, NOW)?.action).toBe(action));

  it('never does something else than what was meant', () => {
    for (const words of ['bestelle pizza', 'lösche alle fotos', 'überweise 100 euro', '', 'hacke das wlan']) expect(aiCommand(words, words, NOW), words).toBeNull();
    expect(aiCommand('schreib an Freundin: Ich liebe dich.', '', NOW)).toMatchObject({ kind: 'whatsapp', text: 'Ich liebe dich' }); // a full stop at the end is lost, like in every command
    expect(aiCommand('schreib an schwester party um acht', '', NOW)).toMatchObject({ kind: 'whatsapp', text: 'party um acht' });
  });

  it('believes you more than the AI', () => {
    expect(aiCommand('timer 240 minuten', 'Der Kuchen muss vierzig Minuten in den Ofen', NOW)).toMatchObject({ number: 2400 });
    expect(aiCommand('timer 5 minuten', 'Sag mir, wenn die Eier fertig sind', NOW)).toBeNull();
    expect(aiCommand('wecker auf 19:45', 'Morgen um Viertel nach sieben muss ich aufstehen', NOW)).toMatchObject({ hour: 7, minute: 15 });
    expect(aiCommand('suche schuhe', 'Ich finde es dunkel hier', NOW)).toBeNull();
  });
});

describe('what the own AI is asked', () => {
  it('keeps its opening the same, so the phone reads it only once', () => {
    expect(ownOpening(settings)).toEqual(ownOpening(settings));
    expect(JSON.stringify(ownOpening(settings))).not.toMatch(/\d{1,2}:\d{2} Uhr|20\d\d/);
    expect(ownOpening(settings).examples.every((x) => x.text && (x.role === 'user' || x.role === 'assistant'))).toBe(true);
    expect(ownOpening(settings).examples.filter((x) => x.text.startsWith('[do:')).every((x) => aiCommand(askedDo(x.text)!, 'sechs Minuten, Papa, Mama', NOW))).toBe(true);
  });

  it('puts what changes beside the question', () => {
    const history = [{ role: 'user', content: 'Hey' }, { role: 'assistant', content: 'Ja?' }, { role: 'user', content: 'Wie wird das Wetter?' }];
    const args = ownArgs(settings, history, { found: ' Live data: 5 °C.', memory: '', now: NOW, image: null, longest: 300 });
    expect(args.turns).toEqual([{ role: 'user', text: 'Hey' }, { role: 'assistant', text: 'Ja?' }]);
    expect(args.ask).toMatch(/^\(Info: Es ist Sonntag, 27\. Dezember 2026.*5 °C\..*\)\n\nWie wird das Wetter\?$/s);
    expect(args.system).toBe(ownOpening(settings).system);
    expect(args.image).toBe('');
    expect(args.longest).toBe(300);
  });

  it('leaves a plain question alone, like the examples', () => {
    expect(ownArgs(settings, [{ role: 'user', content: 'Erzähl mir einen Witz' }], { found: '', memory: '', now: NOW, image: null, longest: 300 }).ask).toBe('Erzähl mir einen Witz');
    expect(ownArgs(settings, [{ role: 'user', content: 'Welcher Tag ist heute?' }], { found: '', memory: '', now: NOW, image: null, longest: 300 }).ask).toMatch(/^\(Info: Es ist Sonntag/);
  });

  it('sends only the picture itself', () => {
    expect(ownArgs(settings, [{ role: 'user', content: 'Was ist das?' }], { found: '', memory: '', now: NOW, image: 'data:image/jpeg;base64,QUJD', longest: 300 }).image).toBe('QUJD');
  });
});

describe('what the phone has read already', () => {
  const s = { lang: 'de-DE', callMe: 'Boss', replyStyle: 'short' as const };
  const note = { found: '', memory: '', now: new Date(2026, 11, 28, 6, 0), image: null, longest: 100 };
  const line = (role: string, content: string) => ({ role, content });
  it('stays word for word the same in the next question', () => {
    const first = ownArgs(s, [line('user', 'Was mache ich heute?')], note);
    const next = ownArgs(s, [line('user', 'Was mache ich heute?'), line('assistant', 'Ausschlafen.'), line('user', 'Und dann?')], note);
    expect(first.ask).toContain('Es ist');
    expect(next.turns[0].text).toBe(first.ask);
  });
  it('without long texts that were looked up', () => {
    ownArgs(s, [line('user', 'Neues aus Köln')], { ...note, found: 'x'.repeat(900) });
    expect(ownArgs(s, [line('user', 'Neues aus Köln'), line('assistant', 'Viel.'), line('user', 'Mehr')], note).turns[0].text).toBe('Neues aus Köln');
  });
  it('begins at the same line for several questions', () => {
    const talk = Array.from({ length: 21 }, (_, i) => line(i % 2 ? 'assistant' : 'user', `Zeile ${i}`));
    const firsts = [9, 11, 13, 15, 17].map((n) => ownArgs(s, talk.slice(0, n), note).turns);
    expect(firsts.map((turns) => turns[0].text)).toEqual(['Zeile 0', 'Zeile 4', 'Zeile 4', 'Zeile 8', 'Zeile 8']);
    expect(Math.max(...firsts.map((turns) => turns.length))).toBeLessThanOrEqual(8);
  });
});

describe('people in the AI’s commands', () => {
  it.each([
    ['ruf mama an', { action: 'call', who: 'Mama' }], ['rufe Mama an', { action: 'call', who: 'Mama' }], ['anruf mama', { action: 'call', who: 'Mama' }], ['facetime mama', { action: 'call', who: 'Mama', kind: 'facetime' }],
    ['ruf mama auf whatsapp an', { action: 'call', who: 'Mama', kind: 'whatsapp' }], ['schreib mama: komme später', { action: 'message', who: 'Mama', text: 'Komme später' }], ['whatsapp an mama: komme später', { action: 'message', who: 'Mama', kind: 'whatsapp' }],
  ])('%s', (words, order) => expect(aiCommand(words, 'Ich will was von Mama', NOW)).toMatchObject(order));
  it('calls nobody you did not name', () => {
    for (const words of ['ruf max an', 'ruf 112 an', 'anruf chef']) expect(aiCommand(words, 'Ich will mit jemandem reden', NOW), words).toBeNull();
  });
  it('understands how a small AI writes the rest', () => {
    const said = 'Die Pizza braucht zehn Minuten';
    expect(aiCommand('timer für 10 minuten pizza', said, NOW)).toMatchObject({ action: 'timer', number: 600 });
    expect(aiCommand('musik abspielen', said, NOW)).toMatchObject({ action: 'play' });
    expect(aiCommand('öffne die app Netflix', said, NOW)).toMatchObject({ action: 'open', text: 'Netflix' });
    expect(aiCommand('notiz: Milch kaufen', said, NOW)).toMatchObject({ action: 'todo', text: 'Milch kaufen' });
    expect(aiCommand('einkaufsliste: Milch', said, NOW)).toMatchObject({ action: 'todo', kind: 'shopping', text: 'Milch' });
    expect(aiCommand('foto', said, NOW)).toMatchObject({ action: 'open' });
  });
});
