/** What Reaper says about your routines. */
type Words = {
  none: string; empty: string; wiped: string;
  failed: (step: string) => string; all: (names: string[]) => string; unknown: (name: string, names: string[]) => string; deleted: (name: string) => string;
  does: (name: string, steps: string[]) => string; bad: (step: string) => string; taken: (name: string) => string; oneApp: (steps: string[]) => string;
  full: (most: number) => string; saved: (again: boolean, name: string, steps: string[]) => string;
};

const join = (steps: string[], and: string): string => (steps.length < 2 ? steps.join() : `${steps.slice(0, -1).join(', ')} ${and} ${steps[steps.length - 1]}`);

export const ENGLISH_ROUTINES: Words = {
  none: 'You have no routines yet. Say, for example: when I say movie time, volume 40 and open Netflix.',
  empty: 'You have no routines.',
  wiped: 'Done. All your routines are gone.',
  failed: (step) => `I couldn’t do this: ${step}.`,
  all: (names) => `You have ${names.length === 1 ? 'one routine' : `${names.length} routines`}: ${names.map((n) => `“${n}”`).join(', ')}.`,
  unknown: (name, names) => `I have no routine called “${name}”. You have: ${names.join(', ')}.`,
  deleted: (name) => `Deleted the routine “${name}”.`,
  does: (name, steps) => `“${name}” does this: ${join(steps, 'and')}.`,
  bad: (step) => `I can’t do “${step}” in a routine yet. Its steps are instant commands, like “volume 40”, “turn on the flashlight” or “open Maps”.`,
  taken: (name) => `“${name}” is already a command. Pick another phrase for the routine.`,
  oneApp: (steps) => `A routine can open one app, because the phone stops me once another app is in front. Choose one of these: ${join(steps, 'and')}.`,
  full: (most) => `You have ${most} routines, which is the most I keep. Delete one first.`,
  saved: (again, name, steps) => `${again ? 'Changed' : 'Saved'}. “${name}” will do this: ${join(steps, 'and')}.`,
};

export const GERMAN_ROUTINES: Words = {
  none: 'Du hast noch keine Routinen. Sag zum Beispiel: Wenn ich Filmabend sage, Lautstärke 40 und öffne Netflix.',
  empty: 'Du hast keine Routinen.',
  wiped: 'Erledigt. Alle Routinen sind weg.',
  failed: (step) => `Das ging nicht: ${step}.`,
  all: (names) => `Du hast ${names.length === 1 ? 'eine Routine' : `${names.length} Routinen`}: ${names.map((n) => `„${n}“`).join(', ')}.`,
  unknown: (name, names) => `Eine Routine „${name}“ kenne ich nicht. Du hast: ${names.join(', ')}.`,
  deleted: (name) => `Routine „${name}“ gelöscht.`,
  does: (name, steps) => `„${name}“ macht das: ${join(steps, 'und')}.`,
  bad: (step) => `„${step}“ geht in einer Routine noch nicht. Es gehen schnelle Befehle wie „Lautstärke 40“, „Taschenlampe an“ oder „öffne Karten“.`,
  taken: (name) => `„${name}“ ist schon ein Befehl. Nimm einen anderen Satz für die Routine.`,
  oneApp: (steps) => `Eine Routine kann nur eine App öffnen, weil das iPhone mich danach anhält. Such dir eine aus: ${join(steps, 'und')}.`,
  full: (most) => `Du hast ${most} Routinen, mehr merke ich mir nicht. Lösch erst eine.`,
  saved: (again, name, steps) => `${again ? 'Geändert' : 'Gespeichert'}. „${name}“ macht ab jetzt: ${join(steps, 'und')}.`,
};
