import React, { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { api, type GameRoundRow, type LedgerRow } from '../api';

export function HistoryPage(): React.ReactElement {
  const { isAuthed } = useAuth();
  const [rounds, setRounds] = useState<GameRoundRow[]>([]);
  const [ledger, setLedger] = useState<LedgerRow[]>([]);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    if (!isAuthed) {
      setRounds([]);
      setLedger([]);
      return;
    }
    setErr(null);
    Promise.all([api.rounds(25), api.ledger(40)])
      .then(([r, l]) => {
        setRounds(r.rounds ?? []);
        setLedger(l.entries ?? []);
      })
      .catch((e: unknown) => setErr(e instanceof Error ? e.message : 'Error'));
  }, [isAuthed]);

  return (
    <div>
      <h1 style={{ marginTop: 0 }}>History</h1>
      {!isAuthed && <p style={{ color: 'var(--muted)' }}>Sign in to view your rounds and ledger.</p>}
      {err && <p style={{ color: 'var(--danger)' }}>{err}</p>}
      {isAuthed && (
        <>
          <h2 style={{ fontSize: '1.05rem' }}>Recent rounds</h2>
          <div className="card" style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.9rem' }}>
              <thead>
                <tr style={{ textAlign: 'left', color: 'var(--muted)' }}>
                  <th style={{ padding: '0.35rem' }}>Game</th>
                  <th style={{ padding: '0.35rem' }}>Bet</th>
                  <th style={{ padding: '0.35rem' }}>Payout</th>
                  <th style={{ padding: '0.35rem' }}>Seed</th>
                  <th style={{ padding: '0.35rem' }}>When</th>
                </tr>
              </thead>
              <tbody>
                {rounds.map((row) => (
                  <tr key={row._id} style={{ borderTop: '1px solid var(--border)' }}>
                    <td style={{ padding: '0.35rem' }}>{row.game}</td>
                    <td style={{ padding: '0.35rem' }}>{row.bet}</td>
                    <td style={{ padding: '0.35rem' }}>{row.payout}</td>
                    <td style={{ padding: '0.35rem' }} className="mono">
                      {row.serverSeed ? 'revealed' : `${row.serverSeedHash?.slice(0, 10) ?? ''}…`}
                    </td>
                    <td style={{ padding: '0.35rem' }}>{new Date(row.createdAt).toLocaleString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            {rounds.length === 0 && <p style={{ color: 'var(--muted)' }}>No rounds yet.</p>}
          </div>
          <h2 style={{ fontSize: '1.05rem', marginTop: '1.5rem' }}>Ledger</h2>
          <div className="card" style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.9rem' }}>
              <thead>
                <tr style={{ textAlign: 'left', color: 'var(--muted)' }}>
                  <th style={{ padding: '0.35rem' }}>Type</th>
                  <th style={{ padding: '0.35rem' }}>Amount</th>
                  <th style={{ padding: '0.35rem' }}>Balance after</th>
                  <th style={{ padding: '0.35rem' }}>When</th>
                </tr>
              </thead>
              <tbody>
                {ledger.map((row) => (
                  <tr key={row._id} style={{ borderTop: '1px solid var(--border)' }}>
                    <td style={{ padding: '0.35rem' }}>{row.type}</td>
                    <td style={{ padding: '0.35rem' }}>{row.amount}</td>
                    <td style={{ padding: '0.35rem' }}>{row.balanceAfter}</td>
                    <td style={{ padding: '0.35rem' }}>{new Date(row.createdAt).toLocaleString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            {ledger.length === 0 && <p style={{ color: 'var(--muted)' }}>No ledger rows.</p>}
          </div>
        </>
      )}
    </div>
  );
}
