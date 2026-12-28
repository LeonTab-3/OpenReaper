/** @jsxImportSource @/i18n */
import { OwnModel } from './OwnModel';
import { useEffect, useState } from 'react';
import { ArrowLeft, Check, KeyRound, Monitor, Smartphone, X } from 'lucide-react';
import { withFirst } from '../lib/firstAi';
import { cloudNames, copyPcKeys, errorText, forgetPaidPcKeys, FREE, gemmaDelete, gemmaGet, gemmaState, keyOwner, NAMES, openKeyPage, pasteKey, pcKeys, restOwn, tryKey, type GemmaState, type Paid, type Provider } from '../lib/brain';
import type { PhoneLink } from '../lib/phone';
import { onAndroid, onIos } from '../lib/platform';
import { t } from '../i18n/translate';
import { Skull } from './Skull';

export type SetupStep = 'start' | 'key' | 'gemma';
const BRAINS: (Provider | 'other')[] = ['groq', 'google', 'openrouter', 'nvidia', 'claude', 'openai', 'other'];
const SIGN_IN: Record<Provider, string> = {
  groq: 'It’s free, no card needed, and the fastest here.',
  openrouter: 'It’s free, no card needed.',
  nvidia: 'It’s free; it may ask for your phone number.',
  google: 'It’s free, no card needed, and good with photos. On the free plan Google may use what you send to improve its products. If you turned on billing there, it costs you.',
  claude: 'You pay Anthropic for what you use.',
  openai: 'You pay OpenAI for what you use.',
};
const MAKE: Record<Provider, string> = { groq: 'Create API Key', openrouter: 'Create Key', nvidia: 'Generate API Key', google: 'Create API key', claude: 'Create Key', openai: 'Create new secret key' };

/** Gemma's download, looked at every second. */
export function useGemma(): GemmaState | null {
  const [gemma, setGemma] = useState<GemmaState | null>(null);
  useEffect(() => {
    const look = () => void gemmaState().then(setGemma);
    look();
    const id = setInterval(look, 1000);
    return () => clearInterval(id);
  }, []);
  return gemma;
}

/** First run on the phone: three ways, none needs the others. Later the same steps are pages in Settings. */
export function PhoneSetup(p: { link: PhoneLink; step: SetupStep; onStep: (s: SetupStep) => void; onSave: (l: PhoneLink) => void; onScan: () => void; onClose: () => void }) {
  const { link, step, onStep: setStep } = p;
  const gemma = useGemma();
  const clouds = cloudNames(link);
  const ready = clouds.length > 0 || gemma?.state === 'ready';
  return (
    <div className="pu" role="dialog" aria-modal="true" aria-label="Set up Reaper">
      <header>
        {step === 'start' ? <span /> : <button className="ph-ico" onClick={() => setStep('start')} aria-label="Back"><ArrowLeft size={24} /></button>}
        <button className="ph-ico" onClick={p.onClose} aria-label="Close setup"><X size={24} /></button>
      </header>
      {step === 'start' && (
        <>
          <Skull className="pu-skull" />
          <h2>How should I think?</h2>
          <p>Pick one. Each has a free way, and you can add the others later.</p>
          {(onIos() || onAndroid()) && (
            <button className="pu-way pu-first" onClick={() => setStep('gemma')}>
              {gemma?.state === 'ready' ? <Check size={26} aria-hidden /> : <Smartphone size={26} aria-hidden />}
              <span><b>My own AI</b><small>{gemma?.state === 'ready' ? 'Ready. It works without internet' : gemma && gemma.state !== 'none' ? 'On its way' : 'No key, no account, free for ever. It lives on this phone and works without internet.'}</small></span>
            </button>
          )}
          <button className="pu-way" onClick={() => setStep('key')}>
            {clouds.length ? <Check size={26} aria-hidden /> : <KeyRound size={26} aria-hidden />}
            <span><b>AI key</b><small>{clouds.length ? t('Ready: {}', clouds.join(', ')) : (onIos() || onAndroid()) ? 'Free, about two minutes. The fastest and smartest answers, but only with internet.' : 'Free from OpenRouter, NVIDIA or Google. Or your own Claude or OpenAI.'}</small></span>
          </button>
          <button className="pu-way" onClick={p.onScan}>
            <Monitor size={26} aria-hidden />
            <span><b>Link my PC</b><small>Already use Reaper there? Scan its code. Your AI keys and OmniRoute come along.</small></span>
          </button>
          {!(onIos() || onAndroid()) && (
            <button className="pu-way" onClick={() => setStep('gemma')}>
              {gemma?.state === 'ready' ? <Check size={26} aria-hidden /> : <Smartphone size={26} aria-hidden />}
              <span><b>On this phone</b><small>{gemma?.state === 'ready' ? 'Ready: Google Gemma' : 'Google Gemma. No key, private, works offline. 2.5 GB.'}</small></span>
            </button>
          )}
          <button className={ready ? 'jv-reset jv-go' : 'jv-reset'} onClick={p.onClose}>{ready ? 'Done' : 'Later'}</button>
        </>
      )}
      {step === 'key' && (
        <>
          <h2>Your AI keys</h2>
          <KeyStep link={link} onSave={p.onSave} />
        </>
      )}
      {step === 'gemma' && (
        <>
          <h2>{(onIos() || onAndroid()) ? 'My own AI' : 'Gemma on this phone'}</h2>
          <GemmaStep link={link} gemma={gemma} onSave={p.onSave} onDone={() => setStep('start')} />
        </>
      )}
      <style>{SETUP_CSS}</style>
    </div>
  );
}

