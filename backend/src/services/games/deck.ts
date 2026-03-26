import type { BlackjackCard } from '../../models/User.js';
import { fairInt } from '../provablyFair.js';

const SUITS = ['H', 'D', 'C', 'S'] as const;
const RANKS: [string, number][] = [
  ['A', 11],
  ['2', 2],
  ['3', 3],
  ['4', 4],
  ['5', 5],
  ['6', 6],
  ['7', 7],
  ['8', 8],
  ['9', 9],
  ['10', 10],
  ['J', 10],
  ['Q', 10],
  ['K', 10],
];

export function buildShuffledDeck(
  serverSeed: string,
  clientSeed: string,
  baseNonce: number,
  labelPrefix = 'deck'
): BlackjackCard[] {
  const cards: BlackjackCard[] = [];
  for (const s of SUITS) {
    for (const [r, v] of RANKS) {
      cards.push({ rank: r, suit: s, value: v });
    }
  }
  for (let i = cards.length - 1; i > 0; i--) {
    const j = fairInt(serverSeed, clientSeed, baseNonce, `${labelPrefix}:${i}`, 0, i);
    [cards[i], cards[j]] = [cards[j], cards[i]];
  }
  return cards;
}

export function handValue(cards: BlackjackCard[]): number {
  let sum = 0;
  let aces = 0;
  for (const c of cards) {
    if (c.rank === 'A') {
      aces += 1;
      sum += 11;
    } else {
      sum += c.value;
    }
  }
  while (sum > 21 && aces > 0) {
    sum -= 10;
    aces -= 1;
  }
  return sum;
}
