const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:4000/api';

export class ApiError extends Error {
  readonly status: number;
  readonly data: unknown;

  constructor(message: string, status: number, data: unknown) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.data = data;
  }
}

function getToken(): string | null {
  return localStorage.getItem('casino_jwt');
}

export function setToken(token: string | null): void {
  if (token) localStorage.setItem('casino_jwt', token);
  else localStorage.removeItem('casino_jwt');
}

type RequestInitWithBody = Omit<RequestInit, 'body'> & { body?: unknown };

async function request<T>(path: string, options: RequestInitWithBody = {}): Promise<T> {
  const headers: Record<string, string> = {
    ...(options.headers as Record<string, string> | undefined),
  };
  let body: BodyInit | undefined = options.body as BodyInit | undefined;
  if (options.body && typeof options.body === 'object' && !(options.body instanceof FormData)) {
    headers['Content-Type'] = 'application/json';
    body = JSON.stringify(options.body);
  }
  const token = getToken();
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
  const res = await fetch(`${API_BASE}${path}`, { ...options, headers, body });
  const text = await res.text();
  let data: unknown;
  try {
    data = text ? JSON.parse(text) : {};
  } catch {
    data = { error: text || 'Invalid JSON' };
  }
  if (!res.ok) {
    const errBody = data as { error?: string };
    throw new ApiError(errBody.error || res.statusText || 'Request failed', res.status, data);
  }
  return data as T;
}

export type UserSummary = { id: string; publicKey: string; balance: number };

export type BlackjackCard = { rank: string; suit: string; value: number };

export type GameCatalogItem = { id: string; name: string; path: string };

export type ProvablyPayload = {
  serverSeed?: string | null;
  serverSeedHash?: string;
  clientSeed?: string;
  nonce?: number;
};

export const api = {
  health: () => request<{ ok: boolean }>('/health'),
  nonce: (wallet: string) =>
    request<{ nonce: string; message: string }>(`/auth/nonce?wallet=${encodeURIComponent(wallet)}`),
  verify: (wallet: string, signature: string) =>
    request<{ token: string; user: UserSummary; welcomeGranted: boolean }>('/auth/verify', {
      method: 'POST',
      body: { wallet, signature },
    }),
  me: () => request<{ user: UserSummary }>('/user/me'),
  deposit: (amount: number) =>
    request<{ user: UserSummary }>('/user/deposit', { method: 'POST', body: { amount } }),
  withdraw: (amount: number) =>
    request<{ user: UserSummary }>('/user/withdraw', { method: 'POST', body: { amount } }),
  limits: () => request<{ minBet: number; maxBet: number }>('/user/limits'),
  gamesCatalog: () =>
    request<{ games: GameCatalogItem[]; minBet: number; maxBet: number }>('/games/catalog'),
  slotsSpin: (body: SlotsSpinRequest) =>
    request<{
      reels: string[];
      multiplier: number;
      bet: number;
      payout: number;
      balance: number;
      provably: ProvablyPayload;
    }>('/games/slots/spin', { method: 'POST', body }),
  blackjackStart: (body: BlackjackStartRequest) =>
    request<{
      playerHand: BlackjackCard[];
      dealerVisible: BlackjackCard[];
      dealerHand: BlackjackCard[] | null;
      status: string;
      bet: number;
      payoutSoFar: number;
      balance: number;
      provably: ProvablyPayload;
    }>('/games/blackjack/start', { method: 'POST', body }),
  blackjackHit: () =>
    request<{
      playerHand: BlackjackCard[];
      dealerVisible: BlackjackCard[];
      status: string;
      payout: number;
      balance: number;
      provably: ProvablyPayload;
    }>('/games/blackjack/hit', { method: 'POST', body: {} }),
  blackjackStand: () =>
    request<{
      playerHand: BlackjackCard[];
      dealerHand: BlackjackCard[];
      payout: number;
      balance: number;
      provably: ProvablyPayload;
    }>('/games/blackjack/stand', { method: 'POST', body: {} }),
  rouletteSpin: (body: Record<string, unknown>) =>
    request<{
      spin: { number: number; color: string };
      betType: string;
      bet: number;
      payout: number;
      balance: number;
      provably: ProvablyPayload;
    }>('/games/roulette/spin', { method: 'POST', body }),
  diceRoll: (body: Record<string, unknown>) =>
    request<{
      d1: number;
      d2: number;
      sum: number;
      win: boolean;
      bet: number;
      payout: number;
      multiplier: number;
      balance: number;
      provably: ProvablyPayload;
    }>('/games/dice/roll', { method: 'POST', body }),
  crashPlay: (body: CrashPlayRequest) =>
    request<{
      crashPoint: number;
      targetMultiplier: number;
      win: boolean;
      bet: number;
      payout: number;
      balance: number;
      provably: ProvablyPayload;
    }>('/games/crash/play', { method: 'POST', body }),
  coinflip: (body: CoinflipRequest) =>
    request<{
      side: string;
      win: boolean;
      bet: number;
      payout: number;
      balance: number;
      provably: ProvablyPayload;
    }>('/games/coinflip/play', { method: 'POST', body }),
  rounds: (limit?: number) =>
    request<{ rounds: GameRoundRow[] }>(`/history/rounds?limit=${limit || 20}`),
  ledger: (limit?: number) =>
    request<{ entries: LedgerRow[] }>(`/history/ledger?limit=${limit || 30}`),
  chainBalance: (pubkey: string) =>
    request<{ publicKey: string; lamports: number; sol: number }>(
      `/chain/balance/${encodeURIComponent(pubkey)}`
    ),
};

export type GameRoundRow = {
  _id: string;
  game: string;
  bet: number;
  payout: number;
  serverSeed?: string | null;
  serverSeedHash?: string;
  createdAt: string;
};

export type LedgerRow = {
  _id: string;
  type: string;
  amount: number;
  balanceAfter: number;
  createdAt: string;
};
