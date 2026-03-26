import { fairFloat } from '../provablyFair.js';

export function computeCrashPoint(serverSeed: string, clientSeed: string, nonce: number): number {
  const f = fairFloat(serverSeed, clientSeed, nonce, 'crash');
  if (f < 0.02) {
    return 1.0;
  }
  const house = 0.97;
  const point = house / (1 - f);
  return Math.min(100, Math.max(1.01, Math.floor(point * 100) / 100));
}
