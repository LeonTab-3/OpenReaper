/** Live questions answered at once, without any AI. Null: the AI gets the question. Never throws. */
import { asked } from '../instant/asked';
import { isBriefing } from '../briefing';
import { inWords } from '../plain';
import { facts, lookup, wants } from '../skills';
import { weatherNote } from '../weather';
import { airAsked, airAt, airSaid } from './air';
import { dayAsked, daySaid } from './days';
import { followed, talkedAbout, weatherTopic } from './follow';
import { moneyAsked, moneySaid } from './money';
import { skyAsked, skyFor, skySaid, spotFor } from './sky';
import { matchSaid, sportAsked, tableSaid } from './sport';
import { wiki, wikiAsked } from './wiki';

/** `note`: what the windows show. */
export type Live = { say: string; note?: string };
const PATIENCE_MS = 9_000;

async function weather(said: string, place: string, now: Date, signal: AbortSignal): Promise<Live> {
  const found = await skyFor(place, signal);
  if (!found) return { say: place ? `${place} finde ich nicht. Welche Stadt meinst du?` : 'Für welche Stadt? Sag zum Beispiel: Ich wohne in Köln. Dann weiß ich es immer.' };
  const say = skySaid(found, skyAsked(said, place, now), now);
  return { say: say ?? 'Das weiß ich gerade nicht.', note: weatherNote(found) };
}

/** A price, a score or the weather is never guessed. */
const UNREACHED = 'Das kann ich gerade nicht nachschauen. Prüf dein Internet, oder frag gleich nochmal.';
const looked = async (find: () => Promise<Live | null>): Promise<Live | null> => find().catch(() => ({ say: UNREACHED }));
const line = (say: string | null): Live | null => (say ? { say } : null);

async function answer(said: string, now: Date, signal: AbortSignal): Promise<Live | null> {
  const short = said.trim().replace(/^(?:(?:hey|hi|ok|okay)[\s,]+)?(?:reaper|jarvis)[\s,.!]+/i, '').replace(/[\s.!?]+$/, ''); // `asked` would drop the "und"
  const whole = followed(short, now);
  const text = asked(whole);
  const question = whole === short ? said : whole;
  const day = dayAsked(text, now);
  if (day) return { say: await daySaid(day) };
  const money = moneyAsked(text);
  if (money?.kind === 'coin') talkedAbout({ kind: 'coin' }, now);
  if (money) return looked(async () => line(moneySaid(await lookup(money.kind, money.query), money) ?? UNREACHED));
  const sport = sportAsked(text, now);
  if (sport && 'team' in sport) talkedAbout({ kind: sport.kind }, now);
  if (sport) return looked(async () => line('team' in sport ? matchSaid(await lookup('matches', sport.team), sport.kind, now) : (tableSaid(await lookup('table', sport.query), sport.kind) ?? UNREACHED)));
  const air = airAsked(text);
  if (air) return looked(async () => {
    const spot = await spotFor(air.place, signal);
    if (!spot) return { say: air.place ? `${air.place} finde ich nicht. Welche Stadt meinst du?` : 'Für welche Stadt? Sag zum Beispiel: Ich wohne in Köln. Dann weiß ich es immer.' };
    return { say: airSaid(air.about, spot.name, await airAt(spot, signal)) ?? `Für ${spot.name} habe ich dazu keine Werte.` };
  });
  const want = wants(question);
  if (want?.kind === 'weather') {
    talkedAbout(weatherTopic(text, want.query), now);
    return looked(() => weather(text, want.query, now, signal));
  }
  if (want?.kind === 'agenda') talkedAbout({ kind: 'agenda' }, now);
  if (want?.kind === 'agenda' || want?.kind === 'news' || want?.kind === 'briefing') {
    const note = await facts(question, signal);
    const told = inWords(note, 'de');
    return told ? { say: isBriefing(question) ? `${now.getHours() < 11 ? 'Guten Morgen' : 'Hier ist dein Überblick'}. ${told}` : told, note } : null;
  }
  if (want) return null;
  const topic = wikiAsked(text);
  return topic ? line(await wiki(topic, signal)) : null;
}

export async function live(said: string, signal: AbortSignal, now = new Date()): Promise<Live | null> {
  try {
    return await answer(said, now, AbortSignal.any([signal, AbortSignal.timeout(PATIENCE_MS)]));
  } catch {
    return null; // no internet, or the service changed: the AI and the web search are still there
  }
}
