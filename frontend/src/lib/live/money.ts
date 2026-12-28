/** Exchange rates from the European Central Bank, coins from CoinGecko. */
const CODES: [RegExp, string, string][] = [
  [/^euros?$/i, 'EUR', 'Euro'], [/^(?:us-?)?dollars?$/i, 'USD', 'Dollar'], [/^(?:britische )?pfund$/i, 'GBP', 'Pfund'], [/^(?:schweizer )?franken$/i, 'CHF', 'Franken'], [/^(?:japanische )?yen$/i, 'JPY', 'Yen'],
  [/^(?:türkische )?lira$/i, 'TRY', 'Lira'], [/^zloty$/i, 'PLN', 'Zloty'], [/^(?:tschechische )?kronen$/i, 'CZK', 'Tschechische Kronen'], [/^(?:ungarische )?forint$/i, 'HUF', 'Forint'], [/^rupien?$/i, 'INR', 'Rupien'], [/^yuan$/i, 'CNY', 'Yuan'],
];
const COINS: [RegExp, string, string][] = [[/^(?:bitcoins?|btc)$/i, 'bitcoin', 'Bitcoin'], [/^(?:ethereum|ether|eth)$/i, 'ethereum', 'Ethereum'], [/^(?:solana|sol)$/i, 'solana', 'Solana'], [/^(?:dogecoin|doge)$/i, 'dogecoin', 'Dogecoin'], [/^(?:xrp|ripple)$/i, 'ripple', 'XRP'], [/^(?:litecoin|ltc)$/i, 'litecoin', 'Litecoin']];
const CHANGE = /^(?:(?:wie ?viel|was) (?:ist|sind) |rechne )?(\d[\d.,]*|ein(?:en)?) (\p{L}[\p{L} -]*?) in (\p{L}[\p{L} -]*?)(?: um)?$/iu;
const PRICE = /^(?:(?:wie (?:steht|hoch ist)|was (?:kostet|macht|ist)|wie ?viel (?:kostet|ist)) )?(?:(?:der|ein|den|gerade) )*(\p{L}+?)(?:[- ]?(?:kurs|preis))?(?: (?:gerade|heute|aktuell|jetzt|wert|kurs|preis))*$/iu;

type Named = { code: string; name: string };
const find = (list: [RegExp, string, string][], word: string): Named | null => {
  const hit = list.find(([shape]) => shape.test(word.trim()));
  return hit ? { code: hit[1], name: hit[2] } : null;
};
const amountOf = (text: string): number => (/^ein/i.test(text) ? 1 : Number(text.replace(/\.(?=\d{3}(?:\D|$))/g, '').replace(',', '.')));
const german = (n: number): string => n.toLocaleString('de-DE', { maximumFractionDigits: n >= 1000 ? 0 : 2, minimumFractionDigits: n >= 1000 || Number.isInteger(n) ? 0 : 2 });

export type Money = { kind: 'rate'; query: string; amount: number; from: Named; to: Named } | { kind: 'coin'; query: string; amount: number; coin: Named };

export function moneyAsked(text: string): Money | null {
  const pair = text.match(/^(?:wie (?:ist|steht|hoch ist) )?(?:der |gerade )*(\p{L}+)[ /-]+(?:zu[mr]? )?(\p{L}+)[- ]?(?:wechsel)?kurs(?: gerade| heute| aktuell)*$/iu);
  const m = (pair ? `1 ${pair[1]} in ${pair[2]}` : text).replace(/^wie ?viele? (\p{L}+) sind (\d[\d.,]*|ein(?:en)?) (\p{L}+)$/iu, '$2 $3 in $1').match(CHANGE);
  if (m) {
    const amount = amountOf(m[1]);
    const [from, to, coin] = [find(CODES, m[2]), find(CODES, m[3]), find(COINS, m[2])];
    if (!Number.isFinite(amount)) return null;
    if (coin && to?.code === 'EUR') return { kind: 'coin', query: coin.code, amount, coin };
    return from && to && from.code !== to.code ? { kind: 'rate', query: `${from.code}/${to.code}`, amount, from, to } : null;
  }
  const coin = find(COINS, text.match(PRICE)?.[1] ?? '');
  return coin ? { kind: 'coin', query: coin.code, amount: 1, coin } : null;
}

export function moneySaid(page: string, asked: Money): string | null {
  const data = JSON.parse(page) as { rates?: Record<string, number> } & Record<string, { eur?: number; eur_24h_change?: number }>;
  if (asked.kind === 'rate') {
    const rate = data.rates?.[asked.to.code];
    return typeof rate === 'number' ? `${german(asked.amount)} ${asked.from.name} sind ${german(asked.amount * rate)} ${asked.to.name}.` : null;
  }
  const coin = data[asked.coin.code];
  if (typeof coin?.eur !== 'number') return null;
  const change = coin.eur_24h_change;
  const move = typeof change === 'number' ? ` Seit gestern ${german(Math.abs(Math.round(change * 10) / 10))} Prozent ${change < 0 ? 'runter' : 'rauf'}.` : '';
  return `${german(asked.amount)} ${asked.coin.name} ${asked.amount === 1 ? 'steht bei' : 'sind'} ${german(asked.amount * coin.eur)} Euro.${move}`;
}
