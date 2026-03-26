import { Router, type Request, type Response } from 'express';
import { requireAuth } from '../middleware/auth.js';
import { GameRound } from '../models/GameRound.js';
import { LedgerEntry } from '../models/LedgerEntry.js';

export const historyRouter = Router();

historyRouter.get('/rounds', requireAuth, async (req: Request, res: Response) => {
  try {
    if (!req.user) {
      res.status(401).json({ error: 'Unauthorized' });
      return;
    }
    const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 20));
    const rounds = await GameRound.find({ userId: req.user._id })
      .sort({ createdAt: -1 })
      .limit(limit)
      .lean();
    res.json({ rounds });
  } catch (e) {
    const msg = e instanceof Error ? e.message : 'Server error';
    res.status(500).json({ error: msg });
  }
});

historyRouter.get('/ledger', requireAuth, async (req: Request, res: Response) => {
  try {
    if (!req.user) {
      res.status(401).json({ error: 'Unauthorized' });
      return;
    }
    const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 30));
    const entries = await LedgerEntry.find({ userId: req.user._id })
      .sort({ createdAt: -1 })
      .limit(limit)
      .lean();
    res.json({ entries });
  } catch (e) {
    const msg = e instanceof Error ? e.message : 'Server error';
    res.status(500).json({ error: msg });
  }
});
