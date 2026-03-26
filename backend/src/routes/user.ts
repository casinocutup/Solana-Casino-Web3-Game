import { Router, type Request, type Response } from 'express';
import { requireAuth } from '../middleware/auth.js';
import { sanitizeUser } from '../services/authService.js';
import { recordLedger } from '../services/ledger.js';
import { config } from '../config.js';

export const userRouter = Router();

userRouter.get('/me', requireAuth, (req: Request, res: Response) => {
  if (!req.user) {
    res.status(401).json({ error: 'Unauthorized' });
    return;
  }
  res.json({ user: sanitizeUser(req.user) });
});

userRouter.post('/deposit', requireAuth, async (req: Request, res: Response) => {
  try {
    if (!req.user) {
      res.status(401).json({ error: 'Unauthorized' });
      return;
    }
    const amount = Number((req.body as { amount?: unknown })?.amount);
    if (!Number.isFinite(amount) || amount <= 0) {
      res.status(400).json({ error: 'Positive amount required' });
      return;
    }
    req.user.balance += amount;
    await req.user.save();
    await recordLedger(req.user, 'deposit', amount, req.user.balance, { source: 'api' });
    res.json({ user: sanitizeUser(req.user) });
  } catch (e) {
    const msg = e instanceof Error ? e.message : 'Server error';
    res.status(500).json({ error: msg });
  }
});

userRouter.post('/withdraw', requireAuth, async (req: Request, res: Response) => {
  try {
    if (!req.user) {
      res.status(401).json({ error: 'Unauthorized' });
      return;
    }
    const amount = Number((req.body as { amount?: unknown })?.amount);
    if (!Number.isFinite(amount) || amount <= 0) {
      res.status(400).json({ error: 'Positive amount required' });
      return;
    }
    if (req.user.balance < amount) {
      res.status(400).json({ error: 'Insufficient balance' });
      return;
    }
    req.user.balance -= amount;
    await req.user.save();
    await recordLedger(req.user, 'withdraw', -amount, req.user.balance, { sink: 'api' });
    res.json({ user: sanitizeUser(req.user) });
  } catch (e) {
    const msg = e instanceof Error ? e.message : 'Server error';
    res.status(500).json({ error: msg });
  }
});

userRouter.get('/limits', (_req: Request, res: Response) => {
  res.json({ minBet: config.minBet, maxBet: config.maxBet });
});
