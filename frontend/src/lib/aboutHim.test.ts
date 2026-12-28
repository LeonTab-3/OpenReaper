import { expect, it } from 'vitest';
import { again } from './again';
import { aiNow, asksAi, wantsOwn } from './firstAi';
import { manner } from './instant/manner';
import { wantsLook } from './look';
import type { PhoneLink } from './phone';
import { standard } from './slang';

const link = (over: Partial<PhoneLink>): PhoneLink => ({ off: [], paid: '', gemmaFirst: false, ownOff: false, first: '', groq: '', nvidia: '', openrouter: '', google: '', ...over }) as unknown as PhoneLink;
const none = {} as Parameters<typeof aiNow>[1];
it.each(['Welche KI benutzt du gerade', 'Mit welcher KI antwortest du?', 'Bist du gerade offline', 'Welche KI läuft gerade'])('"%s" asks for his AI', (said) => expect(asksAi(said)).toBe(true));
it.each(['Welche KI ist die beste der Welt', 'Bist du online einkaufen gewesen', 'Wer antwortet auf Briefe'])('"%s" does not', (said) => expect(asksAi(said)).toBe(false));
it('says which AI answers', () => {
  expect(aiNow(link({ groq: 'k' }), none, false, true)).toContain('Groq');
  expect(aiNow(link({ groq: 'k', gemmaFirst: true }), none, true, true)).toContain('Meine eigene KI');
  expect(aiNow(link({}), none, false, true)).toContain('gar keine');
});
it('switches his own AI on again', () => expect([wantsOwn('Schalte deine eigene KI wieder an'), wantsOwn('Mach deine eigene KI wieder aus')]).toEqual([true, false]));
it('forgets your name', () => expect(manner('Vergiss meinen Namen', 1)?.callMe).toBe('Boss'));
it('turns into the orb', () => expect([wantsLook('Zeig dich als Kugel'), wantsLook('Werde wieder zur Kugel'), wantsLook('Kugel Eis')]).toEqual(['orb', 'orb', null]));
it('knows what you asked', () => {
  const log = [{ role: 'user', text: 'Wie spät ist es' }, { role: 'ultron', text: '12 Uhr' }, { role: 'user', text: 'Was hab ich dich gerade gefragt?' }];
  expect(again('Reaper, was habe ich dich gerade gefragt?', log)).toBe('Du hast gesagt: Wie spät ist es');
});
it('brauch ich', () => expect(standard('Brauch ich eine Jacke')).toBe('Brauche ich eine Jacke'));
