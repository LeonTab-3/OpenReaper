/** "Starte die Stoppuhr", "Zwischenzeit", "Stopp die Stoppuhr". It goes on when Reaper is closed: only the start is kept. */
import { asked } from './asked';

const KEY = 'reaper.stopwatch';
const WATCH = '(?:die |eine |meine )?(?:stoppuhr|zeit)';
const START = new RegExp(`^(?:(?:starte?|mach|stelle?) ${WATCH}(?: an)?|stoppuhr(?: an| starten| los)?|stopp? (?:meine |die )zeit|(?:stelle?|setze?|mach) ${WATCH} (?:auf null|zurück|neu)|(?:starte?|nochmal) ${WATCH} (?:neu|von vorne))$`, 'i');
const STOP = /^(?:(?:stopp?e?|beende|halt(?:e)?) (?:die |meine )?stoppuhr(?: an)?|stoppuhr (?:aus|stopp?|stoppen|anhalten|beenden)|zeit stopp?)$/i;
const SHOW = /^(?:zwischenzeit|wie ?viel zeit ist (?:um|vergangen)|wie lange läuft (?:die |meine )?(?:stoppuhr|zeit)(?: schon)?|(?:was sagt|zeig(?:e)?(?: mir)?) die stoppuhr|stoppuhr zeigen)$/i;

export function elapsed(ms: number): string {
  const s = Math.max(0, Math.round(ms / 1000));
  const parts: [number, string, string][] = [[Math.floor(s / 3600), 'Stunde', 'Stunden'], [Math.floor(s / 60) % 60, 'Minute', 'Minuten'], [s % 60, 'Sekunde', 'Sekunden']];
  return parts.filter(([n]) => n > 0).map(([n, one, many]) => `${n} ${n === 1 ? one : many}`).join(' ') || '0 Sekunden';
}

export function stopwatch(said: string, now = Date.now()): string | null {
  const text = asked(said);
  const since = Number(localStorage.getItem(KEY) ?? 0);
  if (START.test(text)) {
    localStorage.setItem(KEY, String(now));
    return since ? 'Stoppuhr neu gestartet.' : 'Läuft. Sag „Stopp die Stoppuhr“ oder „Zwischenzeit“.';
  }
  if (!STOP.test(text) && !SHOW.test(text)) return null;
  if (!since) return 'Es läuft keine Stoppuhr. Sag „Starte die Stoppuhr“.';
  if (SHOW.test(text)) return `${elapsed(now - since)}, läuft weiter.`;
  localStorage.setItem(KEY, '0');
  return `Gestoppt: ${elapsed(now - since)}.`;
}
