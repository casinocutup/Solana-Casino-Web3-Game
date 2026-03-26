import { fairInt } from '../provablyFair.js';

export function rollDiceGame(params: {
  serverSeed: string;
  clientSeed: string;
  nonce: number;
  mode: string;
  target: number;
}): { d1: number; d2: number; sum: number; win: boolean } {
  const { serverSeed, clientSeed, nonce, mode, target } = params;
  const d1 = fairInt(serverSeed, clientSeed, nonce, 'd1', 1, 6);
  const d2 = fairInt(serverSeed, clientSeed, nonce, 'd2', 1, 6);
  const sum = d1 + d2;
  const t = Number(target);
  let win = false;
  if (mode === 'over') {
    win = sum > t;
  } else if (mode === 'under') {
    win = sum < t;
  }
  return { d1, d2, sum, win };
}

export function diceMultiplier(mode: string, target: number): number {
  const t = Number(target);
  if (mode === 'over') {
    if (t === 7) return 2;
    if (t === 8) return 1.9;
    if (t === 9) return 2.2;
  }
  if (mode === 'under') {
    if (t === 7) return 2;
    if (t === 6) return 1.9;
    if (t === 5) return 2.2;
  }
  return 2;
}
