/** What Reaper looked up, said without an AI: when none answers, your calendar and the news are still worth hearing. */
type Words = { sorry: string; days: Record<string, string>; free: Record<string, string>; at: string; on: string; allDay: string; locked: string; news: string; found: string; weather: (city: string, now: number, low: number, high: number, rain: string) => string };

const GERMAN: Words = {
  sorry: 'Meine KI antwortet gerade nicht. Das habe ich gefunden.',
  days: { today: 'Heute', tomorrow: 'Morgen', week: 'Diese Woche' },
  free: { today: 'Heute steht nichts mehr an.', tomorrow: 'Morgen steht nichts an.', week: 'Diese Woche steht nichts an.' },
  at: 'um', on: 'am', allDay: 'ganztägig',
  locked: 'Deinen Kalender darf ich noch nicht lesen. Erlaube es in den Einstellungen unter Reaper.',
  news: 'Schlagzeilen:', found: 'Aus dem Netz:',
  weather: (city, now, low, high, rain) => `Wetter in ${city}: jetzt ${now} Grad, heute ${low} bis ${high} Grad, ${rain} Prozent Regenrisiko.`,
};
const ENGLISH: Words = {
  sorry: 'My AI isn’t answering right now. Here is what I found.',
  days: { today: 'Today', tomorrow: 'Tomorrow', week: 'This week' },
  free: { today: 'Nothing else is on today.', tomorrow: 'Nothing is on tomorrow.', week: 'Nothing is on this week.' },
  at: 'at', on: 'on', allDay: 'all day',
  locked: 'I may not read your calendar yet. Allow it in the Settings, under Reaper.',
  news: 'Headlines:', found: 'From the web:',
  weather: (city, now, low, high, rain) => `Weather in ${city}: ${now} degrees now, ${low} to ${high} today, ${rain} percent chance of rain.`,
};

const MOST_FINDS = 3;
const LONGEST_FIND = 150;
const WEATHER = /Weather in ([^,\n]+?)(?:,[^\n]*?)?\. Now: [^,]+, (-?[\d.]+) °C[\s\S]*?Today: [^,]+, (-?[\d.]+) to (-?[\d.]+) °C, (\d+)%/;
export const ENTRY = /^(?:\d{4}-(\d\d)-(\d\d) )?(all day|\d\d:\d\d): (.+)$/;

export const round = (n: string): number => Math.round(Number(n));
const short = (text: string): string => (text.length <= LONGEST_FIND ? text : `${text.slice(0, LONGEST_FIND).replace(/\s+\S*$/, '')} …`);
const sentence = (text: string): string => (/[.!?…]$/.test(text) ? text : `${text}.`);

/** The "- " lines right below the line that starts like `heading`. */
export function listBelow(note: string, heading: RegExp): string[] {
  const lines = note.split('\n');
  const at = lines.findIndex((l) => heading.test(l));
  if (at < 0) return [];
  const rest = lines.slice(at + 1);
  const end = rest.findIndex((l) => !l.startsWith('- '));
  return rest.slice(0, end < 0 ? undefined : end).map((l) => l.slice(2).trim());
}

function agenda(note: string, w: Words): string {
  if (/Calendar: not allowed/.test(note)) return w.locked;
  const day = note.match(/Calendar and reminders \((\w+)\)(: nothing)?/);
  if (!day) return '';
  if (day[2]) return w.free[day[1]] ?? '';
  const entries = listBelow(note, /Calendar and reminders/).flatMap((line) => {
    const m = line.match(ENTRY);
    if (!m) return [];
    const [, month, date, time, title] = m;
    return [`${date ? `${w.on} ${date}.${month}., ` : ''}${time === 'all day' ? w.allDay : `${w.at} ${time}`} ${title}`];
  });
  return entries.length ? `${w.days[day[1]] ?? ''}: ${entries.join(', ')}.` : '';
}

function weather(note: string, w: Words): string {
  const m = note.match(WEATHER);
  return m ? w.weather(m[1], round(m[2]), round(m[3]), round(m[4]), m[5]) : '';
}

function finds(note: string, heading: RegExp, title: string): string {
  const list = listBelow(note, heading).slice(0, MOST_FINDS).map((l) => sentence(short(l.replace(/ \(\d+ \w+ \d+\)$/, ''))));
  return list.length ? `${title} ${list.join(' ')}` : '';
}

/** What was looked up, in words. '' when there is nothing to tell. */
export function inWords(note: string, lang: string): string {
  const w = lang.startsWith('de') ? GERMAN : ENGLISH;
  return [agenda(note, w), weather(note, w), finds(note, /News \(/, w.news), finds(note, /Found on the web|You researched/, w.found)].filter(Boolean).join(' ');
}

/** `note` is what lib/skills.ts found. '' when there is nothing to tell. */
export function withoutAi(note: string, lang: string): string {
  const told = inWords(note, lang);
  return told ? `${(lang.startsWith('de') ? GERMAN : ENGLISH).sorry} ${told}` : '';
}
