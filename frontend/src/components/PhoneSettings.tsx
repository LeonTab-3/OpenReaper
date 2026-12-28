/** @jsxImportSource @/i18n */
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { ArrowLeft, AudioLines, ChevronRight, CircleHelp, ExternalLink, Heart, KeyRound, MessageSquareText, Monitor, Palette, PersonStanding, Radio, type LucideIcon, Volume2, FolderCode } from 'lucide-react';
import { cloudNames, errorText, NAMES, openKeyPage, pcKeys, restOwn } from '../lib/brain';
import { nameTyped } from '../lib/callMe';
import { firstAi, readyAis, withFirst, type FirstAi } from '../lib/firstAi';
import type { PhoneLink } from '../lib/phone';
import { onAndroid, onIos } from '../lib/platform';
import { t } from '../i18n/translate';
import { useWide } from '../lib/useWide';
import { Skull } from './Skull';
import { phoneNotes, type Notes } from '../lib/releaseNotes';
import type { Settings } from '../pages/ReaperPage';
import { OtherAi, PhoneLinkSettings } from './PhoneLink';
import { GemmaStep, KeyStep, SETUP_CSS, useGemma } from './PhoneSetup';
import { PhoneEverywhere } from './PhoneEverywhere';
import { PhoneProjects } from './PhoneProjects';
import { UpdateRow, type UpdateState } from './PhoneUpdate';

/**
 * Settings on the phone, laid out like Android's own: a short menu with the current value under
 * each name, every topic on its own page, and "About and help" last. The PC keeps its drawer.
 */
export type SettingsPage = 'menu' | 'ai' | 'gemma' | 'other' | 'pc' | 'voice' | 'talk' | 'look' | 'support' | 'about' | 'help' | 'notes' | 'everywhere' | 'projects';
const PARENT: Partial<Record<SettingsPage, SettingsPage>> = { gemma: 'ai', other: 'ai', help: 'about', notes: 'about' };
/** Where "back" goes; null closes Settings. */
export const pageBefore = (page: SettingsPage): SettingsPage | null => (page === 'menu' ? null : PARENT[page] ?? 'menu');

const TITLES: Record<SettingsPage, string> = {
  menu: 'Settings',
  ai: 'AI and keys',
  gemma: 'AI on this phone',
  other: 'Another AI',
  pc: 'Your PC',
  voice: 'Voice and language',
  talk: 'Conversation',
  look: 'Look and theme',
  support: 'Support OpenReaper',
  about: 'About and help',
  help: 'What you can say',
  notes: 'What’s new',
  everywhere: 'Reaper everywhere',
  projects: 'My projects',
};
const LANGS: Record<Settings['lang'], string> = {
  'en-IN': 'English (India)',
  'en-GB': 'English (UK)',
  'en-US': 'English (US)',
  'de-DE': 'Deutsch',
  'hi-IN': 'Hindi',
  'pt-BR': 'Português (Brasil)',
};
type LookId = Settings['orb'] | 'humanoid';
const LOOKS: [LookId, string, string][] = [
  ['skull', 'Skull', 'The red skull in a black hoodie. It talks along'],
  ['neural', 'Neural orb', 'The red orb that reacts to everything. Reaper’s own'],
  ['classic', 'Web orb', 'A glowing web. Lighter, for older phones'],
  ['humanoid', 'Humanoid', 'The hologram, full screen'],
];
const lookOf = (s: Settings): LookId => (s.look === 'humanoid' ? 'humanoid' : s.orb);
const BUSINESS_HELP = 'Build a business';
const PILOT_HELP = 'Let it use your apps';
const HELP: [title: string, text: string, say?: string][] = [
  ['Talk to it', 'Tap the orb and speak, or type below.', 'What’s the weather in Pune?'],
  [BUSINESS_HELP, 'Say your budget and Reaper builds the plan in 60 seconds: idea, brand, shop, suppliers, ads and numbers.', 'Build me a business with 500 euros'],
  ['Show me', 'Reaper opens windows with facts, lists and comparisons. Weather, news, dates and research open some too.', 'Show me the planets'],
  ['Build something', 'A website, a game or a script. Code and pictures land in your own folder.', 'Build me a website about dogs'],
  ['Start the day', 'Calendar, reminders, weather and news in one go.', 'Good morning, my briefing'],
  ['Research', 'Reaper searches several times and sums up what it finds.', 'Research the best e-bikes'],
  ['Quick commands', 'Alarms, timers, music, volume, calls and opening apps work at once, without an AI key.', 'Set a timer for 10 minutes'],
  ['In your own words', 'You don’t need the exact command. Dates, messages, the way somewhere, brightness and the clipboard work too.', 'I have to get up at six tomorrow'],
  ['Show it something', 'Tap the camera, point it at a menu, a plant or a page, and ask.', 'Translate this'],
  [PILOT_HELP, 'Tap the crosshair and say the task. Pilot asks before it posts, sends, buys or deletes, and STOP ends it.', 'Open the calculator and work out 5 plus 4'],
  ['Memory', 'It keeps what you tell it on this phone.', 'Remember that I park on level 3'],
  ['Change the look', 'Tap the figure at the top, or say it.', 'Humanoid mode'],
  ['With your PC', 'When it’s linked, your PC gets the commands. Add “on my phone” to do them here.', 'Set an alarm for 7 on my phone'],
];

