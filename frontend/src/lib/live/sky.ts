/** The weather in German, for a day or an evening, with what to put on. */
import { findWhen } from '../when';
import { find, forecast, forecastAt, here, lastCity, type Forecast, type Spot } from '../weather';
import { ownCity } from '../instant/aboutMe';
import { daysBetween } from '../instant/dates';

const SKY: Record<number, string> = { 0: 'klar', 1: 'meist klar', 2: 'leicht bewölkt', 3: 'bedeckt', 45: 'neblig', 48: 'neblig', 51: 'leichter Niesel', 53: 'Nieselregen', 55: 'starker Niesel', 61: 'leichter Regen', 63: 'Regen', 65: 'starker Regen', 71: 'leichter Schneefall', 73: 'Schneefall', 75: 'starker Schneefall', 80: 'Schauer', 81: 'Schauer', 82: 'starke Schauer', 95: 'Gewitter', 96: 'Gewitter mit Hagel', 99: 'Gewitter mit Hagel' };
const LIKELY = 50; // percent
const POSSIBLE = 25;
const PARTS: [RegExp, number][] = [[/\b(?:früh|vormittag)\b/i, 9], [/\bmittag\b/i, 13], [/\bnachmittag\b/i, 16], [/\babend\b/i, 20], [/\bnacht\b/i, 23]];
const sky = (code: number): string => SKY[code] ?? 'gemischt';
const clock = (iso: string | undefined): string => iso?.match(/T0?(\d+:\d\d)/)?.[1] ?? '';
const degrees = (n: number): string => `${Math.round(n)} Grad`;

export type Asked = { place: string; day: Date; part: number | null; about: 'rain' | 'clothes' | 'sunrise' | 'sunset' | 'wind' | 'grill' | 'all' };

/** What of the weather a sentence asks for. */
const HOLIDAYS: [RegExp, string][] = [[/\ban silvester\b/i, 'am 31.12.'], [/\ban neujahr\b/i, 'am 1.1.'], [/\b(?:an|am) (?:heiligabend|weihnachten|heiligen abend)\b/i, 'am 24.12.']];
export function skyAsked(said: string, place: string, now: Date): Asked {
  const about = /sonnenaufgang|geht (?:heute |morgen )?die sonne auf/i.test(said) ? 'sunrise' : /sonnenuntergang|geht (?:heute |morgen )?die sonne unter|wird es .{0,12}dunkel/i.test(said) ? 'sunset' : /wind/i.test(said) ? 'wind' : /grillen/i.test(said) ? 'grill'
    : /schirm/i.test(said) || /regne(?:t|n)/i.test(said) ? 'rain' : /jacke|anziehen|mütze/i.test(said) ? 'clothes' : 'all';
  const part = PARTS.find(([shape]) => shape.test(said))?.[1] ?? null;
  const when = findWhen(`${HOLIDAYS.reduce((text, [shape, day]) => text.replace(shape, day), said).replace(/\bwochenende\b/i, 'Samstag')} um 23:59`, now)?.at ?? now;
  return { place, day: when, part, about };
}

function clothes(low: number, rain: number): string {
  const warm = low < 3 ? 'Dicke Jacke und Mütze.' : low < 12 ? 'Eine Jacke, ja.' : low < 18 ? 'Ein Pulli reicht.' : 'Keine Jacke nötig.';
  return `${warm} Kälter als ${degrees(low)} wird es nicht.${rain >= LIKELY ? ' Und nimm einen Schirm mit.' : ''}`;
}

const rainSaid = (risk: number, name: string): string => (risk >= LIKELY ? `Ja, nimm einen Schirm mit. ${name} ${risk} Prozent Regenrisiko.` : risk >= POSSIBLE ? `Vielleicht. ${name} ${risk} Prozent Regenrisiko.` : `Nein, sieht trocken aus. ${name} nur ${risk} Prozent Regenrisiko.`);

const COOL = 12;
const windy = (speed: number): string => (speed < 12 ? 'Kaum zu spüren.' : speed < 30 ? 'Ein normales Lüftchen.' : speed < 50 ? 'Ganz schön frisch.' : 'Das ist stürmisch, pass auf dich auf.');

/** One part of the day, from the hours. */
function atHour(w: Forecast, i: number, hour: number, name: string): string | null {
  const at = i * 24 + hour;
  const h = w.hourly;
  return h && h.temperature_2m[at] !== undefined ? `In ${w.name} ${name} um ${hour} Uhr: ${sky(h.weather_code[at])}, ${degrees(h.temperature_2m[at])}, ${h.precipitation_probability[at]} Prozent Regenrisiko.` : null;
}

export function skySaid(w: Forecast, a: Asked, now: Date): string | null {
  const i = daysBetween(now, a.day);
  const d = w.daily;
  if (i < 0 || d.temperature_2m_max[i] === undefined) return 'So weit im Voraus kenne ich das Wetter nicht. Sieben Tage schaffe ich.';
  const name = i === 0 ? 'heute' : i === 1 ? 'morgen' : `am ${a.day.toLocaleDateString('de-DE', { weekday: 'long' })}`;
  const risk = d.precipitation_probability_max[i];
  if (a.about === 'sunrise' || a.about === 'sunset') {
    const time = clock((a.about === 'sunrise' ? d.sunrise : d.sunset)?.[i]);
    return time ? `Die Sonne geht ${name} in ${w.name} um ${time} Uhr ${a.about === 'sunrise' ? 'auf' : 'unter'}.` : null;
  }
  if (a.about === 'wind') return `In ${w.name} weht der Wind gerade mit ${Math.round(w.current.wind_speed_10m)} Kilometern pro Stunde. ${windy(w.current.wind_speed_10m)}`;
  if (a.about === 'grill') return `${risk >= LIKELY ? 'Lieber nicht, es wird wohl nass.' : 'Trocken bleibt es wohl.'} ${name.charAt(0).toUpperCase()}${name.slice(1)} bis ${degrees(d.temperature_2m_max[i])}, ${risk} Prozent Regenrisiko.${d.temperature_2m_max[i] < COOL ? ' Aber zieh dich warm an.' : ''}`;
  if (a.about === 'rain') return rainSaid(risk, `In ${w.name} ${name}`);
  if (a.about === 'clothes') return clothes(d.temperature_2m_min[i], risk);
  const hour = a.part === null ? null : atHour(w, i, a.part, name);
  if (hour) return hour;
  const range = `${Math.round(d.temperature_2m_min[i])} bis ${degrees(d.temperature_2m_max[i])}, ${sky(d.weather_code[i])}, ${risk} Prozent Regenrisiko.`;
  return i === 0 ? `In ${w.name} sind es gerade ${degrees(w.current.temperature_2m)}, ${sky(w.current.weather_code)}. Heute ${range}` : `In ${w.name} ${name}: ${range}`;
}

/** The same place as for the weather, without the weather. */
export async function spotFor(place: string, signal: AbortSignal): Promise<Spot | null> {
  const named = place || ownCity();
  const spot = named ? await find(named, signal) : await here();
  return spot ?? (!named && lastCity() ? find(lastCity(), signal) : null);
}

/** The place you said, where you live, where you are, or the last one. Null: ask. */
export async function skyFor(place: string, signal: AbortSignal): Promise<Forecast | null> {
  const named = place || ownCity();
  if (named) return forecast(named, signal);
  const spot = await here();
  if (spot) return forecastAt(spot, signal);
  const last = lastCity();
  return last ? forecast(last, signal) : null;
}
