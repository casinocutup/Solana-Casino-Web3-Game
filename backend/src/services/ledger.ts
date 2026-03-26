import type { HydratedDocument } from 'mongoose';
import { LedgerEntry } from '../models/LedgerEntry.js';
import type { IUser } from '../models/User.js';
import type { LedgerType } from '../models/LedgerEntry.js';

export async function recordLedger(
  user: HydratedDocument<IUser>,
  type: LedgerType,
  amount: number,
  balanceAfter: number,
  meta: Record<string, unknown> = {}
): Promise<void> {
  await LedgerEntry.create({
    userId: user._id,
    publicKey: user.publicKey,
    type,
    amount,
    balanceAfter,
    meta,
  });
}