type Props = {
  page: SettingsPage;
  onPage: (p: SettingsPage | null) => void;
  settings: Settings;
  update: (patch: Partial<Settings>) => void;
  onReset: () => void;
  onLook: (look: Settings['look'], orb: Settings['orb']) => void;
  accents: Record<Settings['accent'], { label: string; c: string }>;
  pcVoices: readonly (readonly [id: string, name: string])[];
  phoneVoices: SpeechSynthesisVoice[];
  link: PhoneLink;
  linked: boolean; // the PC answers right now
  onLink: (l: PhoneLink) => void;
  onSave: (l: PhoneLink) => void;
  onScan: () => void;
  onForget: () => void;
  adhd: boolean | null; // null: kept on the PC, which isn't there
  onAdhd: (on: boolean) => void;
  onSupport: () => void;
  onTry: () => void; // hear the voice as it is set
  updates: UpdateState;
};

export function PhoneSettings(p: Props) {
  const { page, onPage: go, settings: s, update, link } = p;
  const gemma = useGemma();
  const ownReady = gemma?.state === 'ready' && !link.ownOff;
  const ais = readyAis(link, pcKeys(), ownReady);
  const wide = useWide();
  const title = useRef<HTMLHeadingElement>(null);
  const body = useRef<HTMLElement>(null);
  useEffect(() => {
    if (body.current) body.current.scrollTop = 0;
    title.current?.focus({ preventScroll: true }); // a screen reader says where you are
  }, [page]);

  const clouds = cloudNames(link);
  const version = p.updates.mine.split('-')[0];
  const found = p.updates.update?.version;
  const male = s.kokoroVoice[1] === 'm';
  const voiceName = !p.linked || s.engine !== 'browser' ? (male ? 'Male' : 'Female') : 'Phone voice';

  const at = (to: SettingsPage) => ({ here: wide && (page === to || pageBefore(page) === to), onClick: () => go(to) });
  const menu = (
    <>
      <Card>
        <Row icon={KeyRound} name="AI and keys" now={(ownReady && (onIos() || onAndroid()) ? [t('My own AI'), ...clouds] : clouds).join(', ') || (gemma?.state === 'ready' ? 'Gemma on this phone' : (onIos() || onAndroid()) ? 'Get my own AI' : 'Add a free key')} {...at('ai')} />
        <Row icon={Monitor} name="Your PC" now={link.standalone ? 'Not used' : p.linked ? 'Linked' : link.address && link.key ? 'Not answering' : 'Not linked yet'} {...at('pc')} />
      </Card>
      <Card>
        <Row icon={AudioLines} name="Voice and language" now={`${t(voiceName)}, ${LANGS[s.lang]}`} {...at('voice')} />
        <Row icon={MessageSquareText} name="Conversation" now={`${t(s.replyStyle === 'short' ? 'Short replies' : 'Detailed replies')}${s.callMe ? t(', calls you {}', s.callMe) : ''}`} {...at('talk')} />
        {onIos() && <Row icon={FolderCode} name="My projects" now="Websites, games and code Reaper built for you" {...at('projects')} />}
        {onIos() && <Row icon={Radio} name="Reaper everywhere" now="Listens when the app is closed, flips switches, works every app" {...at('everywhere')} />}
        <Row icon={Palette} name="Look and theme" now={`${t(LOOKS.find(([l]) => l === lookOf(s))?.[1] ?? '')}, ${t(p.accents[s.accent].label)}`} {...at('look')} />
      </Card>
      <Card>
        <Row icon={Heart} name="Support OpenReaper" now="By LeonTabasco. Free, without ads" {...at('support')} />
        <Row icon={CircleHelp} name="About and help" now={found ? t('Version {} is ready for you', found) : `Version ${version}`} dot={!!found} {...at('about')} />
      </Card>
    </>
  );
  const hero = <Hero version={version} chips={[clouds[0] ?? (gemma?.state === 'ready' ? ((onIos() || onAndroid()) ? t('My own AI') : 'Gemma') : ''), p.linked ? t('Linked') : t('On this phone'), LANGS[s.lang]].filter(Boolean)} />;
  const deep = pageBefore(page) !== 'menu' && page !== 'menu'; // a page inside a page

  return (
    <aside ref={body} className={`jv-drawer ps ${wide ? 'ps-wide' : ''}`} role="dialog" aria-modal="true" aria-label={TITLES[page]}>
      <style>{SETUP_CSS + CSS}</style>
      {wide && (
        <nav className="ps-side" aria-label="Settings">
          <header className="ps-head">
            <button className="ph-ico" onClick={() => go(null)} aria-label="Close settings"><ArrowLeft size={24} /></button>
            <h2 ref={page === 'menu' ? title : undefined} tabIndex={-1}>Settings</h2>
          </header>
          {menu}
        </nav>
      )}
      {!(wide && page === 'menu') && (
        <header className="ps-head">
          {(!wide || deep) && <button className="ph-ico" onClick={() => go(pageBefore(page))} aria-label={page === 'menu' ? 'Close settings' : 'Back'}><ArrowLeft size={24} /></button>}
          <h2 id="ps-title" ref={title} tabIndex={-1}>{TITLES[page]}</h2>
        </header>
      )}
      <div className="ps-page" key={page}>
        {page === 'menu' && (wide ? hero : <>{hero}{menu}</>)}

        {page === 'ai' && (
          <>
            {ais.length > 1 && (
              <>
                <Pick<FirstAi | ''> name="Answers first" now={firstAi(link, pcKeys(), ownReady) ?? ''} from={ais.map((a) => [a, a === 'own' ? 'My own AI' : NAMES[a]])} onPick={(a) => a && p.onSave(withFirst(link, a))} />
                <p className="jv-hint">The others step in when the first one can’t answer.</p>
              </>
            )}
            <div className="pu ps-pu"><KeyStep link={link} onSave={p.onSave} /></div>
            <Card>
              <Row name={(onIos() || onAndroid()) ? 'My own AI' : 'Gemma on this phone'} now={gemma?.state === 'ready' && link.ownOff ? 'Switched off' : gemma?.state === 'ready' ? 'Ready, works without internet' : (onIos() || onAndroid()) ? 'Private and free, no key' : 'Private and free, no key. 2.5 GB'} onClick={() => go('gemma')} />
              {(onIos() || onAndroid()) && gemma?.state === 'ready' && <Switch name="Own AI on" now="Off: it stays on the phone but never answers and uses no memory. Then only your keys answer." on={!link.ownOff} onFlip={(on) => (p.onSave({ ...link, ownOff: !on }), on || void restOwn())} />}
              <Row name="Another AI" now={link.cloudKey ? 'Key added' : 'Any service with an OpenAI-style address'} onClick={() => go('other')} />
            </Card>
          </>
        )}
        {page === 'gemma' && <div className="pu ps-pu"><GemmaStep link={link} gemma={gemma} onSave={p.onSave} /></div>}
        {page === 'other' && <OtherAi link={link} onChange={p.onLink} onSave={p.onSave} />}

        {page === 'pc' && (
          <>
            <PhoneLinkSettings link={link} linked={p.linked} onChange={p.onLink} onSave={p.onSave} onScan={p.onScan} onForget={p.onForget} />
            {p.linked && (
              <label>
                Your PC answers with
                <select value={s.model} onChange={(e) => update({ model: e.target.value as Settings['model'] })}>
                  <option value="ultron-free">Cloud first (fast, free)</option>
                  <option value="qwen3.5:2b">Its own AI only (private, slower)</option>
                </select>
              </label>
            )}
          </>
        )}

        {page === 'voice' && (
          <>
            <label>
              Language you speak
              <select value={s.lang} onChange={(e) => update({ lang: e.target.value as Settings['lang'] })}>
                {(Object.keys(LANGS) as Settings['lang'][]).map((l) => <option key={l} value={l}>{LANGS[l]}</option>)}
              </select>
            </label>
            {p.linked && (
              <label>
                Voice engine
                <select value={s.engine} onChange={(e) => update({ engine: e.target.value as Settings['engine'] })}>
                  <option value="ultron">Reaper (deep, metallic)</option>
                  <option value="browser">Phone voice (instant)</option>
                  <option value="kokoro">Kokoro (your PC, about 3 s per sentence)</option>
                </select>
              </label>
            )}
            {!p.linked ? (
              <Pick name="Voice" now={male ? 'bm_george' : 'bf_emma'} from={[['bm_george', 'Male'], ['bf_emma', 'Female']]} onPick={(v) => update({ kokoroVoice: v })} />
            ) : s.engine === 'browser' ? (
              <label>
                Voice
                <select value={s.browserVoice} onChange={(e) => update({ browserVoice: e.target.value })}>
                  <option value="">Auto (best British voice)</option>
                  {p.phoneVoices.filter((v) => /^en/i.test(v.lang)).map((v) => <option key={v.name} value={v.name}>{v.name} · {v.lang}</option>)}
                </select>
              </label>
            ) : (
              <label>
                Voice
                <select value={s.kokoroVoice} onChange={(e) => update({ kokoroVoice: e.target.value })}>
                  {p.pcVoices.map(([id, name]) => <option key={id} value={id}>{name}</option>)}
                </select>
              </label>
            )}
            {onIos() && !p.linked && <p className="jv-hint">Male is Reaper’s own voice. It is made on this phone and works without internet.</p>}
            <label>
              <span>Speaking speed <output>{s.rate.toFixed(2)}×</output></span>
              <input type="range" min="0.7" max="1.5" step="0.05" value={s.rate} style={{ '--at': `${((s.rate - 0.7) / 0.8) * 100}%` } as CSSProperties} onChange={(e) => update({ rate: Number(e.target.value) })} />
            </label>
            {!p.linked && <button className="jv-reset jv-go" onClick={p.onTry}><Volume2 size={19} aria-hidden /> Hear the voice</button>}
            {onIos() && !p.linked && (
              <Card>
                <Switch name="Always listen" now="Say “Reaper” or “Jarvis”, also when another app is open or the screen is off. The orange dot shows the microphone is on, and it needs more battery. Swiping Reaper away ends it." on={s.autoListen} onFlip={(on) => update({ autoListen: on })} />
              </Card>
            )}
            <Card>
              <Switch name="Say “Reaper” to start" now="Follow-ups within 30 seconds don’t need it" on={s.wakeWord} onFlip={(on) => update({ wakeWord: on })} />
            </Card>
          </>
        )}

        {page === 'everywhere' && <PhoneEverywhere />}
        {page === 'projects' && <PhoneProjects />}

        {page === 'talk' && (
          <>
            <Pick name="Replies" now={s.replyStyle} from={[['short', 'Short'], ['detailed', 'Detailed']]} onPick={(v) => update({ replyStyle: v })} />
            <label>
              Reaper calls you
              <input value={s.callMe} onChange={(e) => update({ callMe: nameTyped(e.target.value) })} maxLength={20} autoCapitalize="words" autoCorrect="off" placeholder={(onIos() || onAndroid()) ? 'Boss' : 'sir'} />
            </label>
            {p.adhd !== null && (
              <Card>
                <Switch name="ADHD mode" now="Short answers, the next step first, one step at a time. Kept on your PC" on={p.adhd} onFlip={p.onAdhd} />
              </Card>
            )}
          </>
        )}

        {page === 'look' && (
          <>
            <fieldset>
              <legend>Your default look</legend>
              <Card>
                {LOOKS.map(([l, name, about]) => (
                  <label key={l} className="ps-row">
                    <i className={`ps-face ${l}`} aria-hidden>{l === 'skull' && <Skull />}{l === 'humanoid' && <PersonStanding size={26} strokeWidth={1.6} />}</i>
                    <span><b>{name}</b><small>{about}</small></span>
                    <input type="radio" name="look" checked={lookOf(s) === l} onChange={() => p.onLook(l === 'humanoid' ? 'humanoid' : 'orb', l === 'humanoid' ? s.orb : l)} />
                  </label>
                ))}
              </Card>
            </fieldset>
            <p className="jv-hint">Reaper opens with this one. Say “skull mode”, “humanoid mode” or “orb mode”, or tap the figure at the top, to change it for now.</p>
            <fieldset>
              <legend>Colour <output>{p.accents[s.accent].label}</output></legend>
              <div className="jv-swatches">
                {(Object.keys(p.accents) as Settings['accent'][]).map((k) => (
                  <button key={k} className={s.accent === k ? 'on' : ''} style={{ '--sw': p.accents[k].c } as CSSProperties} onClick={() => update({ accent: k })} aria-label={p.accents[k].label} aria-pressed={s.accent === k} />
                ))}
              </div>
            </fieldset>
          </>
        )}

        {page === 'support' && <Support onSupport={p.onSupport} />}

        {page === 'about' && (
          <>
            <UpdateRow s={p.updates} />
            <Card>
              <Row name="What’s new" now="What changed in each version" onClick={() => go('notes')} />
              <Row name="What you can say" now="Examples for everything Reaper does" onClick={() => go('help')} />
            </Card>
            {!onAndroid() && <Links from={[['star', 'OpenReaper on GitHub', 'By LeonTabasco'], ['problem', 'Report a problem', 'Opens GitHub. Never post your AI keys'], ['privacy', 'Privacy', 'What leaves your phone, and where it goes']]} />}
            <Reset onReset={p.onReset} />
          </>
        )}
        {page === 'help' && (
          <Card>
            {HELP.filter(([name]) => !onIos() || name !== PILOT_HELP).map(([name, text, say]) => (
              <div key={name} className="ps-text">
                <b>{name}</b>
                <p>{text}</p>
                {say && <q>{say}</q>}
              </div>
            ))}
          </Card>
        )}
        {page === 'notes' && (
          <>
            {phoneNotes().map((n) => (
              <section key={n.version} aria-labelledby={`v${n.version}`}>
                <h3 id={`v${n.version}`}>Version {n.version}{n.version === version && <small>You have this one</small>}</h3>
                <Card><Changes notes={n} /></Card>
              </section>
            ))}
            {!onAndroid() && <Links from={[['releases', 'All versions', 'On GitHub']]} />}
          </>
        )}
      </div>
    </aside>
  );
}

