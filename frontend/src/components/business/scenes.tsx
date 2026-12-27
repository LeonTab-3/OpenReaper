import { budgetPlan, money, numbers, type Plan } from '../../lib/business/plan';
import type { SceneId } from '../../lib/business/timeline';
import type { Row } from '../../lib/windows/window';
import { Rows } from '../windows/Rows';
import { Code, Domains, Gauge, Globe, Logo, Panel, ShopFrame, Swatches, Trend } from './parts';

type Show = { plan: Plan; budget: number; progress: number };
const upTo = (progress: number, count: number): number => Math.floor(progress * (count + 0.5));

function Market({ plan }: Show) {
  const n = numbers(plan);
  const rivals = [1.8, 1.2, 2.4, 0.9, 1].map((f, i) => ({ name: i < 4 ? `Marke ${'ABCD'[i]}` : plan.brand, price: Math.round(plan.price * f) - 0.1 }));
  return (
    <>
      <Panel area="a" title="Suchinteresse" tag="Annahme"><Trend /><Rows items={[{ name: plan.idea, value: 'steigend' }]} /></Panel>
      <Panel area="b" i={1} title="Wettbewerbsvergleich" tag="Beispieldaten"><Rows items={rivals.map((r) => ({ name: r.name, value: money(r.price), bar: (r.price / plan.price) * 40 }))} /></Panel>
      <Panel area="c" i={2} title="Produktkategorien" tag="Beispieldaten"><Rows tint="lime" items={plan.categories.map((name, i) => ({ name, bar: 88 - i * 13 }))} /></Panel>
      <div className="bm-mid"><p>Geschäftsmodell gefunden</p><h2>{plan.idea}</h2><Globe /><small>Marktdaten · Europa · simuliert</small></div>
      <Panel area="g" i={5} title="Lieferantenangebote" tag="Beispieldaten"><Rows items={OFFERS.slice(0, 4).map((o) => ({ name: `Hersteller ${o.name}`, value: money(plan.cost * o.cost) }))} /></Panel>
      <Panel area="d" i={3} title="Kalkulation pro Stück" tag="Annahme"><Rows items={sums(plan)} /></Panel>
      <Panel area="e" i={4} title="Nachfrage-Indikator" tag="Annahme"><Gauge value={78} /></Panel>
      <Panel area="f" i={6} title="Zielgruppe" tag="Entwurf"><p>{plan.audience}</p><p>Break-even bei 100 € Fixkosten: {n.breakEven ? `${n.breakEven} Bestellungen` : 'mit diesen Preisen nie'}</p></Panel>
    </>
  );
}

function sums(plan: Plan): Row[] {
  const n = numbers(plan);
  return [
    { name: 'Verkaufspreis', value: money(plan.price) }, { name: '– MwSt. 19 %', value: money(n.vat) }, { name: '– Einkauf', value: money(plan.cost) },
    { name: '– Versand', value: money(plan.shipping) }, { name: '– Zahlungsgebühr', value: money(n.fee) }, { name: '= vor Werbung', value: money(n.margin), strong: true },
  ];
}

const PARTS = ['Startseite', 'Produktseite', 'Warenkorb', 'Handy-Ansicht', 'Kontakt', 'Rechtstexte (Platzhalter)'];
function Brand({ plan, progress }: Show) {
  const part = (i: number): number => Math.round(Math.min(1, Math.max(0, progress * 1.5 - i * 0.12)) * 100);
  return (
    <>
      <Panel area="a" title={`Marke · ${plan.brand}`} tag="Entwurf"><Logo plan={plan} /><Swatches /></Panel>
      <Panel area="b" i={1} title="Gewerbeanmeldung" tag="Entwurf" stamp="Nicht eingereicht">
        <Rows items={[{ name: 'Tätigkeit', value: `Handel: ${plan.idea}` }, { name: 'Rechtsform', value: 'Einzelunternehmen' }, { name: 'Betriebsstätte', value: 'trägst du ein' }, { name: 'Beginn', value: 'wählst du' }, { name: 'Gebühr', value: 'ca. 15 bis 65 €' }]} />
      </Panel>
      <Panel area="c" i={2} title="Domain sichern" tag="DNS-Abfrage" stamp="Nicht gekauft"><Domains plan={plan} /></Panel>
      <Panel area="d" i={3} title="Shop · Desktop" tag="Live-Entwurf"><ShopFrame plan={plan} /></Panel>
      <Panel area="e" i={4} title="Handy"><ShopFrame plan={plan} phone /></Panel>
      <Panel area="f" i={5} title="Komponenten-Build" tag="Live"><Rows tint="cyan" items={PARTS.map((name, i) => ({ name, value: part(i) === 100 ? '✓' : `${part(i)} %`, bar: part(i) }))} /></Panel>
      <Panel area="g" i={6} title="Code-Generierung" tag="Live"><Code plan={plan} progress={progress} /></Panel>
    </>
  );
}

