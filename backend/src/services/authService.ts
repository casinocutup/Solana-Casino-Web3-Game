import crypto from 'crypto';
import jwt, { type JwtPayload } from 'jsonwebtoken';
import type { HydratedDocument } from 'mongoose';
import { User } from '../models/User.js';
import { LedgerEntry } from '../models/LedgerEntry.js';
import { config } from '../config.js';
import { verifyWalletSignature } from './solanaVerify.js';
import { HttpError } from '../types/httpError.js';
import type { IUser } from '../models/User.js';

export function buildSignMessage(publicKey: string, nonce: string): string {
  return `Sign in to Solana Casino\nWallet: ${publicKey}\nNonce: ${nonce}`;
}

export async function issueNonce(publicKey: string): Promise<{ nonce: string; message: string }> {
  const nonce = crypto.randomBytes(16).toString('hex');
  await User.findOneAndUpdate(
    { publicKey },
    { $set: { authNonce: nonce } },
    { upsert: true, new: true, setDefaultsOnInsert: true }
  );
  return { nonce, message: buildSignMessage(publicKey, nonce) };
}

export async function verifyAndLogin(
  publicKey: string,
  signatureBase58: string
): Promise<{ token: string; user: ReturnType<typeof sanitizeUser>; welcomeGranted: boolean }> {
  const user = await User.findOne({ publicKey });
  if (!user?.authNonce) {
    throw new HttpError('Nonce not found; request a new nonce', 400);
  }
  const message = buildSignMessage(publicKey, user.authNonce);
  const ok = verifyWalletSignature(publicKey, message, signatureBase58);
  if (!ok) {
    throw new HttpError('Invalid signature', 401);
  }
  user.authNonce = null;
  let grantedWelcome = false;
  if (!user.welcomeGranted) {
    user.welcomeGranted = true;
    user.balance = config.demoStartingBalance;
    grantedWelcome = true;
    await LedgerEntry.create({
      userId: user._id,
      publicKey: user.publicKey,
      type: 'signup_bonus',
      amount: config.demoStartingBalance,
      balanceAfter: user.balance,
      meta: { note: 'Demo starting balance' },
    });
  }
  await user.save();
  const token = jwt.sign({ sub: user._id.toString(), pk: user.publicKey }, config.jwtSecret, {
    expiresIn: '7d',
  });
  return { token, user: sanitizeUser(user), welcomeGranted: grantedWelcome };
}

export function sanitizeUser(userDoc: HydratedDocument<IUser>): { id: string; publicKey: string; balance: number } {
  return {
    id: userDoc._id.toString(),
    publicKey: userDoc.publicKey,
    balance: userDoc.balance,
  };
}

export function verifyJwt(token: string): { sub: string; pk: string; iat?: number; exp?: number } {
  const payload = jwt.verify(token, config.jwtSecret);
  if (typeof payload === 'string' || !payload || typeof payload !== 'object') {
    throw new Error('Invalid token payload');
  }
  const p = payload as JwtPayload & { pk?: string };
  const sub = p.sub;
  const pk = p.pk;
  if (!sub || !pk) {
    throw new Error('Invalid token claims');
  }
  return {
    sub,
    pk,
    iat: p.iat,
    exp: p.exp,
  };
}
