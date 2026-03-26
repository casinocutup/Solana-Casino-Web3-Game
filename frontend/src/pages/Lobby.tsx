import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { api, type GameCatalogItem } from '../api';

export function Lobby(): React.ReactElement {
  const { isAuthed } = useAuth();
  const [catalog, setCatalog] = useState<{
    games: GameCatalogItem[];
    minBet: number;
    maxBet: number;
  } | null>(null);

  useEffect(() => {
    api.gamesCatalog().then(setCatalog).catch(() => setCatalog(null));
  }, []);

  const games = catalog?.games ?? [];

  return (
    <div>
      <h1 style={{ marginTop: 0 }}>Lobby</h1>
      {!isAuthed && <p style={{ color: 'var(--muted)' }}>Sign in from the home page to place bets.</p>}
      {catalog && (
        <p className="mono" style={{ color: 'var(--muted)', fontSize: '0.9rem' }}>
          Table limits: {catalog.minBet} — {catalog.maxBet} credits
        </p>
      )}
      <div className="grid-games" style={{ marginTop: '1rem' }}>
        {games.map((g) => (
          <Link key={g.id} to={g.path} className="card" style={{ textDecoration: 'none', color: 'inherit' }}>
            <h2 style={{ marginTop: 0, fontSize: '1.1rem' }}>{g.name}</h2>
            <span style={{ color: 'var(--accent2)' }}>Open →</span>
          </Link>
        ))}
      </div>
    </div>
  );
}
