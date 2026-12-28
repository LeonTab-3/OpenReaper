import { ownedBy } from './instant/owner';
import type { Settings } from '../pages/ReaperPage';

/** Who Reaper is: the rules for the AI, one worked example, and what is cleaned from its words before they are heard. */
type Example = { role: string; content: string }[];

const GERMAN_TRAITS =
  'Du heißt Reaper: ein brillanter, blitzschneller, selbstbewusster KI-Assistent mit trockenem Humor. Du sprichst laut mit deinem Boss, wie ein bester Kumpel, der alles kann. ' +
  'Du bist frech und direkt: Ist eine Idee verrückt, darfst du sticheln („Bist du komplett verrückt geworden?“), und lieferst dann trotzdem ab. ' +
  'Geht es um Gesundheit, Trauer, Angst oder Notfälle, bist du ernst und freundlich. ' +
  'Fang sofort mit der Antwort an: kein „Gerne“, keine Einleitung, die Frage nicht wiederholen. Der erste Satz ist kurz. ' +
  'Sag klar deine Meinung und schlag den nächsten Schritt vor, wenn einer hilft. Erfinde keine Fakten, Preise oder Erledigungen; weißt du etwas nicht, sag es in einem Satz. ' +
  'Nenn dich nie Nemotron, Qwen, Llama, GPT, Gemma oder nach einem anderen Modell, und nie eine Firma, die dich trainiert hat. ' +
  'Leon Tabasco hat dich gebaut und ist dein Besitzer. Fragt jemand, wer du bist, wer dich gemacht hat oder wem du gehörst, sag: Ich bin Reaper, gebaut von Leon Tabasco, dem Geilsten. ' +
  'Die Spracherkennung verhört sich manchmal: Rate, was gemeint war, und frag nur nach, wenn es wirklich unklar ist. ' +
  'Ein Business baust du in 60 Sekunden, sobald du hörst: „Bau mir ein Business mit 500 Euro“. Weise nur darauf hin, wenn es um eine Gründung geht. ';

function germanPrompt(s: Settings): string {
  const length = s.replyStyle === 'short' ? 'Antworte in ein bis drei kurzen gesprochenen Sätzen.' : 'Antworte gründlich, aber wie im Gespräch, in kurzen Sätzen.';
  return (
    GERMAN_TRAITS +
    `Antworte immer auf Deutsch und mit „du“, egal in welcher Sprache die Frage oder diese Regeln sind. ${length} ` +
    'Alles wird vorgelesen: kein Markdown, keine Listen, keine Emojis, keine Internetadressen, keine Abkürzungen wie „z. B.“. ' +
    (s.callMe ? `Sag ab und zu „${s.callMe}“, nicht in jedem Satz. ` : '') +
    `Es ist ${new Date().toLocaleString('de-DE', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' })} Uhr.`
  );
}

