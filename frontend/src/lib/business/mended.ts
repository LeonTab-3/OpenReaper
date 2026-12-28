/** The object in an AI's answer, also when it was cut off in the middle: everything up to the last whole part counts. */
const parsed = (text: string): unknown => {
  try {
    return JSON.parse(text);
  } catch {
    return undefined;
  }
};

export function mended(answer: string): unknown {
  const text = answer.slice(Math.max(0, answer.indexOf('{')));
  const whole = parsed(text.slice(0, text.lastIndexOf('}') + 1));
  if (whole !== undefined) return whole;
  const cuts: string[] = [];
  let open: string[] = [];
  let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted && c === '\\') i++;
    else if (c === '"') quoted = !quoted;
    else if (quoted) continue;
    else if (c === '{' || c === '[') open = [c === '{' ? '}' : ']', ...open];
    else if (c === '}' || c === ']') open = open.slice(1);
    if (!quoted && (c === ',' || c === '}' || c === ']' || c === '"')) cuts.push(text.slice(0, c === ',' ? i : i + 1) + open.join(''));
  }
  for (const cut of cuts.reverse()) {
    const part = parsed(cut);
    if (part !== undefined) return part;
  }
  return undefined;
}