const OFFERS = [
  { name: 'Asien', cost: 1, time: '15–22 Tage', min: 20 }, { name: 'Polen', cost: 1.35, time: '4–6 Tage', min: 10 },
  { name: 'Tschechien', cost: 1.25, time: '5–8 Tage', min: 25 }, { name: 'Deutschland', cost: 1.7, time: '2–4 Tage', min: 5 },
  { name: 'Türkei', cost: 1.15, time: '7–10 Tage', min: 30 },
];
function Suppliers({ plan, progress }: Show) {
  const offers = OFFERS.map((o) => ({ ...o, price: plan.cost * o.cost, margin: numbers({ ...plan, cost: plan.cost * o.cost }).margin }));
  const n = numbers(plan);
  return (
    <>
      {offers.map((o, i) => (
        <Panel key={o.name} area={'abcdh'[i]} i={i} title={i === 0 && progress > 0.5 ? 'Beste Marge' : `Angebot ${i + 1}`} tag="Beispiel" done={i === 0 && progress > 0.5}>
          <h3>Hersteller {o.name}</h3>
          <Rows tint="lime" items={[{ name: 'Einkauf', value: money(o.price) }, { name: 'Ab', value: `${o.min} Stück` }, { name: 'Dauer', value: o.time }, { name: 'Marge', value: money(o.margin), bar: Math.max(4, Math.min(100, (o.margin / plan.price) * 180)) }]} />
        </Panel>
      ))}
      <Panel area="k" i={6} title="Preisvergleich" tag="Beispiel"><Rows tint="lime" items={offers.map((o) => ({ name: o.name, value: money(o.price), bar: (o.price / plan.cost) * 55 }))} /></Panel>
      <Panel area="e" i={5} title="Margen-Rechner" tag="Annahme"><Rows items={[{ name: 'Verkaufspreis', value: money(plan.price) }, { name: 'Vor Werbung', value: money(n.margin) }, { name: '– Werbung', value: money(plan.adCost) }, { name: '= bleibt dir', value: `${money(n.afterAds)} · ${n.percent} %`, strong: true }]} /></Panel>
      <Panel area="f" i={7} title="Musterbestellung · Anfrage" tag="Entwurf" stamp="Nicht gesendet"><pre>{`Guten Tag,\nwir starten die Marke ${plan.brand}\nund bitten um 2 Muster sowie\nPreise ab ${OFFERS[0].min} Stück.`}</pre></Panel>
    </>
  );
}

function Marketing({ plan, progress }: Show) {
  return (
    <>
      <div className="bm-videos">
        {plan.videos.map((v, i) => {
          const at = Math.min(100, Math.max(0, progress * 170 - i * 14));
          return <Panel key={v} i={i} title={`Video ${i + 1}`} done={at === 100}><div className="bm-clip"><b>{v}</b><i /><u><s style={{ width: `${at}%` }} /></u><small>{at === 100 ? 'Idee fertig ✓' : 'Storyboard'}</small></div></Panel>;
        })}
      </div>
      <div className="bm-ads">
        {plan.ads.map((a, i) => <Panel key={a} i={i + 3} title={`Anzeige ${i + 1}`}><div className="bm-ad"><i /><b>{a}</b></div></Panel>)}
        <Panel i={6} title="Feed"><div className="bm-feed">{Array.from({ length: 6 }, (_, i) => <i key={i} />)}</div></Panel>
      </div>
      <Panel area="c" i={3} title="Werbe-Hooks" tag="Entwurf"><ol>{plan.hooks.map((h) => <li key={h}>{h}</li>)}</ol></Panel>
      <Panel area="d" i={5} title="E-Mails" tag="Entwurf"><ol>{plan.mails.map((m) => <li key={m}>{m}</li>)}</ol></Panel>
    </>
  );
}

