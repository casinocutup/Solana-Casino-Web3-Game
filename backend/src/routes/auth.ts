import { Router, type Request, type Response } from 'express';
import { issueNonce, verifyAndLogin } from '../services/authService.js';
import { getErrorMessage, getErrorStatus } from '../types/httpError.js';

export const authRouter = Router();

authRouter.get('/nonce', async (req: Request, res: Response) => {
  try {
    const wallet = String(req.query.wallet || '').trim();
    if (!wallet) {
      res.status(400).json({ error: 'wallet query required' });
      return;
    }
    const { nonce, message } = await issueNonce(wallet);
    res.json({ nonce, message });
  } catch (e) {
    res.status(500).json({ error: getErrorMessage(e) });
  }
});

authRouter.post('/verify', async (req: Request, res: Response) => {
  try {
    const { wallet, signature } = (req.body || {}) as { wallet?: string; signature?: string };
    if (!wallet || !signature) {
      res.status(400).json({ error: 'wallet and signature required' });
      return;
    }
    const out = await verifyAndLogin(String(wallet).trim(), String(signature).trim());
    res.json(out);
  } catch (e) {
    const status = getErrorStatus(e, 500);
    res.status(status).json({ error: getErrorMessage(e) });
  }
});
