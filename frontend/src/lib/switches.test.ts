import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { chain, runAll } from './chain';
import { parseCommand, runCommand } from './commands';
import { answered, setSendsNow } from './confirm';
import { aiCommand } from './ownAi';

const NOW = new Date(2026, 11, 27, 12, 0);
const run = vi.hoisted(() => vi.fn());
vi.mock('@tauri-apps/api/core', () => ({ invoke: run }));
const got = (said: string) => {
  const c = parseCommand(said, false, NOW);
  return c && `${c.action} ${c.kind ?? ''} ${c.text ?? ''}`;
};
const steps = (said: string) => chain(said, NOW)?.map((c) => `${c.action}${c.text ? ` ${c.text}` : ''}`) ?? null;

beforeEach(() => vi.stubGlobal('navigator', { ...navigator, userAgent: 'ReaperIOS/1.4.0', language: 'de-DE' }));
afterEach(() => {
  vi.unstubAllGlobals();
  run.mockReset();
});

describe('switches, by a shortcut you made', () => {
  it.each([
    ['Mach WLAN aus', 'shortcut switch WLAN aus'],
    ['Reaper, schalte das Bluetooth ein', 'shortcut switch Bluetooth an'],
    ['Flugmodus an', 'shortcut switch Flugmodus an'],
    ['Aktiviere den Stromsparmodus', 'shortcut switch Stromsparmodus an'],
    ['Deaktiviere bitte mobile Daten', 'shortcut switch Mobile Daten aus'],
    ['Stell nicht stören an', 'shortcut switch Nicht stören an'],
    ['Turn off wifi', 'shortcut switch WLAN aus'],
    ['Übernimm die Steuerung', 'shortcut switch Sprachsteuerung an'],
    ['Drehsperre an', 'shortcut switch Drehsperre an'],
    ['Sperr das Handy', 'lock  '],
    ['Starte den Kurzbefehl Filmabend', 'shortcut  Filmabend'],
    ['Run the shortcut Good Night', 'shortcut  Good Night'],
  ])('%s', (said, want) => expect(got(said)).toBe(want));

  it('leaves questions to the AI', () => {
    for (const said of ['Was ist WLAN?', 'Warum ist mein Bluetooth aus?', 'Wie mache ich einen Kurzbefehl?']) expect(got(said)).toBeNull();
  });
  it('never lets the AI start one on its own', () => expect(aiCommand('flugmodus an', 'Mir ist langweilig', NOW)).toBeNull());
});

describe('several wishes in one sentence', () => {
  it('does one after the other', () => {
    expect(steps('Mach die Taschenlampe an und stell einen Timer auf 5 Minuten')).toEqual(['torch', 'timer']);
    expect(steps('Lauter und dann Taschenlampe aus, danach Timer 3 Minuten')).toEqual(['louder', 'torch', 'timer']);
  });
  it('shares the end between switches', () => {
    expect(steps('Mach WLAN und Bluetooth aus')).toEqual(['shortcut WLAN aus, Bluetooth aus']);
    expect(steps('WLAN, Bluetooth und mobile Daten an')).toEqual(['shortcut WLAN an, Bluetooth an, Mobile Daten an']);
  });
  it('leaves Reaper last', () => expect(steps('Öffne WhatsApp und mach die Taschenlampe an')).toEqual(['torch', 'open WhatsApp']));
  it('keeps your own words whole', () => {
    expect(steps('Schreib eine WhatsApp: ich komme später und mach lauter')).toEqual(['message ich komme später und mach lauter']);
    expect(steps('Spiele Rock und Pop')).toEqual(['playthis Rock und Pop']);
    expect(steps('Erzähl mir was und mach lauter')).toBeNull();
    expect(steps('Öffne WhatsApp und spiele Rammstein')).not.toHaveLength(2); // both leave Reaper
  });
  it('says all of it, and what failed', async () => {
    run.mockResolvedValueOnce({ said: 'Lauter.' }).mockResolvedValueOnce({});
    expect(await runAll([{ action: 'louder', lang: 'de' }, { action: 'torch', number: 1, lang: 'de' }])).toBe('Lauter. Der Rest ging nicht.');
    run.mockResolvedValue({});
    expect(await runAll([{ action: 'open', text: 'door' }])).toBeNull();
  });
});

describe('your yes before a message leaves', () => {
  const ask = async () => {
    run.mockResolvedValueOnce({ said: 'An Mama: Bin da. Abschicken?', asks: true });
    await runCommand({ action: 'message', kind: 'sms', who: 'Mama', text: 'Bin da' });
  };
  it.each([['Ja', 1], ['Ja, schick ab', 1], ['Reaper, abschicken bitte', 1], ['Mach', 1], ['Nein', 0], ['Stopp', 0], ['Nee, lass es', 0]])('%s', async (said, number) => {
    await ask();
    expect(answered(said, true)).toEqual({ action: 'confirm', number, lang: 'de' });
    expect(answered('Ja', true)).toBeNull(); // only once
  });
  it('forgets it when you talk about something else', async () => {
    await ask();
    expect(answered('Ja, aber wie wird das Wetter?', true)).toBeNull();
    expect(answered('Ja', true)).toBeNull();
  });
  it('means nothing without a question', () => expect(answered('Ja', true)).toBeNull());

  const call = { action: 'call', who: 'Max', text: 'Max', lang: 'de' as const };
  it.each([['Müller', 'Max Müller'], ['den Schmidt', 'Max Schmidt'], ['Max Müller', 'Max Müller'], ['der zweite', 'Max Schmidt']])('asks which one: %s', async (said, who) => {
    run.mockResolvedValueOnce({ said: 'Wen meinst du?', choices: ['Max Müller', 'Max Schmidt'] });
    await runCommand(call, true);
    expect(answered(said, true)).toEqual({ ...call, who, text: who });
  });
  it.each(['Max', 'Lisa', 'Nein', 'Wie wird das Wetter?'])('does not guess from "%s"', async (said) => {
    run.mockResolvedValueOnce({ said: 'Wen meinst du?', choices: ['Max Müller', 'Max Schmidt'] });
    await runCommand(call);
    expect(answered(said, true)).toBeNull();
  });

  describe('with "send without asking"', () => {
    const letter = { action: 'message', kind: 'whatsapp', who: 'Mama', text: 'Bin da', lang: 'de' as const };
    const send = async (yours: boolean, sure: boolean) => {
      vi.stubGlobal('localStorage', { getItem: () => '1', setItem: () => undefined });
      setSendsNow(true);
      run.mockClear();
      run.mockResolvedValueOnce({ said: 'Abschicken?', asks: true, sure }).mockResolvedValueOnce({ said: 'Ist raus' });
      const said = await runCommand(letter, yours);
      const calls = run.mock.calls.length;
      run.mockReset();
      answered('', true);
      return [said, calls];
    };
    it('sends what you dictated', async () => expect(await send(true, true)).toEqual(['Ist raus', 2]));
    it('still asks when an AI wrote it', async () => expect(await send(false, true)).toEqual(['Abschicken?', 1]));
    it('still asks when the name only sounded like it', async () => expect(await send(true, false)).toEqual(['Abschicken?', 1]));
  });
});
