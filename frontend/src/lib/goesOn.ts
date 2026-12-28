/** "Und in New York?", "Und Eier", "Wieder aus": the sentence before, with one part changed. */
const TO_PEOPLE = /^(?:schreib|sag|schick|send|antworte|frag|leite|ruf)/i; // what follows there may be part of the message
const PLACE = '\\p{Lu}[\\p{L}\\d.\'’-]*(?: (?:am |an der )?\\p{Lu}[\\p{L}\\d.\'’-]*){0,2}';
const WITH_LINK = new RegExp(`^(?:und )(in|auf|von|für|nach) (${PLACE})$`, 'u');
const ALONE = new RegExp(`^(?:und|oder) (${PLACE})$`, 'u');
const LISTED = /^(?:und |noch |und noch |ach und |auch noch )(?:noch )?(\p{L}[\p{L}\d ,-]{1,60})$/iu;
const LIST = /^((?:setz|schreib|pack|tu)e? )(.+?)( (?:auf|in) (?:die|meine) (?:einkaufs|to-?do-?)?liste)$/i;
const BACK = /^(?:und )?(?:mach |schalt )?(?:es |das )?(?:jetzt )?(?:wieder|doch wieder) (an|aus)$/i;

export function goesOn(said: string, prev: string): string | null {
  const back = said.match(BACK);
  if (back) return /^(?:mach|schalt|stell).* (?:an|aus|ein)$/i.test(prev) ? prev.replace(/ (?:an|aus|ein)$/i, ` ${back[1].toLowerCase()}`) : null;
  const text = said.replace(/^Und /, 'und ').replace(/^Oder /, 'oder ');
  const list = prev.match(LIST);
  const more = list && text.match(LISTED);
  if (more) return `${list[1]}${more[1]}${list[3]}`;
  if (TO_PEOPLE.test(prev)) return null;
  const linked = text.match(WITH_LINK);
  if (linked) {
    const place = new RegExp(` ${linked[1]} (?:der |dem |den )?${PLACE}$`, 'u');
    return place.test(prev) ? prev.replace(place, ` ${linked[1]} ${linked[2]}`) : null;
  }
  const alone = text.match(ALONE);
  const last = new RegExp(` (hat|ist|sind|von|in|war) ${PLACE}$`, 'u');
  return alone && last.test(prev) ? prev.replace(last, ` $1 ${alone[1]}`) : null;
}
