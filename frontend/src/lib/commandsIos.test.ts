import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { parseCommand } from './commands';

const NOW = new Date(2026, 11, 27, 12, 0); // a Sunday
const got = (said: string) => {
  const c = parseCommand(said, false, NOW);
  if (!c) return null;
  const { lang: _, ...rest } = c;
  return rest;
};

describe('what only the iPhone app does', () => {
  beforeEach(() => vi.stubGlobal('navigator', { ...navigator, userAgent: 'ReaperIOS/1.3.0', language: 'de-DE' }));
  afterEach(() => vi.unstubAllGlobals());

  it.each([
    ['Helligkeit 40', { action: 'brightness', number: 40 }],
    ['Stell die Helligkeit auf 80 Prozent', { action: 'brightness', number: 80 }],
    ['Mach den Bildschirm heller', { action: 'brighter' }],
    ['Mach bitte das Display dunkler', { action: 'darker' }],
    ['Systemstatus', { action: 'status' }],
    ['Wie viel Speicher habe ich noch frei?', { action: 'status' }],
    ['Lies mir die Zwischenablage vor', { action: 'clipboard' }],
    ['Trag einen Termin ein morgen um 15 Uhr Zahnarzt', null],
    ['Trag einen Termin morgen um 15 Uhr Zahnarzt ein', { action: 'event', date: '2026-12-28T15:00', text: 'Zahnarzt' }],
    ['Termin am Freitag um 15:00 Zahnarzt', { action: 'event', date: '2027-01-01T15:00', text: 'Zahnarzt' }],
    ['Trag morgen um 10 Uhr Friseur in meinen Kalender ein', { action: 'event', date: '2026-12-28T10:00', text: 'Friseur' }],
    ['Erinnere mich am Dienstag um 9 Uhr an den Müll', { action: 'remindon', date: '2026-12-29T09:00', text: 'Müll' }],
    ['Erinnere mich übermorgen daran, dass ich Mama anrufe', { action: 'remindon', date: '2026-12-29T09:00', text: 'ich Mama anrufe' }],
    ['Navigiere nach Köln', { action: 'route', text: 'Köln' }],
    ['Bring mich zum nächsten Bahnhof in Hamburg.', { action: 'route', text: 'Bahnhof in Hamburg' }],
    ['Wie komme ich zum Brandenburger Tor?', { action: 'route', text: 'Brandenburger Tor' }],
    ['Öffne wikipedia.de', { action: 'web', text: 'wikipedia.de' }],
    ['Such im Browser nach roten Schuhen', { action: 'web', text: 'roten Schuhen' }],
    ['Schreib eine WhatsApp: Ich komme später', { action: 'message', kind: 'whatsapp', text: 'Ich komme später' }],
    ['Schreib eine Nachricht an Mama: Bin gleich da', { action: 'message', kind: 'sms', who: 'Mama', text: 'Bin gleich da' }],
    ['Schreib eine Mail: Hallo Herr Schmidt', { action: 'message', kind: 'mail', text: 'Hallo Herr Schmidt' }],
    ['Navigate to Berlin', { action: 'route', text: 'Berlin' }],
    ['Send a WhatsApp: on my way', { action: 'message', kind: 'whatsapp', text: 'on my way' }],
  ])('%s', (said, command) => {
    if (command) expect(got(said)).toEqual(command);
    else expect(got(said)?.action).toBe('event');
  });

  it('keeps the commands every phone has', () => {
    expect(got('Erinnere mich in 20 Minuten an die Pizza')?.action).toBe('remindin');
    expect(got('Erinnere mich um 18 Uhr an den Müll')?.action).toBe('remindat');
    expect(got('Öffne WhatsApp')?.action).toBe('open');
    expect(got('Timer 5 Minuten')?.action).toBe('timer');
    expect(got('Leiser')?.action).toBe('quieter');
  });

  it('leaves a talk to the AI', () => {
    for (const said of ['Schreib mir ein Gedicht', 'Wie komme ich zu mehr Geld im Leben, ohne viel zu arbeiten, was meinst du dazu, Reaper, hilf mir mal bitte dabei', 'Erinnere mich an meine Kindheit', 'Mach die Musik runter bitte sofort'])
      expect(got(said), said).toBeNull();
  });
});
