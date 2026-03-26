import type { HydratedDocument } from 'mongoose';
import type { IUser } from '../models/User.js';

declare global {
  namespace Express {
    interface Request {
      user?: HydratedDocument<IUser>;
      userPayload?: { sub: string; pk: string; iat?: number; exp?: number };
    }
  }
}

export {};
