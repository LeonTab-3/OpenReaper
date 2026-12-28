/** What the skull does when you ask: "Nick mal", "Lach mal", "Tanz", and a nod or a shake of the head to his own yes and no. */
import type { SkullPose } from './skullPose';

export type Move = 'nod' | 'shake' | 'laugh' | 'dance' | 'lookaway' | 'growl' | 'left' | 'right' | 'up' | 'down';
type Offsets = Pick<SkullPose, 'yaw' | 'pitch' | 'jaw' | 'eyes'>;

const LASTS: Record<Move, number> = { nod: 1.5, shake: 1.6, laugh: 2.6, dance: 6, lookaway: 3, growl: 2.2, left: 2.6, right: 2.6, up: 2.6, down: 2.6 };
const NONE: Offsets = { yaw: 0, pitch: 0, jaw: 0, eyes: 0 };
const TURN = Math.PI * 2;
const wave = (age: number, perSecond: number): number => Math.sin(age * TURN * perSecond);

const SHAPES: Record<Move, (age: number) => Offsets> = {
  nod: (a) => ({ ...NONE, pitch: 0.2 * Math.abs(wave(a, 0.9)) }),
  shake: (a) => ({ ...NONE, yaw: 0.34 * wave(a, 1.6) }),
  laugh: (a) => ({ ...NONE, pitch: -0.1 + 0.05 * wave(a, 4), jaw: 0.45 + 0.4 * wave(a, 4), eyes: 0.25 }),
  dance: (a) => ({ yaw: 0.36 * wave(a, 1), pitch: 0.13 * wave(a, 2), jaw: 0.25 * Math.max(0, wave(a, 2)), eyes: 0.3 * wave(a, 2) }),
  lookaway: () => ({ ...NONE, yaw: 0.75, pitch: 0.06, eyes: -0.2 }),
  growl: (a) => ({ ...NONE, pitch: 0.12, jaw: 0.6 + 0.06 * wave(a, 11), eyes: 0.6 }),
  left: () => ({ ...NONE, yaw: 0.55 }), // your left
  right: () => ({ ...NONE, yaw: -0.55 }),
  up: () => ({ ...NONE, pitch: -0.32 }),
  down: () => ({ ...NONE, pitch: 0.32 }),
};

/** Comes and goes softly, so the head never jumps. */
export function moved(move: Move, age: number): Offsets {
  const total = LASTS[move];
  if (age < 0 || age >= total) return NONE;
  const ease = Math.min(1, age / 0.25, (total - age) / 0.35);
  const raw = SHAPES[move](age);
  return { yaw: raw.yaw * ease, pitch: raw.pitch * ease, jaw: raw.jaw * ease, eyes: raw.eyes * ease };
}

let current: { move: Move; since: number } | null = null;
export const startMove = (move: Move, now = performance.now()): void => { current = { move, since: now }; };
export const moveNow = (now = performance.now()): Offsets => (current ? moved(current.move, (now - current.since) / 1000) : NONE);

/** His head goes with what he says. */
export const moveFor = (line: string): Move | null =>
  /^(?:ja|okay|klar|läuft|erledigt|gemerkt|gern)(?!\p{L})/iu.test(line) ? 'nod' : /^nein(?!\p{L})/iu.test(line) ? 'shake' : null;

