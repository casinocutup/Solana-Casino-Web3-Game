import mongoose, { Schema, type Model, type Types } from 'mongoose';

export type LedgerType = 'deposit' | 'withdraw' | 'bet' | 'payout' | 'signup_bonus';

export interface ILedgerEntry {
  _id: Types.ObjectId;
  userId: Types.ObjectId;
  publicKey: string;
  type: LedgerType;
  amount: number;
  balanceAfter: number;
  meta: Record<string, unknown>;
  createdAt: Date;
  updatedAt: Date;
}

type LedgerEntryModel = Model<ILedgerEntry>;

const ledgerEntrySchema = new Schema<ILedgerEntry, LedgerEntryModel>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    publicKey: { type: String, required: true },
    type: {
      type: String,
      enum: ['deposit', 'withdraw', 'bet', 'payout', 'signup_bonus'],
      required: true,
    },
    amount: { type: Number, required: true },
    balanceAfter: { type: Number, required: true },
    meta: { type: Schema.Types.Mixed, default: {} },
  },
  { timestamps: true }
);

ledgerEntrySchema.index({ createdAt: -1 });

export const LedgerEntry: LedgerEntryModel = mongoose.model<ILedgerEntry, LedgerEntryModel>(
  'LedgerEntry',
  ledgerEntrySchema
);