/** Every AI service in its own section: its key, and a switch once it has one. A paid one asks before it goes on. */
export function KeyStep({ link, onSave }: { link: PhoneLink; onSave: (l: PhoneLink) => void }) {
  const [open, setOpen] = useState<Provider | null>(null);
  const [asking, setAsking] = useState<Paid | null>(null);
  const [key, setKey] = useState('');
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [paidBusy, setPaidBusy] = useState(false);
  const [paidNote, setPaidNote] = useState('');
  const pc = pcKeys();
  const show = (p: Provider | null) => (setOpen(p), setKey(''), setNote(''));

  const add = async (raw: string) => {
    const k = raw.trim();
    const owner = keyOwner(k);
    setKey(k);
    if (!owner) return setNote(t('That isn’t an AI key. Keys start like this: Groq gsk_, OpenRouter sk-or-, NVIDIA nvapi-, Google AQ. or AIza, Claude sk-ant-api, OpenAI sk-proj-.'));
    setBusy(true);
    setNote('Checking…');
    const problem = await tryKey(link, owner, k);
    setBusy(false);
    if (problem) return setNote(problem);
    const saved = { ...link, [owner]: k };
    show(null);
    if (FREE.includes(owner)) return onSave(withFirst(saved, owner)); // whoever adds a key wants it to answer
    onSave(saved);
    setAsking(owner as Paid);
  };
  const flip = (b: Provider | 'other', on: boolean) => {
    if (FREE.includes(b as Provider)) onSave({ ...link, off: on ? link.off.filter((x) => x !== b) : [...link.off, b as Provider] });
    else if (on) {
      setPaidNote('');
      setAsking(b as Paid);
    } else {
      forgetPaidPcKeys();
      onSave({ ...link, paid: '' });
    }
  };
  const enablePaid = async (b: Paid) => {
    setPaidNote('');
    const cur = pcKeys();
    const hasOwn = b === 'other' ? !!link.cloudKey : !!link[b];
    const hasCopied = b === 'other' ? !!cur.other : !!cur[b];
    if (!hasOwn && !hasCopied) {
      if (!link.address || !link.key) {
        return setPaidNote('Link your PC first to copy its key, or add one below.');
      }
      setPaidBusy(true);
      const ok = await copyPcKeys(link.address, link.key, true);
      setPaidBusy(false);
      const latest = pcKeys();
      const copied = ok && (b === 'other' ? !!latest.other : !!latest[b]);
      if (!copied) {
        return setPaidNote(t('Connect to your PC first to copy its {} key, or add one below.', b === 'other' ? 'AI' : NAMES[b]));
      }
    }
    onSave({ ...link, paid: b });
    setAsking(null);
  };

  return (
    <>
      <p>{(onIos() || onAndroid()) ? 'Take Groq first: it answers the fastest. With Google as well, Reaper also sees pictures. Paid ones answer only while you switch them on.' : 'Free ones take turns when one is busy. A paid one is used only while you switch it on, and it then answers first.'}</p>
      {BRAINS.map((b) => {
        const free = FREE.includes(b as Provider);
        const pcHasAvail = !free && !!pc.paid_available?.includes(b as Paid);
        const mine = b === 'other' ? link.cloudKey : link[b];
        const hasCopied = !!(mine || pc[b]);
        const has = hasCopied || pcHasAvail;
        if (b === 'other' && !has) return null; // added in Settings, AI and keys, "Another AI"
        const name = b === 'other' ? 'Another AI' : NAMES[b];
        const on = hasCopied && (free ? !link.off.includes(b as Provider) : link.paid === b);
        const keySource = mine ? 'Key added' : pc[b] ? 'Key from your PC' : 'Key on your PC';
        return (
          <section key={b} className="pu-ai" aria-label={name}>
            <div>
              {b === 'groq' && !has && <em className="pu-best">Fastest</em>}
              <i className={`pu-tile ${on ? 'on' : ''}`} aria-hidden translate="no">{b === 'other' ? '+' : NAMES[b][0]}</i>
              <button onClick={() => b !== 'other' && show(open === b ? null : b)} aria-expanded={open === b}>
                <b>{name}</b>
                <small>{free ? 'Free' : 'Paid'} · {!has ? 'Add a key' : `${t(keySource)}, ${t(on ? 'on' : 'off')}`}</small>
              </button>
              {has && <input type="checkbox" role="switch" checked={on} onChange={(e) => flip(b, e.target.checked)} aria-label={t('Use {}', t(name))} />}
            </div>
            {asking === b && (
              <div className="pu-cost" role="alertdialog" aria-label={t('Use {}?', t(name))}>
                <p><b>This will cost you money.</b> {name} is a paid API: every answer is charged to your account there. Make sure you have enough credits.</p>
                <button className="jv-reset jv-go" disabled={paidBusy} onClick={() => void enablePaid(b as Paid)}>
                  {paidBusy ? 'Copying key from PC…' : t('Yes, use {}', t(name))}
                </button>
                <button className="jv-reset" disabled={paidBusy} onClick={() => (setAsking(null), setPaidNote(''))}>Keep it off</button>
                {paidNote && <p role="status">{paidNote}</p>}
              </div>
            )}
            {open === b && (
              <>
                <ol>
                  <li>
                    {'Open'} <b>{name}</b> {'and sign in.'} {SIGN_IN[b]}
                    <button className="jv-reset jv-go" onClick={() => void openKeyPage(b).catch((e) => setNote(errorText(e)))}>{t('Open {}', name)}</button>
                  </li>
                  <li>Tap <b>{MAKE[b]}</b>, give it any name, then copy the key.</li>
                  <li>
                    Come back here and paste it.
                    <button className="jv-reset jv-go" disabled={busy} onClick={() => void pasteKey().then(add).catch((e) => setNote(errorText(e)))}>Paste my key</button>
                  </li>
                </ol>
                <form onSubmit={(e) => (e.preventDefault(), void add(key))}>
                  <input type="password" value={key} onChange={(e) => setKey(e.target.value)} placeholder="Or type it here" aria-label="AI key" autoComplete="off" />
                  {key && <button className="jv-reset" disabled={busy}>Add</button>}
                </form>
                <p role="status">{note || 'The key stays on this phone and goes only to that service.'}</p>
                {mine && <button className="jv-reset" onClick={() => (onSave({ ...link, [b]: '', paid: link.paid === b ? '' : link.paid }), show(null))}>Remove this key</button>}
              </>
            )}
          </section>
        );
      })}
    </>
  );
}

