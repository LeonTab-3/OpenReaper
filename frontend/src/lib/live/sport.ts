/** Football from OpenLigaDB: "Wann spielt Bayern?", "Wie hat der BVB gespielt?", "Bundesliga Tabelle". */
type Team = { teamName?: string; shortName?: string };
type Result = { resultTypeID?: number; resultOrderID?: number; pointsTeam1?: number; pointsTeam2?: number };
type Match = { matchDateTimeUTC?: string; leagueName?: string; leagueShortcut?: string; team1?: Team; team2?: Team; matchIsFinished?: boolean; matchResults?: Result[] };
type Row = { teamName?: string; shortName?: string; points?: number };

const NICKS: Record<string, string> = { bvb: 'Dortmund', 'fc bayern': 'Bayern', 'bayern münchen': 'Bayern', 'fc bayern münchen': 'Bayern', gladbach: 'Mönchengladbach', hsv: 'Hamburg', 'schalke 04': 'Schalke', vfb: 'Stuttgart', eintracht: 'Frankfurt', 'eintracht frankfurt': 'Frankfurt', bayer: 'Leverkusen', werder: 'Bremen', 'werder bremen': 'Bremen', union: 'Union Berlin', effzeh: 'Köln', 'fc köln': 'Köln', '1. fc köln': 'Köln', rb: 'Leipzig', 'rb leipzig': 'Leipzig', 'borussia dortmund': 'Dortmund' };
const CLUB = '((?:der |die )?(?:fc |1\\. fc |vfb |vfl |sc |rb |tsg |fsv )?[\\p{L}. ]{2,30}?(?: 04| 05| 96)?)';
const LAST = new RegExp(`^(?:wie (?:hat|haben) ${CLUB} (?:(?:gestern|heute|zuletzt|am wochenende) )?gespielt|(?:hat|haben) ${CLUB} (?:(?:gestern|heute) )?(?:gewonnen|verloren)|wie steht(?:['’]?s| es)? bei ${CLUB})$`, 'iu');
const NEXT = new RegExp(`^(?:wann spiel(?:t|en) ${CLUB}(?: (?:wieder|als nächstes|das nächste mal))?|gegen wen spiel(?:t|en) ${CLUB}(?: (?:heute|als nächstes|am wochenende))?|(?:das )?nächstes? spiel (?:von|vom) ${CLUB}|spiel(?:t|en) ${CLUB} heute)$`, 'iu');
const TABLE = /^(?:(?:zeige?(?: mir)?|wie (?:ist|steht)) )?(?:die )?(?:tabelle|(?:tabelle (?:der|in der) )?((?:2\. |zweiten? |3\. |dritten? )?)(?:bundesliga|liga)(?:[- ]?tabelle)?|bundesligatabelle)$/i;
const LEADER = /^wer (?:ist (?:gerade )?(?:tabellenführer|erster|auf platz (?:1|eins))|führt)(?: (?:in|die) (?:der )?(?:bundesliga|tabelle)(?: an)?)?$/i;
const SEASON_STARTS = 6; // July

export type Sport = { kind: 'last' | 'next'; team: string } | { kind: 'table' | 'leader'; query: string };

function season(now: Date): number {
  return now.getMonth() >= SEASON_STARTS ? now.getFullYear() : now.getFullYear() - 1;
}
export function sportAsked(text: string, now: Date): Sport | null {
  const table = text.match(TABLE);
  if (table && /tabelle/i.test(text)) return { kind: 'table', query: `${/2|zw/i.test(table[1] ?? '') ? 'bl2' : /3|dr/i.test(table[1] ?? '') ? 'bl3' : 'bl1'}/${season(now)}` };
  if (LEADER.test(text)) return { kind: 'leader', query: `bl1/${season(now)}` };
  const [last, next] = [text.match(LAST), text.match(NEXT)];
  const named = (last ?? next)?.slice(1).find(Boolean)?.replace(/^(?:der|die) /i, '').trim();
  if (!named || /^(?:er|sie|du|ihr|wir|es|man)$/i.test(named)) return null;
  return { kind: last ? 'last' : 'next', team: NICKS[named.toLowerCase()] ?? named };
}

const nameOf = (t: Team | undefined): string => t?.shortName || t?.teamName || '?';
/** The final score, or how it stands. */
function score(m: Match): Result | null {
  const all = (m.matchResults ?? []).filter((r) => typeof r.pointsTeam1 === 'number' && typeof r.pointsTeam2 === 'number');
  return all.find((r) => r.resultTypeID === 2) ?? [...all].sort((a, b) => (b.resultOrderID ?? 0) - (a.resultOrderID ?? 0))[0] ?? null;
}
const SERIOUS = /^(?:bl[123]|dfb|cl|ucl|uel|el|uecl|wm|em)/i;
function read(page: string): (Match & { at: Date })[] {
  const all: unknown = JSON.parse(page);
  if (!Array.isArray(all)) return [];
  return (all as Match[]).map((m) => ({ ...m, at: new Date(m.matchDateTimeUTC ?? '') }))
    .filter((m) => !Number.isNaN(m.at.getTime()) && SERIOUS.test(m.leagueShortcut ?? '') && !/frauen|junior|jugend/i.test(m.leagueName ?? ''))
    .sort((a, b) => a.at.getTime() - b.at.getTime());
}
const day = (at: Date): string => at.toLocaleDateString('de-DE', { weekday: 'long', day: 'numeric', month: 'long' });

export function matchSaid(page: string, kind: 'last' | 'next', now: Date): string | null {
  const all = read(page);
  if (kind === 'next') {
    const m = all.find((x) => x.at > now);
    return m ? `${nameOf(m.team1)} gegen ${nameOf(m.team2)}, am ${day(m.at)} um ${m.at.toLocaleTimeString('de-DE', { hour: 'numeric', minute: '2-digit' })} Uhr.` : null;
  }
  const m = [...all].reverse().find((x) => x.at <= now && score(x));
  const s = m && score(m);
  if (!m || !s) return null;
  return `${nameOf(m.team1)} gegen ${nameOf(m.team2)}: ${s.pointsTeam1} zu ${s.pointsTeam2}${m.matchIsFinished ? '' : ', es läuft noch'}. Das war am ${day(m.at)}.`;
}

export function tableSaid(page: string, kind: 'table' | 'leader'): string | null {
  const all: unknown = JSON.parse(page);
  const rows = Array.isArray(all) ? (all as Row[]).filter((r) => r.teamName && typeof r.points === 'number') : [];
  if (!rows.length) return null;
  if (kind === 'leader') return `${rows[0].shortName || rows[0].teamName}, mit ${rows[0].points} Punkten.`;
  return `${rows.slice(0, 5).map((r, i) => `${i + 1}. ${r.shortName || r.teamName}, ${r.points} Punkte`).join('. ')}.`;
}
