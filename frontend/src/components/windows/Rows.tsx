import type { CSSProperties } from 'react';
import type { Row } from '../../lib/windows/window';

/** Names with values, one after the other, some with a bar. */
export function Rows({ items, tint = '' }: { items: Row[]; tint?: string }) {
  return (
    <ul className={`bm-rows ${tint}`}>
      {items.map((x, i) => (
        <li key={`${i} ${x.name}`} style={{ '--i': i } as CSSProperties} className={x.strong ? 'strong' : ''}>
          <span>{x.name}</span>{x.value && <b>{x.value}</b>}
          {x.bar !== undefined && <u><s style={{ width: `${x.bar}%` }} /></u>}
        </li>
      ))}
    </ul>
  );
}
