import bs58 from 'bs58';
import nacl from 'tweetnacl';
import { PublicKey } from '@solana/web3.js';

export function verifyWalletSignature(
  publicKeyBase58: string,
  messageUtf8: string,
  signatureBase58: string
): boolean {
  try {
    const pubkey = new PublicKey(publicKeyBase58);
    const sig = bs58.decode(signatureBase58);
    const msg = new TextEncoder().encode(messageUtf8);
    return nacl.sign.detached.verify(msg, sig, pubkey.toBytes());
  } catch {
    return false;
  }
}