export function GemmaStep({ link, gemma, onSave, onDone }: { link: PhoneLink; gemma: GemmaState | null; onSave: (l: PhoneLink) => void; onDone?: () => void }) {
  const [note, setNote] = useState('');
  const s = gemma?.gemma ?? gemma?.state ?? 'none';
  const pct = Math.min(100, Math.round((gemma?.done ?? 0) * 100));
  const size = `${((gemma?.bytes ?? 2.5e9) / 1e9).toLocaleString((onIos() || onAndroid()) ? 'de-DE' : 'en-US', { maximumFractionDigits: 1 })} GB`;
  // On the iPhone whoever loads it wants it to answer.
  const get = () => (setNote(''), (onIos() || onAndroid()) && onSave({ ...link, gemmaFirst: true, ownOff: false }), void gemmaGet().catch((e) => setNote(errorText(e))));
  return (
    <>
      <p>{(onIos() || onAndroid()) ? 'I think right here on the phone: no key, no account, no internet. It is loaded once over Wi‑Fi, and what you say stays here. For very hard questions a cloud key is smarter.' : 'Google’s free AI runs inside your phone. It answers and sees pictures without internet, and nothing you say leaves the phone. Cloud keys are smarter and easier on the battery.'}</p>
      {gemma?.lowMemory && s !== 'ready' && <p className="pu-warn">This phone has less than 6 GB of memory, so Gemma may be very slow or close by itself. A free key works better here.</p>}
      {(s === 'none' || s === 'failed') && (
        <>
          {s === 'failed' && !note && <p role="status">The download didn’t finish. Try again.</p>}
          <button className="jv-reset jv-go" onClick={get}>{t('Download ({}, on Wi‑Fi)', size)}</button>
        </>
      )}
      {(s === 'loading' || s === 'waiting' || s === 'checking') && (
        <>
          <progress max={100} value={s === 'checking' ? 100 : pct} aria-label="Gemma download" />
          <p role="status">
            {s === 'checking' ? 'Checking the download…' : s === 'waiting' ? t('Waiting for Wi‑Fi ({}%)', String(pct)) : t('{}%. You can leave Reaper, it goes on.', String(pct))}
          </p>
        </>
      )}
      {(s === 'ready' || !!gemma?.own) && (
        <>
          <label className="pu-check">
            <input type="checkbox" role="switch" checked={!link.ownOff} onChange={(e) => (onSave({ ...link, ownOff: !e.target.checked }), e.target.checked || void restOwn())} />
            <span><b>Own AI on</b><small>Off: it stays on the phone but never answers and uses no memory. Then only your keys answer.</small></span>
          </label>
          <label className="pu-check">
            <input type="checkbox" disabled={link.ownOff} checked={link.gemmaFirst && !link.ownOff} onChange={(e) => onSave({ ...link, gemmaFirst: e.target.checked })} />
            <span><b>{(onIos() || onAndroid()) ? 'My own AI answers first' : 'Always use Gemma first'}</b><small>{(onIos() || onAndroid()) ? 'Off: only without internet or without a key' : 'Off: Gemma steps in when there is no internet or no key.'}</small></span>
          </label>
          {onDone && <button className="jv-reset jv-go" onClick={onDone}>Done</button>}
        </>
      )}
      {s !== 'none' && s !== 'checking' && (
        <button className="jv-reset" onClick={() => void gemmaDelete()}>{s === 'ready' ? t('Remove it (frees {})', size) : 'Cancel'}</button>
      )}
      {(onIos() || onAndroid()) && <p className="jv-hint">Under the hood: Gemma by Google, under its own terms of use.</p>}
      <p role="alert">{note}</p>
      {onIos() && !onDone && <OwnModel name={gemma?.own ?? ''} onUse={() => onSave({ ...link, gemmaFirst: true, ownOff: false })} />}
    </>
  );
}

