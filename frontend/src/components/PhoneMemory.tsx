/** @jsxImportSource @/i18n */
import { useState } from 'react';
import { Trash2 } from 'lucide-react';
import { t } from '../i18n/translate';
import { forgetMemory, memories } from '../lib/memory';

/** Kept the way it was said; only its first letter grows. */
const asNote = (x: string): string => x.charAt(0).toUpperCase() + x.slice(1);

/** What you asked Reaper to remember, each with a way out. */
export function PhoneMemory() {
  const [list, setList] = useState(memories);
  if (!list.length) return <p className="ph-empty">Nothing yet. Say “Remember that I park on level 3”, and I’ll know it next time.</p>;
  return (
    <>
      <p className="ph-about">I use these when they matter. They stay on this phone and go only to the AI you chose.</p>
      <ul className="ph-memory">
        {list.map((x) => (
          <li key={x}>
            <span translate="no">{asNote(x)}</span>
            <button className="ph-ico" onClick={() => (forgetMemory(x), setList(memories()))} aria-label={t('Forget “{}”', x)}><Trash2 size={19} aria-hidden /></button>
          </li>
        ))}
      </ul>
    </>
  );
}
