import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { api, type ProvablyPayload } from '../api';

type Last =
  | { error: string }
  | {
      crashPoint: number;
      targetMultiplier: number;
      win: boolean;
      bet: number;
      payout: number;
      provably: ProvablyPayload;
    };

export function CrashPage(): React.ReactElement {
  const { isAuthed, refreshMe } = useAuth();
  const [bet, setBet] = useState(10);
  const [targetMultiplier, setTargetMultiplier] = useState(2);
  const [clientSeed, setClientSeed] = useState('');
  const [last, setLast] = useState<Last | null>(null);
  const [busy, setBusy] = useState(false);

  async function play(): Promise<void> {
    if (!isAuthed) return;
    setBusy(true);
    setLast(null);
    try {
      const data = await api.crashPlay({
        bet: Number(bet),
        targetMultiplier: Number(targetMultiplier),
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
      <h1 style={{ marginTop: 0 }}>Crash</h1>
      <p style={{ color: 'var(--muted)', maxWidth: 520 }}>
        Pick a cash-out multiplier. If the hidden crash point is at or above your target, you receive bet × target.
      </p>
      <div className="card" style={{ maxWidth: 480 }}>
        <label style={{ display: 'block', marginBottom: '0.35rem', color: 'var(--muted)' }}>Bet</label>
        <input className="input" type="number" min={1} value={bet} onChange={(e) => setBet(Number(e.target.value))} />
        <label style={{ display: 'block', margin: '0.75rem 0 0.35rem', color: 'var(--muted)' }}>Target multiplier (1.01–50)</label>
        <input
          className="input"
          type="number"
          step="0.01"
          min={1.01}
          max={50}
          value={targetMultiplier}
          onChange={(e) => setTargetMultiplier(Number(e.target.value))}
        />
        <label style={{ display: 'block', margin: '0.75rem 0 0.35rem', color: 'var(--muted)' }}>Client seed (optional)</label>
        <input className="input" value={clientSeed} onChange={(e) => setClientSeed(e.target.value)} />
        <button type="button" className="btn btn-primary" style={{ marginTop: '1rem' }} disabled={!isAuthed || busy} onClick={() => void play()}>
          {busy ? 'Launching…' : 'Launch'}
        </button>
        {!isAuthed && <p style={{ color: 'var(--muted)', marginTop: '1rem' }}>Sign in to play.</p>}
        {last && 'error' in last && <p style={{ color: 'var(--danger)', marginTop: '1rem' }}>{last.error}</p>}
        {last && !('error' in last) && (
          <div style={{ marginTop: '1.25rem' }}>
            <p>
              Crash at <strong>{last.crashPoint}</strong>× — You aimed <strong>{last.targetMultiplier}</strong>× —{' '}
              {last.win ? 'Win' : 'Loss'}
            </p>
            <p>
              Payout <strong>{last.payout}</strong>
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
