import { budgetPlan, type Plan } from './plan';
import { KINDS, type Kind } from './kinds';
import type { MissionRequest } from './request';
import { titleOf } from './templates';

export type SceneId = 'market' | 'brand' | 'suppliers' | 'marketing' | 'automation' | 'finale';
/** from: seconds left on the clock when it starts. line: what Reaper says then. */
export type Scene = { id: SceneId; from: number; title: string; line: (p: Plan, budget: number) => string };

export const MISSION_SECONDS = 60;
// Capitals are read out letter by letter.
const spoken = (brand: string): string => brand.toLowerCase();

export const SCENES: readonly Scene[] = [
  { id: 'market', from: MISSION_SECONDS, title: 'Marktanalyse', line: (p) => `Marktanalyse gestartet. Ich schätze Nachfrage, Konkurrenz, Margen und Einstiegspreise. Geschäftsmodell gefunden. ${p.idea}.` },
  { id: 'brand', from: 52, title: 'Marke & Shop', line: (p) => `Die Marke heißt ${spoken(p.brand)}. ${p.slogan} Ich entwerfe jetzt den Shop und prüfe die Domains.` },
  { id: 'suppliers', from: 39, title: 'Lieferanten & Produkt', line: (p) => KINDS[p.kind].costLine },
  { id: 'marketing', from: 30, title: 'Marketing-Explosion', line: () => 'Marketing-Explosion. Fünf Videos, drei Anzeigen und die Werbesätze sind geschrieben.' },
  { id: 'automation', from: 19, title: 'Automationen', line: () => 'Ich plane jetzt den gesamten Verkaufsprozess. Vom ersten Klick bis zur Rechnung.' },
  { id: 'finale', from: 11, title: 'Finale', line: () => 'Letzte Prüfung. Mobile Checkout. Produktmarge. Kampagnen. Automation.' },
];

const INTRO = 'Boss, bist du komplett verrückt geworden? Du weißt doch, was ich kann. Gib mir 60 Sekunden, du Vollidiot. Let’s go!';
export const introLine = ({ days, idea }: Pick<MissionRequest, 'days'> & Partial<MissionRequest>): string => (idea ? `${titleOf(idea)}. Deine Idee, mein Plan. ` : '') + (days ? `Was? ${days[0].toUpperCase()}${days.slice(1)}? ${INTRO}` : INTRO);
export const doneLine = (p: Plan, budget: number): string =>
  `Boss, dein Business steht. ${spoken(p.brand)}. ${KINDS[p.kind].ready}, Marketing und Automationen sind vorbereitet. ${budget} Euro sind verplant, ausgegeben ist noch nichts. Jetzt kannst du launchen. Erste Einnahmen innerhalb von 24 Stunden sind unser Ziel.`;

/** How long a scene lasts. */
export function seconds(id: SceneId): number {
  const at = SCENES.findIndex((s) => s.id === id);
  return SCENES[at].from - (SCENES[at + 1]?.from ?? 0);
}

export function sceneAt(left: number): Scene & { progress: number } {
  const at = Math.max(0, SCENES.filter((s) => left <= s.from).length - 1);
  const scene = SCENES[at];
  const end = SCENES[at + 1]?.from ?? 0;
  return { ...scene, progress: Math.min(1, Math.max(0, (scene.from - left) / (scene.from - end))) };
}

const SHARES: Record<SceneId, number[]> = { market: [], brand: [0, 2], suppliers: [0, 1, 2], marketing: [0, 1, 2, 3], automation: [0, 1, 2, 3], finale: [0, 1, 2, 3, 4] };
/** How much of the budget has a job by this scene. */
export function allocated(budget: number, scene: SceneId, kind?: Kind): number {
  const parts = budgetPlan(budget, kind);
  return SHARES[scene].reduce((sum, i) => sum + parts[i].amount, 0);
}

/** What this scene plans money for, or null. */
export function assigned(budget: number, scene: SceneId, kind?: Kind): { sum: number; names: string } | null {
  const before = SHARES[SCENES[SCENES.findIndex((s) => s.id === scene) - 1]?.id ?? 'market'];
  const parts = budgetPlan(budget, kind).filter((_, i) => SHARES[scene].includes(i) && !before.includes(i));
  return parts.length ? { sum: parts.reduce((sum, x) => sum + x.amount, 0), names: parts.map((x) => x.name).join(' · ') } : null;
}

const AWAY_SECONDS = 0.6;
/** now: on screen. away: its windows fly back into the skull. behind: dimmed, under the last check. */
export type OnStage = { id: SceneId; role: 'now' | 'away' | 'behind'; progress: number };
export function stages(left: number): OnStage[] {
  const now = sceneAt(left);
  const last = SCENES[SCENES.findIndex((s) => s.id === now.id) - 1];
  const role = now.id === 'finale' ? 'behind' : now.from - left < AWAY_SECONDS ? 'away' : null;
  return [...(last && role ? [{ id: last.id, role, progress: 1 } as const] : []), { id: now.id, role: 'now', progress: now.progress }];
}

export const clock = (left: number): string => `00:${String(Math.max(0, Math.ceil(left))).padStart(2, '0')}`;
