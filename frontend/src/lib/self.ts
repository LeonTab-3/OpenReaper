/** What Reaper settles himself before anything goes to a command or an AI: orders about the last answer, instant answers, his own manner. */
import { invoke } from '@tauri-apps/api/core';
import { runCommand } from './commands';
import { copiedAloud, copiedOrder } from './copied';
import { handover } from './handover';
import { instant, type Told } from './instant';
import { manner, type Manner } from './instant/manner';

export type Self = { boss: string; last: string; rate: number; change: (patch: Omit<Manner, 'said'>) => void };

async function handed(said: string, last: string): Promise<Told | null> {
  const order = handover(said, last);
  if (!order) return null;
  if ('said' in order) return { text: order.said };
  if ('command' in order) {
    const text = await runCommand(order.command, true);
    return text ? { text } : null;
  }
  const isOpen = await invoke('plugin:reapercommand|share', { name: 'Reaper.txt', text: order.share }).then(() => true, () => false);
  return { text: isOpen ? 'Such dir aus, wohin.' : 'Teilen ging gerade nicht.' };
}

export async function bySelf(said: string, self: Self): Promise<Told | null> {
  const passed = await handed(said, self.last);
  if (passed) return passed;
  const own = manner(said, self.rate);
  if (own) {
    const { said: text, ...patch } = own;
    self.change(patch);
    return { text };
  }
  const sends = await copiedOrder(said);
  const sent = sends && (await runCommand(sends, true));
  if (sent) return { text: sent };
  const copied = await copiedAloud(said);
  if (copied) return { text: copied };
  const told = instant(said, self.boss);
  if (told?.copy) await runCommand({ action: 'copy', text: told.text, lang: 'de' }, true);
  return told;
}
