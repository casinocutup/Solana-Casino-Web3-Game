import { fairInt } from '../provablyFair.js';

export function playCoinflip(params: {
  serverSeed: string;
  clientSeed: string;
  nonce: number;
  choice: string;
}): { side: 'heads' | 'tails'; win: boolean } {
  const { serverSeed, clientSeed, nonce, choice } = params;
  const side = fairInt(serverSeed, clientSeed, nonce, 'coin', 0, 1) === 0 ? 'heads' : 'tails';
  const win = side === choice;
  return { side, win };
}
