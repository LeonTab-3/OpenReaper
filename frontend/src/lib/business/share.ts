import { invoke } from '@tauri-apps/api/core';
import { onIos } from '../platform';

/** Nobody touches the iPhone during a mission: without this it would lock itself. */
export const keepAwake = (on: boolean): void => {
  if (onIos()) void invoke('plugin:reapercommand|awake', { on }).catch(() => undefined); // the show goes on, only the screen may dim
};

/** Opens iOS's share sheet with a file. Elsewhere the browser downloads it. */
export async function shareFile(name: string, type: string, text: string): Promise<void> {
  if (onIos()) return void (await invoke('plugin:reapercommand|share', { name, text }));
  const url = URL.createObjectURL(new Blob([text], { type }));
  const link = Object.assign(document.createElement('a'), { href: url, download: name });
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
