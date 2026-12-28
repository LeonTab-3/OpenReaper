import { beforeEach, expect, it, vi } from 'vitest';
import { chain } from '../chain';
import { intent } from '../intent';
import { standard } from '../slang';
import { asksAi } from '../firstAi';
import { instant } from './index';
import { manner } from './manner';

beforeEach(() => {
  vi.stubGlobal('localStorage', { getItem: () => null, setItem: () => undefined });
  vi.stubGlobal('navigator', { userAgent: 'ReaperIOS/2.11.0', language: 'de-DE' });
});
it.each(['Ruf nicht an', 'Ruf Max nicht an', 'Reaper, ruf Mama bitte nicht an', 'Schreib ihm nicht', 'Schreib Max nicht', 'Sag Max nicht Bescheid', 'Erinner mich nicht daran', 'Erinner mich nicht an den Zahnarzt', 'Weck mich nicht', 'Weck mich morgen nicht',
  'Mach kein Licht an', 'Mach das Licht nicht an', 'Spiel keine Musik', 'Stell keinen Wecker', 'Stell keinen Timer', 'Öffne nicht WhatsApp', 'Öffne WhatsApp nicht'])('does nothing on "%s"', (raw) => {
  const said = standard(raw);
  expect(instant(said, 'Boss')?.text).toContain('mache ich nicht');
  expect(chain(said)).toBeNull();
  expect(intent(said)).toBeNull();
});
it.each([['Schreib Max ich komme nicht', 'message'], ['Schreib Max komm heute nicht', 'message'], ['Schreib Max er soll nicht kommen', 'message'], ['Sag Mama ich habe keine Zeit', 'message'], ['Ruf Max an', 'call']])('still does "%s"', (raw, action) => {
  const said = standard(raw);
  expect((chain(said) ?? [intent(said)])[0]?.action).toBe(action);
  expect(instant(said, 'Boss')?.text ?? '').not.toContain('mache ich nicht');
});
it('talk about himself', () => {
  expect(chain('Spiel dich nicht so auf')).toBeNull();
  expect(manner('Red weniger', 1)?.replyStyle).toBe('short');
  expect(manner('Hör wieder zu', 1)?.autoListen).toBe(true);
  expect(manner('Wach auf', 1)?.autoListen).toBe(true);
  expect(['Welche KI antwortet gerade', 'Welches Modell nutzt du', 'Welche KI bist du'].every(asksAi)).toBe(true);
  expect(chain(standard('Hast du den Wecker gestellt'))?.[0] ?? intent(standard('Hast du den Wecker gestellt'))).toMatchObject({ action: 'pending', kind: 'alarm' });
});
