import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { api, type ProvablyPayload } from '../api';

const BET_TYPES = ['straight', 'red', 'black', 'even', 'odd', 'low', 'high'] as const;

type Last =
  | { error: string }
  | {
      spin: { number: number; color: string };
      betType: string;
      bet: number;
      payout: number;
      provably: ProvablyPayload;
    };

export function RoulettePage(): React.ReactElement {
  const { isAuthed, refreshMe } = useAuth();
  const [bet, setBet] = useState(10);
  const [betType, setBetType] = useState<(typeof BET_TYPES)[number]>('red');
  const [straight, setStraight] = useState(7);
  const [clientSeed, setClientSeed] = useState('');
  const [last, setLast] = useState<Last | null>(null);
  const [busy, setBusy] = useState(false);

  async function spin(): Promise<void> {
    if (!isAuthed) return;
    setBusy(true);
    setLast(null);
    try {
      const body: Record<string, unknown> = {
        bet: Number(bet),
        betType,
        ...(clientSeed ? { clientSeed } : {}),
      };
      if (betType === 'straight') {
        body.betValue = Number(straight);
      }
      const data = await api.rouletteSpin(body);
      setLast(data);
      await refreshMe();
    } catch (e) {
      setLast({ error: e instanceof Error ? e.message : 'Error' });
    } finally {
      setBusy(false);
    }
  }

  return (
    <div>
      <h1 style={{ marginTop: 0 }}>Roulette</h1>
      <div className="card" style={{ maxWidth: 480 }}>
        <label style={{ display: 'block', marginBottom: '0.35rem', color: 'var(--muted)' }}>Bet</label>
        <input className="input" type="number" min={1} value={bet} onChange={(e) => setBet(Number(e.target.value))} />
        <label style={{ display: 'block', margin: '0.75rem 0 0.35rem', color: 'var(--muted)' }}>Bet type</label>
        <select className="input" value={betType} onChange={(e) => setBetType(e.target.value as (typeof BET_TYPES)[number])}>
          {BET_TYPES.map((t) => (
            <option key={t} value={t}>
              {t}
            </option>
          ))}
        </select>
        {betType === 'straight' && (
          <>
            <label style={{ display: 'block', margin: '0.75rem 0 0.35rem', color: 'var(--muted)' }}>Number 0–36</label>
            <input
              className="input"
              type="number"
              min={0}
              max={36}
              value={straight}
              onChange={(e) => setStraight(Number(e.target.value))}
            />
          </>
        )}
        <label style={{ display: 'block', margin: '0.75rem 0 0.35rem', color: 'var(--muted)' }}>Client seed (optional)</label>
        <input className="input" value={clientSeed} onChange={(e) => setClientSeed(e.target.value)} />
        <button type="button" className="btn btn-primary" style={{ marginTop: '1rem' }} disabled={!isAuthed || busy} onClick={() => void spin()}>
          {busy ? 'Spinning…' : 'Spin wheel'}
        </button>
        {!isAuthed && <p style={{ color: 'var(--muted)', marginTop: '1rem' }}>Sign in to play.</p>}
        {last && 'error' in last && <p style={{ color: 'var(--danger)', marginTop: '1rem' }}>{last.error}</p>}
        {last && !('error' in last) && (
          <div style={{ marginTop: '1.25rem' }}>
            <p>
              Result: <strong>{last.spin?.number}</strong> ({last.spin?.color}) — Payout <strong>{last.payout}</strong>
            </p>
            {last.provably?.serverSeed && (
              <details style={{ marginTop: '0.75rem', color: 'var(--muted)', fontSize: '0.85rem' }}>
                <summary>Provably fair</summary>
                <pre style={{ whiteSpace: 'pre-wrap', wordBreak: 'break-all' }}>{JSON.stringify(last.provably, null, 2)}</pre>
              </details>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