/** Once after an update: what the new version brings. */
export function WhatsNew({ notes, onClose }: { notes: Notes; onClose: () => void }) {
  return (
    <div className="ph-scrim up-over" onClick={onClose}>
      <style>{CSS}</style>
      <section className="ph-sheet ps-new" role="dialog" aria-modal="true" aria-labelledby="ps-new" onClick={(e) => e.stopPropagation()}>
        <h2 id="ps-new">{t('What’s new in {}', notes.version)}</h2>
        <div className="ps-scroll" tabIndex={0} role="group" aria-label="Changes"><Changes notes={notes} /></div>
        <button className="ph-start" autoFocus onClick={onClose}>Got it</button>
      </section>
    </div>
  );
}

const Changes = ({ notes }: { notes: Notes }) => notes.items.map(([name, text]) => <div key={name} className="ps-text"><b>{name}</b><p>{text}</p></div>);
/** Who you are talking to, and whether it is ready. */
const Hero = ({ version, chips }: { version: string; chips: string[] }) => (
  <div className="ps-hero">
    <Skull />
    <div>
      <b translate="no">REAPER</b>
      <small>Version {version}</small>
      <p translate="no">{chips.map((c) => <span key={c} translate="no">{c}</span>)}</p>
    </div>
  </div>
);
const Card = ({ children }: { children: ReactNode }) => <div className="ps-card">{children}</div>;

