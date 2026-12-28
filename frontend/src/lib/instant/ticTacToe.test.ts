import { beforeEach, expect, it, vi } from 'vitest';
import { chain } from '../chain';
import { instant } from './index';
import { ticTacToe } from './ticTacToe';

beforeEach(() => {
  const kept = new Map<string, string>();
  vi.stubGlobal('localStorage', { getItem: (k: string) => kept.get(k) ?? null, setItem: (k: string, v: string) => void kept.set(k, v) });
  vi.stubGlobal('navigator', { userAgent: 'ReaperIOS/2.10.0', language: 'de-DE' });
});
const first = () => 0;
const EMPTY = '1️⃣ 2️⃣ 3️⃣\n4️⃣ 5️⃣ 6️⃣\n7️⃣ 8️⃣ 9️⃣';
it('starts with an empty board', () => {
  const told = ticTacToe('Lass uns Tic Tac Toe spielen', first);
  expect(told?.text).toBe(EMPTY);
  expect(told?.aloud).toContain('Du bist X');
});
it('hears numbers and places', () => {
  ticTacToe('Spiel Tic Tac Toe', first);
  expect(ticTacToe('fünf', first)).toMatchObject({ aloud: 'Ich nehme oben links.' });
  expect(ticTacToe('Mitte', first)?.aloud).toBe('Das Feld ist schon weg.');
  expect(ticTacToe('Feld 3', first)?.aloud).toBe('Ich nehme unten links.'); // blocks 3-5-7
  expect(ticTacToe('links in der Mitte', first)?.aloud).toMatch(/^Ich nehme/);
});
it('wins when it can', () => {
  ticTacToe('Tic Tac Toe', first);
  ticTacToe('5', first); // he: 1
  ticTacToe('9', first); // he: 3
  expect(ticTacToe('4', first)?.aloud).toContain('Drei in einer Reihe, ich gewinne');
  expect(ticTacToe('7', first)).toBeNull();
  expect(ticTacToe('Nochmal', first)?.text).toBe(EMPTY);
});
it('can be stopped, and other games come first', () => {
  ticTacToe('Tic Tac Toe', first);
  expect(ticTacToe('Ich gebe auf')?.text).toContain('gewonnen');
  ticTacToe('Tic Tac Toe', first);
  instant('Kopfrechnen', 'Boss');
  expect(ticTacToe('5')).toBeNull();
});
it.each(['Spiel Tic Tac Toe', 'Spiel Schere Stein Papier', 'Spiel Galgenmännchen', 'Spiel Zahlenraten', 'Spiel Hauptstädte Quiz'])('"%s" is a game, not a song', (said) => {
  expect(chain(said)).toBeNull();
  expect(instant(said, 'Boss')).not.toBeNull();
});
it('never ends without a result', () => {
  for (let round = 0; round < 60; round += 1) {
    ticTacToe('Tic Tac Toe');
    let last = '';
    for (let field = 1; field <= 9 && !/Noch eine/.test(last); field += 1) last = ticTacToe(String(((field * 4 + round) % 9) + 1))?.aloud ?? last;
    expect(last).toMatch(/gewinn|Unentschieden/);
  }
});
