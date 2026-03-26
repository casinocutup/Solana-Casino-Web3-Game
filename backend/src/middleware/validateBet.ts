import { config } from '../config.js';
import { HttpError } from '../types/httpError.js';

export function validateBetAmount(bet: unknown): number {
  const b = Number(bet);
  if (!Number.isFinite(b) || b < config.minBet) {
    throw new HttpError(`Bet must be >= ${config.minBet}`, 400);
  }
  if (b > config.maxBet) {
    throw new HttpError(`Bet must be <= ${config.maxBet}`, 400);
  }
  return b;
}
