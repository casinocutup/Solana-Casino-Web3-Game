import mongoose, { Schema, type Model, type Types } from 'mongoose';

export type GameId = 'slots' | 'blackjack' | 'roulette' | 'dice' | 'crash' | 'coinflip';

export interface IGameRound {
  _id: Types.ObjectId;
  userId: Types.ObjectId;
  publicKey: string;
  game: GameId;
  bet: number;
  payout: number;
  profit: number;
  serverSeedHash: string;
  serverSeed: string | null;
  clientSeed: string;
  provablyNonce: number;
  outcome: unknown;
  verified: boolean;
  createdAt: Date;
  updatedAt: Date;
}

type GameRoundModel = Model<IGameRound>;

const gameRoundSchema = new Schema<IGameRound, GameRoundModel>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    publicKey: { type: String, required: true, index: true },
    game: {
      type: String,
      enum: ['slots', 'blackjack', 'roulette', 'dice', 'crash', 'coinflip'],
      required: true,
    },
    bet: { type: Number, required: true },
    payout: { type: Number, default: 0 },
    profit: { type: Number, default: 0 },
    serverSeedHash: { type: String, required: true },
    serverSeed: { type: String, default: null },
    clientSeed: { type: String, default: '' },
    provablyNonce: { type: Number, default: 0 },
    outcome: { type: Schema.Types.Mixed, required: true },
    verified: { type: Boolean, default: false },
  },
  { timestamps: true }
);

gameRoundSchema.index({ createdAt: -1 });

export const GameRound: GameRoundModel = mongoose.model<IGameRound, GameRoundModel>(
  'GameRound',
  gameRoundSchema
);