const FLOW = ['Shop', 'Bestellung', 'Lieferant', 'Versand', 'Kunde'];
/** What each automation does, and the rules it would follow. */
const JOBS = [
  ['Kundenservice', 'Antwortvorlagen', '6 Vorlagen'], ['Bestellbestätigung', 'E-Mail sofort', '1 Auslöser'], ['Warenkorb-Erinnerung', 'nach 1 Stunde', '2 Regeln'], ['Rechnungen', 'PDF und Ablage', '3 Regeln'],
  ['Versandnachricht', 'mit Sendungsnummer', '1 Auslöser'], ['Lieferant', 'Bestellung weitergeben', '2 Regeln'], ['Auswertung', 'Umsatz, Marge, Werbung', '3 Werte'],
] as const;
const STEPS = 4;
function Orders({ plan, progress }: Show) {
  const names = ['Test 01', 'Test 02', 'Test 03', 'Test 04'];
  const done = upTo(progress, names.length);
  return <Rows tint="cyan" items={names.map((name, i) => ({ name: `${name} · ${money(plan.products[i % plan.products.length].price)}`, value: i < done ? '✓' : '…' }))} />;
}
function Automation(p: Show) {
  const step = (i: number): number => Math.floor(Math.max(0, p.progress * 1.35 - i * 0.05) * (STEPS + 0.5));
  return (
    <>
      <Panel area="a" title="Verkaufsprozess" tag="Simuliert"><div className="bm-flow">{FLOW.map((f) => <b key={f}>{f}</b>)}</div></Panel>
      <div className="bm-jobs">
        {JOBS.map(([title, what, rules], i) => (
          <Panel key={title} i={i + 1} title={title} tag="Plan" done={step(i) >= STEPS}>
            <h3>{what}</h3><pre>{['> init', '> ok', `> ${rules} geladen`, '> Testlauf simuliert ✓'].slice(0, step(i)).join('\n')}</pre>
          </Panel>
        ))}
        <Panel i={JOBS.length + 1} title="Testbestellungen" tag="Simuliert" done={p.progress > 0.9}><Orders {...p} /></Panel>
      </div>
    </>
  );
}

const CHECKS = ['Shop-Entwurf', 'Handy-Ansicht', 'Marge pro Stück', 'Kampagnen', 'Automationen', 'Lieferanten-Anfrage', 'Rechtstexte (Platzhalter)', 'Budget'];
function Finale({ progress }: Show) {
  const ready = upTo(progress, CHECKS.length);
  return <div className="bm-check"><Panel title="System-Check" tag="Finale" done={ready >= CHECKS.length}><ul>{CHECKS.map((c, i) => <li key={c} className={i < ready ? 'ok' : ''}>{i < ready ? '✓' : '○'} {c}</li>)}</ul></Panel></div>;
}

export const SCENE_VIEWS: Record<SceneId, (p: Show) => React.ReactNode> = { market: Market, brand: Brand, suppliers: Suppliers, marketing: Marketing, automation: Automation, finale: Finale };

const STATUS: Row[] = ['Shop-Seite', 'Marketing', 'Lieferanten-Anfrage', 'Automationen'].map((name) => ({ name, value: 'Entwurf fertig' }));
const OPEN: Row[] = ['Gewerbe, Domain, Rechtstexte'].map((name) => ({ name, value: 'machst du' }));
export function Dashboard({ plan, budget, onShop }: { plan: Plan; budget: number; onShop: () => void }) {
  const n = numbers(plan);
  return (
    <>
      <Panel area="a" title={plan.brand} tag="Status"><Logo plan={plan} /><Rows tint="cyan" items={[...STATUS, ...OPEN]} /></Panel>
      <Panel area="b" i={1} title="Budget" tag="Plan"><Rows items={[...budgetPlan(budget).map((x) => ({ name: x.name, value: money(x.amount) })), { name: 'Gesamt', value: money(budget), strong: true }]} /></Panel>
      <Panel area="c" i={2} title="Rechnung pro Stück" tag="Annahme"><Rows items={[{ name: 'Preis', value: money(plan.price) }, { name: 'Bleibt nach Werbung', value: money(n.afterAds) }, { name: 'Break-even', value: n.breakEven ? `${n.breakEven} Bestellungen` : 'nie' }]} /></Panel>
      <button className="bm-open" onClick={onShop} aria-label="Shop-Entwurf groß ansehen"><Panel i={2} title="Shop-Entwurf" tag="Antippen"><ShopFrame plan={plan} /></Panel></button>
    </>
  );
}