function Row({ icon: Icon, name, now, dot, out, here, onClick }: { icon?: LucideIcon; name: string; now: string; dot?: boolean; out?: boolean; here?: boolean; onClick: () => void }) {
  return (
    <button className="ps-row" onClick={onClick} aria-current={here ? 'page' : undefined}>
      {Icon && <i className="ps-tile" aria-hidden><Icon size={21} strokeWidth={1.9} /></i>}
      <span><b>{name}</b><small className={dot ? 'on' : ''}>{now}</small></span>
      {out ? <ExternalLink size={18} aria-hidden /> : <ChevronRight size={20} aria-hidden />}
    </button>
  );
}

function Switch({ name, now, on, onFlip }: { name: string; now: string; on: boolean; onFlip: (on: boolean) => void }) {
  return (
    <label className="ps-row">
      <span><b>{name}</b><small>{now}</small></span>
      <input type="checkbox" role="switch" checked={on} onChange={(e) => onFlip(e.target.checked)} />
    </label>
  );
}

/** One of two: both are in sight, one tap. */
function Pick<T extends string>({ name, now, from, onPick }: { name: string; now: T; from: [T, string][]; onPick: (v: T) => void }) {
  return (
    <div className="ps-pick">
      <span>{name}</span>
      <div className="ph-tabs pl-mode" role="group" aria-label={name}>
        {from.map(([v, label]) => <button key={v} aria-pressed={now === v} onClick={() => onPick(v)}>{label}</button>)}
      </div>
    </div>
  );
}

