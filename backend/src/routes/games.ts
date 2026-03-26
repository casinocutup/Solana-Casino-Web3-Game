import { Router, type Request, type Response } from 'express';
import { requireAuth } from '../middleware/auth.js';
import { validateBetAmount } from '../middleware/validateBet.js';
import { beginFairRound, finalizeRound } from '../services/provablyRound.js';
import { recordLedger } from '../services/ledger.js';
import { config } from '../config.js';
import { playSlots } from '../services/games/slots.js';
import { startBlackjackRound, hitBlackjack, finishDealer } from '../services/games/blackjack.js';
import { spinRoulette, roulettePayout } from '../services/games/roulette.js';
import { rollDiceGame, diceMultiplier } from '../services/games/dice.js';
import { computeCrashPoint } from '../services/games/crash.js';
import { playCoinflip } from '../services/games/coinflip.js';
import { getErrorMessage, getErrorStatus } from '../types/httpError.js';
import type {
  BlackjackStartBody,
  CoinSide,
  CoinflipPlayBody,
  CrashPlayBody,
  DiceRollBody,
  RouletteBetType,
  RouletteSpinBody,
  SlotsSpinBody,
} from '../types/gameRequests.js';

export const gamesRouter = Router();

const ROULETTE_BET_TYPES: RouletteBetType[] = [
  'straight',
  'red',
  'black',
  'even',
  'odd',
  'low',
  'high',
];

gamesRouter.get('/catalog', (_req: Request, res: Response) => {
  res.json({
    games: [
      { id: 'slots', name: 'Slots', path: '/games/slots' },
      { id: 'blackjack', name: 'Blackjack', path: '/games/blackjack' },
      { id: 'roulette', name: 'Roulette', path: '/games/roulette' },
      { id: 'dice', name: 'Dice', path: '/games/dice' },
      { id: 'crash', name: 'Crash', path: '/games/crash' },
      { id: 'coinflip', name: 'Coin Flip', path: '/games/coinflip' },
    ],
    minBet: config.minBet,
    maxBet: config.maxBet,
  });
});

gamesRouter.post('/slots/spin', requireAuth, async (req: Request, res: Response) => {
  try {
    const user = req.user;
    if (!user) {
      res.status(401).json({ error: 'Unauthorized' });
      return;
    }
    const body = req.body as SlotsSpinBody;
    const bet = validateBetAmount(body.bet);
    if (user.balance < bet) {
      res.status(400).json({ error: 'Insufficient balance' });
      return;
    }
    const { serverSeed, serverSeedHash, clientSeed, nonce } = await beginFairRound(
      user,
      body.clientSeed
    );
    user.balance -= bet;
    await user.save();
    await recordLedger(user, 'bet', -bet, user.balance, { game: 'slots' });

    const result = playSlots({ serverSeed, clientSeed, nonce });
    const payout = Math.floor(bet * result.multiplier);
    user.balance += payout;
    await user.save();
    if (payout > 0) {
      await recordLedger(user, 'payout', payout, user.balance, { game: 'slots' });
    }

    await finalizeRound({
      user,
      game: 'slots',
      bet,
      payout,
      outcome: result,
      serverSeed,
      serverSeedHash,
      clientSeed,
      nonce,
    });

    res.json({
      reels: result.reels,
      multiplier: result.multiplier,
      bet,
      payout,
      balance: user.balance,
      provably: { serverSeed, serverSeedHash, clientSeed, nonce },
    });
  } catch (e) {
    const status = getErrorStatus(e, 500);
    res.status(status).json({ error: getErrorMessage(e) });
  }
});

