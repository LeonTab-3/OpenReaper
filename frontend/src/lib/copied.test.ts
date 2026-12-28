import { beforeEach, expect, it, vi } from 'vitest';
import { copiedAloud, copiedNote, copiedOrder, wantsCopied } from './copied';
import { chain } from './chain';
import { wants } from './skills';

const paste = vi.hoisted(() => ({ text: '' }));
vi.mock('@tauri-apps/api/core', () => ({ invoke: async () => ({ text: paste.text }) }));
beforeEach(() => vi.stubGlobal('navigator', { userAgent: 'ReaperIOS/2.10.0', language: 'de-DE' }));

it.each(['Was habe ich kopiert?', 'Lies vor was ich kopiert habe', 'Lies den Text vor den ich kopiert habe', 'Lies die Zwischenablage vor'])('"%s" is read out', async (said) => {
  paste.text = 'Hallo Welt';
  expect(await copiedAloud(said)).toBe('Hallo Welt');
  expect(wantsCopied(said)).toBe(false);
});
it.each(['Fass zusammen was ich kopiert habe', 'Übersetze den kopierten Text auf Englisch', 'Erklär mir den Text den ich gerade kopiert habe', 'Korrigier den kopierten Text'])('"%s" is for the AI, with the text', async (said) => {
  paste.text = 'x'.repeat(9000);
  expect(await copiedAloud(said)).toBeNull();
  expect(chain(said)).toBeNull();
  expect(wants(said)?.kind).toBe('copied');
  expect((await copiedNote()).length).toBeLessThan(6300);
});
it('says when there is nothing', async () => {
  paste.text = '';
  expect(await copiedAloud('Was habe ich kopiert')).toContain('kein kopierter Text');
  expect(await copiedNote()).toContain('no text');
});
it.each(['Kopier das', 'Ich habe das Bild kopiert'])('leaves "%s"', (said) => expect(wantsCopied(said)).toBe(false));
it.each(['Schreib Max das was ich kopiert habe', 'Schick Max was ich gerade kopiert habe', 'Schick das was ich kopiert habe an Max', 'Schick Max den kopierten Text', 'Schreib Max die Zwischenablage'])('"%s" sends it', async (said) => {
  paste.text = 'Treffen um 5';
  expect(await copiedOrder(said)).toMatchObject({ action: 'message', who: 'Max', text: 'Treffen um 5' });
  paste.text = '';
  expect(await copiedOrder(said)).toMatchObject({ action: 'hint' });
});
it('reads nothing copied without being asked', async () => {
  for (const said of ['Schreib Max ich komme', 'Schreib Max ich habe das kopiert', 'Fass zusammen was ich kopiert habe']) expect(await copiedOrder(said), said).toBeNull();
});
it.each([['Lisa ist meine Schwester', 'Schwester', 'Lisa'], ['Merk dir Tom ist mein Bruder', 'Bruder', 'Tom'], ['Meine Schwester heißt Lisa', 'Schwester', 'Lisa'], ['Mein bester Freund ist Max', 'bester Freund', 'Max']])('"%s" is a nickname', (said, who, text) =>
  expect(chain(said)).toMatchObject([{ action: 'nickname', who, text }]));
it.each(['Pizza ist mein Lieblingsessen', 'Mein Bruder ist doof', 'Meine Schwester ist krank', 'Das ist meine Schwester'])('"%s" is none', (said) => expect(chain(said)?.[0]?.action).not.toBe('nickname'));
