import { Router, type Request, type Response } from 'express';
import { Connection, PublicKey, LAMPORTS_PER_SOL } from '@solana/web3.js';
import { config } from '../config.js';

export const chainRouter = Router();

chainRouter.get('/balance/:pubkey', async (req: Request, res: Response) => {
  try {
    const pk = String(req.params.pubkey || '').trim();
    if (!pk) {
      res.status(400).json({ error: 'pubkey required' });
      return;
    }
    new PublicKey(pk);
    const conn = new Connection(config.solanaRpcUrl, 'confirmed');
    const lamports = await conn.getBalance(new PublicKey(pk));
    res.json({
      publicKey: pk,
      lamports,
      sol: lamports / LAMPORTS_PER_SOL,
    });
  } catch (e) {
    const msg = e instanceof Error ? e.message : 'Invalid pubkey or RPC error';
    res.status(400).json({ error: msg });
  }
});
