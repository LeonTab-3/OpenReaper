/** Hello, thanks, how are you: a friend answers these at once, and so does Reaper. {boss} is what he calls you. */
import { asked, pick } from './asked';

const LINES: [RegExp, string[]][] = [
  [/^(?:hallo|hey|hi|moin|na)[ ,]+(?:wie geht(?:['’]?s| es)(?: dir)?|alles (?:gut|klar)|was geht)$/i, ['Hey {boss}. Läuft bei mir. Und bei dir?', 'Moin {boss}. Wach, kalt und bereit. Und du?']],
  [/^(?:danke|dankeschön|vielen dank)[ ,]+(?:(?:das war |du bist |echt |sehr |richtig )+(?:gut|super|stark|nett|lieb|cool|klasse|toll|der beste)|für .{3,40})$/i, ['Immer, {boss}.', 'Dafür bin ich da, {boss}.']],
  [/^(?:ich bin (?:wieder )?(?:da|zurück|wieder zurück)|bin wieder da)$/i, ['Willkommen zurück, {boss}. Was steht an?', 'Da bist du ja. Ich habe nichts angefasst.']],
  [/^(?:ich (?:komme|bin) gleich wieder(?: da)?|bis gleich|warte kurz|moment(?: mal)?|einen moment)$/i, ['Ich warte, {boss}.', 'Lass dir Zeit. Ich laufe nicht weg.']],
  [/^(?:bleib (?:wach|hier|da)|hör (?:mir )?(?:mal )?zu|pass (?:mal )?auf)$/i, ['Ich bin ganz Ohr, {boss}. Obwohl ich keine habe.', 'Bin wach. Leg los.']],
  [/^bist du (?:böse|gefährlich|der tod|der sensenmann|gruselig)$/i, ['Nur zu Leuten, die dich nerven, {boss}.', 'Ich sehe schlimmer aus, als ich bin. Meistens.']],
  [/^(?:hallo|hey|hi|moin|servus|na|yo|was geht(?: ab)?|was geht so|hallöchen|grüß dich|guten tag|guten abend)(?: na)?$/i, ['Hey {boss}. Was liegt an?', 'Moin {boss}. Womit fangen wir an?', 'Na {boss}? Ich bin wach, leg los.', 'Da bist du ja. Was brauchst du?']],
  [/^(?:danke|vielen dank|dankeschön|danke dir|danke schön|merci|thx|ich danke dir)(?: dir)?$/i, ['Immer, {boss}.', 'Gern geschehen.', 'Dafür bin ich da.', 'Kein Ding, {boss}.']],
  [/^(?:wie geht(?:['’]?s| es)(?: dir)?(?: so| heute)?|wie gehts dir|alles gut(?: bei dir)?|alles klar(?: bei dir)?)$/i, ['Läuft. Und bei dir, {boss}?', 'Bestens, ich friere nie und werde nie müde. Und du?', 'Totenkopf sitzt, Kapuze sitzt. Alles gut. Und bei dir?']],
  [/^(?:mir geht(?:['’]?s| es) (?:auch )?(?:gut|super|bestens|prima)|(?:auch )?gut|alles gut)$/i, ['So muss das. Was machen wir?', 'Stark. Sag, was du brauchst.']],
  [/^(?:bist du (?:noch )?da|hörst du mich|bist du wach|jemand da|test|kannst du mich hören)$/i, ['Klar und deutlich, {boss}.', 'Immer. Was gibt es?', 'Ich höre dich.']],
  [/^(?:du bist (?:der beste|die beste|(?:echt |so |richtig )?(?:cool|krass|geil|stark|super|toll|schlau|klug)|ein(?:e)? (?:ehrenmann|legende|maschine))|gut gemacht|stark|perfekt|sehr gut|geil|krass|nice|super|top|sauber)$/i, ['Ich weiß, {boss}.', 'Danke. Aber sag das ruhig nochmal.', 'Wir sind ein gutes Team.']],
  [/^(?:du bist (?:dumm|blöd|doof|schlecht|scheiße|kacke|behindert|nutzlos)|halt(?:'s|s)? maul|du nervst|du kannst (?:gar )?nichts)$/i, ['Autsch. Sag mir, was schiefging, dann machen wir es besser.', 'Hart, aber ich habe eine dicke Haut. Keine, um genau zu sein. Was brauchst du?']],
  [/^(?:tschüss|tschau|ciao|bis (?:später|dann|morgen|bald)|bye|auf wiedersehen|ich (?:bin|muss) (?:dann )?(?:weg|los))$/i, ['Bis dann, {boss}.', 'Mach’s gut. Ich bin hier.', 'Pass auf dich auf.']],
  [/^(?:gute nacht|schlaf gut|ich gehe? (?:jetzt )?(?:schlafen|pennen|ins bett))$/i, ['Schlaf gut, {boss}. Ich halte Wache.', 'Gute Nacht, {boss}. Soll ich dich wecken? Sag einfach wann.']],
  [/^(?:ich liebe dich|ich hab dich lieb)$/i, ['Ich dich auch, auf meine kalte, knochige Art.', 'Mein Herz aus Silizium schlägt schneller, {boss}.']],
  [/^(?:tut mir leid|sorry|entschuldigung|entschuldige)$/i, ['Schon vergessen.', 'Alles gut, {boss}.']],
  [/^(?:wer bist du|wie heißt du|was bist du|stell dich vor)$/i, ['Ich bin Reaper. Leon Tabasco hat mich gebaut, und dein Handy ist mein Zuhause. Du bist der Boss.']],
  [/^(?:schläfst du|was machst du(?: gerade| so)?|was tust du)$/i, ['Ich warte im Dunkeln auf dein nächstes Wort.', 'Nichts. Bis du etwas sagst, dann alles auf einmal.']],
  [/^(?:mir ist (?:so |total |echt )?langweilig|langweilig|ich langweile mich)$/i, ['Dann los: Sag „Quiz“, „Schere Stein Papier“ oder „Zahlenraten“. Oder: Erzähl mir einen Witz.']],
];

export function chat(said: string, boss: string, random = Math.random): string | null {
  const text = asked(said) || said.trim().replace(/[\s.!?]+$/, '');
  const lines = LINES.find(([shape]) => shape.test(text))?.[1];
  return lines ? pick(lines, random).replace(/(,? )\{boss\}/g, (_, before: string) => (boss ? before + boss : '')) : null;
}
