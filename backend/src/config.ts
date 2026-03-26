import dotenv from 'dotenv';

dotenv.config();

function num(v: string | undefined, fallback: number): number {
  const n = Number(v);
  return Number.isFinite(n) ? n : fallback;
}

export const config = {
  port: num(process.env.PORT, 4000),
  mongoUri: process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/solana-casino',
  jwtSecret: process.env.JWT_SECRET || 'dev-only-change-me',
  clientOrigins: (process.env.CLIENT_ORIGIN || 'http://localhost:5173')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean),
  solanaRpcUrl: process.env.SOLANA_RPC_URL || 'https://api.devnet.solana.com',
  demoStartingBalance: num(process.env.DEMO_STARTING_BALANCE, 1000),
  maxBet: num(process.env.MAX_BET, 500),
  minBet: num(process.env.MIN_BET, 1),
  nodeEnv: process.env.NODE_ENV || 'development',
};
