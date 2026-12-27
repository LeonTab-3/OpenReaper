/** @jsxImportSource @/i18n */
import { onBackButtonPress } from '@tauri-apps/api/app';
import '@fontsource-variable/geist';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { AppWindow, ArrowUp, Camera, Crosshair, GraduationCap, Lightbulb, MessageSquareText, Mic, Newspaper, Orbit, PersonStanding, Play, Rocket, Search, Settings2, Square, Sunrise, Trash2, X, type LucideIcon } from 'lucide-react';
import { openKeyPage } from '../lib/brain';
import { onIos } from '../lib/platform';
import { t } from '../i18n/translate';
import { allowPilot } from '../lib/pilot';
import { lessons, unlearn, type Lesson } from '../lib/teach';
import type { Win } from '../lib/windows/window';
import { useWindows, Windows } from './windows/Windows';
import { PhoneMemory } from './PhoneMemory';
import { Skull } from './Skull';

/**
 * The phone's face: one living core, one line of large text, one glass dock in thumb
 * reach. Everything else (chat, activity, the PC's vitals) waits in a bottom sheet.
 * Only the layout lives here: ReaperPage keeps the brain, voice and state for PC and phone.
 */
type Phase = 'idle' | 'listening' | 'thinking' | 'speaking';
type Line = { role: 'user' | 'ultron' | 'system'; text: string };
export type Sheet = 'chat' | 'memory' | 'activity' | 'pc';
const TABS: Record<Sheet, string> = { chat: 'Chat', memory: 'What I know', activity: 'Activity', pc: 'My PC' };

const IDEAS: [icon: LucideIcon, say: string][] = [
  [Rocket, 'Bau mir ein Business'], [AppWindow, 'Zeig mir 5 Business-Ideen'], [Sunrise, 'Guten Morgen, mein Briefing'],
  [Newspaper, 'What’s in the news today?'], [Search, 'Recherchiere die besten E-Bikes'], [Lightbulb, 'Explain something new to me'],
];

/** Android's back button closes the top layer (settings, sheet, camera) before leaving the app. */
export function useBack(open: boolean, closeTop: () => void) {
  const close = useRef(closeTop);
  close.current = closeTop;
  useEffect(() => {
    if (!open) return; // nothing to close: Android leaves the app as usual
    const listener = onBackButtonPress(() => close.current());
    return () => void listener.then((l) => l.unregister()).catch(() => undefined);
  }, [open]);
}

