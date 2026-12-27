export type Row = { name: string; value?: string; bar?: number; strong?: boolean };
/** One window that opens beside Reaper while it talks. */
export type Win = { title: string; tag?: string; big?: string; heading?: string; text?: string; rows?: Row[]; /** What a QR code says. */ code?: string };
export const MOST_WINDOWS = 6;

/** The windows as text, so the AI remembers what it showed. */
export const windowsText = (windows: Win[]): string =>
  windows.map((w) => `${w.title}: ${[w.text, ...(w.rows ?? []).map((r) => (r.value ? `${r.name} (${r.value})` : r.name))].filter(Boolean).join(', ')}`).join('\n');
