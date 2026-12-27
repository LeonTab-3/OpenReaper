import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { aiCommand } from './ownAi';
import { parseCommand } from './commands';
import { intent } from './intent';

beforeEach(() => vi.stubGlobal('navigator', { ...navigator, userAgent: 'ReaperIOS/2.2.0', language: 'de-DE' }));
afterEach(() => vi.unstubAllGlobals());
const said = (text: string) => parseCommand(text) ?? intent(text);

it.each([
  ['Schreib Max, Lisa und Papa ich komme später', { action: 'message', kind: 'whatsapp', who: 'Max, Lisa und Papa', text: 'Ich komme später' }],
  ['Schreib Max und Lisa, dass ich später komme', { who: 'Max und Lisa', text: 'Ich komme später' }],
  ['Schreib meiner Mama und Papa per SMS: Bin da', { kind: 'sms', who: 'Mama und Papa', text: 'Bin da' }],
  ['Ruf Mama und Papa an', { action: 'call', who: 'Mama und Papa', text: 'Mama und Papa' }],
  ['Schreib Mama ich komme und bringe Brot mit', { who: 'Mama', text: 'Ich komme und bringe Brot mit' }],
  ['Schreib Max auf Telegram bin da', { kind: 'telegram', who: 'Max', text: 'Bin da' }], ['Schreib Max auf Instagram hallo', { kind: 'instagram', who: 'Max', text: 'Hallo' }],
  ['Schreib Lisa über Signal: Bis gleich', { kind: 'signal', who: 'Lisa' }], ['Schreib Lisa auf Snap hi', { kind: 'snapchat', who: 'Lisa' }],
  ['Schick Max meinen Standort', { action: 'sendplace', who: 'Max', kind: 'whatsapp' }], ['Schreib Mama, wo ich bin', { action: 'sendplace', who: 'Mama' }],
  ['Schick Max und Lisa meinen Standort', { action: 'sendplace', who: 'Max und Lisa' }], ['Wo bin ich?', { action: 'whereami' }],
  ['Merk dir, wo ich parke', { action: 'park' }], ['Wo steht mein Auto?', { action: 'findcar' }],
])('%s', (text, order) => expect(said(text)).toMatchObject(order));

it('an AI never sends or learns where you are', () => {
  for (const order of ['Schick Max meinen Standort', 'Wo bin ich']) expect(aiCommand(order, 'Hallo')).toBeNull();
});
