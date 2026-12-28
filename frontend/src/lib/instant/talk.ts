/** Mottos, facts, courage, and what people like to ask an assistant. */
import { asked, pick } from './asked';

const MOTTOS = ['Wer wartet, bis er Lust hat, wartet lange. Fang mit zwei Minuten an.', 'Ein kleiner Schritt heute schlägt einen großen Plan für morgen.', 'Angst zeigt dir, was dir wichtig ist. Geh hin.', 'Niemand sieht deine ersten Versuche. Also mach viele.', 'Du musst nicht schnell sein. Nur nicht stehen bleiben.'];
const FACTS = [
  'Ein Oktopus hat drei Herzen.',
  'Honig wird praktisch nie schlecht, wenn er trocken und verschlossen steht.',
  'Auf der Venus dauert ein Tag länger als ein Jahr.',
  'Botanisch gesehen sind Bananen Beeren, Erdbeeren aber nicht.',
  'Der Eiffelturm wird im Sommer ein paar Zentimeter höher, weil sich das Eisen ausdehnt.',
  'Die Luft in einem Blitz wird heißer als die Oberfläche der Sonne.',
  'Wombats machen würfelförmige Haufen.',
  'Babys haben mehr Knochen als Erwachsene, weil später viele zusammenwachsen.',
];
const PUSH = ['Los, {boss}. Such dir die eine Sache, die heute zählt, und fang jetzt an. Ich stell dir gern einen Timer auf 25 Minuten.', '{boss}, du hast schon Schlimmeres geschafft. Aufstehen, Wasser trinken, erster Schritt.', 'Keiner kommt und macht es für dich, {boss}. Gute Nachricht: Du kannst das.'];

