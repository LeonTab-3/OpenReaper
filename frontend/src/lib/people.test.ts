import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { intent } from './intent';
import { parseCommand } from './commands';
import { direct } from './people';

beforeEach(() => vi.stubGlobal('navigator', { ...navigator, userAgent: 'ReaperIOS/1.3.1', language: 'de-DE' }));
afterEach(() => vi.unstubAllGlobals());
const said = (text: string) => parseCommand(text) ?? intent(text);

describe('calling and writing to people', () => {
  it.each([
    ['Ruf Mama an', 'Mama'], ['Kannst du bitte Max Müller anrufen?', 'Max Müller'], ['Ich muss meinen Chef anrufen', 'Chef'],
    ['Reaper, ruf mal Papa an', 'Papa'], ['Ruf Anna-Lena jetzt an', 'Anna-Lena'],
  ])('%s', (text, who) => expect(said(text)).toEqual({ action: 'call', text: who, who, lang: 'de' }));

  it('still dials a number, and 112 for help', () => {
    expect(said('Ruf 0170 555 an')).toEqual({ action: 'call', text: '0170555', lang: 'de' });
    for (const help of ['Ruf die Polizei an', 'Ruf einen Krankenwagen', 'Hol den Notarzt', 'Ruf die Feuerwehr']) expect(said(help)).toMatchObject({ action: 'call', text: '112' });
  });

  it.each([
    ['Schreib Mama, dass ich später komme', 'whatsapp', 'Mama', 'Ich komme später'],
    ['Sag Max dass ich nicht kommen kann', 'whatsapp', 'Max', 'Ich kann nicht kommen'],
    ['Schreib Papa auf WhatsApp: Bin gleich da', 'whatsapp', 'Papa', 'Bin gleich da'],
    ['Schreib Lisa per SMS, dass das Essen fertig ist', 'sms', 'Lisa', 'Das Essen ist fertig'],
    ['Schreib eine Nachricht an Oma: Danke dir', 'sms', 'Oma', 'Danke dir'],
  ])('%s', (text, kind, who, words) => expect(said(text)).toEqual({ action: 'message', kind, who, text: words, lang: 'de' }));

  it.each([
    ['Ruf Mama über FaceTime an', 'Mama', 'facetime'], ['Videoanruf mit Max', 'Max', 'video'], ['Kannst du Oma auf dem Festnetz anrufen', 'Oma', 'landline'],
    ['Ruf Max per WhatsApp an', 'Max', 'whatsapp'],
  ])('%s', (text, who, kind) => expect(said(text)).toEqual({ action: 'call', text: who, who, kind, lang: 'de' }));
  it.each([['Ruf bei Oma an', 'Oma'], ['Telefonier mit Max Müller', 'Max Müller']])('%s', (text, who) => expect(said(text)).toEqual({ action: 'call', text: who, who, lang: 'de' }));

  it.each([
    ['Schreib Mama ich komme später', 'whatsapp', 'Mama', 'Ich komme später'],
    ['schreib max auf whatsapp bin gleich da', 'whatsapp', 'max', 'Bin gleich da'],
    ['Schick Lisa eine SMS ich bin unterwegs', 'sms', 'Lisa', 'Ich bin unterwegs'],
    ['Schick Max Müller eine WhatsApp mit dem Text Alles klar', 'whatsapp', 'Max Müller', 'Alles klar'],
    ['Sende eine WhatsApp an Papa wann kommst du', 'whatsapp', 'Papa', 'Wann kommst du'],
    ['Schreib Oma, dass wir kommen', 'whatsapp', 'Oma', 'Wir kommen'],
  ])('%s', (text, kind, who, words) => expect(said(text)).toEqual({ action: 'message', kind, who, text: words, lang: 'de' }));

  it('takes long messages', () => expect(said(`Schreib Mama: ${'sehr lang '.repeat(30)}`)).toMatchObject({ action: 'message', who: 'Mama' }));

  it.each([
    ['Welche Nummer hat Max?', { action: 'contact', kind: 'number', who: 'Max' }],
    ['Wie ist die Handynummer von meiner Mama?', { action: 'contact', kind: 'number', who: 'Mama' }],
    ['Wann hat Oma Geburtstag?', { action: 'contact', kind: 'birthday', who: 'Oma' }],
    ['Speicher 0170 1234567 als Max Müller', { action: 'addcontact', who: 'Max Müller', text: '01701234567' }],
    ['Neuer Kontakt Max Müller 0170 1234567', { action: 'addcontact', who: 'Max Müller', text: '01701234567' }],
    ['Wenn ich Mama sage, meine ich Sabine Müller', { action: 'nickname', who: 'Mama', text: 'Sabine Müller' }],
  ])('%s', (text, want) => expect(said(text)).toEqual({ ...want, lang: 'de' }));

  it.each(['Ruf mich an', 'Kannst du jemanden anrufen?', 'Sag mir, dass alles gut wird', 'Sag Bescheid, dass es losgeht', 'Schreib mir einen Text: Herbst', 'Ruf an', 'Schreib eine Geschichte', 'Hol Milch', 'Wer hat Mama angerufen?'])(
    'leaves "%s" to the AI', (text) => expect(said(text)).toBeNull());

  it('leaves long clauses as you said them', () => expect(direct('ich komme und dann essen wir')).toBe('Ich komme und dann essen wir'));
});

describe('more everyday sentences', () => {
  it.each([
    ['Kannst du Instagram öffnen?', { action: 'open', text: 'Instagram' }], ['Geh auf TikTok', { action: 'open', text: 'TikTok' }],
    ['Kannst du mir bitte die Spotify-App aufmachen', { action: 'open', text: 'Spotify' }],
    ['Stell nen Timer auf 5 Minuten', { action: 'timer', number: 300 }], ['Wie viel Akku hab ich noch?', { action: 'battery' }],
    ['Such auf YouTube nach Katzen', { action: 'playthis', text: 'Katzen' }], ['Mach das Licht aus', { action: 'torch', number: 0 }],
  ])('%s', (text, want) => expect(said(text)).toEqual({ ...want, lang: 'de' }));

  it.each(['Kopier das', 'Kannst du die Tür öffnen?', 'Geh auf Nummer sicher und denk nach', 'Kannst du mir helfen'])('leaves "%s" to the AI', (text) => expect(said(text)).toBeNull());
});
