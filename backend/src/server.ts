import express, { type Request, type Response, type NextFunction } from 'express';
import cors from 'cors';
import { config } from './config.js';
import { connectDb } from './db.js';
import { healthRouter } from './routes/health.js';
import { authRouter } from './routes/auth.js';
import { userRouter } from './routes/user.js';
import { gamesRouter } from './routes/games.js';
import { historyRouter } from './routes/history.js';
import { chainRouter } from './routes/chain.js';

const app = express();
app.use(express.json({ limit: '64kb' }));
app.use(
  cors({
    origin: config.clientOrigins,
    credentials: true,
  })
);

const api = express.Router();
api.use('/health', healthRouter);
api.use('/auth', authRouter);
api.use('/user', userRouter);
api.use('/games', gamesRouter);
api.use('/history', historyRouter);
api.use('/chain', chainRouter);

app.use('/api', api);

app.use((_req: Request, res: Response) => {
  res.status(404).json({ error: 'Not found' });
});

app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
  console.error(err);
  res.status(500).json({ error: 'Internal server error' });
});

async function main(): Promise<void> {
  await connectDb();
  app.listen(config.port, () => {
    console.log(`API listening on http://localhost:${config.port}`);
  });
}

main().catch((err: unknown) => {
  console.error(err);
  process.exit(1);
});