function Links({ from }: { from: [page: Parameters<typeof openKeyPage>[0], name: string, now: string][] }) {
  const [note, setNote] = useState('');
  return (
    <>
      <Card>
        {from.map(([page, name, now]) => <Row key={page} out name={name} now={now} onClick={() => (setNote(''), void openKeyPage(page).catch((e) => setNote(errorText(e))))} />)}
      </Card>
      {note && <p className="jv-hint" role="alert">{note}</p>}
    </>
  );
}

function Reset({ onReset }: { onReset: () => void }) {
  const [step, setStep] = useState<'' | 'ask' | 'done'>('');
  if (step !== 'ask')
    return (
      <>
        <button className="jv-reset" onClick={() => setStep('ask')}>Reset settings</button>
        {step && <p className="jv-hint" role="status">Done. Everything is back to how it came.</p>}
      </>
    );
  return (
    <div className="ps-ask" role="alertdialog" aria-label="Reset settings?">
      <p>Voice, language, conversation, look and colour go back to how they came. Your AI keys, PC link and memory stay.</p>
      <button className="jv-reset jv-go" onClick={() => (onReset(), setStep('done'))}>Yes, reset</button>
      <button className="jv-reset" autoFocus onClick={() => setStep('')}>Cancel</button>
    </div>
  );
}

