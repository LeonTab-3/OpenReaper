/**
 * WiFi, Bluetooth and the like: Apple gives these to no app, but to your own shortcuts. You make one per switch,
 * named like the wish ("WLAN aus"), and Reaper starts it by its name (App/Shortcuts.swift).
 */
import type { Command } from './commands';

type Rule = [string, (m: RegExpMatchArray, now: Date) => Command | null];
const NAMES: [RegExp, string][] = [
  [/^(?:wlan|wi-?fi)$/i, 'WLAN'], [/^bluetooth$/i, 'Bluetooth'], [/^(?:flug(?:zeug)?modus|airplane mode)$/i, 'Flugmodus'],
  [/^(?:mobilen? daten|mobile data)$/i, 'Mobile Daten'], [/^(?:(?:persönlichen? )?hotspot)$/i, 'Hotspot'],
  [/^(?:ruhemodus|nicht[- ]stören(?:[- ]modus)?|do not disturb)$/i, 'Nicht stören'], [/^(?:(?:strom|energie)spar ?modus|low power mode)$/i, 'Stromsparmodus'],
  [/^(?:dunkel ?modus|dark ?mode)$/i, 'Dunkelmodus'], [/^(?:sprachsteuerung|voice control)$/i, 'Sprachsteuerung'],
  [/^(?:(?:dreh|ausrichtungs|rotations) ?sperre|rotation lock)$/i, 'Drehsperre'], [/^night ?shift$/i, 'Night Shift'], [/^true ?tone$/i, 'True Tone'],
];
export const SWITCH = '(?:persönlichen? )?(?:wlan|wi-?fi|bluetooth|flug(?:zeug)?modus|airplane mode|mobilen? daten|mobile data|hotspot|ruhemodus|nicht[- ]stören(?:[- ]modus)?|do not disturb|(?:strom|energie)spar ?modus|low power mode|dunkel ?modus|dark ?mode|sprachsteuerung|voice control|(?:dreh|ausrichtungs|rotations) ?sperre|rotation lock|night ?shift|true ?tone)';

function flip(name: string, how: string): Command | null {
  const known = NAMES.find(([shape]) => shape.test(name))?.[1];
  const on = !/^(?:aus|ab|off|deaktiviere|disable|beende)/i.test(how);
  return known ? { action: 'shortcut', kind: 'switch', text: `${known} ${on ? 'an' : 'aus'}` } : null;
}
const named = (name: string): Command => ({ action: 'shortcut', text: name.replace(/^["„“]|["“”]$/g, '').trim() });

export const SWITCHES_DE: Rule[] = [
  [`(?:(?:mache?|schalte?|stelle?|dreh) )?(?:das |den |die |mein(?:en|e)? )?(${SWITCH}) (an|aus|ein|ab)(?:schalten|machen|stellen)?`, (m) => flip(m[1], m[2])],
  [`(aktiviere|deaktiviere|beende|starte) (?:das |den |die |mein(?:en|e)? )?(${SWITCH})`, (m) => flip(m[2], m[1])],
  ['(?:sperre?|schließ) (?:das |mein )?(?:handy|iphone|ipad|telefon|gerät|bildschirm)(?: ab)?|(?:bildschirm|handy|iphone|ipad) sperren', () => ({ action: 'lock' })],
  ['übernimm (?:die steuerung|das steuer)', () => flip('sprachsteuerung', 'an')],
  ['(?:starte|start|führe?|nimm|öffne|mache?)?\\s*(?:den |meinen )?kurzbefehl (?!an$|aus$)(.{1,60}?)(?: aus| starten| ausführen)?', (m) => named(m[1])],
];
export const SWITCHES: Rule[] = [
  ['lock (?:the |my )?(?:phone|iphone|ipad|screen)', () => ({ action: 'lock' })],
  [`(?:turn|switch) (on|off) (?:the |my )?(${SWITCH})|(?:turn |switch )?(?:the |my )?(${SWITCH}) (on|off)`, (m) => flip(m[2] ?? m[3], m[1] ?? m[4])],
  ['(?:run|start) (?:the |my )?shortcut (.{1,60})|(?:run|start) (?:the |my )?(.{1,60}) shortcut', (m) => named(m[1] ?? m[2])],
];
