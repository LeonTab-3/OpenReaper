/** What memory.ts understands in German. It owns the list; this only reads the sentence. */
type Kept = { items: string[]; save: (items: string[]) => void; secret: (text: string) => boolean; find: (what: string) => string[] };

const KEEP = /^(?:merke? dir|erinnere dich(?: daran)?|vergiss nicht)[,:]?\s+(?:bitte\s+)?(?:das:?\s+)?(.{3,200})$/i;
const NOTHING = /^(?:das|dies|es|was|wer|wie|wo|wann|mich|mir)$|^(?:mich|mir|was|wer|wie|wo|wann)\s/i;
const LIST = /^(?:was (?:weißt|weisst) du (?:alles )?über mich|was hast du dir (?:alles )?gemerkt|(?:an )?was (?:sollst|solltest) du dir merken|was habe? ich dir gesagt,? (?:dass )?(?:du dir )?merken (?:sollst|solltest))$/i;
const WIPE = /^lösche? alle(?: deine| meine)? erinnerungen$/i;
const ALL = /^vergiss (?:alles|das alles)(?: (?:über mich|was du .*))?$/i;
const ONE = /^vergiss,? (?!nicht)(?:das mit |das über |dass |die sache mit )?(.{3,100})$/i;

export function german(text: string, { items, save, secret, find }: Kept): string | null {
  const keep = text.match(KEEP);
  if (keep && !NOTHING.test(keep[1])) {
    if (secret(keep[1])) return 'Passwörter, PINs und Kartennummern merke ich mir nicht.';
    save([...items.filter((x) => x.toLowerCase() !== keep[1].toLowerCase()), keep[1]]);
    return 'Ist gemerkt.';
  }
  if (LIST.test(text)) return items.length ? `Das habe ich mir gemerkt: ${items.join('; ')}.` : 'Du hast mir noch nichts zum Merken gegeben.';
  if (WIPE.test(text)) {
    save([]);
    return 'Erledigt. Ich habe alles vergessen, was ich mir merken sollte.';
  }
  if (ALL.test(text))
    return items.length ? `Das löscht ${items.length === 1 ? 'das Einzige, was' : `alle ${items.length} Dinge, die`} ich mir gemerkt habe. Wenn du das willst, sag: Lösche alle Erinnerungen.` : 'Da gibt es nichts zu vergessen.';
  const one = text.match(ONE);
  const found = one ? find(one[1]) : [];
  if (!found.length) return null;
  if (found.length > 1) return `Dazu habe ich mir ${found.length} Dinge gemerkt: ${found.join('; ')}. Welches meinst du?`;
  save(items.filter((x) => x !== found[0]));
  return `Vergessen: ${found[0]}.`;
}
