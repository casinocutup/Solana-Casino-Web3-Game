import type { Request, Response, NextFunction } from 'express';
import { verifyJwt, sanitizeUser } from '../services/authService.js';
import { User } from '../models/User.js';

export async function requireAuth(req: Request, res: Response, next: NextFunction): Promise<void> {
  const h = req.headers.authorization || '';
  const m = h.match(/^Bearer\s+(.+)$/i);
  if (!m) {
    res.status(401).json({ error: 'Missing bearer token' });
    return;
  }
  try {
    const payload = verifyJwt(m[1]);
    const user = await User.findById(payload.sub);
    if (!user) {
      res.status(401).json({ error: 'User not found' });
      return;
    }
    req.user = user;
    req.userPayload = payload;
    next();
  } catch {
    res.status(401).json({ error: 'Invalid or expired token' });
  }
}

export function attachUserSummary(req: Request, _res: Response, next: NextFunction): void {
  if (req.user) {
    (req as Request & { userSummary?: ReturnType<typeof sanitizeUser> }).userSummary = sanitizeUser(req.user);
  }
  next();
}
