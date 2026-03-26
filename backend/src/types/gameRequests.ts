/** JSON bodies for POST /api/games/* (fields optional until validated). */

export type ClientSeedField = {
  clientSeed?: string;
};

export type SlotsSpinBody = ClientSeedField & {
  bet?: unknown;
};

export type BlackjackStartBody = ClientSeedField & {
  bet?: unknown;
};

export type RouletteSpinBody = ClientSeedField & {
  bet?: unknown;
  betType?: string;
  betValue?: unknown;
};

export type DiceRollBody = ClientSeedField & {
  bet?: unknown;
  mode?: string;
  target?: unknown;
};

export type CrashPlayBody = ClientSeedField & {
  bet?: unknown;
  targetMultiplier?: unknown;
};

export type CoinflipPlayBody = ClientSeedField & {
  bet?: unknown;
  choice?: string;
};

export type RouletteBetType =
  | 'straight'
  | 'red'
  | 'black'
  | 'even'
  | 'odd'
  | 'low'
  | 'high';

export type DiceMode = 'over' | 'under';

export type CoinSide = 'heads' | 'tails';
