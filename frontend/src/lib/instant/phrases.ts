/** "Was heißt danke auf Spanisch?": the words you need on a trip, right and without any AI. Longer sentences are for the AI. */
import { calledName } from '../names';
import { asked, big } from './asked';

const LANGUAGES = ['englisch', 'spanisch', 'französisch', 'italienisch', 'türkisch', 'polnisch', 'niederländisch', 'portugiesisch'] as const;
const WORDS: Record<string, readonly string[]> = {
  'hallo': ['Hello', 'Hola', 'Bonjour', 'Ciao', 'Merhaba', 'Cześć', 'Hallo', 'Olá'],
  'guten morgen': ['Good morning', 'Buenos días', 'Bonjour', 'Buongiorno', 'Günaydın', 'Dzień dobry', 'Goedemorgen', 'Bom dia'],
  'guten tag': ['Good afternoon', 'Buenos días', 'Bonjour', 'Buongiorno', 'İyi günler', 'Dzień dobry', 'Goedendag', 'Bom dia'],
  'guten abend': ['Good evening', 'Buenas noches', 'Bonsoir', 'Buonasera', 'İyi akşamlar', 'Dobry wieczór', 'Goedenavond', 'Boa noite'],
  'gute nacht': ['Good night', 'Buenas noches', 'Bonne nuit', 'Buonanotte', 'İyi geceler', 'Dobranoc', 'Welterusten', 'Boa noite'],
  'tschüss': ['Goodbye', 'Adiós', 'Au revoir', 'Arrivederci', 'Hoşça kal', 'Do widzenia', 'Tot ziens', 'Tchau'],
  'auf wiedersehen': ['Goodbye', 'Adiós', 'Au revoir', 'Arrivederci', 'Hoşça kalın', 'Do widzenia', 'Tot ziens', 'Adeus'],
  'danke': ['Thank you', 'Gracias', 'Merci', 'Grazie', 'Teşekkür ederim', 'Dziękuję', 'Dank je', 'Obrigado'],
  'bitte': ['Please', 'Por favor', 'S’il vous plaît', 'Per favore', 'Lütfen', 'Proszę', 'Alsjeblieft', 'Por favor'],
  'entschuldigung': ['Excuse me', 'Perdón', 'Pardon', 'Scusi', 'Affedersiniz', 'Przepraszam', 'Sorry', 'Desculpe'],
  'ja': ['Yes', 'Sí', 'Oui', 'Sì', 'Evet', 'Tak', 'Ja', 'Sim'],
  'nein': ['No', 'No', 'Non', 'No', 'Hayır', 'Nie', 'Nee', 'Não'],
  'hilfe': ['Help', 'Ayuda', 'Au secours', 'Aiuto', 'İmdat', 'Pomocy', 'Help', 'Socorro'],
  'prost': ['Cheers', 'Salud', 'Santé', 'Salute', 'Şerefe', 'Na zdrowie', 'Proost', 'Saúde'],
  'guten appetit': ['Enjoy your meal', 'Buen provecho', 'Bon appétit', 'Buon appetito', 'Afiyet olsun', 'Smacznego', 'Eet smakelijk', 'Bom apetite'],
  'ich liebe dich': ['I love you', 'Te quiero', 'Je t’aime', 'Ti amo', 'Seni seviyorum', 'Kocham cię', 'Ik hou van je', 'Eu te amo'],
  'wie geht es dir': ['How are you?', '¿Cómo estás?', 'Comment ça va ?', 'Come stai?', 'Nasılsın?', 'Jak się masz?', 'Hoe gaat het?', 'Como estás?'],
  'alles gute zum geburtstag': ['Happy birthday', 'Feliz cumpleaños', 'Joyeux anniversaire', 'Buon compleanno', 'Doğum günün kutlu olsun', 'Wszystkiego najlepszego z okazji urodzin', 'Gefeliciteerd met je verjaardag', 'Feliz aniversário'],
  'die rechnung': ['The bill, please', 'La cuenta, por favor', 'L’addition, s’il vous plaît', 'Il conto, per favore', 'Hesap, lütfen', 'Poproszę rachunek', 'De rekening, alstublieft', 'A conta, por favor'],
  'wo ist die toilette': ['Where is the toilet?', '¿Dónde está el baño?', 'Où sont les toilettes ?', 'Dov’è il bagno?', 'Tuvalet nerede?', 'Gdzie jest toaleta?', 'Waar is het toilet?', 'Onde fica a casa de banho?'],
  'wie viel kostet das': ['How much is that?', '¿Cuánto cuesta?', 'Combien ça coûte ?', 'Quanto costa?', 'Bu ne kadar?', 'Ile to kosztuje?', 'Hoeveel kost dat?', 'Quanto custa?'],
  'ich spreche kein deutsch': ['I don’t speak German', 'No hablo alemán', 'Je ne parle pas allemand', 'Non parlo tedesco', 'Almanca bilmiyorum', 'Nie mówię po niemiecku', 'Ik spreek geen Duits', 'Não falo alemão'],
};
const SAME: Record<string, string> = { tschau: 'tschüss', ciao: 'tschüss', dankeschön: 'danke', 'vielen dank': 'danke', 'wie gehts': 'wie geht es dir', "wie geht's": 'wie geht es dir', 'wie geht es': 'wie geht es dir', 'die rechnung bitte': 'die rechnung', 'happy birthday': 'alles gute zum geburtstag', 'was kostet das': 'wie viel kostet das' };
const TO = `(?:auf|ins?) (${LANGUAGES.join('|')})e?`;
const SHAPES = [
  new RegExp(`^(?:was (?:heißt|bedeutet|ist)|wie (?:sagt man|sage ich|heißt)|übersetz(?:e)?(?: mir)?|sag)[:,]? (.{2,40}?) ${TO}$`, 'iu'),
  new RegExp(`^(.{2,40}?) ${TO}$`, 'iu'),
];

export function phrases(said: string): string | null {
  const text = calledName(said).replace(/^Reaper, /, '').replace(/[„“"‚‘]/g, '').trim();
  // Not `asked`: it would drop the word "bitte", which may be the question itself.
  for (const shape of SHAPES) {
    const m = text.replace(/[\s.!?]+$/, '').match(shape) ?? asked(text).match(shape);
    const wish = m?.[1].toLowerCase().replace(/[?!.]$/, '').trim();
    const words = wish ? WORDS[SAME[wish] ?? wish] : undefined;
    const language = m?.[2].toLowerCase() as (typeof LANGUAGES)[number] | undefined;
    if (words && language) return `${big(m![1])} heißt auf ${big(language)}: ${words[LANGUAGES.indexOf(language)]}`.replace(/([^.!?])$/, '$1.');
  }
  return null;
}