gamesRouter.post('/blackjack/start', requireAuth, async (req: Request, res: Response) => {
  try {
    const user = req.user;
    if (!user) {
      res.status(401).json({ error: 'Unauthorized' });
      return;
    }
    if (user.blackjack?.status === 'active') {
      res.status(400).json({ error: 'Finish current hand first' });
      return;
    }
    const body = req.body as BlackjackStartBody;
    const bet = validateBetAmount(body.bet);
    if (user.balance < bet) {
      res.status(400).json({ error: 'Insufficient balance' });
      return;
    }
    const { serverSeed, serverSeedHash, clientSeed, nonce } = await beginFairRound(
      user,
      body.clientSeed
    );
    user.balance -= bet;
    await user.save();
    await recordLedger(user, 'bet', -bet, user.balance, { game: 'blackjack' });

    const round = startBlackjackRound({ serverSeed, clientSeed, nonce, bet });
    let payout = 0;
    if (round.naturalEnd) {
      payout = round.payoutPreview;
      user.balance += payout;
      await finalizeRound({
        user,
        game: 'blackjack',
        bet,
        payout,
        outcome: {
          playerHand: round.playerHand,
          dealerHand: round.dealerHand,
          natural: true,
        },
        serverSeed,
        serverSeedHash,
        clientSeed,
        nonce,
      });
      if (payout > 0) {
        await recordLedger(user, 'payout', payout, user.balance, { game: 'blackjack' });
      }
      user.blackjack = null;
      await user.save();
    } else {
      user.blackjack = {
        deck: round.deck,
        playerHand: round.playerHand,
        dealerHand: round.dealerHand,
        bet,
        status: 'active',
        serverSeedHash,
        serverSeed,
        clientSeed,
        provablyNonce: nonce,
      };
      await user.save();
    }

    res.json({
      playerHand: round.playerHand,
      dealerVisible: [round.dealerHand[0]],
      dealerHand: round.naturalEnd ? round.dealerHand : null,
      status: round.naturalEnd ? 'finished' : 'active',
      bet,
      payoutSoFar: payout,
      balance: user.balance,
      provably: { serverSeedHash, clientSeed, nonce, serverSeed: round.naturalEnd ? serverSeed : null },
    });
  } catch (e) {
    const status = getErrorStatus(e, 500);
    res.status(status).json({ error: getErrorMessage(e) });
  }
});

gamesRouter.post('/blackjack/hit', requireAuth, async (req: Request, res: Response) => {
  try {
    const user = req.user;
    if (!user) {
      res.status(401).json({ error: 'Unauthorized' });
      return;
    }
    const bj = user.blackjack;
    if (!bj || bj.status !== 'active') {
      res.status(400).json({ error: 'No active hand' });
      return;
    }
    const hit = hitBlackjack(bj.deck, bj.playerHand);
    bj.playerHand = hit.playerHand;
    bj.deck = hit.deck;
    if (hit.bust) {
      const dealerUp = bj.dealerHand[0];
      const seed = bj.serverSeed;
      const seedHash = bj.serverSeedHash;
      const cSeed = bj.clientSeed;
      const pNonce = bj.provablyNonce;
      if (!seed || !seedHash || cSeed === undefined || pNonce === undefined || !dealerUp) {
        res.status(500).json({ error: 'Corrupt hand state' });
        return;
      }
      await finalizeRound({
        user,
        game: 'blackjack',
        bet: bj.bet,
        payout: 0,
        outcome: { playerHand: hit.playerHand, dealerHand: [dealerUp], bust: true },
        serverSeed: seed,
        serverSeedHash: seedHash,
        clientSeed: cSeed,
        nonce: pNonce,
      });
      user.blackjack = null;
      await user.save();
      res.json({
        playerHand: hit.playerHand,
        dealerVisible: [dealerUp],
        status: 'player_bust',
        payout: 0,
        balance: user.balance,
        provably: {
          serverSeed: seed,
          serverSeedHash: seedHash,
          clientSeed: cSeed,
          nonce: pNonce,
        },
      });
      return;
    }
    await user.save();
    res.json({
      playerHand: hit.playerHand,
      dealerVisible: [bj.dealerHand[0]],
      status: 'active',
      balance: user.balance,
      provably: { serverSeedHash: bj.serverSeedHash, clientSeed: bj.clientSeed, nonce: bj.provablyNonce },
    });
  } catch (e) {
    const msg = getErrorMessage(e);
    res.status(500).json({ error: msg });
  }
});

