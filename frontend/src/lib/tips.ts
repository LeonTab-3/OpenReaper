/** An order Reaper can do, in words it didn't get. An AI would guess and say it can't, so Reaper says how to put it. */
/** "Ruf mich nicht mehr so", "Mach das nicht": a wish, not an order that went wrong. */
const NOT = /\b(?:nicht|nie|niemals|kein\w*)\b/i;
const ORDER = /^(?:bitte |mal )*(?:kannst|könntest|würdest) du\b|^(?:bitte )?(?:schicke?|sende?|schreibe?|teile?|rufe?|stelle?|mache?|setze?|erinnere?|erinner|weck|wecke|trage?|lege?|spiele?|öffne|navigiere?|bringe?|zeige?|baue?|ändere?)\b/i;
/** Questions about these things are for the AI. */
const ASKS = /\beinkaufsliste für\b|\b(?:warum|wieso|erkläre?n?|bedeutet|geschichte|witz|gedicht|tipps?|unterschied|erzähl\w*|über|lustige\w*|nette\w*|schöne\w*)\b/i;
const TIPS: [RegExp, string][] = [
  [/\b(?:stand ?ort|position)\b/i, 'Schick Max meinen Standort'],
  [/\b(?:anrufen|telefonieren|anruf|rufe?)\b/i, 'Ruf Max an'],
  [/\b(?:whats ?app|sms|telegram|nachricht)\b/i, 'Schreib Max, dass ich später komme'],
  [/\b(?:wecker|wecken?|aufwecken)\b/i, 'Weck mich morgen um 7'],
  [/\btimer\b/i, 'Timer auf 10 Minuten'],
  [/\berinner\w*\b/i, 'Erinner mich morgen um 18 Uhr an Training'],
  [/\b(?:termin|kalender)\b/i, 'Termin am Montag um 10 Uhr Friseur'],
  [/\beinkaufsliste\b/i, 'Setz Milch auf die Einkaufsliste'],
  [/\b(?:navigier\w*|route)\b/i, 'Bring mich zum Bahnhof'],
];
const LONGEST = 120; // a longer sentence says more than an order

export function tip(said: string): string | null {
  const text = said.trim().replace(/^(?:(?:hey|ok|okay)\s+)?(?:(?:reaper|jarvis)[\s,.!]+)?/i, '');
  if (text.length > LONGEST || NOT.test(text) || !ORDER.test(text) || ASKS.test(text)) return null;
  const known = TIPS.find(([about]) => about.test(text));
  return known ? `Das kann ich, aber so habe ich dich nicht verstanden. Sag zum Beispiel: ${known[1]}.` : null;
}
