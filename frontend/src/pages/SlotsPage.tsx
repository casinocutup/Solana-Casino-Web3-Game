import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { api, type ProvablyPayload } from '../api';

type SpinResult =
  | { error: string }
  | {
      reels: string[];
      multiplier: number;
      bet: number;
      payout: number;
      provably: ProvablyPayload;
    };

export function SlotsPage(): React.ReactElement {
  const { isAuthed, refreshMe } = useAuth();
  const [bet, setBet] = useState(10);
  const [clientSeed, setClientSeed] = useState('');
  const [last, setLast] = useState<SpinResult | null>(null);
  const [busy, setBusy] = useState(false);

  async function spin(): Promise<void> {
    if (!isAuthed) return;
    setBusy(true);
    setLast(null);
    try {
      const data = await api.slotsSpin({
        bet: Number(bet),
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
      <h1 style={{ marginTop: 0 }}>Slots</h1>
      <div className="card" style={{ maxWidth: 480 }}>
        <label style={{ display: 'block', marginBottom: '0.35rem', color: 'var(--muted)' }}>Bet</label>
        <input className="input" type="number" min={1} value={bet} onChange={(e) => setBet(Number(e.target.value))} />
        <label style={{ display: 'block', margin: '1rem 0 0.35rem', color: 'var(--muted)' }}>
          Client seed (optional)
        </label>
        <input className="input" value={clientSeed} onChange={(e) => setClientSeed(e.target.value)} placeholder="custom entropy" />
        <button type="button" className="btn btn-primary" style={{ marginTop: '1rem' }} disabled={!isAuthed || busy} onClick={() => void spin()}>
          {busy ? 'Spinning…' : 'Spin'}
        </button>
        {!isAuthed && <p style={{ color: 'var(--muted)', marginTop: '1rem' }}>Sign in to play.</p>}
        {last && 'error' in last && <p style={{ color: 'var(--danger)', marginTop: '1rem' }}>{last.error}</p>}
        {last && !('error' in last) && (
          <div style={{ marginTop: '1.25rem' }}>
            <p className="mono" style={{ fontSize: '1.4rem' }}>
              {last.reels?.join(' · ')}
            </p>
            <p>
              Multiplier ×{last.multiplier} — Payout <strong>{last.payout}</strong>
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
