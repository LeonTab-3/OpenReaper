/** The forecast from Open-Meteo: free, no key. It learns the town or a rounded place, nothing else. */
import { invoke } from '@tauri-apps/api/core';
import { onAndroid, onIos } from './platform';

export type Forecast = {
  name: string;
  region: string[];
  current: { temperature_2m: number; apparent_temperature: number; relative_humidity_2m: number; weather_code: number; wind_speed_10m: number };
  daily: { temperature_2m_max: number[]; temperature_2m_min: number[]; precipitation_probability_max: number[]; weather_code: number[]; sunrise?: string[]; sunset?: string[] };
  hourly?: { time: string[]; temperature_2m: number[]; precipitation_probability: number[]; weather_code: number[] };
};
export type Spot = { latitude: number; longitude: number; name: string; region: string[] };

const SKY: Record<number, string> = { 0: 'clear', 1: 'mainly clear', 2: 'partly cloudy', 3: 'overcast', 45: 'fog', 48: 'fog', 51: 'light drizzle', 53: 'drizzle', 55: 'heavy drizzle', 61: 'light rain', 63: 'rain', 65: 'heavy rain', 71: 'light snow', 73: 'snow', 75: 'heavy snow', 80: 'showers', 81: 'showers', 82: 'heavy showers', 95: 'thunderstorm', 96: 'thunderstorm with hail', 99: 'thunderstorm with hail' };
const CITY = 'ultron.phone.city';
const DAYS = 7;

export const lastCity = (): string => localStorage.getItem(CITY) || '';

export async function find(city: string, signal: AbortSignal): Promise<Spot | null> {
  const answer = await (await fetch(`https://geocoding-api.open-meteo.com/v1/search?count=1&language=${(onIos() || onAndroid()) ? 'de' : 'en'}&name=${encodeURIComponent(city)}`, { signal })).json();
  const at = answer.results?.[0];
  return at ? { latitude: at.latitude, longitude: at.longitude, name: at.name, region: [at.admin1, at.country].filter(Boolean) } : null;
}

/** Where the phone is, about a kilometre exact. Null when you don't allow it. */
export async function here(): Promise<Spot | null> {
  if (!onIos()) return null;
  const at = await invoke<{ latitude?: number; longitude?: number; city?: string } | null>('plugin:reapercommand|here').catch(() => null);
  return typeof at?.latitude === 'number' && typeof at.longitude === 'number' ? { latitude: at.latitude, longitude: at.longitude, name: at.city || 'deiner Nähe', region: [] } : null;
}

export async function forecastAt(spot: Spot, signal: AbortSignal): Promise<Forecast> {
  const w = await (await fetch(
    `https://api.open-meteo.com/v1/forecast?latitude=${spot.latitude}&longitude=${spot.longitude}&current=temperature_2m,apparent_temperature,relative_humidity_2m,weather_code,wind_speed_10m&daily=temperature_2m_max,temperature_2m_min,precipitation_probability_max,weather_code,sunrise,sunset&hourly=temperature_2m,precipitation_probability,weather_code&timezone=auto&forecast_days=${DAYS}`,
    { signal },
  )).json();
  return { ...w, name: spot.name, region: spot.region };
}

/** Null when there is no such town. */
export async function forecast(city: string, signal: AbortSignal): Promise<Forecast | null> {
  const spot = await find(city, signal);
  if (!spot) return null;
  const found = await forecastAt(spot, signal);
  localStorage.setItem(CITY, city);
  return found;
}

/** The same in English for the AI and for the windows (windows/fromNote.ts reads it). */
export function weatherNote(w: Forecast): string {
  const { current: c, daily: d } = w;
  const day = (i: number) => `${SKY[d.weather_code[i]] ?? 'mixed'}, ${d.temperature_2m_min[i]} to ${d.temperature_2m_max[i]} °C, ${d.precipitation_probability_max[i]}% chance of rain`;
  return `Weather in ${[w.name, ...w.region].join(', ')}. Now: ${SKY[c.weather_code] ?? 'mixed'}, ${c.temperature_2m} °C, feels like ${c.apparent_temperature}, humidity ${c.relative_humidity_2m}%, wind ${c.wind_speed_10m} km/h. Today: ${day(0)}. Tomorrow: ${day(1)}. The day after: ${day(2)}.`;
}
