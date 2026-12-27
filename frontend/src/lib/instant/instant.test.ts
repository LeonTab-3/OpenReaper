import { instant } from './index';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { aboutMe, ownCity } from './aboutMe';
import { chat } from './chat';
import { dates, easter, weekOf } from './dates';
import { notes } from './notes';
import { elapsed, stopwatch } from './stopwatch';

const NOW = new Date(2026, 11, 28, 15, 0); // a Monday
beforeEach(() => {
  const kept = new Map<string, string>();
  vi.stubGlobal('localStorage', { getItem: (k: string) => kept.get(k) ?? null, setItem: (k: string, v: string) => void kept.set(k, v), removeItem: (k: string) => void kept.delete(k) });
});

describe('dates', () => {
  it('knows Easter and the week numbers', () => {
    expect(easter(2027)).toEqual(new Date(2027, 2, 28));
    expect(easter(2025)).toEqual(new Date(2025, 3, 20));
    expect(weekOf(NOW)).toBe(53);
    expect(weekOf(new Date(2027, 0, 4))).toBe(1);
  });
  it.each([
    ['Wann ist Ostern?', '28. März 2027'],
    ['Wann ist Muttertag?', '9. Mai 2027'],
    ['Wann war Ostern 2025?', '20. April 2025'],
    ['Wann ist der erste Advent?', '28. November 2027'],
    ['Wann ist der nächste Feiertag?', 'Neujahr'],
    ['Ist heute ein Feiertag?', 'Nein'],
    ['Welche Kalenderwoche haben wir?', 'Kalenderwoche 53'],
    ['Welcher Wochentag ist der 3. Mai 2027?', 'Montag'],
    ['Wie viele Tage sind es seit dem 1. Dezember 2026?', '27 Tage'],
    ['Wie alt ist jemand, der am 3. Mai 2005 geboren ist?', '21 Jahre'],
    ['Wie viele Tage hat Februar 2028?', '29 Tage'],
    ['Ist 2028 ein Schaltjahr?', 'Ja'],
    ['Wie viele Sekunden hat ein Tag?', '86.400'],
    ['Wie lange noch bis 18 Uhr?', '3 Stunden'],
  ])('%s', (said, part) => expect(dates(said, NOW)).toContain(part));
  it.each(['Wann ist mein Termin?', 'Welcher Wochentag ist der 31.02.2027?', 'Wann ist Tatort?'])('leaves alone: %s', (said) => expect(dates(said, NOW)).toBeNull());
});

describe('stopwatch', () => {
  it('starts, shows and stops', () => {
    expect(stopwatch('Stopp die Stoppuhr', 0)).toContain('keine Stoppuhr');
    expect(stopwatch('Starte die Stoppuhr', 1000)).toContain('Läuft');
    expect(stopwatch('Zwischenzeit', 62_000)).toBe('1 Minute 1 Sekunde, läuft weiter.');
    expect(stopwatch('Stoppe die Stoppuhr', 121_000)).toBe('Gestoppt: 2 Minuten.');
    expect(stopwatch('Zwischenzeit', 122_000)).toContain('keine Stoppuhr');
    expect(elapsed(0)).toBe('0 Sekunden');
  });
});

describe('notes', () => {
  it('keeps, finds and deletes', () => {
    expect(notes('Neue Notiz: Schlüssel liegt bei Oma')).toBe('Notiert.');
    notes('Notiz: Milch ist alle');
    expect(notes('Lies meine Notizen vor')).toBe('1. Milch ist alle. 2. Schlüssel liegt bei Oma.');
    expect(notes('Such in meinen Notizen nach Schlüssel')).toContain('Oma');
    expect(notes('Lösch meine Notizen')).toContain('Alle auf einmal');
    expect(notes('Lösch die Notiz über Milch')).toBe('Gelöscht: Milch ist alle.');
    expect(notes('Lösch die letzte Notiz')).toContain('Oma');
    expect(notes('Meine Notizen')).toContain('noch keine');
  });
  it('leaves other things alone', () => expect(notes('Öffne Notizen')).toBeNull());
});

describe('chat', () => {
  it('answers small talk with the name', () => {
    expect(chat('Danke', 'Leon', () => 0)).toBe('Immer, Leon.');
    expect(chat('Danke', '', () => 0)).toBe('Immer.');
    expect(chat('Hallo Reaper', 'Boss', () => 0)).toBe('Hey Boss. Was liegt an?');
    expect(chat('Hallo', '', () => 0)).toBe('Hey. Was liegt an?');
  });
  it('leaves questions alone', () => expect(chat('Wie geht es meiner Oma?', 'Boss')).toBeNull());
});

describe('about me', () => {
  it('remembers and answers', () => {
    expect(aboutMe('Wie heiße ich?')).toContain('noch nicht gesagt');
    aboutMe('Ich heiße Max');
    aboutMe('Ich heiße Leon');
    expect(aboutMe('Wie heiße ich?')).toBe('Du heißt Leon.');
    aboutMe('Ich wohne in Köln');
    expect(ownCity()).toBe('Köln');
    aboutMe('Mein Hund heißt Rocky');
    expect(aboutMe('Wie heißt mein Hund?')).toBe('Dein Hund heißt Rocky.');
    aboutMe('Mein Lieblingsessen ist Pizza');
    expect(aboutMe('Was ist mein Lieblingsessen?')).toBe('Pizza.');
    aboutMe('Ich habe am 3. Mai 2005 Geburtstag');
    expect(aboutMe('Wann habe ich Geburtstag?', NOW)).toBe('Am 3. Mai, noch 126 Tage.');
    expect(aboutMe('Wie alt bin ich?', NOW)).toBe('Du bist 21.');
    aboutMe('Ich bin am 4. Juni 2005 geboren');
    expect(aboutMe('Wann habe ich Geburtstag?', NOW)).toContain('4. Juni');
  });
  it.each(['Ich bin müde', 'Mein Passwort ist geheim', 'Ich bin nicht da', 'Mein Name ist nicht wichtig'])('leaves alone: %s', (said) => expect(aboutMe(said)).toBeNull());
});

describe('quiz and QR codes', () => {
  it('asks, counts and goes on', () => {
    const first = instant('Quiz', 'Boss')?.text ?? '';
    expect(first).toMatch(/\? A: .+\. B: .+\. C: .+\.$/);
    const { right } = JSON.parse(localStorage.getItem('reaper.quiz') ?? '{}') as { right: string };
    expect(instant(right, 'Boss')?.text).toBe('Richtig! 1 von 1. Noch eine?');
    expect(instant('Noch eine', 'Boss')?.text).toMatch(/A: /);
    expect(instant('Keine Ahnung', 'Boss')?.text).toMatch(/^Nein, es ist .+ 1 von 2/);
  });
  it('makes codes for pages and Wi-Fi', () => {
    expect(instant('Mach einen QR-Code mit www.google.de', 'Boss')?.windows?.[0].code).toBe('https://www.google.de');
    expect(instant('QR-Code für WLAN Fritz;Box mit Passwort Ab12', 'Boss')?.windows?.[0].code).toBe('WIFI:T:WPA;S:Fritz\\;Box;P:Ab12;;');
    expect(instant('Mach einen QR-Code für mein WLAN', 'Boss')?.windows).toBeUndefined();
    expect(instant('Scann den QR-Code', 'Boss')).toBeNull();
  });
  it('offers its games', () => expect(instant('Lass uns ein Spiel spielen', 'Boss')?.text).toMatch(/Quiz/));
  it('spells', () => expect(instant('Wie schreibt man Hase', 'Boss')?.text).toBe('H, A, S, E.'));
});
