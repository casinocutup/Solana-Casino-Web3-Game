import type { HydratedDocument } from 'mongoose';
import { User } from '../models/User.js';
import { GameRound } from '../models/GameRound.js';
import type { GameId } from '../models/GameRound.js';
import { randomServerSeed, hashServerSeed } from './provablyFair.js';
import type { IUser } from '../models/User.js';

export async function beginFairRound(
  user: HydratedDocument<IUser>,
  clientSeed = ''
): Promise<{ serverSeed: string; serverSeedHash: string; clientSeed: string; nonce: number }> {
  const updated = await User.findByIdAndUpdate(
    user._id,
    { $inc: { provablyNonce: 1 } },
    { new: true }
  );
  if (!updated) {
    throw new Error('User not found for fair round');
  }
  const serverSeed = randomServerSeed();
  const serverSeedHash = hashServerSeed(serverSeed);
  const nonce = updated.provablyNonce;
  return { serverSeed, serverSeedHash, clientSeed: String(clientSeed || ''), nonce };
}

export async function finalizeRound(params: {
  user: HydratedDocument<IUser>;
  game: GameId;
  bet: number;
  payout: number;
  outcome: unknown;
  serverSeed: string;
  serverSeedHash: string;
  clientSeed: string;
  nonce: number;
}): Promise<void> {
  const { user, game, bet, payout, outcome, serverSeed, serverSeedHash, clientSeed, nonce } = params;
  const profit = payout - bet;
  await GameRound.create({
    userId: user._id,
    publicKey: user.publicKey,
    game,
    bet,
    payout,
    profit,
    serverSeedHash,
    serverSeed,
    clientSeed,
    provablyNonce: nonce,
    outcome,
    verified: true,
  });
}