gamesRouter.post('/blackjack/stand', requireAuth, async (req: Request, res: Response) => {
  try {
    const user = req.user;
    if (!user) {
      res.status(401).json({ error: 'Unauthorized' });
      return;
    }
    const bj = user.blackjack;
    if (!bj || bj.status !== 'active') {
      res.status(400).json({ error: 'No active hand' });
      return;
    }
    const fin = finishDealer(bj.deck, bj.dealerHand, bj.playerHand, bj.bet);
    const payout = fin.payout;
    user.balance += payout;
    const seed = bj.serverSeed;
    const seedHash = bj.serverSeedHash;
    const cSeed = bj.clientSeed;
    const pNonce = bj.provablyNonce;
    if (!seed || !seedHash || cSeed === undefined || pNonce === undefined) {
      res.status(500).json({ error: 'Corrupt hand state' });
      return;
    }
    await finalizeRound({
      user,
      game: 'blackjack',
      bet: bj.bet,
      payout,
      outcome: {
        playerHand: bj.playerHand,
        dealerHand: fin.dealerHand,
        playerValue: fin.playerValue,
        dealerValue: fin.dealerValue,
      },
      serverSeed: seed,
      serverSeedHash: seedHash,
      clientSeed: cSeed,
      nonce: pNonce,
    });
    if (payout > 0) {
      await recordLedger(user, 'payout', payout, user.balance, { game: 'blackjack' });
    }
    user.blackjack = null;
    await user.save();
    res.json({
      playerHand: bj.playerHand,
      dealerHand: fin.dealerHand,
      payout,
      balance: user.balance,
      provably: {
        serverSeed: seed,
        serverSeedHash: seedHash,
        clientSeed: cSeed,
        nonce: pNonce,
      },
    });
  } catch (e) {
    const msg = getErrorMessage(e);
    res.status(500).json({ error: msg });
  }
});

gamesRouter.post('/roulette/spin', requireAuth, async (req: Request, res: Response) => {
  try {
    const user = req.user;
    if (!user) {
      res.status(401).json({ error: 'Unauthorized' });
      return;
    }
    const body = req.body as RouletteSpinBody;
    const bet = validateBetAmount(body.bet);
    const betTypeRaw = String(body.betType || 'red');
    if (!ROULETTE_BET_TYPES.includes(betTypeRaw as RouletteBetType)) {
      res.status(400).json({ error: 'Invalid betType' });
      return;
    }
    const betType = betTypeRaw as RouletteBetType;
    if (betType === 'straight') {
      const v = Number(body.betValue);
      if (!Number.isInteger(v) || v < 0 || v > 36) {
        res.status(400).json({ error: 'betValue 0-36 for straight' });
        return;
      }
    }
    if (user.balance < bet) {
      res.status(400).json({ error: 'Insufficient balance' });
      return;
    }
    const { serverSeed, serverSeedHash, clientSeed, nonce } = await beginFairRound(user, body.clientSeed);
    user.balance -= bet;
    await user.save();
    await recordLedger(user, 'bet', -bet, user.balance, { game: 'roulette' });

    const spin = spinRoulette({ serverSeed, clientSeed, nonce });
    const payout = roulettePayout(betType, body.betValue, spin, bet);
    user.balance += payout;
    await user.save();
    if (payout > 0) {
      await recordLedger(user, 'payout', payout, user.balance, { game: 'roulette' });
    }
    await finalizeRound({
      user,
      game: 'roulette',
      bet,
      payout,
      outcome: { spin, betType, betValue: body.betValue },
      serverSeed,
      serverSeedHash,
      clientSeed,
      nonce,
    });
    res.json({
      spin,
      betType,
      bet,
      payout,
      balance: user.balance,
      provably: { serverSeed, serverSeedHash, clientSeed, nonce },
    });
  } catch (e) {
    const status = getErrorStatus(e, 500);
    res.status(status).json({ error: getErrorMessage(e) });
  }
});

gamesRouter.post('/dice/roll', requireAuth, async (req: Request, res: Response) => {
  try {
    const user = req.user;
    if (!user) {
      res.status(401).json({ error: 'Unauthorized' });
      return;
    }
    const body = req.body as DiceRollBody;
    const bet = validateBetAmount(body.bet);
    const mode = String(body.mode || 'over');
    if (mode !== 'over' && mode !== 'under') {
      res.status(400).json({ error: 'mode must be over or under' });
      return;
    }
    const target = Number(body.target ?? (mode === 'over' ? 7 : 7));
    if (!Number.isInteger(target) || target < 2 || target > 12) {
      res.status(400).json({ error: 'target must be integer 2-12' });
      return;
    }
    if (user.balance < bet) {
      res.status(400).json({ error: 'Insufficient balance' });
      return;
    }
    const { serverSeed, serverSeedHash, clientSeed, nonce } = await beginFairRound(user, body.clientSeed);
    user.balance -= bet;
    await user.save();
    await recordLedger(user, 'bet', -bet, user.balance, { game: 'dice' });

    const roll = rollDiceGame({ serverSeed, clientSeed, nonce, mode, target });
    const mult = diceMultiplier(mode, target);
    const payout = roll.win ? Math.floor(bet * mult) : 0;
    user.balance += payout;
    await user.save();
    if (payout > 0) {
      await recordLedger(user, 'payout', payout, user.balance, { game: 'dice' });
    }
    await finalizeRound({
      user,
      game: 'dice',
      bet,
      payout,
      outcome: { roll, mode, target, mult },
      serverSeed,
      serverSeedHash,
      clientSeed,
      nonce,
    });
    res.json({
      ...roll,
      bet,
      payout,
      multiplier: mult,
      balance: user.balance,
      provably: { serverSeed, serverSeedHash, clientSeed, nonce },
    });
  } catch (e) {
    const status = getErrorStatus(e, 500);
    res.status(status).json({ error: getErrorMessage(e) });
  }
});

