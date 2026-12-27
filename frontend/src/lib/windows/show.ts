import { t } from '../../i18n/translate';
import { complete } from '../complete';
import { MOST_WINDOWS, type Row, type Win } from './window';

export type Show = { say: string; windows: Win[] };

const WHO = '(?:(?:hey|ok|okay) )?(?:reaper|jarvis)\\W+';
const SHOW = new RegExp(`^\\W*(?:${WHO})?(?:bitte |please )?(?:zeige?|präsentiere?|show) (?:mir |uns |me )?(?:bitte |mal )*(.{3,200}?)[\\s.!?]*$`, 'i');
const COMPARE = new RegExp(`^\\W*(?:${WHO})?(?:bitte |please )?(?:vergleiche?|compare) (?:mir |mal |bitte )*(.{3,200}?)[\\s.!?]*$`, 'i');
const PLAN = new RegExp(`^\\W*(?:${WHO})?(?:bitte |please )?(?:mach|mache|erstell|erstelle|bau|baue|make|create) (?:mir |me )?(?:mal |bitte )*(?:eine?n? |nen |a |an )((?:[a-zäöüß-]*plan|übersicht|analyse|overview|analysis) .{3,200}?)[\\s.!?]*$`, 'i');
// Those have their own place on the phone, or need something Reaper can't draw.
const ELSEWHERE = /(?:^|\s)(?:dich|dein gesicht|kamera|camera|bild|bilder|foto|fotos|picture|pictures|photos?|videos?|karte|map|weg|route|chat|einstellungen|settings|totenkopf|skull|orb|humanoid)(?:$|\s)/i;
const CLOSE = new RegExp(`^\\W*(?:${WHO})?(?:bitte )?(?:(?:schließe?|close) (?:die |alle |the |all )?(?:fenster|windows)|(?:mach(?:e)? )?(?:die |alle )?fenster (?:zu|weg))\\W*$`, 'i');

// Your own things and the phone's: without looking, an AI could only make them up.
const YOURS = /^(?:alle )?(?:(?:meine?[nmrs]?|my) |(?:(?:die|den|das|der|the) )?(?:termine?|kalender|erinnerung(?:en)?|akku(?:stand)?|uhrzeit|uhr|zeit|datum|timer|wecker|lautstärke|kontakte|calendar|battery|time|date)(?:$|\s))/i;
const AGAIN = /^(?:(?:das|es|dies|ihn|sie|mir|mal|her|noch|nochmal|bitte|that|it|this|again)(?:$|\s+))+$/i;

export const closesWindows = (said: string): boolean => CLOSE.test(said);

/** "Zeig mir …", "Vergleiche …", "Mach mir einen Plan …": something an AI can lay out in windows. */
export function wantsShow(said: string): boolean {
  const topic = [SHOW, COMPARE, PLAN].map((order) => said.match(order)?.[1]).find(Boolean) ?? '';
  return !!topic && ![ELSEWHERE, YOURS, AGAIN].some((not) => not.test(topic));
}

const ORDER = `Du bist Reaper und zeigst etwas in Fenstern auf einem Handy. Antworte nur mit einem JSON-Objekt, ohne Erklärung:
{"say":"2 bis 3 kurze gesprochene Sätze mit dem Wichtigsten, frech und direkt","windows":[{"title":"1 bis 3 Wörter","rows":[{"name":"kurz","value":"kurz","bar":70}],"text":"höchstens 2 Sätze"}]}
4 bis 6 windows zur letzten Frage, jedes zeigt eine andere Seite des Themas. Ein Fenster hat rows (3 bis 5) oder text, nicht beides. "bar" ist eine Zahl von 0 bis 100 und nur da, wo ein Vergleich Sinn ergibt.
Nur Fakten, die du sicher weißt. Schätzungen heißen "ca.". Erfinde keine aktuellen Preise, Namen oder Quellen und nichts über den Nutzer.`;

const isRecord = (x: unknown): x is Record<string, unknown> => typeof x === 'object' && x !== null && !Array.isArray(x);
const words = (x: unknown, longest: number): string => (typeof x === 'string' || typeof x === 'number' ? String(x).replace(/\s+/g, ' ').trim().slice(0, longest) : '');
const list = (x: unknown): Record<string, unknown>[] => (Array.isArray(x) ? x.filter(isRecord) : []);

function readRow(x: Record<string, unknown>): Row[] {
  const name = words(x.name, 40);
  const value = words(x.value, 40);
  const bar = typeof x.bar === 'number' && Number.isFinite(x.bar) ? { bar: Math.min(100, Math.max(0, x.bar)) } : {};
  return name ? [{ name, ...(value ? { value } : {}), ...bar }] : [];
}

function readWindow(x: Record<string, unknown>): Win[] {
  const title = words(x.title, 40);
  const rows = list(x.rows).flatMap(readRow).slice(0, 6);
  const text = words(x.text, 320);
  return title && (rows.length || text) ? [{ title, tag: t('AI'), ...(rows.length ? { rows } : { text }) }] : [];
}

/** Every finished {…} of the list, also while the rest of the answer is still on its way. */
function finished(answer: string): Record<string, unknown>[] {
  const start = answer.match(/"windows"\s*:\s*\[/);
  if (!start) return [];
  const found: Record<string, unknown>[] = [];
  let [depth, from] = [0, 0];
  for (const m of answer.slice(start.index! + start[0].length).matchAll(/"(?:[^"\\]|\\.)*"|[{}\]]/g)) {
    if (m[0] === ']' && !depth) break;
    if (m[0] === '{' && !depth++) from = m.index;
    if (m[0] !== '}' || --depth) continue;
    const one = parsed(answer.slice(start.index! + start[0].length + from, start.index! + start[0].length + m.index + 1));
    if (isRecord(one)) found.push(one);
  }
  return found;
}

function parsed(json: string): unknown {
  try {
    return JSON.parse(json);
  } catch {
    return null; // an AI's slip: that window is left out
  }
}

/** An AI's answer, or the start of one, as windows. Null when there is nothing to show yet. */
export function readShow(answer: string): Show | null {
  const windows = finished(answer).flatMap(readWindow).slice(0, MOST_WINDOWS);
  const say = answer.match(/"say"\s*:\s*("(?:[^"\\]|\\.)*")/)?.[1];
  return windows.length ? { say: say ? words(parsed(say), 500) : '', windows } : null;
}

/** Has the AI answer the end of `chat` in windows, and hands over each as soon as it is written. Null when none can: then it answers in words as always. */
export const makeShow = (chat: { role: string; content: string }[], known: string, signal: AbortSignal, onPart: (show: Show) => void): Promise<Show | null> => {
  let count = 0;
  const watch = (soFar: string): void => {
    const show = soFar.endsWith('}') || soFar.includes('},') ? readShow(soFar) : null;
    if (show && show.windows.length !== count) onPart(show);
    count = show?.windows.length ?? 0;
  };
  return complete([{ role: 'system', content: `${ORDER}${known}` }, ...chat], signal, { temperature: 0.5, max_tokens: 1100 }, readShow, watch);
};
