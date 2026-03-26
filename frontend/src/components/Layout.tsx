import React, { type ReactNode } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { WalletMultiButton } from '@solana/wallet-adapter-react-ui';
import { useWallet } from '@solana/wallet-adapter-react';
import { useAuth } from '../context/AuthContext';

const navLinkStyle = ({ isActive }: { isActive: boolean }): React.CSSProperties => ({
  color: isActive ? 'var(--accent2)' : 'var(--muted)',
  fontWeight: isActive ? 700 : 500,
});

export function Layout({ children }: { children: ReactNode }): React.ReactElement {
  const { connected } = useWallet();
  const { user, isAuthed, login, loading, error, logout } = useAuth();

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      <header
        style={{
          borderBottom: '1px solid var(--border)',
          background: 'rgba(20, 26, 36, 0.85)',
          backdropFilter: 'blur(8px)',
          position: 'sticky',
          top: 0,
          zIndex: 20,
        }}
      >
        <div
          style={{
            maxWidth: 1100,
            margin: '0 auto',
            padding: '0.85rem 1.25rem',
            display: 'flex',
            alignItems: 'center',
            gap: '1rem',
            flexWrap: 'wrap',
          }}
        >
          <Link to="/" style={{ fontWeight: 800, fontSize: '1.15rem', color: 'var(--text)' }}>
            Solana Casino
          </Link>
          <nav style={{ display: 'flex', gap: '1rem', flex: 1, flexWrap: 'wrap' }}>
            <NavLink to="/lobby" style={navLinkStyle}>
              Games
            </NavLink>
            <NavLink to="/wallet" style={navLinkStyle}>
              Bankroll
            </NavLink>
            <NavLink to="/history" style={navLinkStyle}>
              History
            </NavLink>
          </nav>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            {connected && user && (
              <span className="mono" style={{ color: 'var(--muted)', fontSize: '0.9rem' }}>
                Credits: <strong style={{ color: 'var(--text)' }}>{user.balance}</strong>
              </span>
            )}
            <WalletMultiButton />
            {connected && !isAuthed && (
              <button type="button" className="btn btn-primary" onClick={() => void login()} disabled={loading}>
                {loading ? 'Signing…' : 'Sign in'}
              </button>
            )}
            {isAuthed && (
              <button type="button" className="btn" onClick={logout}>
                Sign out
              </button>
            )}
          </div>
        </div>
        {error && (
          <div
            style={{
              padding: '0.5rem 1.25rem',
              background: 'rgba(255,107,107,0.12)',
              color: 'var(--danger)',
              fontSize: '0.9rem',
            }}
          >
            {error}
          </div>
        )}
      </header>
      <main style={{ flex: 1, maxWidth: 1100, margin: '0 auto', width: '100%', padding: '1.5rem 1.25rem' }}>
        {children}
      </main>
      <footer
        style={{
          borderTop: '1px solid var(--border)',
          padding: '1rem',
          color: 'var(--muted)',
          fontSize: '0.85rem',
          textAlign: 'center',
        }}
      >
        Off-chain demo platform — wallet for identity; credits stored in MongoDB.
      </footer>
    </div>
  );
}