export const SETUP_CSS = `
.pu{position:absolute;inset:0;z-index:11;display:flex;flex-direction:column;gap:16px;overflow-y:auto;padding:max(env(safe-area-inset-top),36px) 20px max(env(safe-area-inset-bottom),28px);background:var(--room);color:var(--text);font:400 16px/1.45 "Geist Variable",sans-serif}
.pu>header{display:flex;justify-content:space-between;flex:none}
.pu h2{margin:0 0 -4px;font-size:32px;font-weight:300;line-height:1.15;letter-spacing:-.02em}
.pu p{margin:0;color:var(--muted)}.pu p:empty{display:none}.pu .pu-warn{color:#ffb4a0}
.pu-way{display:flex;align-items:center;gap:18px;flex:none;min-height:96px;padding:18px 20px;border:1px solid var(--edge);border-radius:26px;background:var(--card);color:var(--text);text-align:left;font:inherit;box-shadow:inset 0 1px 0 rgba(255,255,255,.07)}
.pu-first{border-color:color-mix(in srgb,var(--acc) 60%,transparent);box-shadow:inset 0 1px 0 rgba(255,255,255,.07),0 0 34px color-mix(in srgb,var(--acc) 24%,transparent)}
.pu-way:active{transform:scale(.985)}.pu-way svg{flex:none;box-sizing:content-box;padding:12px;border-radius:16px;background:var(--fill);color:#fff}
.pu-skull{flex:none;align-self:center;width:min(70vw,38dvh);margin:-44px 0 -34px;-webkit-mask:linear-gradient(#000 70%,transparent);mask:linear-gradient(#000 70%,transparent)}
.pu-ai{position:relative}.pu-best{position:absolute;top:-9px;right:18px;padding:3px 11px;border-radius:99px;background:linear-gradient(90deg,var(--acc),var(--warm));color:#fff;font:600 12px/1.4 "Geist Variable",sans-serif}
.pu-own{display:flex;flex-direction:column;gap:14px;margin-top:12px}.pu-own h3{margin:0}
.pu-tile{flex:none;display:grid;place-items:center;width:42px;height:42px;border:1px solid var(--edge);border-radius:14px;background:rgba(255,255,255,.05);font:600 18px/1 "Geist Variable",sans-serif;font-style:normal;color:var(--muted)}.pu-tile.on{border-color:transparent;background:var(--fill);color:#fff;box-shadow:0 0 18px color-mix(in srgb,var(--acc) 40%,transparent)}
.pu b{font-weight:500}.pu-way b{font-size:18px}.pu small{display:block;margin-top:2px;font-size:15px;line-height:1.4;color:var(--muted)}
.pu .jv-reset{flex:none;width:100%;min-height:52px;border:1px solid var(--edge);border-radius:26px;background:none;color:var(--text);font:500 16px "Geist Variable",sans-serif}
.pu .jv-go{border-color:transparent;background:var(--fill);color:#fff;box-shadow:inset 0 1px 1px rgba(255,255,255,.32),0 6px 22px color-mix(in srgb,var(--acc) 26%,transparent)}.pu .jv-reset:disabled{opacity:.5}
.pu-ai{flex:none;display:flex;flex-direction:column;gap:16px;padding:7px 18px 7px 14px;border:1px solid var(--edge);border-radius:24px;background:var(--card);box-shadow:inset 0 1px 0 rgba(255,255,255,.07)}
.pu-ai>div:first-child{display:flex;align-items:center;gap:14px}.pu-ai>div:first-child>button{flex:1;min-height:60px;padding:0;border:0;background:none;color:var(--text);text-align:left;font:inherit}
.pu-ai>:last-child:not(:first-child){margin-bottom:14px}.pu-cost{display:flex;flex-direction:column;gap:12px}.pu-cost p{color:#ffb4a0}
.pu ol{margin:0;padding:0;list-style:none;counter-reset:s;display:flex;flex-direction:column;gap:18px}
.pu li{position:relative;padding-left:42px;counter-increment:s}
.pu li::before{content:counter(s);position:absolute;left:0;top:-3px;width:28px;height:28px;border-radius:50%;background:rgba(255,255,255,.1);text-align:center;font-size:15px;line-height:28px;font-weight:600;color:#fff}
.pu li .jv-reset{margin-top:12px}
.pu form{display:flex;gap:10px}.pu form .jv-reset{width:auto;padding:0 22px}
.pu input[type=password]{flex:1;min-width:0;height:52px;padding:0 18px;border:1px solid var(--edge);border-radius:26px;background:#16070a;color:var(--text);font:inherit}
.pu progress{width:100%;height:8px;accent-color:var(--acc)}
.pu-check{display:flex;gap:16px;align-items:center;min-height:56px}.pu-check input{flex:none;width:24px;height:24px;accent-color:var(--acc)}
@media (min-width:700px){.pu:not(.ps-pu){padding-inline:max(calc(50vw - 330px),24px)}}
@media (orientation:landscape) and (min-width:560px){.pu:has(.pu-skull) h2{margin-top:auto}.pu:has(.pu-skull)>.jv-reset{margin-bottom:auto;max-width:560px}.pu-way{max-width:560px}.pu:has(.pu-skull){padding-inline:44vw max(env(safe-area-inset-right),24px)}.pu-skull{position:fixed;left:2vw;bottom:0;width:min(40vw,94dvh);margin:0}}
`;
