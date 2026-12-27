import { useCallback, useEffect, useState } from 'react';
import { invoke } from '@tauri-apps/api/core';

type Kind = 'message' | 'call';
type Person = { id: string; shortcut: string };
const NAMES: Record<Kind, string> = { message: 'WhatsApp', call: 'WhatsApp Anruf' };

/** WhatsApp without a tap: its own actions in the Shortcuts app, one shortcut for each person (App/Direct.swift). */
export function PhoneDirect() {
  const [people, setPeople] = useState<Person[]>([]);
  const [kind, setKind] = useState<Kind>('message');
  const [name, setName] = useState('');
  const [said, setSaid] = useState('');
  const load = useCallback(() => invoke<{ people?: Person[] } | null>('plugin:reapercommand|directlist').then((r) => setPeople(r?.people ?? []), () => undefined), []);
  useEffect(() => void load(), [load]);

  const who = name.trim();
  const add = () =>
    void invoke<{ found?: boolean } | null>('plugin:reapercommand|directadd', { name: who, kind }).then((r) => {
      setSaid(r?.found ? `Alles klar. Ich starte ab jetzt „${NAMES[kind]} ${who}“.` : `${who} finde ich nicht eindeutig mit Nummer in deinen Kontakten.`);
      if (r?.found) setName('');
      return load();
    }, () => setSaid('Das hat nicht geklappt. Nimm nur den Namen, ohne Sonderzeichen.'));
  const remove = (id: string) => void invoke('plugin:reapercommand|directdelete', { id }).then(load, () => setSaid('Das hat nicht geklappt.'));

  return (
    <section>
      <h3>WhatsApp ganz ohne Tippen</h3>
      <p className="jv-hint">Für Leute, denen du oft schreibst oder die du oft anrufst. Einmal einrichten, dann schickt und klingelt Reaper dort allein.</p>
      <div className="ps-two">
        {(['message', 'call'] as const).map((k) => <button key={k} className={`jv-reset ${kind === k ? 'jv-go' : ''}`} aria-pressed={kind === k} onClick={() => setKind(k)}>{k === 'message' ? 'Nachricht' : 'Anruf'}</button>)}
      </div>
      <ol className="ps-steps">
        <li>Öffne die App Kurzbefehle und tipp auf das Plus.</li>
        <li>{kind === 'message' ? 'Such „WhatsApp“, nimm „Nachricht senden“ und wähl die Person als Empfänger.' : 'Such „WhatsApp“, nimm die Aktion zum Anrufen und wähl die Person. Fehlt sie, bietet deine WhatsApp-Version das nicht an.'}</li>
        {kind === 'message' && <li>Tipp ins Feld für die Nachricht und wähl „Kurzbefehleingabe“. Gibt es „Beim Ausführen anzeigen“, schalt es aus.</li>}
        <li>Nenn den Kurzbefehl genau „{NAMES[kind]} {who || 'Max'}“.</li>
        <li>Trag hier denselben Namen ein.</li>
      </ol>
      <label>Name<input value={name} onChange={(e) => setName(e.target.value)} placeholder="Max" maxLength={40} autoComplete="off" /></label>
      <button className="jv-reset jv-go" disabled={!who} onClick={add}>Hinzufügen</button>
      <p className="ps-say" role="status">{said}</p>
      {people.map((p) => <button key={p.id} className="jv-reset" onClick={() => remove(p.id)} aria-label={`${p.shortcut} entfernen`}>{p.shortcut} ✕</button>)}
      {kind === 'call' && <p className="jv-hint">Ohne Einrichten geht auch Siri: „Hey Siri, ruf Max mit WhatsApp an“.</p>}
    </section>
  );
}
