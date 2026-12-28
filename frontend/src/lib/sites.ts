/** "Such auf Amazon nach Kopfhörern": the site's own search. Where its app is installed, the iPhone opens the app. */
import type { Command } from './commands';

const SITES: Record<string, string> = {
  amazon: 'www.amazon.de/s?k=', ebay: 'www.ebay.de/sch/i.html?_nkw=', kleinanzeigen: 'www.kleinanzeigen.de/s-suchanfrage.html?keywords=', zalando: 'www.zalando.de/catalog/?q=', otto: 'www.otto.de/suche/', idealo: 'www.idealo.de/preisvergleich/MainSearchProductCategory.html?q=',
  tiktok: 'www.tiktok.com/search?q=', netflix: 'www.netflix.com/search?q=', twitch: 'www.twitch.tv/search?term=', reddit: 'www.reddit.com/search/?q=', pinterest: 'www.pinterest.de/search/pins/?q=', github: 'github.com/search?q=', wikipedia: 'de.wikipedia.org/w/index.php?search=', chefkoch: 'www.chefkoch.de/rs/s0/', steam: 'store.steampowered.com/search/?term=',
};
export const SITE = `(${Object.keys(SITES).join('|')})`;

export function onSite(site: string, what: string): Command | null {
  const words = what.trim().replace(/^(?:nach|einem|einer|einen|eine) /i, '');
  const page = SITES[site.toLowerCase()];
  return page && words ? { action: 'web', text: `https://${page}${encodeURIComponent(words)}${/chefkoch/i.test(site) ? '/Rezepte.html' : ''}` } : null;
}
