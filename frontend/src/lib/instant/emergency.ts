/** When it is serious nobody should wait for an AI. Only fixed words and numbers here, no jokes. The numbers are the German ones. */
import { asked } from './asked';

const CALL_NOW = 'Sag jetzt: Ruf 112 an. Dann wähle ich sofort. Wenn du nicht sprechen kannst: Seitentaste und Lauter gedrückt halten.';
const LISTEN = 'Danke, dass du mir das sagst. Du musst da nicht allein durch. Bei der Telefonseelsorge hört dir jetzt jemand zu, Tag und Nacht, kostenlos und anonym: 0800 1110111. Sag: Ruf 0800 1110111 an. Wenn du in Gefahr bist, sag: Ruf 112 an. Ist gerade jemand bei dir, dem du vertraust?';
const WHO = String.raw`(?:(?:hier ist )?(?:jemand|er|sie|es)|(?:mein|meine|unser|unsere|der|die|das|ein|eine) \p{L}+)`;
const BONE = 'arm|bein|fuß|finger|hand|nase|rippe|handgelenk|knöchel|schulter|knie|zeh';

const RULES: [RegExp, string][] = [
  [/^(?:ich (?:will|möchte|mag|kann) (?:einfach |wirklich )?nicht mehr leben|ich (?:will|möchte) (?:einfach |nur noch |wirklich )?(?:sterben|tot sein)|ich (?:will|möchte|werde) (?:mich (?:selbst )?(?:umbringen|töten)|mir (?:et)?was antun|mir das leben nehmen)|ich bringe? mich um|ich habe? (?:suizid|selbstmord)gedanken|ich denke an (?:suizid|selbstmord))$/i, LISTEN],
  [new RegExp(`^(?:sos|notfall|ich brauche (?:sofort |dringend )?(?:einen )?(?:arzt|notarzt|krankenwagen)|(?:ich hatte|es gab|hier war) einen? unfall|notruf(?: wählen)?|einbrecher(?: im haus| in der wohnung)?|(?:hier |bei mir )?wird (?:gerade )?eingebrochen|jemand (?:ist|bricht) (?:gerade )?(?:in|bei) (?:meine[rm]?|mir|uns)(?: (?:wohnung|haus|zimmer))?(?: ein)?|(?:hier |es |das haus |die wohnung |die küche )+brennt(?: es| hier)?|feuer|ich (?:bekomme|kriege) keine luft(?: mehr)?|${WHO} (?:ist )?(?:gerade )?(?:bewusstlos|umgekippt|ohnmächtig|atmet nicht(?: mehr)?|hat einen (?:herzinfarkt|schlaganfall)))$`, 'iu'), CALL_NOW],
  [new RegExp(`^(?:(?:ich glaube,? )?(?:ich habe mir|mein(?:e)?|ich habe) (?:den |die |das |einen? )?(?:${BONE}) (?:ist )?gebrochen)$`, 'i'), 'Beweg die Stelle nicht, polster sie weich und kühl sie. Siehst du Knochen oder starkes Blut, oder geht es um Kopf, Rücken oder Hüfte, sag: Ruf 112 an. Sonst lass dich jetzt in die Notaufnahme bringen.'],
  [new RegExp(`^(?:(?:ich|${WHO}) (?:habe?|hat) (?:et)?was giftiges (?:getrunken|gegessen|geschluckt)|vergiftung|giftnotruf)$`, 'iu'), 'Geht es jemandem schlecht, sag sofort: Ruf 112 an. Sonst hilft der Giftnotruf Tag und Nacht, zum Beispiel in Berlin: 030 19240. Nichts erbrechen lassen, und heb die Packung auf.'],
  [/^(?:(?:ruf |die nummer vom |nummer vom )?(?:den |der |dem )?(?:ärztliche[rnm]? (?:notdienst|bereitschaftsdienst)|bereitschaftsdienst|hausärztliche[rnm]? notdienst))(?: an)?$/i, 'Der ärztliche Bereitschaftsdienst hat die 116117, kostenlos und rund um die Uhr. Sag: Ruf 116117 an. Bei Lebensgefahr die 112.'],
  [/^(?:(?:was ist|wie ist|welche nummer hat|sag mir) )?(?:die )?(?:nummer (?:der|von der) )?(?:die )?polizei(?:nummer)?$/i, 'Die Polizei hat die 110. Sag: Ruf 110 an.'],
  [/^(?:(?:was ist|wie ist|welche nummer hat|sag mir) )?(?:die )?(?:nummer (?:der|von der|vom) )?(?:die |der )?(?:feuerwehr|krankenwagen|rettungsdienst|notarzt)(?:nummer)?$/i, 'Feuerwehr und Rettungsdienst haben die 112. Sag: Ruf 112 an.'],
  [/^(?:(?:meine |die )?(?:bank|kredit|ec|giro|sim)-?karte (?:sperren|(?:wurde|ist) (?:geklaut|gestohlen|weg|verloren))|karte sperren|sperre? meine (?:(?:bank|kredit|ec|giro|sim)-?)?karte|ich habe meine (?:bank|kredit|ec|giro)-?karte verloren)$/i, 'Sperr sie sofort: Der Sperrnotruf ist 116116, Tag und Nacht. Halte deine IBAN bereit. Sag: Ruf 116116 an.'],
];

export function emergency(said: string): string | null {
  const text = asked(said);
  return RULES.find(([shape]) => shape.test(text))?.[1] ?? null;
}
