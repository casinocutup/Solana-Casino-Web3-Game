import { fairInt } from '../provablyFair.js';

const SYMBOLS = ['CHERRY', 'LEMON', 'BELL', 'BAR', 'SEVEN', 'DIAMOND'] as const;
type SymbolId = (typeof SYMBOLS)[number];

function rollSymbol(serverSeed: string, clientSeed: string, nonce: number, label: string): SymbolId {
  const weights = [30, 25, 18, 12, 10, 5];
  const total = weights.reduce((a, b) => a + b, 0);
  const r = fairInt(serverSeed, clientSeed, nonce, label, 0, total - 1);
  let acc = 0;
  for (let i = 0; i < weights.length; i++) {
    acc += weights[i];
    if (r < acc) return SYMBOLS[i];
  }
  return SYMBOLS[0];
}

function payoutMultiplier(a: SymbolId, b: SymbolId, c: SymbolId): number {
  if (a === b && b === c) {
    if (a === 'DIAMOND') return 50;
    if (a === 'SEVEN') return 40;
    if (a === 'BAR') return 25;
    if (a === 'BELL') return 20;
    if (a === 'LEMON') return 15;
    return 10;
  }
  if (a === b || b === c || a === c) {
    const pair = a === b ? a : b === c ? b : a;
    const mult: Record<SymbolId, number> = {
      DIAMOND: 5,
      SEVEN: 4,
      BAR: 3,
      BELL: 3,
      LEMON: 2,
      CHERRY: 2,
    };
    return mult[pair] ?? 2;
  }
  return 0;
}

export function playSlots(params: { serverSeed: string; clientSeed: string; nonce: number }): {
  reels: SymbolId[];
  multiplier: number;
} {
  const { serverSeed, clientSeed, nonce } = params;
  const r0 = rollSymbol(serverSeed, clientSeed, nonce, 'r0');
  const r1 = rollSymbol(serverSeed, clientSeed, nonce, 'r1');
  const r2 = rollSymbol(serverSeed, clientSeed, nonce, 'r2');
  const mult = payoutMultiplier(r0, r1, r2);
  return {
    reels: [r0, r1, r2],
    multiplier: mult,
  };
}
