# Solana Casino Web3 Platform

Off-chain casino platform with **Solana wallet authentication** and **MongoDB** balances. There is **no Solana program** in this repository: gameplay and ledger are server-side; Web3 is used for identity (sign-in) and optional SOL balance display from RPC.

## Stack

| Layer    | Technology                                                         |
|----------|---------------------------------------------------------------------|
| Backend  | TypeScript, Node.js, Express, Mongoose, JWT, tweetnacl               |
| Frontend | TypeScript, React (Vite), React Router, Solana Wallet Adapter        |
| Database | MongoDB                                                             |

## Features

- **Wallet sign-in**: Nonce challenge + Ed25519 signature verification (Phantom and any standard adapter).
- **Off-chain bankroll**: Deposits/withdrawals are API-level operations (document your own settlement flow for production).
- **Provably fair**: Server seed hash committed before each round; server seed revealed after play for verification.
- **Games**: Slots, Blackjack, European Roulette, Dice (over/under), Crash, Coin flip.
- **History & verify**: Recent rounds and seed reveal for audit.

## Repository layout

```
backend/          # Express API (TypeScript → dist/ via tsc)
frontend/         # Vite + React SPA (TypeScript)
backend/src/types/gameRequests.ts   # POST body types for /api/games/*
.env.example      # Copy to backend/.env and frontend/.env as needed
```

## Setup

1. **MongoDB**: Run locally or use Atlas; set `MONGODB_URI` in `backend/.env`.

2. **Backend** (`backend/`):

   ```bash
   cd backend
   cp ../.env.example .env
   # Edit .env — at least MONGODB_URI, JWT_SECRET, CLIENT_ORIGIN
   npm install
   npm run dev
   ```

   Development uses `tsx watch` on `src/server.ts`. For production, run `npm run build` then `npm start` (serves compiled output from `dist/`).

3. **Frontend** (`frontend/`):

   ```bash
   cd frontend
   cp ../.env.example .env
   # Ensure VITE_API_URL matches your API (default http://localhost:4000/api)
   npm install
   npm run dev
   ```

   `npm run build` runs `tsc -b` (typecheck) then `vite build`.

4. Open the app URL (typically `http://localhost:5173`), connect a wallet, sign the login message, then play.

## API overview

| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/health` | Liveness |
| GET | `/api/auth/nonce` | Issue sign-in nonce |
| POST | `/api/auth/verify` | Verify signature, return JWT |
| GET | `/api/user/me` | Profile + balance (auth) |
| POST | `/api/user/deposit` | Credit demo / operator deposit (auth) |
| POST | `/api/user/withdraw` | Debit demo / operator withdraw (auth) |
| GET | `/api/games` | List games and limits |
| POST | `/api/games/slots/spin` | Slots (auth) |
| POST | `/api/games/blackjack/*` | Blackjack actions (auth) |
| POST | `/api/games/roulette/spin` | Roulette (auth) |
| POST | `/api/games/dice/roll` | Dice (auth) |
| POST | `/api/games/crash/play` | Crash: bet + target multiplier (auth) |
| POST | `/api/games/coinflip/play` | Coin flip (auth) |
| GET | `/api/history` | Recent rounds (auth) |

All authenticated routes expect header: `Authorization: Bearer <jwt>`.

`POST /api/auth/verify` returns `{ token, user, welcomeGranted }` when a first-time wallet receives demo credits.

## Production notes

- Replace demo deposit/withdraw with your compliance and custody model; this codebase is a **functional skeleton**.
- Use strong `JWT_SECRET`, HTTPS, and restrict `CLIENT_ORIGIN`.
- Consider rate limiting, idempotency keys for bets, and separate read replicas for history.
- Provably fair verification can be replicated client-side using revealed `serverSeed`, `clientSeed`, and `nonce` from each round document.

## 📧 Support

- telegram: https://t.me/CasinoCutup
- twitter:  https://x.com/CasinoCutup
