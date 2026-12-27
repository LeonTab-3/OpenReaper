/** A finished page without any cloud: Reaper's own AI only writes the words, the rest is here. */
import type { TextFile } from './files';

export type Plan = { title: string; slogan: string; parts: { title: string; text: string }[] };

export const STARTER_ORDER = `Du schreibst die Texte für eine kleine Webseite. Antworte nur mit einem JSON-Objekt auf Deutsch, ohne Erklärung:
{"title":"1 bis 3 Wörter","slogan":"ein kurzer Satz","parts":[{"title":"1 bis 3 Wörter","text":"2 Sätze"}]}
Genau 4 parts. Erfinde keine Adressen, Preise, Namen oder Bewertungen.`;

const text = (x: unknown, longest: number): string => (typeof x === 'string' ? x.replace(/\s+/g, ' ').trim().slice(0, longest) : '');

export function readPlan(answer: string): Plan | null {
  try {
    const x: unknown = JSON.parse(answer.slice(answer.indexOf('{'), answer.lastIndexOf('}') + 1));
    const got = (typeof x === 'object' && x !== null ? x : {}) as Record<string, unknown>;
    const parts = (Array.isArray(got.parts) ? got.parts : []).map((p: Record<string, unknown> | null) => ({ title: text(p?.title, 50), text: text(p?.text, 400) })).filter((p) => p.title && p.text).slice(0, 6);
    const title = text(got.title, 50);
    return title && parts.length > 1 ? { title, slogan: text(got.slogan, 120), parts } : null;
  } catch {
    return null; // no JSON: the next way gets its turn
  }
}

const safe = (words: string): string => words.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const EMPTY = ['Worum es geht', 'Was dich erwartet', 'So läuft es', 'Kontakt'].map((title) => ({ title, text: 'Hier kommt dein Text hin.' }));

export function starter(name: string, plan: Plan | null): TextFile[] {
  const { title, slogan, parts } = plan ?? { title: name.replace(/ ?(?:web ?seite|web ?site|home ?page|landing ?page|internet ?seite)$/i, '') || name, slogan: 'Hier kommt dein Satz hin.', parts: EMPTY };
  const cards = parts.map((p, i) => `      <article>\n        <img src="bilder/form-${(i % 3) + 1}.svg" alt="" width="64" height="64">\n        <h2>${safe(p.title)}</h2>\n        <p>${safe(p.text)}</p>\n      </article>`).join('\n');
  return [
    { path: 'index.html', text: `<!DOCTYPE html>
<html lang="de">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${safe(title)}</title>
  <link rel="stylesheet" href="css/style.css">
</head>
<body>
  <header>
    <img class="start" src="bilder/start.svg" alt="">
    <h1>${safe(title)}</h1>
    <p>${safe(slogan)}</p>
    <a class="knopf" href="#mehr">Mehr sehen</a>
  </header>
  <main id="mehr">
${cards}
  </main>
  <footer>© <span id="jahr"></span> ${safe(title)}</footer>
  <script src="js/app.js"></script>
</body>
</html>
` },
    { path: 'css/style.css', text: CSS },
    { path: 'js/app.js', text: JS },
    { path: 'bilder/start.svg', text: START },
    ...SHAPES.map((shape, i) => ({ path: `bilder/form-${i + 1}.svg`, text: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" fill="#ff3b30">${shape}</svg>\n` })),
  ];
}

const SHAPES = ['<path d="M32 4l28 50H4z"/>', '<circle cx="32" cy="32" r="28"/>', '<rect x="8" y="8" width="48" height="48" rx="12"/>'];
const START = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 400" preserveAspectRatio="xMidYMid slice">
  <rect width="800" height="400" fill="#120305"/>
  <circle cx="600" cy="160" r="110" fill="#ff3b30"/>
  <path d="M0 400V280l160-90 140 80 170-120 330 170v80z" fill="#3a070b"/>
  <path d="M0 400v-60l230-70 200 60 370-90v160z" fill="#1f0406"/>
</svg>
`;
const CSS = `:root { --rot: #ff3b30; --dunkel: #0b0607; --hell: #f6eeee; }
* { box-sizing: border-box; margin: 0; }
html { scroll-behavior: smooth; }
body { font: 1.05rem/1.6 system-ui, sans-serif; background: var(--dunkel); color: var(--hell); }
header { position: relative; min-height: 80vh; display: grid; align-content: end; justify-items: start; gap: 1rem; padding: 2rem clamp(1.2rem, 6vw, 5rem) 4rem; overflow: hidden; }
.start { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; z-index: -1; }
h1 { font-size: clamp(2.6rem, 10vw, 6rem); line-height: 1; overflow-wrap: anywhere; }
.knopf { background: var(--rot); color: #120305; font-weight: 700; padding: .8rem 1.4rem; border-radius: 999px; text-decoration: none; }
main { display: grid; gap: 1.2rem; grid-template-columns: repeat(auto-fit, minmax(16rem, 1fr)); padding: 3rem clamp(1.2rem, 6vw, 5rem); }
article { background: #1a0b0d; border-radius: 18px; padding: 1.5rem; display: grid; gap: .6rem; align-content: start; }
footer { padding: 2rem; text-align: center; opacity: .7; }
@media (prefers-reduced-motion: reduce) { html { scroll-behavior: auto; } }
`;
const JS = `// Das Jahr unten bleibt von selbst aktuell.
document.getElementById('jahr').textContent = new Date().getFullYear();
`;
