import { facts } from './facts';

/** Time, date, sums, a coin, a die: answered at once and always right. A small AI is bad at sums. */
const CLOCK = /^(?:wie spät (?:ist es|es ist|haben wir(?: es)?)|wie ?viel uhr (?:ist es|haben wir)|(?:sag mir )?die uhrzeit|uhrzeit|what(?:'s| is) the time|what time is it)(?: gerade| jetzt| now)?$/i;
const DATE = /^(?:(?:was für ein|welcher) (?:wochen)?tag (?:ist|haben wir)(?: es)?(?: heute)?|welche[rns]? (?:tag|datum) (?:ist|haben wir)(?: heute)?|der wievielte ist heute|den wievielten haben wir(?: heute)?|(?:was|welcher tag) ist heute(?: für ein tag)?|datum|what(?:'s| is) (?:the date|today's date)|what day is (?:it|today))$/i;
const COIN = /^(?:wirf (?:mir )?(?:eine )?münze|münze werfen|kopf oder zahl|(?:flip|toss) a coin|heads or tails)$/i;
const DIE = /^(?:würf(?:el|le|ele)|wirf (?:einen )?würfel|roll (?:a |the )?(?:die|dice))$/i;
const ASKS = /^(?:(?:und )?(?:wie ?viel|was) (?:ist|sind|macht|ergibt|gibt)|rechne(?: mir)?(?: aus)?|berechne|teile?|how much is|what(?:'s| is)|calculate)\s+/i;
const QUIET = /^(?:stopp?|sei (?:still|leise|ruhig)|halt (?:die klappe|den mund|die fresse)|ruhe(?: jetzt)?|klappe|abbrechen|abbruch|vergiss es|hör(?:e)? (?:bitte )?auf(?: damit| zu reden)?|schon gut|nicht so wichtig|lass gut sein|egal|ist egal|passt schon|vergiss das|genug(?: jetzt)?|(?:das )?reicht(?: jetzt| schon)?|stop it|psst|pst)$/i;
const MAKER = /^wer (?:hat dich (?:gebaut|gemacht|erschaffen|programmiert|entwickelt)|ist dein (?:schöpfer|entwickler|besitzer|chef))$/i;
const CAN = /^(?:was kannst du(?: alles| so| für mich| tun| machen)*|was sind deine (?:funktionen|befehle))$/i;
const HELP = /^(?:hilfe|ich brauche hilfe|help)$/i;
const HELP_SAID = 'Ist etwas passiert? Sag „Ruf den Notarzt“, dann wähle ich die 112. Wenn du wissen willst, was ich kann, frag: Was kannst du?';
const CAN_DO = 'Ich rufe an, schreibe Nachrichten, schicke deinen Standort und stelle Wecker, Timer und Termine. Ich spiele Musik, öffne Apps, steuere das Handy, baue Webseiten und beantworte Fragen. Sag zum Beispiel: Schreib Mama, dass ich später komme.';
const PLACES = 6;

const WORDS: [RegExp, string][] = [
  [/\b(?:drei|3) viertel (?:von|aus)\b/gi, '(3/4)*'],
  [/\b(?:zwei|2) drittel (?:von|aus)\b/gi, '(2/3)*'],
  [/\b(?:die )?hälfte (?:von|aus)\b/gi, '(1/2)*'],
  [/\b(?:ein(?:em)? )?drittel (?:von|aus)\b/gi, '(1/3)*'],
  [/\b(?:ein(?:em)? )?viertel (?:von|aus)\b/gi, '(1/4)*'],
  [/(\d+(?:\.\d+)?)\s*(?:%|prozent|percent) (?:von|of)\s*/gi, '($1/100)*'],
  [/\b(?:die )?(?:quadrat)?wurzel (?:aus|von)|\b(?:the )?square root of/gi, 'r'],
  [/\b(?:geteilt durch|dividiert durch|durch|divided by|over)\b|[:÷]/gi, '/'],
  [/\b(?:multipliziert mit|mal|times|multiplied by)\b|[x×·]/gi, '*'],
  [/\bplus\b/gi, '+'],
  [/\bminus\b|[−–]/gi, '-'],
  [/\b(?:zum quadrat|squared)\b/gi, '^2'],
  [/\b(?:hoch|to the power of)\b/gi, '^'],
];

/** "1.250,50" in German is 1250.50. */
const digits = (text: string, german: boolean): string =>
  german ? text.replace(/(?<=\d)\.(?=\d{3}(?:\D|$))/g, '').replace(/(?<=\d),(?=\d)/g, '.') : text.replace(/(?<=\d),(?=\d{3}(?:\D|$))/g, '');

/** A sum of numbers, + - * / ^, roots and brackets. Null for anything else. */
export function sum(text: string): number | null {
  const parts = text.match(/\d+(?:\.\d+)?|[-+*/^()r]/g) ?? [];
  if (parts.join('') !== text.replace(/\s+/g, '')) return null;
  let i = 0;
  const atom = (): number => {
    const p = parts[i++];
    if (p === '-') return -power();
    if (p === 'r') return Math.sqrt(atom());
    if (p === '(') {
      const v = add();
      return parts[i++] === ')' ? v : NaN;
    }
    return p && /^\d/.test(p) ? Number(p) : NaN;
  };
  const power = (): number => {
    const base = atom();
    return parts[i] === '^' ? (i++, base ** power()) : base;
  };
  const times = (): number => {
    let v = power();
    while (parts[i] === '*' || parts[i] === '/') v = parts[i++] === '*' ? v * power() : v / power();
    return v;
  };
  const add = (): number => {
    let v = times();
    while (parts[i] === '+' || parts[i] === '-') v = parts[i++] === '+' ? v + times() : v - times();
    return v;
  };
  const v = add();
  return i === parts.length && !Number.isNaN(v) ? v : null;
}

function counted(text: string, german: boolean): string | null {
  const asked = text.match(ASKS);
  const body = asked ? text.slice(asked[0].length) : text;
  const formula = WORDS.reduce((s, [word, sign]) => s.replace(word, sign), digits(body, german));
  if (!/\d\s*[-+*/^]\s*[\d(r-]|\)\s*[-+*/^]|r\s*\d/.test(formula)) return null; // a number alone is no sum
  const v = sum(formula);
  if (v === null) return null;
  if (!Number.isFinite(v)) return german ? 'Durch null teilen? Das schaffe nicht mal ich.' : 'Dividing by zero? Not even I can do that.';
  const said = v.toLocaleString(german ? 'de-DE' : 'en-US', { maximumFractionDigits: PLACES });
  return german ? `Das ist ${said}.` : `That is ${said}.`;
}

export function quick(said: string, german: boolean, now = new Date()): string | null {
  const text = said.trim().replace(/^(?:(?:hey|ok|okay)\s+)?(?:(?:reaper|jarvis)[\s,.!]+)?/i, '').replace(/^(?:sag mal|du|weißt du|kannst du mir sagen)[\s,]+(?:reaper[\s,]+)?(?=w)/i, '').replace(/[\s.!?]+$/, '').replace(/\s+(?:mal|bitte|eigentlich|please)$/i, '');
  const pick = (n: number): number => Math.floor(Math.random() * n);
  if (CLOCK.test(text)) return german ? `Es ist ${now.getHours()}:${String(now.getMinutes()).padStart(2, '0')} Uhr.` : `It is ${now.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' }).replace(/\u202f/g, ' ')}.`;
  if (DATE.test(text))
    return german
      ? `Heute ist ${now.toLocaleDateString('de-DE', { weekday: 'long' })}, der ${now.toLocaleDateString('de-DE', { day: 'numeric', month: 'long', year: 'numeric' })}.`
      : `Today is ${now.toLocaleDateString('en-US', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}.`;
  if (german && QUIET.test(text)) return 'Okay.';
  if (german && MAKER.test(text)) return 'LeonTabasco hat mich gebaut.';
  if (german && HELP.test(text)) return HELP_SAID;
  if (german && CAN.test(text)) return CAN_DO;
  if (COIN.test(text)) return german ? ['Kopf.', 'Zahl.'][pick(2)] : ['Heads.', 'Tails.'][pick(2)];
  if (DIE.test(text)) return german ? `Eine ${1 + pick(6)}.` : `A ${1 + pick(6)}.`;
  if (german && /^(?:wirf |würf(?:el|le) )(?:mit )?(?:zwei|2) würfeln?$|^(?:zwei|2) würfel$|^würf(?:el|le) (?:zwei|2) ?mal$/i.test(text)) {
    const [a, b] = [1 + pick(6), 1 + pick(6)];
    return `${a} und ${b}, zusammen ${a + b}.`;
  }
  const tip = german ? text.match(/^(?:wie ?viel|was) (?:ist|sind|macht|machen) (\d+(?:[.,]\d+)?) ?(?:prozent|%) trinkgeld (?:von|bei|auf) (\d+(?:[.,]\d+)?)(?: euro)?$/i) : null;
  if (tip) {
    const [share, bill] = [Number(tip[1].replace(',', '.')), Number(tip[2].replace(',', '.'))];
    const euros = (n: number): string => n.toLocaleString('de-DE', { maximumFractionDigits: 2 });
    return `${euros((bill * share) / 100)} Euro Trinkgeld, zusammen ${euros(bill + (bill * share) / 100)} Euro.`;
  }
  return counted(text, german) ?? (german ? facts(text, now) : null);
}
