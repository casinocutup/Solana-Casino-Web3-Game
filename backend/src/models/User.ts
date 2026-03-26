import mongoose, { Schema, type Model, type Types } from 'mongoose';

export type BlackjackCard = { rank: string; suit: string; value: number };

export type BlackjackState = {
  deck: BlackjackCard[];
  playerHand: BlackjackCard[];
  dealerHand: BlackjackCard[];
  bet: number;
  status: 'active' | 'player_bust' | 'dealer_turn' | 'finished';
  serverSeedHash?: string;
  serverSeed?: string;
  clientSeed?: string;
  provablyNonce?: number;
};

export interface IUser {
  _id: Types.ObjectId;
  publicKey: string;
  authNonce: string | null;
  balance: number;
  welcomeGranted: boolean;
  provablyNonce: number;
  blackjack?: BlackjackState | null;
  createdAt: Date;
  updatedAt: Date;
}

type UserModel = Model<IUser>;

const blackjackCardSchema = new Schema<BlackjackCard>(
  {
    rank: { type: String, required: true },
    suit: { type: String, required: true },
    value: { type: Number, required: true },
  },
  { _id: false }
);

const blackjackStateSchema = new Schema<BlackjackState>(
  {
    deck: [blackjackCardSchema],
    playerHand: [blackjackCardSchema],
    dealerHand: [blackjackCardSchema],
    bet: { type: Number, default: 0 },
    status: {
      type: String,
      enum: ['active', 'player_bust', 'dealer_turn', 'finished'],
      default: 'active',
    },
    serverSeedHash: String,
    serverSeed: String,
    clientSeed: String,
    provablyNonce: Number,
  },
  { _id: false }
);

const userSchema = new Schema<IUser, UserModel>(
  {
    publicKey: { type: String, required: true, unique: true, index: true },
    authNonce: { type: String, default: null },
    balance: { type: Number, default: 0 },
    welcomeGranted: { type: Boolean, default: false },
    provablyNonce: { type: Number, default: 0 },
    blackjack: { type: blackjackStateSchema, default: null },
  },
  { timestamps: true }
);

export const User: UserModel = mongoose.model<IUser, UserModel>('User', userSchema);
