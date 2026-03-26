import type { BlackjackCard } from '../../models/User.js';
import { buildShuffledDeck, handValue } from './deck.js';

export function startBlackjackRound(params: {
  serverSeed: string;
  clientSeed: string;
  nonce: number;
  bet: number;
}): {
  deck: BlackjackCard[];
  playerHand: BlackjackCard[];
  dealerHand: BlackjackCard[];
  status: string;
  payoutPreview: number;
  naturalEnd: boolean;
} {
  const { serverSeed, clientSeed, nonce, bet } = params;
  const deck = buildShuffledDeck(serverSeed, clientSeed, nonce, 'bj');
  const c1 = deck.pop();
  const c2 = deck.pop();
  const c3 = deck.pop();
  const c4 = deck.pop();
  if (!c1 || !c2 || !c3 || !c4) {
    throw new Error('Deck underflow');
  }
  const playerHand = [c1, c2];
  const dealerHand = [c3, c4];
  const player = handValue(playerHand);
  let status = 'active';
  let payout = 0;
  if (player === 21) {
    const dealerVal = handValue(dealerHand);
    if (dealerVal === 21) {
      payout = bet;
      status = 'finished';
    } else {
      payout = Math.floor(bet * 2.5);
      status = 'finished';
    }
  }
  return {
    deck,
    playerHand,
    dealerHand,
    status,
    payoutPreview: payout,
    naturalEnd: status === 'finished',
  };
}

export function hitBlackjack(
  deck: BlackjackCard[],
  playerHand: BlackjackCard[]
): { playerHand: BlackjackCard[]; status: string; bust: boolean; deck: BlackjackCard[] } {
  const drawn = deck.pop();
  if (!drawn) {
    throw new Error('Deck empty');
  }
  const next = [...playerHand, drawn];
  const v = handValue(next);
  if (v > 21) {
    return { playerHand: next, status: 'player_bust', bust: true, deck };
  }
  return { playerHand: next, status: 'active', bust: false, deck };
}

export function finishDealer(
  deck: BlackjackCard[],
  dealerHand: BlackjackCard[],
  playerHand: BlackjackCard[],
  bet: number
): {
  dealerHand: BlackjackCard[];
  deck: BlackjackCard[];
  dealerValue: number;
  playerValue: number;
  payout: number;
} {
  let d = [...dealerHand];
  let dk = deck;
  while (handValue(d) < 17 && dk.length > 0) {
    const card = dk.pop();
    if (!card) break;
    d = [...d, card];
  }
  const dv = handValue(d);
  const pv = handValue(playerHand);
  let payout = 0;
  if (dv > 21) {
    payout = bet * 2;
  } else if (pv > dv) {
    payout = bet * 2;
  } else if (pv === dv) {
    payout = bet;
  }
  return { dealerHand: d, deck: dk, dealerValue: dv, playerValue: pv, payout };
}
