/** @jsxImportSource @/i18n */
import { useState } from 'react';
import { invoke } from '@tauri-apps/api/core';
import { PhoneDirect } from './PhoneDirect';
import { sendsNow, setSendsNow } from '../lib/confirm';

/** What Apple lets you switch on yourself, so Reaper reaches further than an app may on its own. */
const WAYS: { name: string; why: string; steps: string[]; say: string; hands?: boolean }[] = [
  {
    name: 'Call it when the app is closed',
    why: 'From iOS 18 the iPhone itself listens for your word. Reaper opens, listens, and then opens other apps without a tap.',
    steps: ['Open the Settings app, Accessibility, Vocal Shortcuts.', 'Set up a new one and pick “Talk to Reaper”. If it isn’t in the list, take Siri Request and type “Talk to OpenReaper”.', 'Type “Reaper” as the phrase and say it three times.', 'Then switch off “Always listen” here, so only one of them listens.'],
    say: 'Reaper',
  },
  {
    name: 'Calls, messages, WiFi, Bluetooth',
    why: 'Apple gives these to shortcuts only. Reaper brings one along. With it he calls at once and sends SMS, iMessage and WhatsApp after your yes.',
    steps: ['Tap “Get the shortcut” and pick the Shortcuts app. If it isn’t there, save it to Files and tap it there.', 'When it asks for the code, paste: Reaper has already copied it.', 'Come back and tap “Try it”.', 'The first time, the iPhone asks if the shortcut may do it. Allow it.'],
    say: 'Write Mom I am on my way',
    hands: true,
  },
  {
    name: 'Work every app by voice',
    why: 'Apple’s Voice Control taps, scrolls and types in every app, also “Send” in WhatsApp. It listens until you switch it off.',
    steps: ['Open the Settings app, Accessibility, Voice Control, and switch it on once to load German.', 'Get Reaper’s shortcut, just above.', 'Then say things like “Tap Send”, “Swipe up” or “Show numbers”.'],
    say: 'Take over the controls',
  },
];

type Tried = '' | 'trying' | 'works' | 'fails';

function Hands() {
  const [tried, setTried] = useState<Tried>('');
  const [now, setNow] = useState(sendsNow);
  const get = () => void invoke('plugin:reapercommand|gethands').catch(() => setTried('fails'));
  const test = () => {
    setTried('trying');
    invoke<{ works?: boolean } | null>('plugin:reapercommand|testhands').then((r) => setTried(r?.works ? 'works' : 'fails'), () => setTried('fails'));
  };
  return (
    <>
      <div className="ps-two">
        <button className="jv-reset jv-go" onClick={get}>Get the shortcut</button>
        <button className="jv-reset" onClick={test} disabled={tried === 'trying'}>Try it</button>
      </div>
      <div className="ps-card ps-now">
        <label className="ps-row">
          <span><b>Send without asking</b><small>Your dictated messages leave at once. If it mishears you, you can’t take them back.</small></span>
          <input type="checkbox" role="switch" checked={now} onChange={(e) => (setSendsNow(e.target.checked), setNow(e.target.checked))} />
        </label>
      </div>
      <p className="jv-hint">Not every WhatsApp version lets a shortcut send. Then the chat opens with your words in it, and you tap Send.</p>
      <p className="ps-say" role="status">
        {tried === 'works' && 'It works. Reaper has hands now.'}
        {tried === 'fails' && 'That didn’t work. Is the shortcut called exactly “OpenReaper”?'}
      </p>
    </>
  );
}

export function PhoneEverywhere() {
  return (
    <>
      <p className="jv-hint">Apple keeps some things from every app. You can switch them on yourself, once.</p>
      {WAYS.map((way) => (
        <section key={way.name}>
          <h3>{way.name}</h3>
          <p className="jv-hint">{way.why}</p>
          <ol className="ps-steps">{way.steps.map((step) => <li key={step}>{step}</li>)}</ol>
          <p className="ps-say">Say: <q>{way.say}</q></p>
          {way.hands && <Hands />}
          {way.hands && <PhoneDirect />}
        </section>
      ))}
    </>
  );
}
