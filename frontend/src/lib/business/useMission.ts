import { useCallback, useEffect, useRef, useState } from 'react';
import { makePlan } from './make';
import type { Plan } from './plan';
import type { MissionRequest } from './request';
import { templateFor } from './templates';
import { doneLine, introLine, MISSION_SECONDS, sceneAt, SCENES } from './timeline';

export type Stage = { name: 'intro' } | { name: 'count'; count: number } | { name: 'run'; left: number } | { name: 'done' };
export type Say = (line: string) => Promise<void>;

const INTRO_LEAST = 5_000;
const INTRO_MOST = 26_000; // the AI on the phone needs most of it
const COUNT_STEP = 850;
const TICK = 100;
const wait = (ms: number): Promise<void> => new Promise((done) => setTimeout(done, ms));

/** Runs the whole show: the plan is made during the intro, then sixty seconds on the clock. `say` must stop when the page interrupts it, `prepare` has the next line's sound made ahead. */
export function useMission(request: MissionRequest, say: Say, prepare: (line: string) => void): { stage: Stage; plan: Plan; byAi: boolean; skip: () => void } {
  const [stage, setStage] = useState<Stage>({ name: 'intro' });
  const [made, setMade] = useState<{ plan: Plan; byAi: boolean }>(() => ({ plan: templateFor(request.idea), byAi: false }));
  const sayRef = useRef(say);
  sayRef.current = say;
  const next = useRef('');
  const talking = useRef(false);
  const live = useRef(true);

  // One line at a time. Only the newest waits: an old scene's words would trail behind the pictures.
  const speak = useCallback(async (line: string) => {
    next.current = line;
    if (talking.current) return;
    talking.current = true;
    while (next.current && live.current) {
      const now = next.current;
      next.current = '';
      await sayRef.current(now).catch(() => undefined);
    }
    talking.current = false;
  }, []);

  useEffect(() => {
    live.current = true;
    let gone = false;
    const abort = new AbortController();
    void (async () => {
      const limit = wait(INTRO_MOST).then(() => abort.abort()); // then makePlan takes what is there
      const plan = makePlan(request, abort.signal);
      await Promise.race([limit, Promise.all([wait(INTRO_LEAST), speak(introLine(request)), plan])]);
      const m = await plan;
      if (!gone) setMade(m);
      for (let count = 3; count >= 0 && !gone; count--) {
        setStage((s) => (s.name === 'done' ? s : { name: 'count', count }));
        await wait(COUNT_STEP);
      }
      if (!gone) setStage((s) => (s.name === 'done' ? s : { name: 'run', left: MISSION_SECONDS }));
    })();
    return () => {
      gone = true;
      live.current = false;
      next.current = '';
      abort.abort();
    };
  }, [request, speak]);

  const running = stage.name === 'run';
  useEffect(() => {
    if (!running) return;
    const start = performance.now();
    const timer = setInterval(() => {
      const left = MISSION_SECONDS - (performance.now() - start) / 1000;
      setStage(left > 0 ? { name: 'run', left } : { name: 'done' });
    }, TICK);
    return () => clearInterval(timer);
  }, [running]);

  const scene = stage.name === 'run' ? sceneAt(stage.left).id : stage.name === 'done' ? 'done' : null;
  useEffect(() => {
    if (!scene) return;
    const at = SCENES.findIndex((s) => s.id === scene);
    const line = at < 0 ? doneLine : SCENES[at].line;
    void speak(line(made.plan, request.budget));
    if (at >= 0) prepare((SCENES[at + 1]?.line ?? doneLine)(made.plan, request.budget));
  }, [scene, made.plan, request.budget, speak, prepare]);

  return { stage, ...made, skip: useCallback(() => setStage({ name: 'done' }), []) };
}
