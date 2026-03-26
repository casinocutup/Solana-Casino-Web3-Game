import { fairInt } from '../provablyFair.js';

const RED = new Set([
  1, 3, 5, 7, 9, 12, 14, 16, 18, 19, 21, 23, 25, 27, 30, 32, 34, 36,
]);

export function spinRoulette(params: { serverSeed: string; clientSeed: string; nonce: number }): {
  number: number;
  color: 'green' | 'red' | 'black';
} {
  const { serverSeed, clientSeed, nonce } = params;
  const number = fairInt(serverSeed, clientSeed, nonce, 'roulette', 0, 36);
  const color = number === 0 ? 'green' : RED.has(number) ? 'red' : 'black';
  return { number, color };
}

export function roulettePayout(
  betType: string,
  betValue: unknown,
  spin: { number: number; color: string },
  betAmount: number
): number {
  const { number, color } = spin;
  let win = false;
  let mult = 0;
  if (betType === 'straight') {
    const v = Number(betValue);
    if (v === number) {
      win = true;
      mult = 36;
    }
  } else if (betType === 'red') {
    if (color === 'red') {
      win = true;
      mult = 2;
    }
  } else if (betType === 'black') {
    if (color === 'black') {
      win = true;
      mult = 2;
    }
  } else if (betType === 'even') {
    if (number !== 0 && number % 2 === 0) {
      win = true;
      mult = 2;
    }
  } else if (betType === 'odd') {
    if (number % 2 === 1) {
      win = true;
      mult = 2;
    }
  } else if (betType === 'low') {
    if (number >= 1 && number <= 18) {
      win = true;
      mult = 2;
    }
  } else if (betType === 'high') {
    if (number >= 19 && number <= 36) {
      win = true;
      mult = 2;
    }
  }
  return win ? betAmount * mult : 0;
}
