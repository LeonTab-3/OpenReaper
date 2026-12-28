/** Help with the iPhone itself, right and offline: what no app may do for you, step by step. */
import { asked } from './asked';

const HOW = String.raw`(?:wie (?:mache?|kann|geht|lösche?|ändere?|wechs(?:el|le)|stelle?|nehme?|scanne?|teile?|verstecke?|blockiere?|erstelle?)(?: ich| man)? (?:das |mit )?|zeig(?:e)? mir,? wie (?:ich|man) )`;
const HELP: [RegExp, string][] = [
  [/^(?:mein |das )?(?:internet|wlan|wifi) (?:geht|funktioniert|läuft|klappt) (?:gerade |schon wieder )?nicht(?: mehr)?$|^ich habe? kein (?:internet|netz|wlan)$/i, 'Mach den Flugmodus kurz an und wieder aus. Hilft das nicht, starte den Router neu. Wecker, Timer und Rechnen kann ich auch ohne Netz.'],
  [/^(?:mein )?(?:handy|iphone|speicher) ist (?:fast |ganz )?voll$|^ich habe? keinen speicher(?:platz)?(?: mehr)?$/i, 'Einstellungen, Allgemein, iPhone-Speicher: Da steht, was am meisten Platz frisst. Meist sind es Videos. In Fotos liegt Gelöschtes noch 30 Tage unter „Zuletzt gelöscht“.'],
  [/^(?:mein )?(?:handy|iphone) (?:ist|wird) (?:so |total |sehr |zu )?heiß$/i, 'Nimm es vom Ladekabel, zieh die Hülle ab und leg es in den Schatten. Nicht in den Kühlschrank, da bildet sich Wasser.'],
  [/^ich (?:habe? mein (?:handy|iphone) verloren|finde mein (?:handy|iphone) nicht)$|^mein (?:handy|iphone) (?:ist weg|wurde geklaut|ist geklaut)$/i, 'Öffne auf einem anderen Gerät icloud.com/find. Da siehst du es auf der Karte, lässt es klingeln oder sperrst es als verloren.'],
  [new RegExp(`^${HOW}?(?:einen |nen |ein )?(?:screenshot|bildschirmfoto)(?: machen| mache| macht)?$|^mache? (?:mir )?(?:einen |nen )?screenshot$`, 'i'), 'Drück die Seitentaste und Lauter gleichzeitig kurz. Bei einem iPhone mit Home-Taste: Seitentaste und Home.'],
  [new RegExp(`^${HOW}?(?:meinen |den )?bildschirm (?:aufnehmen|filmen|aufzeichnen)$|^${HOW}(?:eine )?bildschirmaufnahme(?: machen| starten)?$`, 'i'), 'Wisch von oben rechts herunter und tipp auf den Kreis mit dem Punkt. Fehlt er, füge im Kontrollzentrum „Bildschirmaufnahme“ hinzu.'],
  [new RegExp(`^${HOW}(?:eine |die )?apps?(?: löschen| deinstallieren)?$|^wie (?:deinstalliere|entferne) ich (?:eine )?app$`, 'i'), 'Halt das Symbol gedrückt, bis das Menü kommt, dann „App entfernen“ und „App löschen“.'],
  [/^(?:lösche?|deinstalliere?) (?:mir )?(?:die app )?(?:tiktok|instagram|snapchat|whatsapp|facebook|youtube|spotify|netflix|telegram|discord)(?: vom handy)?$/i, 'Apps löschen darf nur dein Finger: Halt das Symbol gedrückt, dann „App entfernen“ und „App löschen“.'],
  [/^(?:wie (?:ändere?|wechs(?:el|le)|stelle?) ich |(?:änder(?:e)?|wechs(?:el|le)|stelle?|setze?) )(?:mein |das |den |ein neues )?(?:hintergrundbild|sperrbildschirm|wallpaper|hintergrund)(?: ein| ändern)?$/i, 'Halt den Sperrbildschirm gedrückt und tipp auf das Plus. Oder in den Einstellungen unter „Hintergrundbild“.'],
  [/^(?:mein )?(?:handy|iphone) (?:ist|wurde) (?:nass|ins wasser gefallen)(?: geworden)?$|^(?:mein )?(?:handy|iphone) ist ins (?:wasser|klo) gefallen$/i, 'Schalt es aus, trockne es ab und halt den Anschluss nach unten. Nicht laden, bis er trocken ist, das kann einige Stunden dauern. Kein Reis und kein Föhn.'],
  [/^(?:mache? )?mein (?:handy|iphone) (?:schneller|ist (?:so |total |sehr )?(?:langsam|lahm))$|^warum ist mein (?:handy|iphone) so langsam$/i, 'Starte es einmal neu, installier das neueste iOS und schaff Platz: Einstellungen, Allgemein, iPhone-Speicher. Danach läuft es meist flüssiger.'],
  [/^mein akku (?:ist (?:fast |bald |gleich )?(?:leer|alle)|geht (?:so )?schnell leer|hält nicht (?:lange|mehr))$|^wie spare ich akku$/i, 'Sag „Stromsparmodus an“ und „Bildschirm dunkler“. Was am meisten verbraucht, steht in den Einstellungen unter „Batterie“.'],
  [/^(?:mein )?(?:handy|iphone) (?:hängt|reagiert nicht(?: mehr)?|ist eingefroren)$/i, 'Drück kurz Lauter, kurz Leiser und halt dann die Seitentaste, bis der Apfel kommt.'],
  [/^wie (?:blockiere?|sperre?) ich (?:eine nummer|jemanden|einen kontakt|einen anrufer)$/i, 'In der Telefon-App auf das i neben der Nummer tippen, ganz unten steht „Anrufer blockieren“.'],
  [/^wie scanne? ich (?:einen |den )?qr[ -]?code$/i, 'Sag „Mach ein Foto“ und halt die Kamera auf den Code. Oben erscheint dann der Link.'],
  [/^(?:aktualisiere? (?:die app|dich)|gibt es ein update|update dich|bist du aktuell|hast du ein update)$/i, 'Eine neue Version bekommst du als Datei und spielst sie über die alte. Deine Einstellungen bleiben dabei. Welche du hast, sage ich dir auf „Welche Version bist du“.'],
];

export function howTo(said: string): string | null {
  const text = asked(said);
  return HELP.find(([shape]) => shape.test(text))?.[1] ?? null;
}