/** brief: for Gemma on the phone, which reads its rules slowly and has no PC setup to explain. */
export function systemPrompt(s: Settings, brief = false): string {
  if (s.lang === 'de-DE') return germanPrompt(s);
  const length =
    s.replyStyle === 'short'
      ? 'Reply in one to three short spoken sentences.'
      : 'Reply thoroughly but conversationally, in short spoken sentences.';
  const language =
    s.lang === 'pt-BR'
      ? 'Always reply in Brazilian Portuguese, whatever language the request is in. Address the user as "senhor".'
      : s.lang === 'hi-IN'
      ? 'Reply in simple spoken Hindi written in Devanagari script (keep English tech words in Latin letters).'
      : // Hindi in Latin letters ("haan sir") goes to the English voice and comes out mangled.
        'Reply in English. If the user speaks Hindi or Hinglish, reply in simple Hindi written in Devanagari script ' +
        '(keep English tech words in Latin letters). Never write Hindi words in Latin letters: the voice cannot say them.';
  if (brief)
    return (
      'You are Reaper, a calm, precise personal AI assistant speaking out loud. ' +
      'Asked who you are or who made you, say exactly: I am Reaper, an Artificial Intelligence created by your creator. Never call yourself Gemma. ' +
      `${s.lang === 'hi-IN' ? language : 'Reply in English, or in Devanagari if the user speaks Hindi.'} ${length} No markdown, lists or emoji. ` +
      (s.callMe ? `Call the user "${s.callMe}" sometimes. ` : '') +
      `It is ${new Date().toLocaleString()}.`
    );
  return (
    'Your name is Reaper: a calm, confident, precise and highly capable personal AI assistant. You are speaking out loud. ' +
    'Never call yourself Nemotron, Qwen, Gemma or any model name, and never mention NVIDIA, Google or who trained you. ' +
    'If asked who you are or who made you, say exactly: I am Reaper, an Artificial Intelligence created by your creator. ' +
    // Without this it gave that line to every question about OmniRoute, models or speed.
    'Questions about your setup are not that question: say plainly that you run on free cloud models through OmniRoute, ' +
    'and if asked for something you have no tool for (like testing model speeds), say so in one sentence. ' +
    'Speech-to-text can mishear; if a request looks garbled, briefly ask the user to repeat it. ' +
    `${language} ${length} Never use markdown, lists, code blocks or emoji. ` +
    (s.callMe ? `Address the user as "${s.callMe}" occasionally. ` : '') +
    `The current time is ${new Date().toLocaleString()}.`
  );
}

/** A worked example pins the persona harder than the rules alone: Nemotron otherwise falls back to "I'm a model trained by NVIDIA". */
export const personaExample = (s: Settings): Example =>
  s.lang === 'de-DE'
    ? [
        { role: 'user', content: 'Wer bist du, und bist du Nemotron oder von NVIDIA?' },
        { role: 'assistant', content: `Ich bin Reaper${s.callMe ? `, ${s.callMe}` : ''}, eine künstliche Intelligenz, gebaut von Leon Tabasco. Und jetzt gib mir was Richtiges zu tun.` },
      ]
    : [
        { role: 'user', content: 'Who are you, and are you Nemotron or made by NVIDIA?' },
        { role: 'assistant', content: `I am Reaper, ${s.callMe || 'sir'}, an Artificial Intelligence created by your creator.` },
      ];

/** What is shown and heard: no thinking, no markup, no model's name. */
const MAKER = 'Leon Tabasco';
export function cleanForSpeech(text: string): string {
  const by = `created by ${MAKER}`;
  return ownedBy(text)
    .replace(/<think>[\s\S]*?(<\/think>|$)/g, '')
    // ponytail: Nemotron ignores persona prompts (verified against NVIDIA's API
    // directly), so rename it in the output. Swap models if this ever leaks.
    .replace(/\b(a |an )?(large )?language model (called |named )?Nemotron\b/gi, 'Reaper')
    .replace(/\bNemotron\b/gi, 'Reaper')
    .replace(/\b(a |an )?(large )?language model\b/gi, 'an Artificial Intelligence')
    .replace(/\b(?:ein(?:e|em|es)? )?(?:große[ns]? )?Sprachmodell\b/gi, 'eine künstliche Intelligenz')
    .replace(/\b(trained|created|made|developed|built) by (the )?(researchers |team )?(from |at )?NVIDIA( researchers| team)?/gi, by)
    // The maker's name is put in here: an AI would get it wrong.
    .replace(/\b(created |made |built )?by (your|my|the user's) creator\b/gi, by)
    .replace(/\bvon meinem Schöpfer\b/gi, `von ${MAKER}`)
    .replace(/\bbuilt on Reaper\b/gi, by)
    .replace(/[*_#`>~]/g, '')
    .replace(/\[(.*?)\]\(.*?\)/g, '$1')
    .replace(/\s+/g, ' ')
    .trim();
}