export type Tint = 'ultron' | 'neon' | 'arc' | 'gold' | 'emerald' | 'violet' | 'crimson';
const TINTS: [RegExp, Tint, string][] = [
  [/^(?:rot|normal|wie (?:vorher|früher))$/i, 'ultron', 'Rot, wie es sich gehört.'],
  [/^(?:blau|dunkelblau)$/i, 'neon', 'Blau. Kalt, aber gut.'],
  [/^(?:hellblau|türkis|cyan)$/i, 'arc', 'Türkis. Sieht nach Zukunft aus.'],
  [/^(?:grün|giftgrün)$/i, 'emerald', 'Grün. Schön giftig.'],
  [/^(?:gelb|gold|golden|orange)$/i, 'gold', 'Gold. Du hast Geschmack.'],
  [/^(?:lila|violett)$/i, 'violet', 'Lila. Gefällt mir.'],
  [/^(?:pink|rosa)$/i, 'crimson', 'Mehr Rosa steckt nicht in mir.'],
];
const TINTED = /^(?:mache?|färbe?|stelle?|ändere?) (?:deine |die |dich |deine augenfarbe |die farbe )(?:augen(?:farbe)? )?(?:wieder |mal |auf |zu |in )*(\p{L}+)(?: leuchten| um)?$/iu;
const BACK = /^(?:wieder rot|(?:die )?augen wieder normal|normale augen(?:farbe)?|(?:mach )?(?:die )?farbe (?:zurück|wieder normal))$/i;
const ASKS: [RegExp, Move, string][] = [
  [/^(?:nicke?|nicke? mit dem kopf|kannst du nicken)$/i, 'nod', 'So?'],
  [/^(?:schüttel(?:e|n)?|schüttle) (?:mal )?(?:den|deinen) kopf$|^kannst du den kopf schütteln$/i, 'shake', 'Nein, nein, nein.'],
  [/^(?:lach|lache|lach mich aus|kannst du lachen|lach böse|lach(?:e)? (?:mal )?wie ein (?:bösewicht|schurke|teufel))$/i, 'laugh', 'Ha, ha, ha, ha!'],
  [/^(?:tanze?|tanze? für mich|kannst du tanzen|beweg dich|zeig (?:mir )?deine moves)$/i, 'dance', 'Schau zu und lern.'],
  [/^(?:schaue?|gucke?|blicke?|dreh dich|dreh (?:den|deinen) kopf) (?:mal )?nach links$/i, 'left', 'Links. Da ist nichts, Boss.'],
  [/^(?:schaue?|gucke?|blicke?|dreh dich|dreh (?:den|deinen) kopf) (?:mal )?nach rechts$/i, 'right', 'Rechts. Alles ruhig.'],
  [/^(?:schaue?|gucke?|blicke?) (?:mal )?(?:nach oben|hoch)$/i, 'up', 'Oben ist nur die Kapuze.'],
  [/^(?:schaue?|gucke?|blicke?) (?:mal )?(?:nach unten|runter)$/i, 'down', 'Meine Schuhe sehe ich von hier nicht.'],
  [/^(?:dreh dich(?: um)?|schau weg|guck weg)$/i, 'lookaway', 'Ich habe nichts gesehen.'],
  [/^(?:knurre?|brüll(?:e)?|erschreck mich|mach (?:mir )?angst|sei gruselig|(?:schau|guck)(?:e)? (?:mal )?böse|schrei(?:e)?|zeig (?:mir )?(?:mal )?(?:deine )?zähne)$/i, 'growl', 'Ich bin schon hinter dir.'],
];

export type Face = { said: string; move?: Move; tint?: Tint };
/** What the face should do, or null. */
export function wantsFace(said: string): Face | null {
  const text = said.trim().replace(/^(?:(?:hey|ok|okay)[\s,]+)?(?:(?:reaper|jarvis)[\s,.!]+)?/i, '').replace(/\s+(?:bitte|mal)(?=\s|[.!?]*$)/gi, '').replace(/[\s.!?]+$/, '');
  const colour = text.match(TINTED)?.[1] ?? text.match(/^(?:deine )?augen (\p{L}+)$/iu)?.[1];
  const tint = colour && TINTS.find(([shape]) => shape.test(colour));
  if (tint) return { said: tint[2], tint: tint[1] };
  if (BACK.test(text)) return { said: TINTS[0][2], tint: TINTS[0][1] };
  const ask = ASKS.find(([shape]) => shape.test(text));
  return ask ? { said: ask[2], move: ask[1] } : null;
}
