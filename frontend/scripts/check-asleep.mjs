/** Runs dist-asleep/asleep.js in an empty context, like JavaScriptCore on the iPhone, and asks it a few things. Fails the build when it is broken. */
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const CLOUD = 'plugin:reaperbrain|cloud';
export function wake({ replies = {}, pages = {}, items = {}, talk = [] } = {}) {
  const calls = [];
  const said = [];
  const ends = new Map();
  const context = vm.createContext({});
  const settle = (id, ok, value) => setImmediate(() => vm.runInContext(`reaperWorld.settle(${id}, ${ok}, ${JSON.stringify(JSON.stringify(value ?? null))})`, context));
  Object.assign(context, {
    __reaperCall(command, args, id) {
      const given = JSON.parse(args);
      calls.push([command, given]);
      const reply = replies[command];
      if (command === CLOUD && reply) {
        const channel = Number(String(given.onData).replace(/\D/g, ''));
        const parts = reply(given);
        parts.forEach((text, index) => vm.runInContext(`__TAURI_INTERNALS__.runCallback(${channel}, ${JSON.stringify({ message: { text }, index })})`, context));
        vm.runInContext(`__TAURI_INTERNALS__.runCallback(${channel}, ${JSON.stringify({ message: { end: true }, index: parts.length })})`, context);
        vm.runInContext(`__TAURI_INTERNALS__.runCallback(${channel}, ${JSON.stringify({ end: true, index: parts.length + 1 })})`, context);
        return settle(id, true, null);
      }
      return reply ? settle(id, true, reply(given)) : settle(id, false, 'no');
    },
    __reaperLoad(url, id) {
      const found = Object.entries(pages).find(([part]) => url.includes(part));
      settle(id, true, found ? { status: 200, body: JSON.stringify(found[1]) } : { status: 0, body: '' });
    },
    __reaperWait: (ms, id) => void setTimeout(() => settle(id, true, null), ms).unref(),
    __reaperRandom: (count) => Array.from({ length: count }, (_, i) => i * 7919),
    __reaperSay: (line) => void said.push(line),
    __reaperDone: (id, json) => ends.get(id)?.(JSON.parse(json)),
  });
  vm.runInContext(readFileSync(new URL('../dist-asleep/asleep.js', import.meta.url), 'utf8'), context);
  vm.runInContext(`reaperMind.open(${JSON.stringify(JSON.stringify({ items, talk }))})`, context);
  let next = 1;
  const hear = async (text) => {
    const id = next++;
    const done = new Promise((resolve) => ends.set(id, resolve));
    vm.runInContext(`reaperMind.hear(${id}, ${JSON.stringify(text)})`, context);
    const reply = await done;
    return { ...reply, lines: said.splice(0), calls: calls.splice(0) };
  };
  return { hear };
}

const must = (isRight, what) => {
  if (!isRight) throw new Error(`asleep.js: ${what}`);
};
if (process.argv[1]?.endsWith('check-asleep.mjs')) {
  const { hear } = wake({ replies: { 'plugin:reapercommand|run': (order) => ({ said: `OK ${order.action}` }), 'plugin:reaperbrain|vaultget': () => ({ data: '' }) } });
  const clock = await hear('Reaper, wie spät ist es?');
  must(/\d{1,2}[:.]\d\d|Uhr/.test(clock.said ?? ''), `the time was “${clock.said}”`);
  const both = await hear('Weck mich um 6 und mach das Licht an');
  must(both.lines?.join(' ') === 'OK alarm OK torch', `two orders gave ${JSON.stringify(both.lines)}`);
  const sum = await hear('Was sind 20 Prozent von 80');
  must(sum.said?.includes('16'), `the sum was “${sum.said}”`);
  const front = await hear('Mach deine Augen blau');
  must(front.front === true && !front.lines.length, 'the look belongs to the page');
  const nobody = await hear('Warum ist der Himmel blau?');
  must(nobody.front === true, 'without an AI it must hand over');
  console.log('asleep.js answers without a page');
}
