/** "Mach einen QR-Code mit www.google.de": made on the phone, nothing is sent anywhere. */
import { QR_MAX } from '../qr';
import { asked, type Told } from './asked';

const MAKE = /^(?:(?:mach(?:e)?|erstell(?:e)?|zeig(?:e)?|gib|bau(?:e)?|generier(?:e)?)(?: mir)? )?(?:einen |nen )?qr[- ]?code (?:mit|für|von|zu|aus)(?: dem text| der seite| den text)?:? (.+)$/i;
const WIFI = /^(?:mein |das |unser )?(?:wlan|wifi|w-lan)(?: (.+?),? (?:mit dem |mit |und )?(?:passwort|kennwort)(?: ist)? (.+))?$/i;
const safe = (text: string): string => text.replace(/([\\;,:"])/g, '\\$1');

export function code(said: string): Told | null {
  const what = asked(said).match(MAKE)?.[1].trim();
  if (!what) return null;
  const wifi = what.match(WIFI);
  if (wifi && !wifi[1]) return { text: 'Sag mir Name und Passwort: „QR-Code für WLAN Fritzbox mit Passwort 1234“.' };
  const text = wifi ? `WIFI:T:WPA;S:${safe(wifi[1])};P:${safe(wifi[2])};;` : /^(?:[a-z0-9-]+\.)+[a-z]{2,}(?:\/\S*)?$/i.test(what) ? `https://${what}` : what;
  if (new TextEncoder().encode(text).length > QR_MAX) return { text: 'Das ist zu lang für meinen QR-Code. Höchstens etwa 100 Zeichen.' };
  return { text: wifi ? 'Hier. Wer ihn scannt, ist im WLAN.' : 'Hier ist dein QR-Code.', windows: [{ title: 'QR-Code', tag: wifi ? 'WLAN' : '', code: text }] };
}
