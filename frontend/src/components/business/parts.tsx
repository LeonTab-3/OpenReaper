import { useEffect, useMemo, useState, type CSSProperties, type ReactNode } from 'react';
import { domainNames, type Plan } from '../../lib/business/plan';
import { domainState, type DomainState } from '../../lib/business/make';
import { shopPage } from '../../lib/business/shopPage';
import { Rows } from '../windows/Rows';

const order = (w: number): CSSProperties => ({ '--w': w }) as CSSProperties;

export function Panel(p: { title: string; tag?: string; area?: string; i?: number; done?: boolean; stamp?: string; children: ReactNode }) {
  return (
    <section className={`bm-panel uw-fly ${p.done ? 'done' : ''}`} style={{ ...order(p.i ?? 0), gridArea: p.area }}>
      <header><i /><i /><i /><b>{p.title}</b>{p.tag && <em>{p.tag}</em>}</header>
      <div className="bm-in uw-fill">{p.children}</div>
      {p.stamp && <span className="bm-stamp">{p.stamp}</span>}
    </section>
  );
}

const POINTS = [18, 24, 20, 31, 28, 39, 36, 48, 45, 60, 57, 72];
const line = (scale: number): string => POINTS.map((y, i) => `${i * 18.2},${80 - y * scale}`).join(' ');
export function Trend() {
  return (
    <svg className="bm-trend" viewBox="0 0 200 84" preserveAspectRatio="none" aria-hidden>
      <polyline points={line(0.95)} pathLength="1" /><polyline points={line(0.5)} pathLength="1" className="two" />
    </svg>
  );
}

export function Globe() {
  return (
    <svg className="bm-globe" viewBox="0 0 200 200" aria-hidden>
      <defs><radialGradient id="bm-ball"><stop offset="0" stopColor="#ff37ea" /><stop offset=".55" stopColor="#b010b8" stopOpacity=".7" /><stop offset="1" stopColor="#30063a" stopOpacity=".2" /></radialGradient></defs>
      <circle cx="100" cy="100" r="92" fill="url(#bm-ball)" />
      {[0, 1, 2, 3].map((i) => <ellipse key={i} cx="100" cy="100" rx="92" ry="92" className="mer" style={{ animationDelay: `${-i * 2}s` }} />)}
      {[-55, 0, 55].map((y) => <line key={y} x1={100 - Math.sqrt(92 ** 2 - y ** 2)} x2={100 + Math.sqrt(92 ** 2 - y ** 2)} y1={100 + y} y2={100 + y} />)}
    </svg>
  );
}

export function Gauge({ value }: { value: number }) {
  return (
    <svg className="bm-gauge" viewBox="0 0 120 70" role="img" aria-label={`Schätzung ${value} von 100`}>
      <path d="M12 62a48 48 0 0 1 96 0" pathLength="100" /><path d="M12 62a48 48 0 0 1 96 0" pathLength="100" className="on" style={{ '--v': 100 - value } as CSSProperties} />
      <text x="60" y="60">{value}</text>
    </svg>
  );
}

export function Logo({ plan }: { plan: Plan }) {
  return <div className="bm-logo"><i>{plan.brand.charAt(0)}</i><div><b>{plan.brand}</b><span>{plan.slogan}</span></div></div>;
}

/** Laid out as wide as a real screen, then scaled into its panel. No scripts, no access to the app. */
export function ShopFrame({ plan, phone }: { plan: Plan; phone?: boolean }) {
  return (
    <div className={`bm-shop ${phone ? 'phone' : ''}`}>
      <iframe title={`Shop-Entwurf ${plan.brand}`} srcDoc={shopPage(plan)} sandbox="" tabIndex={-1} />
    </div>
  );
}

const DOMAIN: Record<DomainState | 'asking', string> = { asking: 'prüfe …', free: '✓ wohl frei', taken: '✕ vergeben', unknown: 'nicht geprüft' };
export function Domains({ plan }: { plan: Plan }) {
  const [found, setFound] = useState<Record<string, DomainState>>({});
  useEffect(() => {
    const abort = new AbortController();
    for (const name of domainNames(plan.brand))
      void domainState(name, abort.signal).then((s) => !abort.signal.aborted && setFound((f) => ({ ...f, [name]: s })));
    return () => abort.abort();
  }, [plan.brand]);
  return <Rows tint="cyan" items={domainNames(plan.brand).map((name) => ({ name, value: DOMAIN[found[name] ?? 'asking'] }))} />;
}

const COLOURS = [['Schwarz', '#07050c'], ['Neon-Pink', '#ff4fd8'], ['Neon-Cyan', '#aef4ff']] as const;
export function Swatches() {
  return <div className="bm-colours">{COLOURS.map(([name, hex]) => <span key={name}><i style={{ background: hex }} />{name}</span>)}</div>;
}

/** The shop page's real code, as if typed right now. */
export function Code({ plan, progress }: { plan: Plan; progress: number }) {
  const code = useMemo(() => shopPage(plan).split('<body>')[1] ?? '', [plan]);
  return <div className="bm-code"><pre>{code.slice(0, Math.round(progress * code.length))}<i /></pre></div>;
}

/** Sound waves beside the clock, moving while Reaper talks. */
export function Wave() {
  return <span className="bm-wave" aria-hidden>{Array.from({ length: 14 }, (_, i) => <i key={i} style={{ animationDelay: `${-((i * 37) % 90) / 100}s`, '--h': 0.35 + ((i * 29) % 60) / 100 } as CSSProperties} />)}</span>;
}