function greeting(name: string) {
  const h = new Date().getHours();
  const hello = t(h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening');
  return name ? `${hello}, ${name}` : hello;
}

const TEACH = 'Let me teach you to ';

/** What you taught Reaper, with every step it will do. Nothing to show: nothing on the screen. */
function Lessons({ onRun }: { onRun: (name: string) => void }) {
  const [list, setList] = useState<Lesson[]>([]);
  const load = () => void lessons().then(setList);
  useEffect(load, []);
  if (!list.length) return null;
  return (
    <div className="ph-lessons">
      <h3>Tasks you taught me</h3>
      {list.map((l) => (
        <details key={l.name}>
          <summary>{l.name}</summary>
          <ol>{l.steps.map((s, i) => <li key={i}>{s}</li>)}</ol>
          <div className="ph-give">
            <button onClick={() => onRun(l.name)}><Play size={16} aria-hidden /> Do it</button>
            <button onClick={() => window.confirm(`Forget “${l.name}”?`) && void unlearn(l.name).then(load)}><Trash2 size={16} aria-hidden /> Forget</button>
          </div>
        </details>
      ))}
    </div>
  );
}

/** Moves while Reaper talks or listens. */
const Wave = () => <span className="ph-wave" aria-hidden>{Array.from({ length: 5 }, (_, i) => <i key={i} />)}</span>;

export function PhoneHud(p: {
  phase: Phase;
  linked: boolean;
  brain: string; // the AI that answers, '' when there is none yet
  local: boolean; // Gemma, on this phone, is answering
  waitsForName?: boolean; // hands-free: silent until somebody says "Reaper"
  log: Line[];
  heard: string;
  callMe: string;
  look: 'orb' | 'humanoid';
  waking: boolean; // the humanoid is loading
  update: boolean; // a new version is out: a dot on Settings
  vision: boolean;
  windows: Win[]; // what it shows while it answers
  onCloseWindows: () => void;
  pilot: boolean;
  pilotCard: 'old' | 'off' | 'ready' | null; // the pop-up at every switch-on
  onPilot: () => void;
  onPilotCard: (next: 'close' | 'start' | 'coffee') => void;
  draft: string;
  orb: ReactNode;
  activity: ReactNode;
  pc: ReactNode;
  sheet: Sheet | null;
  onSheet: (s: Sheet | null) => void;
  onLook: () => void;
  onVision: () => void;
  onSettings: () => void;
  onCore: () => void;
  onDraft: (s: string) => void;
  onAsk: (s: string) => void;
}) {
  const { phase, log } = p;
  const chatRef = useRef<HTMLDivElement>(null);
  const [talked, setTalked] = useState(false); // since opening: old history isn't a headline
  useEffect(() => {
    if (phase === 'thinking' || phase === 'speaking') setTalked(true); // an instant answer never thinks
  }, [phase]);
  useEffect(() => {
    if (p.sheet === 'chat') chatRef.current?.scrollTo({ top: chatRef.current.scrollHeight });
  }, [p.sheet, log]);

  const { shown, away } = useWindows(p.windows);
  const tabs: Sheet[] = p.linked ? ['chat', 'activity', 'pc'] : ['chat', 'memory']; // a linked PC keeps the memory itself
  const sheet = p.sheet && (tabs.includes(p.sheet) ? p.sheet : 'chat');
  const showing = shown.length > 0 && !p.vision;
  const last = log[log.length - 1];
  const reply = [...log].reverse().find((l) => l.role === 'ultron' && l.text)?.text ?? '';
  const asked = [...log].reverse().find((l) => l.role === 'user')?.text ?? '';
  const waiting = phase === 'thinking' && !(last?.role === 'ultron' && last.text);
  const head = p.heard || (waiting ? asked : talked && reply ? reply : p.vision ? '' : greeting(p.callMe));
  const size = head.length < 70 ? 'l' : head.length < 190 ? 'm' : 's';
  const state = { idle: p.vision ? 'Ask about what you see' : p.waitsForName ? 'Say “Reaper”, I hear you' : 'Tap the core to talk', listening: 'Listening', thinking: p.local ? 'Thinking on this phone. The first answer takes the longest.' : 'Thinking', speaking: 'Speaking' }[phase];
  const busy = phase === 'thinking' || phase === 'speaking';
  const typed = !!p.draft.trim();
  const note = last?.role === 'system' ? last.text : p.waking ? 'The humanoid is loading. It needs the internet for that.' : '';

  const sent = useRef(''); // the tap and the form both report the same message
  useEffect(() => {
    if (p.draft) sent.current = '';
  }, [p.draft]);
  const submit = (e: { preventDefault: () => void }) => {
    e.preventDefault();
    const text = p.draft.trim();
    if (!text || sent.current === text) return;
    sent.current = text;
    p.onAsk(text);
    p.onDraft('');
    (document.activeElement as HTMLElement | null)?.blur(); // keyboard away: the answer needs the room
  };

  return (
    <div className={`ph ${p.vision ? 'ph-seeing' : ''} ${showing ? 'ph-show' : ''}`}>
      <style>{CSS}</style>
      <div className="ph-aura" aria-hidden />

      <header className="ph-top">
        <div className="ph-id">
          <b>REAPER</b>
          <span className={p.linked || p.brain ? 'on' : ''}>{p.linked ? 'Linked to your PC' : p.brain ? t('{} is ready', p.brain) : 'No AI yet'}</span>
        </div>
        <button className="ph-ico" onClick={p.onLook} aria-label={p.look === 'orb' ? 'Show the humanoid' : 'Show the orb'}>
          {p.look === 'orb' ? <PersonStanding size={22} /> : <Orbit size={22} />}
        </button>
        <button className="ph-ico" onClick={() => p.onSheet('chat')} aria-label="Chat and activity">
          <MessageSquareText size={22} />
        </button>
        <button className={`ph-ico ${p.update ? 'ph-dot' : ''}`} onClick={p.onSettings} aria-label={p.update ? 'Settings, an update is ready' : 'Settings'}>
          <Settings2 size={22} />
        </button>
      </header>

      <button className="ph-core" onClick={p.onCore} aria-label={phase === 'idle' ? 'Start talking' : phase === 'listening' ? 'Stop listening' : 'Interrupt'}>
        <svg viewBox="0 0 400 400" aria-hidden>
          <circle cx="200" cy="200" r="190" strokeWidth="6" strokeDasharray="1 8.95" />
          <circle cx="200" cy="200" r="176" strokeWidth="1.5" strokeDasharray="120 1000" className="arc" />
        </svg>
        <svg className="ph-ring" viewBox="0 0 400 400" aria-hidden>
          <circle cx="200" cy="200" r="194" strokeWidth="5" strokeDasharray="1 9.16" />
          <g><circle cx="200" cy="200" r="182" pathLength="100" strokeWidth="1.5" strokeDasharray="22 11.33" /></g>
          <g className="back"><circle cx="200" cy="200" r="168" pathLength="100" strokeWidth="3" strokeDasharray="6 44" /></g>
        </svg>
        {p.orb}
      </button>

      {(head || note) && (
        <section className="ph-say" aria-live="polite">
          <p className="ph-state">{(phase === 'speaking' || phase === 'listening') && <Wave />}{state}</p>
          {head && <p translate="no" className={`ph-head ph-${size} ${waiting ? 'ph-wait' : ''}`}>{head}</p>}
          {note && <p className="ph-note" role="status">{note}</p>}
        </section>
      )}

      {showing && <Windows items={shown} away={away} onClose={p.onCloseWindows} />}

      {!talked && !p.vision && (
        <div className="ph-ideas">
          {!onIos() && (
            <>
              <button onClick={p.onPilot}><Crosshair size={16} aria-hidden /> Pilot: I use your phone for you</button>
              <button onClick={() => (p.onDraft(TEACH), document.getElementById('ph-input')?.focus())}><GraduationCap size={16} aria-hidden /> Teach me a task</button>
            </>
          )}
          {IDEAS.map(([Icon, say]) => <button key={say} onClick={() => p.onAsk(t(say))}><Icon size={17} aria-hidden /> {say}</button>)}
          <button onClick={p.onVision}><Camera size={17} aria-hidden /> Ask about what you see</button>
        </div>
      )}

      <form className={`ph-dock ph-dock-${phase}`} onSubmit={submit}>
        <button type="button" className={`ph-ico ${p.vision ? 'on' : ''}`} onClick={p.onVision} aria-pressed={p.vision} aria-label={p.vision ? 'Close the camera' : 'Open the camera'}>
          <Camera size={22} />
        </button>
        {!onIos() && (
          <button type="button" className={`ph-ico ${p.pilot ? 'on' : ''}`} onClick={p.onPilot} aria-pressed={p.pilot} aria-label={p.pilot ? 'Switch Pilot off' : 'Switch Pilot on'}>
            <Crosshair size={22} />
          </button>
        )}
        <label className="sr-only" htmlFor="ph-input">Message Reaper</label>
        <input id="ph-input" value={p.draft} onChange={(e) => p.onDraft(e.target.value)} placeholder={p.pilot ? 'What should I do?' : p.vision ? 'Ask about this' : 'Ask Reaper'} autoComplete="off" enterKeyHint="send" />
        {typed ? (
          <button type="submit" className="ph-go" aria-label="Send" onTouchEnd={submit}><ArrowUp size={24} /></button>
        ) : (
          <button type="button" className="ph-go" onClick={p.onCore} aria-label={busy ? 'Stop' : phase === 'listening' ? 'Stop listening' : 'Talk'}>
            {busy ? <Square size={18} fill="currentColor" /> : phase === 'listening' ? <span className="ph-bars" aria-hidden><i /><i /><i /><i /></span> : <Mic size={24} />}
          </button>
        )}
      </form>

      {sheet && (
        <div className="ph-scrim" onClick={() => p.onSheet(null)}>
          <section className="ph-sheet" role="dialog" aria-label="Chat and activity" onClick={(e) => e.stopPropagation()}>
            <header>
              <div className="ph-tabs" role="tablist">
                {tabs.map((tab) => (
                  <button key={tab} role="tab" aria-selected={sheet === tab} onClick={() => p.onSheet(tab)}>
                    {TABS[tab]}
                  </button>
                ))}
              </div>
              <button className="ph-ico" onClick={() => p.onSheet(null)} aria-label="Close"><X size={22} /></button>
            </header>
            <div className="ph-body" ref={chatRef} role="tabpanel">
              {sheet === 'chat' &&
                (log.length ? (
                  log.map((l, i) => <p key={i} translate="no" className={`ph-msg ph-${l.role}`}>{l.text || '···'}</p>)
                ) : (
                  <div className="ph-empty"><Skull /><p>Your chats with Reaper show up here.</p></div>
                ))}
              {sheet === 'memory' && <PhoneMemory />}
              {sheet === 'activity' && p.activity}
              {sheet === 'pc' && p.pc}
            </div>
          </section>
        </div>
      )}

      {p.pilotCard && (
        <div className="ph-scrim" onClick={() => p.onPilotCard('close')}>
          <section className="ph-sheet ph-pilot" role="dialog" aria-label="Pilot" onClick={(e) => e.stopPropagation()}>
            <header>
              <h2>{onIos() ? 'No Pilot on the iPhone' : 'Pilot is a premium feature. You get it free.'}</h2>
              <button className="ph-ico" onClick={() => p.onPilotCard('close')} aria-label="Close"><X size={22} /></button>
            </header>
            {onIos() ? (
              <p>Apple lets no app tap or type in other apps, so Reaper can’t use them for you here. It works on Android and on a Windows PC.</p>
            ) : (
              <>
            <p>One person builds this. If it helps you, please give something back: a star costs nothing, a chai is ₹50, a coffee ₹200.</p>
            <div className="ph-give">
              <button onClick={() => void openKeyPage('star')}>⭐ Give a star</button>
              <button onClick={() => p.onPilotCard('coffee')}>☕ Chai or coffee</button>
            </div>
            {p.pilotCard === 'old' ? (
              <p>Pilot needs Android 11 or newer.</p>
            ) : p.pilotCard === 'off' ? (
              <>
                <p>First, allow it once: in Android’s Accessibility settings, open <b>Reaper Pilot</b> and switch it on. Then tap Pilot here again.</p>
                <p className="ph-fine">Is it greyed out? OpenReaper’s App info in Android settings, tap the three dots, then “Allow restricted settings”.</p>
                <button className="ph-start" onClick={() => (p.onPilotCard('close'), void allowPilot())}>Open Android settings</button>
              </>
            ) : (
              <>
                <p className="ph-fine">Pilot sends the words on your screen to the AI you chose. It asks before it sends, buys or deletes, never types passwords, and stays out of banking apps. Stop it with STOP.</p>
                <button className="ph-start" onClick={() => p.onPilotCard('start')}>Start Pilot</button>
                <Lessons onRun={(name) => (p.onPilotCard('close'), p.onAsk(name))} />
              </>
            )}
              </>
            )}
          </section>
        </div>
      )}
    </div>
  );
}

const CSS = `
.jv-phone{--text:#fff3f0;--muted:#cdaea9;--glass:rgba(34,12,12,.62);--edge:color-mix(in srgb,var(--acc) 26%,rgba(255,255,255,.09));--card:linear-gradient(155deg,color-mix(in srgb,var(--acc) 15%,transparent),rgba(255,255,255,.028) 62%),#0e0406;--fill:linear-gradient(150deg,color-mix(in srgb,var(--acc) 84%,var(--warm)),color-mix(in srgb,var(--acc) 72%,#000));--room:radial-gradient(130% 52vh at 88% -8vh,color-mix(in srgb,var(--acc) 30%,transparent),transparent 72%),radial-gradient(110% 40vh at -10% 108%,color-mix(in srgb,var(--acc) 16%,transparent),transparent 70%),#070203;--warm:#ff9a5a;--spring:cubic-bezier(.2,.9,.25,1.15);
  background:#050102;font-family:"Geist Variable",Roboto,system-ui,sans-serif;-webkit-tap-highlight-color:transparent}
.jv-phone .jv-splash{gap:12px;background:#050102;animation:sk-gone 2.5s forwards}
.jv-phone .jv-splash .sk{-webkit-mask:linear-gradient(#000 76%,transparent);mask:linear-gradient(#000 76%,transparent);width:min(74vw,46dvh);margin-bottom:-6px;animation:sk-wake 1.9s both}
.jv-phone .jv-splash .jv-brand{animation:sk-word 1s 1s both}.jv-phone .jv-splash .jv-sub{animation:ph-up .5s 1.25s both}
@keyframes sk-wake{0%{opacity:0;filter:brightness(0);transform:scale(.94)}36%{opacity:1;filter:brightness(.16)}42%{filter:brightness(2.4)}47%{filter:brightness(.25)}55%{filter:brightness(1.9)}72%,100%{filter:none;transform:none}}
@keyframes sk-word{from{opacity:0;letter-spacing:.9em;filter:blur(6px)}}
@keyframes sk-gone{0%,84%{opacity:1;transform:none}99%{opacity:0;transform:scale(1.14)}to{opacity:0;visibility:hidden}}
.jv-phone .jv-splash .jv-brand{font:300 30px/1 "Geist Variable",sans-serif;letter-spacing:.34em;margin-right:-.34em}
.jv-phone .jv-splash .jv-sub{font-family:"Geist Variable",sans-serif}
.jv-phone button:active{opacity:.65}
.jv-phone .jv-grid{display:none}
.ph{position:absolute;inset:0;z-index:1;display:flex;flex-direction:column;
  padding:max(env(safe-area-inset-top),36px) 0 max(env(safe-area-inset-bottom),20px)}
.ph>*{position:relative}
.ph-aura{position:absolute!important;inset:0;z-index:-1;pointer-events:none;overflow:hidden;transition:opacity .8s;opacity:.55}
.ph-aura::before,.ph-aura::after{content:"";position:absolute;width:130vw;height:62vh;left:-15vw;bottom:-34vh;border-radius:50%;will-change:transform;
  background:radial-gradient(closest-side,color-mix(in srgb,var(--acc) 62%,transparent),transparent);animation:ph-drift 13s ease-in-out infinite alternate}
.ph-aura::after{width:90vw;height:44vh;left:35vw;bottom:-26vh;background:radial-gradient(closest-side,color-mix(in srgb,var(--warm) 42%,transparent),transparent);animation:ph-drift 9s ease-in-out infinite alternate-reverse}
.jv-listening .ph-aura,.jv-speaking .ph-aura{opacity:1}
.jv-thinking .ph-aura{opacity:.85}
.jv-thinking .ph-aura::before,.jv-thinking .ph-aura::after{animation-duration:2.4s}
@keyframes ph-drift{from{transform:translate3d(-7%,4%,0) scale(1)}to{transform:translate3d(9%,-7%,0) scale(1.12)}}
.jv-look-humanoid .ph-aura{opacity:.35}
.ph-top{display:flex;align-items:center;gap:8px;padding:8px 12px 8px 22px}
.ph-id{flex:1;min-width:0}
.ph-id b{display:block;font-weight:500;font-size:15px;letter-spacing:.26em}
.ph-id span{display:flex;align-items:center;gap:7px;margin-top:3px;font-size:13px;color:var(--muted)}
.ph-id span::before{content:"";width:7px;height:7px;border-radius:50%;border:1.5px solid var(--muted)}
.ph-id span.on::before{border-color:#4be08a;background:#4be08a}
.ph-ico{flex:none;display:grid;place-items:center;width:48px;height:48px;padding:0;border:0;border-radius:50%;background:none;color:var(--text);transition:background .2s,opacity .12s}
.ph-ico.on{background:var(--text);color:#1a0505}
.ph-dot{position:relative}.ph-dot::after{content:"";position:absolute;top:10px;right:10px;width:9px;height:9px;border-radius:50%;background:color-mix(in srgb,var(--acc) 60%,var(--warm));box-shadow:0 0 0 2px #050102}
.ph-core{align-self:center;flex:0 1000 auto;display:block;width:min(100vw,50dvh);aspect-ratio:1;min-height:22dvh;margin:auto 0 0;padding:0;border:0;background:none;border-radius:50%}
.ph-core .jv-canvas{position:absolute;inset:0;width:100%;height:100%}
/* no taps: as it turns, the ring's square corners reach over the top buttons */
.ph-core svg{pointer-events:none;position:absolute;inset:3%;width:94%;height:94%;fill:none;stroke:var(--acc);opacity:.34;animation:jv-rot 90s linear infinite;transition:opacity .5s}
.ph-core svg .arc{opacity:0;transition:opacity .4s;transform-origin:center;stroke:var(--warm);stroke-linecap:round}
.jv-thinking .ph-core svg{opacity:.8}
.jv-thinking .ph-core svg .arc{opacity:1;animation:jv-rot 1.3s linear infinite}
.jv-orb-skull .ph-core{width:min(132vw,60dvh);border-radius:0}
.jv-orb-skull .ph-core svg:not(.ph-ring){display:none}
.ph-core .ph-ring{display:none;animation:none}.jv-orb-skull .ph-core .ph-ring{display:block;inset:-4% 6% auto;width:88%;height:auto;aspect-ratio:1;opacity:.2;transition:opacity .5s,transform .6s var(--spring)}
.ph-ring circle,.ph-ring g{transform-origin:center}.ph-ring g{animation:jv-rot 46s linear infinite}.ph-ring .back{animation:jv-rot 26s linear infinite reverse;stroke:var(--warm)}
.jv-listening .ph-core .ph-ring{opacity:.62;transform:scale(1.035)}.jv-speaking .ph-core .ph-ring{opacity:.5}.jv-thinking .ph-core .ph-ring{opacity:.8}
.jv-thinking .ph-ring g{animation-duration:3.4s}.jv-thinking .ph-ring .back{animation-duration:2s}.jv-speaking .ph-ring g{animation-duration:18s}
.ph-sheet .ph-tabs{min-width:0}.ph-wave{display:inline-flex;align-items:center;gap:2.5px;height:15px;margin-right:9px;vertical-align:-2px}.ph-wave i{width:2.5px;height:100%;border-radius:2px;background:color-mix(in srgb,var(--acc) 72%,#fff);animation:ph-bar .52s ease-in-out infinite alternate;transform:scaleY(.25)}
.ph-wave i:nth-child(2){animation-delay:-.35s}.ph-wave i:nth-child(3){animation-delay:-.12s}.ph-wave i:nth-child(4){animation-delay:-.47s}.ph-wave i:nth-child(5){animation-delay:-.22s}
.jv-phone button{transition:transform .18s var(--spring),filter .18s}.jv-phone button:not(.ph-core):active{transform:scale(.965);filter:brightness(1.18)}
.ph-memory{margin:0;padding:0;list-style:none;display:flex;flex-direction:column;gap:9px}.ph-memory li{display:flex;align-items:center;gap:8px;padding:6px 6px 6px 18px;border:1px solid var(--edge);border-radius:20px;background:var(--card);font-size:16px;line-height:1.4}.ph-memory span{flex:1;min-width:0;overflow-wrap:anywhere}.ph-memory .ph-ico{color:var(--muted)}
.ph-about{margin:0 0 4px;font-size:14px;line-height:1.45;color:var(--muted)}
.ph-empty .sk{display:block;width:150px;margin:0 auto 6px;opacity:.85}.ph-empty p{margin:0}
.ph-ideas button svg{flex:none;color:color-mix(in srgb,var(--acc) 62%,#fff)}.ph-ideas button:first-child{border-color:transparent;background:var(--fill);font-weight:500}.ph-ideas button:first-child svg{color:#fff}
.jv-look-humanoid .ph-core{opacity:0;flex:1 1 auto;height:0}
.jv-look-humanoid .ph::after{content:"";position:absolute;inset:auto 0 0;height:52%;z-index:-1;background:linear-gradient(transparent,rgba(5,1,2,.92) 62%);pointer-events:none}
.ph-say{flex:0 1 auto;min-height:0;display:flex;flex-direction:column;align-items:center;padding:4px 26px 18px;margin-bottom:auto;text-align:center}
.jv-look-humanoid .ph-say{margin-bottom:0}
.ph-state{margin:0 0 10px;font-size:14px;color:var(--muted)}
.jv-listening .ph-state,.jv-speaking .ph-state{color:color-mix(in srgb,var(--acc) 45%,#fff)}
.ph-head{margin:0;padding-bottom:.1em;max-width:34ch;min-height:0;overflow-y:auto;overflow-wrap:anywhere;text-wrap:balance;font-weight:300;letter-spacing:-.02em;color:var(--text);scrollbar-width:none;animation:ph-up .5s var(--spring)}
.ph-l{font-size:33px;line-height:1.16}.ph-m{font-size:23px;line-height:1.32;letter-spacing:-.01em}.ph-s{max-height:30dvh;font-size:18px;line-height:1.45;font-weight:400;letter-spacing:0;text-wrap:pretty}
.ph-wait{background:linear-gradient(100deg,rgba(255,243,240,.62) 35%,#fff 50%,rgba(255,243,240,.62) 65%) 0/260% 100%;-webkit-background-clip:text;background-clip:text;color:transparent;animation:ph-shine 1.7s linear infinite}
@keyframes ph-shine{from{background-position:130% 0}to{background-position:-30% 0}}
@keyframes ph-up{from{opacity:0;transform:translateY(14px)}}
.ph-note{margin:14px 0 0;padding:10px 16px;border-radius:16px;background:var(--glass);font-size:14px;line-height:1.45;color:var(--text)}
.ph-ideas{flex:none;display:flex;gap:8px;overflow-x:auto;padding:0 16px 14px;scrollbar-width:none;scroll-snap-type:x proximity;scroll-padding:16px}
.ph-ideas button,.pv-asks button{flex:none;display:inline-flex;align-items:center;gap:8px;height:48px;padding:0 18px;border:1px solid var(--edge);border-radius:24px;background:var(--glass);color:var(--text);font:400 15px "Geist Variable",sans-serif;scroll-snap-align:start}
.ph-dock{flex:none;display:flex;align-items:center;gap:4px;margin:0 14px 6px;padding:7px;border-radius:36px;background:var(--glass);backdrop-filter:blur(22px) saturate(1.5);box-shadow:inset 0 1px 0 rgba(255,255,255,.16),inset 0 0 0 1px var(--edge),0 12px 40px rgba(0,0,0,.5)}
.ph-dock::before{content:"";position:absolute;inset:-14px 6%;z-index:-1;border-radius:50px;background:linear-gradient(90deg,var(--acc),var(--warm),var(--acc)) 0/200% 100%;filter:blur(24px);opacity:.16;transition:opacity .5s;animation:ph-flow 5s linear infinite}
.ph-dock-listening::before,.ph-dock-speaking::before{opacity:.45}
.ph-dock-thinking::before{opacity:.5;animation-duration:1.4s}
@keyframes ph-flow{to{background-position:200% 0}}
.ph-dock input{flex:1;min-width:0;height:56px;padding:0 6px;border:0;background:none;color:var(--text);font:400 17px "Geist Variable",sans-serif}
.ph-dock input:focus-visible{outline:none!important}
.ph-dock:focus-within{box-shadow:inset 0 0 0 1.5px color-mix(in srgb,var(--acc) 70%,#fff),0 12px 40px rgba(0,0,0,.5)}
.ph-dock input::placeholder{color:var(--muted);opacity:1}
.ph-go{flex:none;display:grid;place-items:center;width:56px;height:56px;padding:0;border:0;border-radius:50%;color:#fff;background:linear-gradient(150deg,color-mix(in srgb,var(--acc) 78%,var(--warm)),color-mix(in srgb,var(--acc) 72%,#000));box-shadow:inset 0 1px 1px rgba(255,255,255,.4);transition:border-radius .35s var(--spring)}
.ph-dock-thinking .ph-go,.ph-dock-speaking .ph-go{border-radius:19px}
.ph-bars{display:flex;align-items:center;gap:4px;height:24px}
.ph-bars i{width:4px;height:100%;border-radius:2px;background:#fff;transform:scaleY(.3);animation:ph-bar .8s ease-in-out infinite alternate}
.ph-bars i:nth-child(2){animation-delay:-.5s}.ph-bars i:nth-child(3){animation-delay:-.2s}.ph-bars i:nth-child(4){animation-delay:-.7s}
@keyframes ph-bar{to{transform:scaleY(1)}}
.ph-scrim{position:absolute!important;inset:0;z-index:5;display:flex;align-items:flex-end;background:rgba(0,0,0,.6);animation:jv-fade .2s}
.ph-sheet{display:flex;flex-direction:column;width:100%;height:78dvh;border-radius:32px 32px 0 0;background:var(--room);box-shadow:inset 0 1px 0 rgba(255,255,255,.14);animation:ph-rise .42s cubic-bezier(.2,.9,.25,1)}
@keyframes ph-rise{from{transform:translateY(100%)}}
.ph-sheet>header{display:flex;align-items:center;justify-content:space-between;padding:14px 12px 10px 16px}
.ph-tabs{display:flex;padding:4px;border-radius:28px;background:rgba(255,255,255,.07)}
.ph-tabs button{min-height:48px;padding:0 17px;border:0;border-radius:24px;background:none;color:var(--muted);font:500 15px "Geist Variable",sans-serif;transition:background .25s,color .25s}
.ph-tabs button[aria-selected=true],.ph-tabs button[aria-pressed=true]{background:var(--fill);color:#fff;box-shadow:inset 0 1px 1px rgba(255,255,255,.35),0 4px 18px color-mix(in srgb,var(--acc) 34%,transparent)}
.ph-body{flex:1;min-height:0;overflow-y:auto;overscroll-behavior:contain;display:flex;flex-direction:column;gap:10px;padding:8px 18px max(env(safe-area-inset-bottom),24px)}
.ph-msg{flex:none;margin:0;max-width:86%;font-size:16px;line-height:1.5;overflow-wrap:anywhere}
.ph-msg.ph-user{align-self:flex-end;padding:11px 16px;border-radius:22px 22px 6px 22px;background:var(--fill);color:#fff}
.ph-msg.ph-ultron{align-self:flex-start;padding:11px 16px;border:1px solid var(--edge);border-radius:22px 22px 22px 6px;background:var(--card)}
.ph-msg.ph-system{align-self:center;text-align:center;font-size:14px;color:var(--muted)}
.ph-pilot{height:auto;max-height:86dvh;overflow-y:auto;gap:14px;padding-bottom:max(env(safe-area-inset-bottom),24px)}
.ph-pilot h2{margin:0;font:500 21px/1.3 "Geist Variable",sans-serif}
.ph-pilot p{margin:0;padding:0 16px;font-size:16px;line-height:1.5}.ph-pilot .ph-fine{font-size:14px;color:var(--muted)}
.ph-give{display:flex;gap:8px;padding:0 16px}
.ph-give button{flex:1;height:48px;border:1px solid var(--edge);border-radius:24px;background:var(--glass);color:var(--text);font:500 15px "Geist Variable",sans-serif}
.ph-start{flex:none;height:54px;margin:0 16px;border:0;border-radius:27px;background:var(--text);color:#1a0505;font:600 17px "Geist Variable",sans-serif}
.ph-lessons{padding:0 16px}.ph-lessons h3{margin:6px 0;font:500 17px "Geist Variable",sans-serif}
.ph-lessons summary{min-height:48px;display:flex;align-items:center;font-size:16px;overflow-wrap:anywhere}.ph-lessons summary::after{content:"+";margin-left:auto;padding-left:12px;font-size:22px;color:var(--muted)}.ph-lessons details[open]>summary::after{content:"–"}
.ph-lessons ol{list-style:decimal;margin:0 0 12px;padding-left:22px;font-size:15px;line-height:1.6;color:var(--muted)}.ph-lessons .ph-give{padding:0 0 12px}.ph-lessons .ph-give button{display:inline-flex;align-items:center;justify-content:center;gap:8px}
.ph-empty{margin:auto;max-width:28ch;text-align:center;font-size:16px;line-height:1.5;color:var(--muted)}
.ph-body .jv-feed{max-height:none;gap:16px}
.ph-body .jv-feed b,.ph-body .jv-feed time,.ph-body .jv-meter span,.ph-body .jv-meter b,.ph-body dt{font-family:"Geist Variable",sans-serif;font-size:14px;letter-spacing:0;text-transform:none}
.ph-body .jv-feed b{color:var(--text)}.ph-body .jv-feed span{font-size:14px}
.ph-body .jv-meters{grid-template-columns:1fr;gap:18px}
.ph-body dl{display:grid;grid-template-columns:auto 1fr;gap:12px;margin:10px 0 0;font-size:15px}
.ph-body dt{color:var(--muted)}.ph-body dd{margin:0;text-align:right;overflow-wrap:anywhere}
.ph-seeing .ph-core,.ph-seeing .ph-aura,.ph-seeing .ph-top{display:none}
.ph-seeing{pointer-events:none;justify-content:flex-end}.ph-seeing>*{pointer-events:auto}
.ph-seeing .ph-say{margin:0 14px 78px;padding:16px 20px;border-radius:26px;background:rgba(14,4,4,.78);text-align:left;align-items:flex-start}
.ph-seeing .ph-head{max-width:none;font-size:18px;line-height:1.42;font-weight:400;letter-spacing:0;max-height:30dvh;text-wrap:pretty}
.ph-seeing .ph-note{margin:0;padding:0;background:none}
.jv-phone .jv-drawer{width:100%;border:0;background:#0d0404;gap:22px;padding:max(env(safe-area-inset-top),36px) 20px max(env(safe-area-inset-bottom),28px)}
.jv-phone .jv-drawer h2{font:400 28px/1 "Geist Variable",sans-serif;letter-spacing:-.02em;text-transform:none;color:var(--text)}
.jv-phone .jv-drawer label,.jv-phone .jv-drawer fieldset{font-size:15px}
.jv-phone .jv-drawer legend{font-size:18px;font-weight:500;color:var(--text);margin-bottom:12px}
.jv-phone .jv-drawer select,.jv-phone .jv-drawer label>input:not([type]),.jv-phone .jv-drawer label>input[type=password]{width:100%;min-width:0;height:52px;padding:0 14px;border:1px solid var(--edge);border-radius:16px;background:#1d0b0b;color:var(--text);font:400 16px "Geist Variable",sans-serif}
.jv-phone .jv-drawer .jv-icon{width:48px;height:48px;border-radius:50%;border:0;background:rgba(255,255,255,.08)}
.jv-phone .jv-drawer .jv-reset{height:52px;border-radius:26px;border-color:var(--edge);color:var(--text);font:500 15px "Geist Variable",sans-serif}
.jv-phone .pl-mode button{flex:1}
.jv-phone [role=switch]{appearance:none;flex:none;position:relative;width:56px;height:32px;margin:0;border-radius:16px;background:rgba(255,255,255,.16);transition:background .2s}
.jv-phone [role=switch]::before{content:"";position:absolute;inset:-8px}
.jv-phone [role=switch]::after{content:"";position:absolute;left:4px;top:4px;width:24px;height:24px;border-radius:50%;background:var(--text);transition:transform .2s}
.jv-phone [role=switch]:checked{background:var(--acc)}.jv-phone [role=switch]:checked::after{transform:translateX(24px)}
.jv-phone .jv-go{border-color:transparent!important;background:var(--fill)!important;color:#fff!important}
.jv-phone .jv-drawer .jv-go{display:flex;align-items:center;justify-content:center;gap:10px}
.jv-phone .jv-drawer details{display:flex;flex-direction:column;gap:14px;border-top:1px solid var(--edge)}
.jv-phone .jv-drawer details>*{margin-bottom:14px}.jv-phone .jv-drawer details .jv-reset{width:100%}
.jv-phone .jv-drawer summary{min-height:48px;display:flex;align-items:center;margin:0;color:var(--text)}
.jv-phone .jv-drawer summary::after{content:"+";margin-left:auto;font-size:24px;font-weight:300;color:var(--muted)}.jv-phone .jv-drawer details[open]>summary::after{content:"–"}
.jv-phone .jv-drawer .jv-hint{font-size:15px;line-height:1.45}
.jv-phone .jv-swatches{justify-content:space-between;gap:4px}
.ph-ideas::-webkit-scrollbar,.ph-head::-webkit-scrollbar,.pv-asks::-webkit-scrollbar{display:none}
@media (min-width:700px) and (min-height:700px){.ph-ideas{flex-wrap:wrap;justify-content:center;max-width:820px;margin-inline:auto}}
@media (min-height:760px) and (max-width:699px){.ph-ideas{display:grid;grid:auto auto/auto-flow max-content;justify-content:start}}
@media (max-height:640px) and (orientation:portrait){.ph-ideas{display:none}.ph-l{font-size:24px}} /* the keyboard is open */
/* iPad: more room, so bigger words and a dock that stays in reach */
@media (min-width:700px){.ph-l{font-size:44px}.ph-m{font-size:29px}.ph-s{font-size:21px}.ph-state{font-size:16px}
  .ph-dock{width:calc(100% - 28px);max-width:720px;margin-inline:auto}.ph-ideas{justify-content:safe center}
  .ph-sheet{max-width:720px;margin-inline:auto}}
/* On its side: Reaper on the left, everything else beside it */
@media (orientation:landscape) and (min-width:560px){
  .ph:not(.ph-seeing){display:grid;grid-template:auto minmax(0,1fr) auto auto/minmax(0,46%) minmax(0,1fr);
    padding:max(env(safe-area-inset-top),10px) max(env(safe-area-inset-right),10px) max(env(safe-area-inset-bottom),10px) env(safe-area-inset-left)}
  .ph:not(.ph-seeing)>:not(.ph-aura,.ph-scrim){grid-column:2}
  .ph:not(.ph-seeing)>.ph-core{grid-column:1;grid-row:1/-1;min-height:0;place-self:center;width:min(44vw,86dvh);margin:0}
  .jv-orb-skull .ph:not(.ph-seeing)>.ph-core{place-self:end center;width:min(62vw,100dvh);margin-bottom:calc(-1*max(env(safe-area-inset-bottom),10px))}
  .jv-look-humanoid .ph:not(.ph-seeing)>.ph-core{height:100%;width:100%}
  .jv-look-humanoid .ph::after{display:none}
  .jv-look-humanoid .jv-humanoid{right:50%;-webkit-mask:linear-gradient(90deg,#000 80%,transparent);mask:linear-gradient(90deg,#000 80%,transparent)}
  .ph:not(.ph-seeing)>.ph-say{grid-row:2;justify-content:center;margin:0;padding:4px 22px 12px;overflow:hidden}
  .ph:not(.ph-seeing)>.ph-ideas{grid-row:3}
  .ph:not(.ph-seeing)>.ph-dock{grid-row:4}
  .ph-s{max-height:52dvh}
  .ph-sheet{height:100%;max-width:560px;margin:0 0 0 auto;border-radius:32px 0 0 32px;padding-right:env(safe-area-inset-right)}
  .jv-phone .jv-drawer{padding-left:max(env(safe-area-inset-left),20px);padding-right:max(env(safe-area-inset-right),20px)}
}
@media (orientation:landscape) and (max-height:520px){.ph-l{font-size:26px}.ph-m{font-size:20px}.ph-s{font-size:17px}.ph-dock input{height:46px}.ph-go{width:46px;height:46px}}
@media (orientation:landscape) and (max-height:520px){.ph-seeing .ph-say{align-self:flex-end;width:min(32vw,300px);max-height:42dvh;margin:0 max(env(safe-area-inset-right),14px) 74px 0;padding:12px 16px}.ph-seeing .ph-head{font-size:15px;max-height:none}}
@media (orientation:landscape) and (max-height:300px){.ph-ideas{display:none}} /* on its side with the keyboard open */
@media (orientation:landscape) and (max-height:150px){.ph-top{display:none!important}}
@media (prefers-reduced-motion:reduce){.ph *,.ph *::before,.ph *::after{animation:none!important}.ph-wait{background:none;color:var(--text)}}
`;
