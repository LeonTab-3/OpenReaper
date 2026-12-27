import { t } from '../../i18n/translate';
import { ENTRY, listBelow, round } from '../plain';
import { MOST_WINDOWS, type Win } from './window';

const MOST_HEADLINES = 4;
const NOW = /Weather in ([^,\n]+?)(?:,[^\n]*?)?\. Now: ([^,]+), (-?[\d.]+) °C, feels like (-?[\d.]+), humidity (\d+)%, wind ([\d.]+) km\/h/;
const DAY = /(Today|Tomorrow|The day after): [^,]+, (-?[\d.]+) to (-?[\d.]+) °C, (\d+)% chance/g;
const HEADLINE = /^(.+) - (.+?) \(\d+ \w+ \d+\)$/;
const FIND = /^(.*?) \(([\w.-]+\.\w{2,})\): (.+)$/;
const DAYS: Record<string, string> = { today: 'Today', tomorrow: 'Tomorrow', week: 'This week' };

function weather(note: string): Win[] {
  const m = note.match(NOW);
  if (!m) return [];
  const [, city, sky, now, feels, wet, wind] = m;
  const days = [...note.matchAll(DAY)].map(([, day, low, high, rain]) => ({ name: t(day), value: t('{} to {}° · {}% rain', round(low), round(high), rain), bar: Number(rain) }));
  return [
    {
      title: city, tag: t('Weather'), big: `${round(now)}°`, text: t(sky),
      rows: [{ name: t('Feels like'), value: `${round(feels)}°` }, { name: t('Humidity'), value: t('{}%', wet), bar: Number(wet) }, { name: t('Wind'), value: `${round(wind)} km/h` }],
    },
    ...(days.length ? [{ title: t('Next days'), rows: days }] : []),
  ];
}

function agenda(note: string): Win[] {
  const day = note.match(/Calendar and reminders \((\w+)\)(: nothing)?/);
  if (!day) return [];
  const base = { title: t(DAYS[day[1]] ?? 'Calendar'), tag: t('Calendar') };
  if (day[2]) return [{ ...base, text: t('Nothing is on.') }];
  const rows = listBelow(note, /Calendar and reminders/).flatMap((line) => {
    const [, month, date, time, name] = line.match(ENTRY) ?? [];
    return name ? [{ name, value: `${date ? `${date}.${month}. ` : ''}${time === 'all day' ? t('all day') : time}` }] : [];
  });
  return rows.length ? [{ ...base, rows }] : [];
}

const headlines = (lines: string[]): Win[] =>
  lines.flatMap((line) => {
    const m = line.match(HEADLINE);
    return m ? [{ title: m[2], text: m[1] }] : [];
  }).slice(0, MOST_HEADLINES);

const finds = (lines: string[]): Win[] =>
  lines.flatMap((line) => {
    const m = line.match(FIND);
    return m ? [{ title: m[2], tag: t('Source'), heading: m[1], text: m[3] }] : [];
  });

/** What lib/skills.ts looked up, as windows. The note itself stays for the AI. */
export function windowsFrom(note: string): Win[] {
  const web = listBelow(note, /Found on the web|You researched/);
  return [...agenda(note), ...weather(note), ...headlines([...listBelow(note, /News \(/), ...web]), ...finds(web)].slice(0, MOST_WINDOWS);
}