gamesRouter.post('/crash/play', requireAuth, async (req: Request, res: Response) => {
  try {
    const user = req.user;
    if (!user) {
      res.status(401).json({ error: 'Unauthorized' });
      return;
    }
    const body = req.body as CrashPlayBody;
    const bet = validateBetAmount(body.bet);
    const target = Number(body.targetMultiplier);
    if (!Number.isFinite(target) || target < 1.01 || target > 50) {
      res.status(400).json({ error: 'targetMultiplier between 1.01 and 50' });
      return;
    }
    if (user.balance < bet) {
      res.status(400).json({ error: 'Insufficient balance' });
      return;
    }
    const { serverSeed, serverSeedHash, clientSeed, nonce } = await beginFairRound(user, body.clientSeed);
    user.balance -= bet;
    await user.save();
    await recordLedger(user, 'bet', -bet, user.balance, { game: 'crash' });

    const crashPoint = computeCrashPoint(serverSeed, clientSeed, nonce);
    const win = crashPoint >= target;
    const payout = win ? Math.floor(bet * target * 100) / 100 : 0;
    user.balance += payout;
    await user.save();
    if (payout > 0) {
      await recordLedger(user, 'payout', payout, user.balance, { game: 'crash' });
    }
    await finalizeRound({
      user,
      game: 'crash',
      bet,
      payout,
      outcome: { crashPoint, targetMultiplier: target, win },
      serverSeed,
      serverSeedHash,
      clientSeed,
      nonce,
    });
    res.json({
      crashPoint,
      targetMultiplier: target,
      win,
      bet,
      payout,
      balance: user.balance,
      provably: { serverSeed, serverSeedHash, clientSeed, nonce },
    });
  } catch (e) {
    const status = getErrorStatus(e, 500);
    res.status(status).json({ error: getErrorMessage(e) });
  }
});

gamesRouter.post('/coinflip/play', requireAuth, async (req: Request, res: Response) => {
  try {
    const user = req.user;
    if (!user) {
      res.status(401).json({ error: 'Unauthorized' });
      return;
    }
    const body = req.body as CoinflipPlayBody;
    const bet = validateBetAmount(body.bet);
    const choiceRaw = String(body.choice || '').toLowerCase();
    if (choiceRaw !== 'heads' && choiceRaw !== 'tails') {
      res.status(400).json({ error: 'choice must be heads or tails' });
      return;
    }
    const choice = choiceRaw as CoinSide;
    if (user.balance < bet) {
      res.status(400).json({ error: 'Insufficient balance' });
      return;
    }
    const { serverSeed, serverSeedHash, clientSeed, nonce } = await beginFairRound(user, body.clientSeed);
    user.balance -= bet;
    await user.save();
    await recordLedger(user, 'bet', -bet, user.balance, { game: 'coinflip' });

    const cf = playCoinflip({ serverSeed, clientSeed, nonce, choice });
    const payout = cf.win ? bet * 2 : 0;
    user.balance += payout;
    await user.save();
    if (payout > 0) {
      await recordLedger(user, 'payout', payout, user.balance, { game: 'coinflip' });
    }
    await finalizeRound({
      user,
      game: 'coinflip',
      bet,
      payout,
      outcome: cf,
      serverSeed,
      serverSeedHash,
      clientSeed,
      nonce,
    });
    res.json({
      ...cf,
      bet,
      payout,
      balance: user.balance,
      provably: { serverSeed, serverSeedHash, clientSeed, nonce },
    });
  } catch (e) {
    const status = getErrorStatus(e, 500);
    res.status(status).json({ error: getErrorMessage(e) });
  }
});
