import { beforeEach, describe, expect, it, vi } from 'vitest';
import { chain } from './chain';
import { instant } from './instant';
import { intent } from './intent';
import { quick } from './quick';
import { wants } from './skills';
import { standard } from './slang';
import { findWhen, stamp } from './when';

const NOW = new Date(2026, 11, 28, 14, 0);
beforeEach(() => {
  const kept = new Map<string, string>();
  vi.stubGlobal('localStorage', { getItem: (k: string) => kept.get(k) ?? null, setItem: (k: string, v: string) => void kept.set(k, v) });
  vi.stubGlobal('navigator', { userAgent: 'ReaperIOS/2.10.0', language: 'de-DE' });
});
const first = (said: string) => { const text = standard(said); return (chain(text, NOW, false) ?? [intent(text, NOW)])[0]; };

describe('the way people talk', () => {
  it.each([
    ['mach mal nen timer auf 10 min', { action: 'timer', number: 600 }],
    ['timer 5', { action: 'timer', number: 300 }],
    ['timer 90 sek', { action: 'timer', number: 90 }],
    ['erinner mich in ner stunde dran dass ich die wäsche aufhängen muss', { action: 'remindin', text: 'die wäsche aufhängen' }],
    ['ruf mal kurz den max an', { action: 'call', who: 'max' }],
    ['ruf den max mal eben an', { action: 'call', who: 'max' }],
    ['mach ma licht an', { action: 'torch', number: 1 }],
    ['bisschen leiser', { action: 'quieter' }],
    ['mach auf 50 prozent', { action: 'volume', number: 50 }],
    ['nächster song', { action: 'next' }],
    ['skip', { action: 'next' }],
    ['spiel weiter', { action: 'play' }],
    ['spiel mir den song sonne von rammstein', { action: 'playthis', text: 'sonne von rammstein' }],
    ['schreib mal der mama dass ich später komm', { action: 'message', who: 'mama', text: 'Ich komme später' }],
    ['schreib max dass ich keinen bock hab', { action: 'message', who: 'max', text: 'Ich habe keinen bock' }],
    ['kannst du mich morgen um sechs uhr dreißig wecken', { action: 'alarm', hour: 6, minute: 30 }],
    ['weck mich um sieben uhr fünfzehn', { action: 'alarm', hour: 7, minute: 15 }],
    ['weck mich um 6 uhr fünfundvierzig', { action: 'alarm', hour: 6, minute: 45 }],
  ])('%s', (said, want) => expect(first(said)).toMatchObject(want));

  it('leaves the words of a message alone', () => {
    for (const said of ['Schreib Max hast du nen Moment', 'Sag Mama ich hab ne Idee, bruder']) expect(standard(said)).toBe(said);
  });
  it('asks again and turns up', () => {
    expect([standard('was?'), standard('Hä')]).toEqual(['wie bitte?', 'wie bitte']);
    expect(first('ich hör dich nicht')).toMatchObject({ action: 'louder' });
    expect([quick('genug', true), quick('das reicht', true)]).toEqual(['Okay.', 'Okay.']);
  });
  it('turns a side clause into the question', () => {
    expect(quick(standard('Sag mir wie spät es in Rom ist'), true)).toMatch(/^In Rom ist es/);
    expect(first('Sag mir Bescheid wenn es 8 ist')).toMatchObject({ action: 'remindat', hour: 8 });
    expect(first('Ich hab Bock auf Musik')).toMatchObject({ action: 'play' });
    expect(wants('Das Wetter nervt')).toBeNull();
  });
  it('keeps a no and ordinary words', () => {
    for (const said of ['Ne', 'ne danke', 'Wer ist der Mann', 'Wie geht es meinem Bruder', 'Wie hoch ist das Alter', 'Hallo Max', 'Wie schnell sind 100 km/h']) expect(standard(said)).toBe(said);
    expect(standard('Reaper, mach mal ne Pause, bruder')).toBe('Reaper, mach eine Pause');
  });
  it('reads hours in words up to 24', () => {
    expect(stamp(findWhen('morgen um zwanzig uhr kino', NOW)!.at)).toBe('2026-12-29T20:00');
    expect(stamp(findWhen('morgen um vierzehn uhr dreißig zahnarzt', NOW)!.at)).toBe('2026-12-29T14:30');
    expect(findWhen('morgen um 8 uhr zwei Tabletten nehmen', NOW)).toMatchObject({ rest: 'zwei Tabletten nehmen' });
  });
  it('small talk and short questions', () => {
    for (const said of ['danke digga', 'was geht bruder', 'schreib mir ein passwort', 'moin bro', 'na alter', 'mach ne notiz milch kaufen']) expect([said, !!instant(standard(said), 'Boss')]).toEqual([said, true]);
    expect(quick(standard('wie viel uhr'), true)).toMatch(/^Es ist/);
    expect(instant(standard('welche kalenderwoche'), 'Boss')?.text).toContain('53');
    expect(wants(standard('such mal nach nike schuhen'))).toEqual({ kind: 'web', query: 'nike schuhen' });
  });
});