function Support({ onSupport }: { onSupport: () => void }) {
  return (
    <>
      <p className="jv-hint">OpenReaper is made by LeonTabasco. It is free, without ads and trackers.</p>
      <button className="jv-reset jv-go" onClick={onSupport}>Support OpenReaper</button>
    </>
  );
}

const CSS = `
.jv-phone .jv-drawer.ps{position:fixed;inset:0;z-index:10;display:block;color-scheme:dark;padding-top:0;background:var(--room);animation:ps-in .22s cubic-bezier(.2,.8,.2,1)}
.ps-head{position:sticky;top:0;z-index:2;display:flex;align-items:center;gap:8px;max-width:640px;margin:0 auto;padding:max(env(safe-area-inset-top),36px) 0 16px;isolation:isolate}
.ps-head::before{content:"";position:absolute;z-index:-1;inset:0 -28px;background:rgba(12,3,5,.72);-webkit-backdrop-filter:blur(18px);backdrop-filter:blur(18px);-webkit-mask:linear-gradient(#000 74%,transparent);mask:linear-gradient(#000 74%,transparent)}
.ps-wide .ps-head::before{display:none}
.ps-head .ph-ico{flex:none;margin-left:-10px}
.jv-phone .ps-head h2{flex:1;min-width:0;line-height:1.15;outline:none;overflow-wrap:anywhere}
.ps-page{display:flex;flex-direction:column;gap:22px;max-width:640px;margin:0 auto;padding-top:6px;animation:ps-in .22s cubic-bezier(.2,.8,.2,1)}
@keyframes ps-in{from{opacity:0;transform:translateX(24px)}}
.ps-card{overflow:hidden;border:1px solid var(--edge);border-radius:24px;background:var(--card);box-shadow:inset 0 1px 0 rgba(255,255,255,.07)}
.ps-card>*+*{border-top:1px solid var(--edge)}
.jv-phone .jv-drawer .ps-row{display:flex;flex-direction:row;align-items:center;gap:15px;width:100%;min-height:70px;padding:11px 16px;border-width:0;background:none;color:var(--text);text-align:left;font:400 16px/1.35 "Geist Variable",sans-serif}
.ps-card>.ps-row+.ps-row{border-top:1px solid var(--edge)!important}
.ps-row:active{background:rgba(255,255,255,.07)}
.ps-row:focus-visible{outline-offset:-3px}
.ps-row>svg{flex:none;color:var(--muted)}
.ps-tile{flex:none;display:grid;place-items:center;width:42px;height:42px;border-radius:14px;background:var(--fill);color:#fff;box-shadow:inset 0 1px 1px rgba(255,255,255,.3),0 4px 14px color-mix(in srgb,var(--acc) 22%,transparent)}
.ps-hero{position:relative;display:flex;align-items:center;gap:6px;min-height:150px;overflow:hidden;border:1px solid var(--edge);border-radius:28px;background:radial-gradient(90% 130% at 18% 60%,color-mix(in srgb,var(--acc) 34%,transparent),transparent 70%),#0c0305;box-shadow:inset 0 1px 0 rgba(255,255,255,.09)}
.ps-hero .sk{flex:none;align-self:flex-end;width:146px;margin:8px 0 -26px -4px}
.ps-hero>div{min-width:0;padding:16px 14px 16px 0}.ps-hero b{display:block;font-size:21px;font-weight:500;letter-spacing:.26em}
.ps-hero p{display:flex;flex-wrap:wrap;gap:6px;margin:12px 0 0}.ps-hero p span{padding:4px 11px;border:1px solid var(--edge);border-radius:99px;background:rgba(255,255,255,.06);font-size:13px;color:var(--text)}
.ps select{appearance:none;-webkit-appearance:none;height:54px!important;padding:0 44px 0 18px!important;border:1px solid var(--edge)!important;border-radius:18px!important;background:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='14' height='9' fill='none' stroke='%23fff' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='m1.500 1.500 5.500 5.500 5.500-5.500'/%3E%3C/svg%3E") calc(100% - 18px) 50% no-repeat,#16070a!important;font-size:16px!important}
.jv-phone .ps label>input:not([type]),.jv-phone .ps input[type=password],.jv-phone .ps .ps-ask input{height:54px;padding:0 18px;border:1px solid var(--edge);border-radius:18px;background:#16070a}
.ps input[type=range]{-webkit-appearance:none;appearance:none;width:100%;height:34px;margin:0;background:none}
.ps input[type=range]::-webkit-slider-runnable-track{height:8px;border-radius:4px;background:linear-gradient(90deg,var(--acc),var(--warm)) 0/var(--at,50%) 100% no-repeat,rgba(255,255,255,.13)}
.ps input[type=range]::-webkit-slider-thumb{-webkit-appearance:none;width:28px;height:28px;margin-top:-10px;border-radius:50%;background:#fff;box-shadow:0 2px 10px rgba(0,0,0,.5),0 0 0 5px color-mix(in srgb,var(--acc) 30%,transparent)}
.ps-wide{display:grid!important;grid-template:auto minmax(0,1fr)/minmax(290px,38%) minmax(0,1fr);column-gap:28px;overflow:hidden!important;padding:0 max(env(safe-area-inset-right),24px) 0 max(env(safe-area-inset-left),24px)!important}
.ps-wide .ps-head{width:100%;max-width:680px;padding-top:max(env(safe-area-inset-top),18px)}.ps-wide>.ps-side{grid-row:1/-1;overflow-y:auto;scrollbar-width:none;display:flex;flex-direction:column;gap:16px;padding-bottom:max(env(safe-area-inset-bottom),20px)}
.ps-side .ps-head{flex:none;margin:0 0 -14px;position:static}.ps-wide>.ps-head{position:static;margin:0;min-height:48px;box-sizing:content-box}.ps-wide .ps-row[aria-current]{background:linear-gradient(90deg,color-mix(in srgb,var(--acc) 34%,transparent),color-mix(in srgb,var(--acc) 10%,transparent))}.ps-side .ps-card{flex:none}
.ps-wide>.ps-page{width:100%;max-width:680px;min-height:0;overflow-y:auto;scrollbar-width:none;padding-bottom:max(env(safe-area-inset-bottom),24px)}.ps-wide>.ps-page:nth-last-child(1):has(.ps-hero){grid-row:1/-1;grid-column:2;display:grid;place-content:center;overflow:hidden}
.ps-wide .ps-page>*{flex:none}.ps-wide>.ps-page:not(:has(.ps-hero)){padding-top:14px;-webkit-mask:linear-gradient(transparent,#000 14px);mask:linear-gradient(transparent,#000 14px)}
.ps-wide .ps-page .ps-hero{flex-direction:column;gap:0;border:0;background:none;box-shadow:none;text-align:center;overflow:visible}.ps-wide .ps-page .ps-hero .sk{align-self:center;width:min(34vw,50dvh);margin:0;-webkit-mask:linear-gradient(#000 72%,transparent);mask:linear-gradient(#000 72%,transparent)}.ps-wide .ps-page .ps-hero>div{padding:0}.ps-wide .ps-hero b{margin-right:-.26em}.ps-wide .ps-hero p{justify-content:center}
.ps-row span{flex:1;min-width:0}.ps b,.ps-new b{font-weight:500}.ps-row b{display:block;font-size:17px}
.ps small{display:block;margin-top:2px;font-size:14px;line-height:1.4;color:var(--muted);overflow-wrap:anywhere}
.ps small.on{color:var(--text)}.ps small.on::before{content:"";display:inline-block;width:8px;height:8px;margin-right:8px;border-radius:50%;background:var(--acc)}
.ps legend output{float:none;margin-left:10px;font-size:15px;font-weight:400;color:var(--muted)}
.ps-pick{display:flex;flex-direction:column;gap:8px;font-size:15px;color:var(--muted)}
.ps-pick .ph-tabs button,.ps .pl-mode button{min-width:0;padding-inline:8px;overflow-wrap:anywhere}
.ps input[type=radio]{appearance:none;-webkit-appearance:none;flex:none;width:26px;height:26px;margin:0;border:2px solid rgba(255,255,255,.28);border-radius:50%;transition:border .2s}.ps input[type=radio]:checked{border:8px solid var(--acc);background:#fff;box-shadow:0 0 16px color-mix(in srgb,var(--acc) 50%,transparent)}
.ps-face{flex:none;position:relative;display:grid;place-items:center;overflow:hidden;width:54px;height:54px;border:1px solid var(--edge);border-radius:17px;background:#050102;color:color-mix(in srgb,var(--acc) 60%,#fff)}.ps-face .sk{position:absolute;left:-15px;top:-22px;width:84px;max-width:none}
.ps-face.neural::before{content:"";width:34px;height:34px;border-radius:50%;background:radial-gradient(circle at 38% 34%,#fff,var(--warm) 18%,var(--acc) 48%,#200 76%);box-shadow:0 0 16px var(--acc)}
.ps-face.classic::before{content:"";width:34px;height:34px;border:1.5px solid var(--acc);border-radius:50%;background:repeating-linear-gradient(60deg,transparent 0 6px,var(--acc) 6px 7px),repeating-linear-gradient(-60deg,transparent 0 6px,var(--acc) 6px 7px);box-shadow:0 0 12px color-mix(in srgb,var(--acc) 60%,transparent)}
.ps-steps{list-style:decimal;margin:0;padding:8px 0 4px 26px;font-size:16px;line-height:1.5}.ps-steps li+li{margin-top:8px}.ps-steps li::marker{color:var(--muted)}.ps section .jv-go{margin-top:14px;padding:0 24px}.ps-now{margin:16px 0 12px}.ps-two{display:flex;flex-wrap:wrap;gap:12px}.ps section .ps-two button{margin-top:14px;padding:0 24px}.ps-say{margin:12px 0 0;color:var(--muted)}
.ps-text{padding:16px 18px;font-size:16px;line-height:1.45}.ps-text b{font-size:17px}
.ps-text p{margin:4px 0 0;color:var(--muted);text-wrap:pretty}.ps-text q{display:block;margin-top:8px;color:var(--text)}
.ps h3{display:flex;flex-wrap:wrap;align-items:baseline;gap:2px 12px;margin:0 0 10px;font:500 18px/1.3 "Geist Variable",sans-serif;color:var(--text)}
.ps h3 small{margin:0}
.ps form,.ps-ask{display:flex;flex-direction:column;gap:14px}.ps-ask p{margin:0;font-size:16px;line-height:1.45;color:var(--text)}
.ps .jv-hint{margin:0}.ps .jv-reset{flex:none}
.jv-phone .jv-drawer .pu.ps-pu{position:static;z-index:auto;padding:0;overflow:visible;background:none}
.jv-phone .ps-new{height:auto;max-height:86dvh;padding:28px 0 max(env(safe-area-inset-bottom),20px)}
.ps-new h2{margin:0;padding:0 24px 8px;font:400 26px/1.2 "Geist Variable",sans-serif;letter-spacing:-.02em}
.ps-scroll{flex:1;min-height:0;overflow-y:auto;padding:0 6px;margin-bottom:14px}.ps-scroll>*+*{border-top:1px solid var(--edge)}
.ps-new .ph-start{flex:none}
.jv-phone .ps .jv-swatches{display:grid;grid-template-columns:repeat(7,minmax(0,44px));justify-content:space-between;gap:8px;max-width:420px;padding:6px}.jv-phone .ps .jv-swatches button{width:100%;height:auto;aspect-ratio:1;padding:0}.jv-phone .ps .jv-swatches .on{box-shadow:0 0 0 3px #070203,0 0 0 5px #fff,0 0 22px var(--sw);border-color:transparent}
@media (prefers-reduced-motion:reduce){.jv-phone .jv-drawer.ps,.ps-page{animation:none}}
`;
