/** Cuts a reply into pieces to say while it still arrives. The first may be half a sentence, so Reaper starts talking at once. */
const SENTENCE = /^([\s\S]*?[.!?…।])(\s+)/;
const CLAUSE = /^([\s\S]{24,}?[,;:–])(\s+)/;
const NOT_THE_END = /(?:^|\s)(?:\d{1,2}|z|B|bzw|ca|Dr|Nr|usw|d|h|u|a|St|Mr|Mrs|e|g|i)\.$/;

/** The next piece that is ready and what stays, or null when more has to arrive first. */
export function nextClause(pending: string, first: boolean): { say: string; rest: string } | null {
  let from = 0;
  for (;;) {
    const m = pending.slice(from).match(SENTENCE);
    if (!m) break;
    const end = from + m[1].length;
    const say = pending.slice(0, end);
    if (!NOT_THE_END.test(say)) return pickFirst(pending, say, m[2].length, first);
    from = end + m[2].length;
  }
  const half = first ? pending.match(CLAUSE) : null;
  return half ? { say: half[1], rest: pending.slice(half[0].length) } : null;
}

function pickFirst(pending: string, say: string, gap: number, first: boolean): { say: string; rest: string } {
  const half = first ? pending.match(CLAUSE) : null;
  if (half && half[1].length < say.length) return { say: half[1], rest: pending.slice(half[0].length) };
  return { say, rest: pending.slice(say.length + gap) };
}
