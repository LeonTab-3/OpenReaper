import { useEffect, useState, type CSSProperties } from 'react';
import { X } from 'lucide-react';
import { t } from '../../i18n/translate';
import type { Win } from '../../lib/windows/window';
import { useHit } from '../../lib/feel';
import { QrCode } from './QrCode';
import { Beams } from './Beams';
import { WINDOWS_CSS } from './css';
import { Rows } from './Rows';

const AWAY_MS = 520;

/** The windows on screen: when `items` goes empty, the last ones stay while they fly back into the skull. */
export function useWindows(items: Win[]): { shown: Win[]; away: boolean } {
  const [last, setLast] = useState<Win[]>([]);
  useHit(items.length || null);
  useEffect(() => {
    if (items.length) return setLast(items);
    const gone = setTimeout(() => setLast([]), AWAY_MS);
    return () => clearTimeout(gone);
  }, [items]);
  return items.length ? { shown: items, away: false } : { shown: last, away: last.length > 0 };
}

/** What Reaper shows while it talks. The texts come from the web, your calendar or an AI, so they stay as they are. */
export function Windows({ items, away, onClose }: { items: Win[]; away: boolean; onClose: () => void }) {
  const [batch, setBatch] = useState({ items, count: 0 });
  const more = items.length > batch.items.length && items[0]?.title === batch.items[0]?.title; // the AI finished another one
  if (batch.items !== items) setBatch({ items, count: more ? batch.count : batch.count + 1 }); // new windows fly in, they don't just change
  return (
    <section className={`uw ${away ? 'uw-away' : ''}`} aria-label={t('Windows')}>
      <style>{WINDOWS_CSS}</style>
      <button className="ph-ico" onClick={onClose} aria-label={t('Close the windows')}><X size={22} /></button>
      <Beams key={`b${batch.count}`} of=".uw-win" count={items.length} />
      <div className="uw-grid" key={batch.count}>
        {items.map((w, i) => (
          <article key={i} className="uw-win uw-fly" style={{ '--w': i } as CSSProperties} translate="no">
            <header><i /><i /><i /><h2>{w.title}</h2>{w.tag && <em>{w.tag}</em>}</header>
            <div className="uw-body uw-fill">
              {w.big && <strong>{w.big}</strong>}
              {w.heading && <h3>{w.heading}</h3>}
              {w.text && <p>{w.text}</p>}
              {w.code && <QrCode text={w.code} />}
              {w.rows && <Rows items={w.rows} />}
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
