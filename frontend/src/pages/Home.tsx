import React from 'react';
import { Link } from 'react-router-dom';
import { useWallet } from '@solana/wallet-adapter-react';
import { useAuth } from '../context/AuthContext';

export function Home(): React.ReactElement {
  const { connected } = useWallet();
  const { isAuthed, login, loading } = useAuth();

  return (
    <div>
      <section className="card" style={{ marginBottom: '1.5rem' }}>
        <h1 style={{ marginTop: 0 }}>Play on Solana identity, settle in the house ledger</h1>
        <p style={{ color: 'var(--muted)', lineHeight: 1.6, maxWidth: 640 }}>
          Connect Phantom or Solflare, sign a short message to open your session, and use demo credits backed by
          MongoDB. Outcomes use provably fair seeds you can verify from history. No on-chain program ships in this
          repo — Web3 is for login and optional SOL balance reads.
        </p>
        <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap', marginTop: '1rem' }}>
          {!connected && <span style={{ color: 'var(--muted)' }}>Connect your wallet from the header to begin.</span>}
          {connected && !isAuthed && (
            <button type="button" className="btn btn-primary" onClick={() => void login()} disabled={loading}>
              {loading ? 'Awaiting signature…' : 'Sign in with wallet'}
            </button>
          )}
          {isAuthed && (
            <Link to="/lobby" className="btn btn-accent" style={{ textDecoration: 'none' }}>
              Enter lobby
            </Link>
          )}
        </div>
      </section>
      <div className="grid-games">
        {(
          [
            ['Slots', '/games/slots', 'Three reels, weighted symbols'],
            ['Blackjack', '/games/blackjack', 'Hit or stand vs dealer'],
            ['Roulette', '/games/roulette', 'European wheel'],
            ['Dice', '/games/dice', 'Over / under two dice'],
            ['Crash', '/games/crash', 'Target multiplier'],
            ['Coin flip', '/games/coinflip', 'Double or nothing'],
          ] as const
        ).map(([title, path, blurb]) => (
          <Link key={path} to={path} className="card" style={{ textDecoration: 'none', color: 'inherit' }}>
            <h3 style={{ marginTop: 0 }}>{title}</h3>
            <p style={{ color: 'var(--muted)', marginBottom: 0 }}>{blurb}</p>
          </Link>
        ))}
      </div>
    </div>
  );
}
