import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { api, type BlackjackCard, type ProvablyPayload } from '../api';

function cardLine(hand: BlackjackCard[]): string {
  if (!hand?.length) return '—';
  return hand.map((c) => `${c.rank}${c.suit}`).join(' ');
}

type ProvablyOrError = ProvablyPayload | { error: string };

export function BlackjackPage(): React.ReactElement {
  const { isAuthed, refreshMe } = useAuth();
  const [bet, setBet] = useState(10);
  const [clientSeed, setClientSeed] = useState('');
  const [status, setStatus] = useState<string | null>(null);
  const [playerHand, setPlayerHand] = useState<BlackjackCard[]>([]);
  const [dealerVisible, setDealerVisible] = useState<BlackjackCard[]>([]);
  const [dealerFull, setDealerFull] = useState<BlackjackCard[]>([]);
  const [provably, setProvably] = useState<ProvablyOrError | null>(null);
  const [busy, setBusy] = useState(false);

  async function start(): Promise<void> {
    if (!isAuthed) return;
    setBusy(true);
    try {
      const data = await api.blackjackStart({
        bet: Number(bet),
        ...(clientSeed ? { clientSeed } : {}),
      });
      setStatus(data.status);
      setPlayerHand(data.playerHand ?? []);
      setDealerVisible(data.dealerVisible ?? []);
      setDealerFull(data.dealerHand ?? []);
      setProvably(data.provably ?? null);
      await refreshMe();
    } catch (e) {
      setStatus('error');
      setProvably({ error: e instanceof Error ? e.message : 'Error' });
    } finally {
      setBusy(false);
    }
  }

  async function hit(): Promise<void> {
    setBusy(true);
    try {
      const data = await api.blackjackHit();
      setStatus(data.status);
      setPlayerHand(data.playerHand ?? []);
      setDealerVisible(data.dealerVisible ?? []);
      setProvably(data.provably ?? null);
      await refreshMe();
    } catch (e) {
      setProvably({ error: e instanceof Error ? e.message : 'Error' });
    } finally {
      setBusy(false);
    }
  }

  async function stand(): Promise<void> {
    setBusy(true);
    try {
      const data = await api.blackjackStand();
      setStatus('finished');
      setPlayerHand(data.playerHand ?? []);
      setDealerFull(data.dealerHand ?? []);
      setProvably(data.provably ?? null);
      await refreshMe();
    } catch (e) {
      setProvably({ error: e instanceof Error ? e.message : 'Error' });
    } finally {
      setBusy(false);
    }
  }

  const active = status === 'active';

  return (
    <div>
      <h1 style={{ marginTop: 0 }}>Blackjack</h1>
      <div className="card" style={{ maxWidth: 520 }}>
        <label style={{ display: 'block', marginBottom: '0.35rem', color: 'var(--muted)' }}>Bet</label>
        <input className="input" type="number" min={1} value={bet} onChange={(e) => setBet(Number(e.target.value))} disabled={active} />
        <label style={{ display: 'block', margin: '0.75rem 0 0.35rem', color: 'var(--muted)' }}>Client seed (optional)</label>
        <input className="input" value={clientSeed} onChange={(e) => setClientSeed(e.target.value)} disabled={active} />
        <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', marginTop: '1rem' }}>
          <button type="button" className="btn btn-primary" disabled={!isAuthed || busy || active} onClick={() => void start()}>
            Deal
          </button>
          <button type="button" className="btn" disabled={!active || busy} onClick={() => void hit()}>
            Hit
          </button>
          <button type="button" className="btn" disabled={!active || busy} onClick={() => void stand()}>
            Stand
          </button>
        </div>
        {!isAuthed && <p style={{ color: 'var(--muted)', marginTop: '1rem' }}>Sign in to play.</p>}
        {(playerHand.length > 0 || dealerVisible.length > 0) && (
          <div style={{ marginTop: '1.25rem', lineHeight: 1.7 }}>
            <p>
              <strong>You:</strong> <span className="mono">{cardLine(playerHand)}</span>
            </p>
            <p>
              <strong>Dealer:</strong>{' '}
              <span className="mono">
                {dealerFull.length ? cardLine(dealerFull) : `${cardLine(dealerVisible)} · ?`}
              </span>
            </p>
            <p style={{ color: 'var(--muted)' }}>Status: {status}</p>
          </div>
        )}
        {provably && 'error' in provably && <p style={{ color: 'var(--danger)', marginTop: '0.75rem' }}>{provably.error}</p>}
        {provably && !('error' in provably) && provably.serverSeed && (
          <details style={{ marginTop: '0.75rem', color: 'var(--muted)', fontSize: '0.85rem' }}>
            <summary>Provably fair</summary>
            <pre style={{ whiteSpace: 'pre-wrap', wordBreak: 'break-all' }}>{JSON.stringify(provably, null, 2)}</pre>
          </details>
        )}
      </div>
    </div>
  );
}