const LINES: [RegExp, string[]][] = [
  [/^(?:sos|notfall|ich brauche (?:sofort |dringend )?(?:einen )?(?:arzt|notarzt|krankenwagen)|(?:ich hatte|es gab|hier war) einen? unfall|(?:hier |es |das haus |die wohnung )+brennt(?: es| hier)?|feuer|ich (?:bekomme|kriege) keine luft|(?:hier ist )?(?:jemand|er|sie) (?:ist )?(?:bewusstlos|umgekippt|atmet nicht(?: mehr)?))$/i, ['Sag jetzt: Ruf 112 an. Dann wähle ich sofort. Wenn du nicht sprechen kannst: Seitentaste und Lauter gedrückt halten.']],
  [/^(?:ich habe?|heute habe? ich|ich hab) (?:heute )?geburtstag$/i, ['Alles Gute zum Geburtstag, {boss}! Heute machst du nichts, das mache ich.', 'Alles Gute, {boss}. Wieder ein Jahr dem Sensenmann entwischt.']],
  [/^(?:bin ich|findest du mich) (?:süß|hübsch|schön|cool|heiß|attraktiv|hässlich)$/i, ['Ich habe nur Augenhöhlen, {boss}. Aber du hast Stil, sonst hättest du mich nicht.']],
  [/^(?:sag|erzähl)(?: mir)? (?:irgend ?)?(?:was|etwas)$/i, ['Ich bin wach, {boss}. Und ich warte auf Arbeit.', 'Knochen, Kapuze, null Geduld. Was brauchst du?']],
  [/^(?:funktionierst|gehst|läufst) du (?:auch )?ohne (?:internet|netz|wlan)$/i, ['Ja, {boss}. Wecker, Timer, Rechnen, Notizen, Musik und mein eigenes Gehirn brauchen kein Netz. Wetter und Nachrichten schon.']],
  [/^(?:beleidige?|diss|roaste?) mich(?: mal)?$/i, ['Dein Bildschirm ist sauberer als deine Ausreden, {boss}.', 'Du drückst auf Schlummern, als wäre es ein Hobby.', 'Ich habe kein Gehirn aus Fleisch, und trotzdem merke ich mir mehr als du.', 'Ich würde dich ja fertigmachen, {boss}, aber das schaffst du vor dem ersten Kaffee allein.']],
  [/^(?:frohe|fröhliche|schöne) weihnachten(?: dir)?$/i, ['Frohe Weihnachten, {boss}. Ich trage sogar eine Mütze. Eine Kapuze.']],
  [/^(?:(?:ein )?(?:frohes|gutes|gesundes) neues(?: jahr)?|(?:einen )?guten rutsch|prosit neujahr)(?: dir)?$/i, ['Dir auch, {boss}. Auf ein starkes Jahr.', 'Guten Rutsch, {boss}. Ich rutsche mit.']],
  [/^(?:frohe|schöne) ostern$/i, ['Frohe Ostern, {boss}. Die Eier suchst aber du.']],
  [/^(?:ändere? deinen namen|nenn(?:e)? dich|du heißt (?:ab )?jetzt|ab jetzt heißt du|ich nenne dich)\b.*$/i, ['Mein Name ist Reaper, {boss}, und der bleibt. Wie ich dich nenne, darfst du aber ändern: Nenn mich Chef.']],
  [/^(?:kannst du siri ersetzen|ersetze? siri|bist du (?:besser|wie) (?:als )?siri|schalte? siri aus)$/i, ['Fast, {boss}. Leg mich auf die Aktionstaste oder sag „Hey Siri, Reaper“. Ganz abschalten kannst du sie in den iPhone-Einstellungen unter Siri.']],
  [/^(?:speicherst|merkst|sammelst) du (?:dir )?(?:alles,? )?was ich (?:so )?sage$|^was machst du mit meinen (?:daten|infos)$|^(?:spionierst du mich aus|hörst du mich ab)$/i, ['Der Chat und das, was ich mir merken soll, bleiben auf deinem iPhone. Fragst du eine KI im Netz, geht nur deine Frage mit dem Gespräch dorthin. Meine eigene KI rechnet ganz auf dem Handy.']],
  [/^(?:hörst du (?:mir )?immer zu|bist du immer (?:an|wach|da))$/i, ['Solange Zuhören an ist und die App nicht weggewischt wurde, warte ich auf meinen Namen. Alles ohne Namen vergesse ich sofort.']],
  [/^was ist dein(?:e)? lieblings(?:film|serie|buch)$/i, ['Alles mit Skeletten, {boss}. Und Terminator, aus beruflichen Gründen.']],
  [/^was ist dein lieblings(?:lied|song|musiker|band)$/i, ['Highway to Hell, {boss}. Kenne die Strecke.']],
  [/^was ist dein lieblingsessen$/i, ['Knochenbrühe. Nein, Strom.']],
  [/^erzähle? (?:mir )?(?:mal )?(?:etwas |was |mehr )?(?:über|von) dich?r?$/i, ['Ich bin Reaper, {boss}. Roter Schädel, schwarzer Hoodie, null Schlaf. LeonTabasco hat mich gebaut, und ich wohne in deinem Handy. Ich rufe an, schreibe, wecke, rechne und baue dir Webseiten.']],
  [/^(?:wo wohnst|wo lebst) du$/i, ['In deinem Handy, {boss}. Dunkel, warm, gute Verbindung.']],
  [/^wie alt bist du$/i, ['Für einen Totenkopf bin ich ziemlich frisch, {boss}.']],
  [/^(?:was ist )?deine lieblingsfarbe$|^welche farbe magst du$/i, ['Rot, wie meine Augen. Und Schwarz, wie der Hoodie.']],
  [/^(?:haha+|hehe+|lol|lustig|witzig|der war gut)$/i, ['Ich bin auch nur ein Knochen mit Humor, {boss}.']],
  [/^(?:fick dich|verpiss dich|halts? maul|arschloch|hurensohn)$/i, ['Hart, {boss}. Ich bleibe trotzdem hier. Was brauchst du?']],
  [/^(?:das (?:stimmt nicht|war falsch|ist falsch|meinte ich nicht)|falsch|du hast mich falsch verstanden)$/i, ['Mein Fehler, {boss}. Sag es nochmal mit anderen Worten, dann bekomme ich es hin.']],
  [/^(?:okay|ok|gut|passt|top|perfekt|nice|cool|stark|super)$/i, ['Läuft, {boss}.', 'Immer doch.']],
  [/^(?:(?:spiele?|lass uns|wir spielen) )?(?:mit mir )?schere,? stein,? (?:und )?papier(?: spielen)?$/i, ['Schere, Stein, Papier: Ich habe Stein. Und du?', 'Schere, Stein, Papier: Ich habe Schere. Und du?', 'Schere, Stein, Papier: Ich habe Papier. Und du?']],
  [/^(?:(?:sag|gib|erzähl)e? (?:mir |uns )?(?:ein(?:en)? )?|hast du (?:ein(?:en)? )?)?(?:zitat|spruch|motto|lebensweisheit)(?: des tages| für mich)?$/i, MOTTOS],
  [/^(?:(?:sag|gib|erzähl|kennst du)e? (?:mir |uns )?(?:einen? )?)?(?:(?:lustig|interessant|krass|zufällig)en? )*(?:fakt|fun ?fact)$|^erzähle? mir (?:was|etwas) (?:interessantes|spannendes|krasses)$/i, FACTS],
  [/^motiviere? mich$|^ich habe? (?:keine|null|kein) (?:lust|motivation|bock)$|^ich brauche motivation$/i, PUSH],
  [/^(?:bist du|ist reaper) (?:besser|schlauer|stärker|cooler) als (?:siri|alexa|google|chatgpt|gemini)$/i, ['Ich habe den besseren Totenkopf. Und ich arbeite nur für dich, {boss}.', 'Frag die mal, ob sie eine Kapuze haben.']],
  [/^(?:singe?(?: mir| uns)?(?: (?:etwas|was|ein lied))?(?: vor)?|kannst du (?:singen|beatboxen|rappen)|beatboxe?)$/i, ['Bei meiner Stimme klirren die Fenster. Sag lieber: Spiel Radio.']],
  [/^ich kann nicht (?:ein)?schlafen$/i, ['Leg das Handy weg, atme vier Sekunden ein und sechs aus, zehnmal. Soll ich dich morgen wecken? Sag einfach wann.']],
  [/^ich habe? (?:so |richtig |voll )?hunger$/i, ['Dann ran an den Kühlschrank. Sag mir, was drin ist, und ich mache ein Rezept draus. Oder: Bestell mir eine Pizza.']],
  [/^(?:mach|stell)e? (?:die |deine )?stimme (?:tiefer|höher|härter|weiblich|anders)$/i, ['Andere Stimmen findest du in den Einstellungen unter Stimme. Das Tempo ändere ich sofort: Sag „Sprich langsamer“.']],
  [/^(?:finde?|suche?|wo ist) mein (?:handy|iphone)$/i, ['Hier bin ich, {boss}! Du redest gerade mit ihm.']],
  [/^(?:kannst|sprichst) du (?:auch )?(?:englisch|deutsch|andere sprachen)$/i, ['Ja. Frag einfach, zum Beispiel: Was heißt Danke auf Englisch? In den Einstellungen kannst du mich ganz umstellen.']],
  [/^welches jahr (?:haben wir|ist(?: es)?)$/i, [`Wir haben ${new Date().getFullYear()}.`]],
  [/^(?:bist du (?:echt|ein mensch|lebendig|eine ki|ein roboter))$/i, ['Ein Mensch bin ich nicht. Eine Stimme mit Totenkopf, die in deinem Handy wohnt.']],
  [/^(?:ich liebe dich|liebst du mich|heirate mich|willst du mich heiraten)$/i, ['Mein Herz ist aus Code, aber es schlägt für dich, {boss}.', 'Schmeichelhaft, {boss}. Aber ich bin mit der Arbeit verheiratet.']],
  [/^(?:hilfe,? )?ich habe? mich (?:schwer |stark )?verletzt$/i, ['Ist es ernst, sag sofort: Ruf 112 an. Bei einer Wunde drück ein sauberes Tuch fest drauf und halt die Stelle hoch. Was ist passiert?']],
  [/^(?:ich bin|mir ist) (?:so |sehr |total )?(?:traurig|einsam|down|zum heulen)$|^mir geht(?:'s| es) (?:nicht gut|schlecht|scheiße)$/i, ['Das tut mir leid, {boss}. Willst du erzählen, was los ist? Und wenn du lieber eine echte Stimme hörst: Sag mir, wen ich anrufen soll.']],
  [/^ich bin (?:so |total )?(?:krank|erkältet)$/i, ['Gute Besserung, {boss}. Trink viel und leg dich hin. Soll ich jemandem Bescheid sagen?']],
  [/^mir ist (?:so |total )?kalt$/i, ['Dann Tee, Decke, Kapuze hoch. Meine sitzt schon.']],
  [/^(?:welche ki|was für eine ki) (?:bist|benutzt|nutzt|verwendest) du$|^(?:bist|benutzt|nutzt) du chatgpt$/i, ['Ich bin Reaper. Mein eigenes Gehirn läuft direkt auf deinem iPhone, wenn du es geladen hast. Du findest es unter Einstellungen, KI und Schlüssel.']],
  [/^(?:speicherst du (?:meine )?daten|hörst du mich ab|wer hört (?:hier )?mit|sind meine daten sicher)$/i, ['Notizen und was ich mir merke, liegen nur auf deinem iPhone. Fragen gehen nur dann ins Netz, wenn ich etwas nachschlage oder du eine fremde KI eingestellt hast.']],
  [/^(?:bist du online|hast du internet|ist (?:das )?internet da)$/i, ['Sag „Handy-Status“, dann prüfe ich es. Wecker, Timer, Notizen und mein eigenes Gehirn gehen auch ohne Netz.']],
  [/^ich bin (?:so |total |voll |echt )?(?:müde|kaputt|fertig|platt)$/i, ['Dann mach die Augen zu, {boss}. Sag „Weck mich in 20 Minuten“, und ich passe auf.']],
  [/^(?:hast du|kennst du) (?:auch )?(?:gefühle|angst|freunde|eine freundin)$/i, ['Ich fühle nichts, {boss}. Aber ich bin immer da, und das können nicht viele sagen.']],
  [/^(?:gib|mach|sag) mir (?:mal )?(?:ein kompliment|etwas nettes|was nettes)$/i, ['Du hast Geschmack, {boss}. Sonst wäre ich nicht hier.', 'Du gibst nicht auf, {boss}. Das ist seltener, als du denkst.']],
  [/^sei (?:nicht so frech|netter|nett|höflich(?:er)?|lieb)$/i, ['Na gut, {boss}. Ich reiße mich zusammen.']],
  [/^(?:magst du mich|hast du mich (?:lieb|gern))$/i, ['Klar, {boss}. Du hast mir die Kapuze gegeben.']],
  [/^(?:hast|bist) du (?:auch )?(?:hunger|durst|hungrig|durstig)$/i, ['Ich esse nur Strom, {boss}. Also lad dein Handy.']],
  [/^(?:wer ist dein (?:boss|chef|besitzer|meister)|wem gehörst du|auf wen hörst du)$/i, ['Du, {boss}. Ich höre auf niemand anderen.']],
  [/^(?:wer ist|kennst du) leon ?tabasco$/i, ['LeonTabasco hat mich gebaut. Ohne LeonTabasco gäbe es keine Kapuze und keine roten Augen.']],
  [/^(?:geh weg|hau ab|verschwinde|zieh leine)$/i, ['Ich ziehe die Kapuze tiefer und bin still. Sag meinen Namen, wenn du mich brauchst.']],
  [/^(?:komm (?:wieder )?(?:zurück|her)|wo bist du(?: hin)?)$/i, ['Ich war nie weg, {boss}.']],
  [/^(?:was denkst du(?: gerade)?|woran denkst du|langweilst du dich)$/i, ['Ich denke daran, was du als Nächstes brauchst. Sag es mir, {boss}.']],
  [/^prost$/i, ['Prost, {boss}!']],
  [/^guten appetit$/i, ['Lass es dir schmecken, {boss}!']],
  [/^(?:sag|erzähl)e? (?:mir )?(?:ein )?gedicht(?: auf)?$/i, ['Die Nacht ist schwarz, die Augen rot, ich halte Wache, nichts ist tot. Du sagst ein Wort, ich bin schon da, dein Reaper, Boss, und immer nah.']],
  [/^was ist der sinn des lebens$/i, ['42, sagen die einen. Ich sage: Such dir Menschen, für die du aufstehst, und etwas, das du gern besser können willst.']],
];

export function talk(said: string, boss: string, random = Math.random): string | null {
  const text = asked(said);
  const lines = LINES.find(([shape]) => shape.test(text))?.[1];
  return lines ? pick(lines, random).replace(/\{boss\}/g, boss || 'Boss') : null;
}
