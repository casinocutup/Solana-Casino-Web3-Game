import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { api, type ProvablyPayload } from '../api';

type Last =
  | { error: string }
  | {
      d1: number;
      d2: number;
      sum: number;
      win: boolean;
      bet: number;
      payout: number;
      multiplier: number;
      provably: ProvablyPayload;
    };

export function DicePage(): React.ReactElement {
  const { isAuthed, refreshMe } = useAuth();
  const [bet, setBet] = useState(10);
  const [mode, setMode] = useState<'over' | 'under'>('over');
  const [target, setTarget] = useState(7);
  const [clientSeed, setClientSeed] = useState('');
  const [last, setLast] = useState<Last | null>(null);
  const [busy, setBusy] = useState(false);

  async function roll(): Promise<void> {
    if (!isAuthed) return;
    setBusy(true);
    setLast(null);
    try {
      const data = await api.diceRoll({
        bet: Number(bet),
        mode,
        target: Number(target),
        ...(clientSeed ? { clientSeed } : {}),
      });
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
      <h1 style={{ marginTop: 0 }}>Dice</h1>
      <div className="card" style={{ maxWidth: 480 }}>
        <label style={{ display: 'block', marginBottom: '0.35rem', color: 'var(--muted)' }}>Bet</label>
        <input className="input" type="number" min={1} value={bet} onChange={(e) => setBet(Number(e.target.value))} />
        <label style={{ display: 'block', margin: '0.75rem 0 0.35rem', color: 'var(--muted)' }}>Mode</label>
        <select className="input" value={mode} onChange={(e) => setMode(e.target.value as 'over' | 'under')}>
          <option value="over">Over</option>
          <option value="under">Under</option>
        </select>
        <label style={{ display: 'block', margin: '0.75rem 0 0.35rem', color: 'var(--muted)' }}>Target sum (2–12)</label>
        <input className="input" type="number" min={2} max={12} value={target} onChange={(e) => setTarget(Number(e.target.value))} />
        <label style={{ display: 'block', margin: '0.75rem 0 0.35rem', color: 'var(--muted)' }}>Client seed (optional)</label>
        <input className="input" value={clientSeed} onChange={(e) => setClientSeed(e.target.value)} />
        <button type="button" className="btn btn-primary" style={{ marginTop: '1rem' }} disabled={!isAuthed || busy} onClick={() => void roll()}>
          {busy ? 'Rolling…' : 'Roll'}
        </button>
        {!isAuthed && <p style={{ color: 'var(--muted)', marginTop: '1rem' }}>Sign in to play.</p>}
        {last && 'error' in last && <p style={{ color: 'var(--danger)', marginTop: '1rem' }}>{last.error}</p>}
        {last && !('error' in last) && (
          <div style={{ marginTop: '1.25rem' }}>
            <p className="mono">
              {last.d1} + {last.d2} = {last.sum} — {last.win ? 'Win' : 'Loss'}
            </p>
            <p>
              Payout <strong>{last.payout}</strong> (×{last.multiplier})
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
