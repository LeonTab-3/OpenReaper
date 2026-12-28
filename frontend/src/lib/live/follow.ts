/** "Wie wird das Wetter?" … "Und morgen?" … "Und in Hamburg?": the rest is what you asked just before. */
export type Topic = { kind: 'weather'; place: string; when: string } | { kind: 'agenda' } | { kind: 'last' | 'next' } | { kind: 'coin' };

const KEEPS_MS = 180_000;
const DAY = '(?:heute|morgen|übermorgen|am wochenende|nächste woche|(?:am )?(?:montag|dienstag|mittwoch|donnerstag|freitag|samstag|sonntag))(?: (?:früh|abend|nachmittag|mittag|nacht))?';
const WHEN = new RegExp(`^(?:und |wie (?:ist|wird) es )(?:was (?:ist )?(?:mit )?)?(${DAY})$`, 'i');
const WHERE = /^[Uu]nd (?:wie (?:ist|wird) es )?(?:in )?(\p{Lu}[\p{L}. -]{1,40})$/u;
const WHO = /^und (?:was ist mit |wie (?:ist|steht) es (?:mit|bei) )?(?:(?:der|die|dem|den) )?([\p{L}\d][\p{L}\d. -]{1,30})$/iu;
const TIME = new RegExp(DAY, 'i');

let before: { topic: Topic; at: number } | null = null;
export const talkedAbout = (topic: Topic, now: Date): void => { before = { topic, at: now.getTime() }; };
export const weatherTopic = (text: string, place: string): Topic => ({ kind: 'weather', place, when: text.match(TIME)?.[0] ?? '' });

/** The whole question, or the sentence as it was. */
export function followed(text: string, now: Date): string {
  if (!before || now.getTime() - before.at > KEEPS_MS) return text;
  const { topic } = before;
  const when = text.match(WHEN)?.[1];
  if (topic.kind === 'weather') {
    if (when) return `Wie wird das Wetter ${when}${topic.place ? ` in ${topic.place}` : ''}`;
    const where = text.match(WHERE)?.[1];
    return where && !TIME.test(where) ? `Wie wird das Wetter ${topic.when ? `${topic.when} ` : ''}in ${where}` : text;
  }
  if (topic.kind === 'agenda') return when ? `Was steht ${when} an` : text;
  const who = when ? undefined : text.match(WHO)?.[1];
  if (!who) return text;
  if (topic.kind === 'coin') return `Wie steht ${who}`;
  return topic.kind === 'last' ? `Wie hat ${who} gespielt` : `Wann spielt ${who}`;
}
