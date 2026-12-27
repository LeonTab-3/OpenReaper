/** @jsxImportSource @/i18n */
import { useState } from 'react';
import { errorText, ownModelDelete, ownModelPick } from '../lib/brain';
import { t } from '../i18n/translate';

/** A model file of yours in the place of Gemma. Only the iPhone app has it. */
export function OwnModel({ name, onUse }: { name: string; onUse: () => void }) {
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState('');
  const pick = async () => {
    setBusy(true);
    setNote('');
    try {
      if (await ownModelPick()) onUse();
    } catch (e) {
      setNote(errorText(e));
    } finally {
      setBusy(false);
    }
  };
  return (
    <section className="pu-own">
      <h3>Your own model</h3>
      <p>{name ? t('{} thinks now, not Gemma.', name) : 'Load a GGUF file from the Files app, and Reaper thinks with it. Gemma, Qwen, Llama and Mistral work. Small ones up to about 3 GB are best.'}</p>
      <button className="jv-reset" onClick={() => void pick()} disabled={busy}>{busy ? 'Trying it out…' : name ? 'Load another one' : 'Load a model file'}</button>
      {name && <button className="jv-reset" onClick={() => void ownModelDelete().catch((e) => setNote(errorText(e)))} disabled={busy}>Remove it</button>}
      <p role="alert">{note}</p>
    </section>
  );
}
