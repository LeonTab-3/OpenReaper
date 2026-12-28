import { useEffect, useMemo, useState } from 'react';
import { Share, X } from 'lucide-react';
import { KINDS } from '../../lib/business/kinds';
import { money, planText, type Plan } from '../../lib/business/plan';
import type { MissionRequest } from '../../lib/business/request';
import { keepAwake, shareFile } from '../../lib/business/share';
import { shopPage } from '../../lib/business/shopPage';
import { useHit } from '../../lib/feel';
import { allocated, assigned, clock, MISSION_SECONDS, sceneAt, seconds, stages, type OnStage, type SceneId } from '../../lib/business/timeline';
import { titleOf } from '../../lib/business/templates';
import { useGlide } from '../../lib/business/useGlide';
import { useMission, type Say } from '../../lib/business/useMission';
import { useBack } from '../PhoneHud';
import { Beams } from '../windows/Beams';
import { FLY_CSS } from '../windows/css';
import { CSS } from './css';
import { Wave } from './parts';
import { Dashboard, SCENE_VIEWS } from './scenes';

const LAST_SECONDS = 10;

function Top({ budget, given }: { budget: number; given: number }) {
  const tiles = [['Budget', budget], ['Zugewiesen', given], ['Ungeplant', budget - given], ['Ausgegeben', 0]] as const;
  return (
    <header className="bm-top">
      <b>REAPER · BUSINESS EMPIRE<span>Voice System</span></b>
      <strong>⚡ TURBO MODE</strong>
      <small>Simulation mit Beispieldaten. Nichts wird gekauft, bestellt oder veröffentlicht.</small>
      {tiles.map(([name, sum]) => <div key={name}><span>{name}</span>{money(sum)}</div>)}
    </header>
  );
}

function Intro({ budget, count, idea }: { budget: number; count: number | null; idea: string }) {
  return (
    <div className="bm-intro">
      <h1>Business Creation Protocol<em>Activated</em></h1>
      <dl><dt>Mission</dt><dd>Accepted</dd><dt>Startkapital</dt><dd>{money(budget)}</dd><dt>Zeitlimit</dt><dd>{clock(MISSION_SECONDS)}</dd><dt>{idea ? 'Deine Idee' : 'Ziel'}</dt><dd>{idea ? titleOf(idea) : 'Launch Business'}</dd></dl>
      {count !== null && <strong key={count} className={count ? '' : 'go'}>{count || 'GO'}</strong>}
    </div>
  );
}

function Scene({ on, plan, budget }: { on: OnStage; plan: Plan; budget: number }) {
  const View = SCENE_VIEWS[on.id];
  const ref = useGlide(seconds(on.id));
  return <div ref={ref} className={`bm-stage bm-${on.id} uw-${on.role}`} aria-hidden={on.role !== 'now'}><View plan={plan} budget={budget} progress={on.progress} /></div>;
}

/** Money that just got a job, called out at the top. */
function Toast({ budget, scene, plan }: { budget: number; scene: SceneId; plan: Plan }) {
  const now = assigned(budget, scene, plan.kind);
  return now && <p key={scene} className="bm-toast" role="status">+{money(now.sum)} zugewiesen<small>{now.names} · nur geplant</small></p>;
}

/** "Bau mir ein Business": Reaper plans one in sixty seconds. It only plans: nothing here buys, orders or publishes. */
export function Mission(p: { request: MissionRequest; say: Say; prepare: (line: string) => void; onClose: (plan: string) => void }) {
  const { budget } = p.request;
  const { stage, plan, byAi, skip } = useMission(p.request, p.say, p.prepare);
  const [shop, setShop] = useState(false);
  const [failed, setFailed] = useState(false);
  useEffect(() => (keepAwake(true), () => keepAwake(false)), []);
  const text = useMemo(() => planText(plan, budget), [plan, budget]);
  const done = stage.name === 'done';
  const intro = stage.name === 'intro' || stage.name === 'count';
  const left = stage.name === 'run' ? stage.left : done ? 0 : MISSION_SECONDS;
  const scene = sceneAt(left);
  const now = done ? 'done' : scene.id;
  useHit(stage.name === 'count' ? stage.count : intro ? null : now);
  const close = () => p.onClose(done ? text : '');
  useBack(true, () => (shop ? setShop(false) : close()));
  const share = (name: string, type: string, body: string) => void shareFile(name, type, body).then(() => setFailed(false), () => setFailed(true));

  return (
    <div className={`bm ${intro ? 'bm-red' : ''}`} role="dialog" aria-label="Business-Mission">
      <style>{FLY_CSS}{CSS}</style>
      <Top budget={budget} given={intro ? 0 : done ? budget : allocated(budget, scene.id)} />
      <button className="bm-x" onClick={close} aria-label="Mission schließen"><X size={20} /></button>
      {intro ? (
        <Intro budget={budget} idea={p.request.idea} count={stage.name === 'count' ? stage.count : null} />
      ) : (
        <main className="bm-stages">
          <Beams key={now} of={`.bm-${now} .bm-panel`} />
          {done ? (
            <div className="bm-stage bm-done"><Dashboard plan={plan} budget={budget} onShop={() => setShop(true)} /></div>
          ) : (
            stages(left).map((on) => <Scene key={on.id} on={on} plan={plan} budget={budget} />)
          )}
        </main>
      )}
      {!intro && !done && left <= LAST_SECONDS && <strong key={Math.ceil(left)} className="bm-last" aria-hidden>{Math.ceil(left)}</strong>}
      {!intro && !done && <Toast budget={budget} scene={scene.id} plan={plan} />}
      {done && <div className="bm-complete" aria-hidden>Business Build<br />Complete</div>}
      <footer className="bm-foot">
        <span>{intro ? 'Start' : done ? 'Dashboard' : scene.id === 'suppliers' ? KINDS[plan.kind].costTitle : scene.title}</span>
        {done ? (
          <div className="bm-acts">
            <small role="status">{failed ? 'Teilen hat nicht geklappt. Versuch es nochmal.' : byAi ? 'Ideen von deiner KI' : 'Vorlage für diese Idee, weil keine KI geantwortet hat'}</small>
            <button onClick={() => share('Business-Plan.txt', 'text/plain', text)}><Share size={16} aria-hidden /> Plan</button>
            <button onClick={() => share('Shop.html', 'text/html', shopPage(plan))}><Share size={16} aria-hidden /> Shop-Seite</button>
          </div>
        ) : (
          <>
            <div className="bm-bar"><i style={{ width: `${(1 - left / MISSION_SECONDS) * 100}%` }} /></div>
            <Wave />
            <time>{clock(left)}</time>
            {!intro && <button className="bm-skip" onClick={skip}>Überspringen</button>}
          </>
        )}
      </footer>
      {shop && (
        <div className="bm-full">
          <iframe title={`Shop-Entwurf ${plan.brand}`} srcDoc={shopPage(plan)} sandbox="" />
          <button className="bm-x" onClick={() => setShop(false)} aria-label="Shop schließen"><X size={20} /></button>
        </div>
      )}
    </div>
  );
}
