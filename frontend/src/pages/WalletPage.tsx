import React, { useEffect, useState } from 'react';
import { useWallet } from '@solana/wallet-adapter-react';
import { useAuth } from '../context/AuthContext';
import { api } from '../api';

export function WalletPage(): React.ReactElement {
  const { publicKey, connected } = useWallet();
  const { isAuthed, user, refreshMe } = useAuth();
  const [amount, setAmount] = useState(100);
  const [chain, setChain] = useState<{ sol: number } | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!publicKey) {
      setChain(null);
      return;
    }
    api
      .chainBalance(publicKey.toBase58())
      .then(setChain)
      .catch(() => setChain(null));
  }, [publicKey]);

  async function deposit(): Promise<void> {
    setMsg(null);
    setBusy(true);
    try {
      await api.deposit(Number(amount));
      await refreshMe();
      setMsg('Credited (demo).');
    } catch (e) {
      setMsg(e instanceof Error ? e.message : 'Error');
    } finally {
      setBusy(false);
    }
  }

  async function withdraw(): Promise<void> {
    setMsg(null);
    setBusy(true);
    try {
      await api.withdraw(Number(amount));
      await refreshMe();
      setMsg('Debited (demo).');
    } catch (e) {
      setMsg(e instanceof Error ? e.message : 'Error');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div>
      <h1 style={{ marginTop: 0 }}>Bankroll</h1>
      <div className="card" style={{ maxWidth: 520 }}>
        <h2 style={{ marginTop: 0, fontSize: '1.05rem' }}>Off-chain credits</h2>
        <p style={{ color: 'var(--muted)' }}>
          Balance is stored in MongoDB. Deposit and withdraw endpoints are placeholders for an operator-controlled
          settlement flow (custody, PSP, or manual reconciliation).
        </p>
        {isAuthed && user && (
          <p className="mono" style={{ fontSize: '1.25rem' }}>
            {user.balance} credits
          </p>
        )}
        <label style={{ display: 'block', marginBottom: '0.35rem', color: 'var(--muted)' }}>Amount</label>
        <input className="input" type="number" min={1} value={amount} onChange={(e) => setAmount(Number(e.target.value))} />
        <div style={{ display: 'flex', gap: '0.5rem', marginTop: '1rem', flexWrap: 'wrap' }}>
          <button type="button" className="btn btn-accent" disabled={!isAuthed || busy} onClick={() => void deposit()}>
            Demo deposit
          </button>
          <button type="button" className="btn" disabled={!isAuthed || busy} onClick={() => void withdraw()}>
            Demo withdraw
          </button>
        </div>
        {msg && <p style={{ marginTop: '0.75rem' }}>{msg}</p>}
        {!isAuthed && <p style={{ color: 'var(--muted)', marginTop: '1rem' }}>Sign in to adjust credits.</p>}
      </div>
      <div className="card" style={{ maxWidth: 520, marginTop: '1rem' }}>
        <h2 style={{ marginTop: 0, fontSize: '1.05rem' }}>On-chain SOL (read-only)</h2>
        {!connected && <p style={{ color: 'var(--muted)' }}>Connect a wallet to query RPC balance.</p>}
        {connected && publicKey && (
          <p className="mono" style={{ wordBreak: 'break-all' }}>
            {publicKey.toBase58()}
          </p>
        )}
        {chain && (
          <p>
            <strong>{chain.sol?.toFixed(4)}</strong> SOL
          </p>
        )}
      </div>
    </div>
  );
}
