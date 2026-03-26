import React, { useMemo } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { ConnectionProvider, WalletProvider } from '@solana/wallet-adapter-react';
import { WalletAdapterNetwork } from '@solana/wallet-adapter-base';
import { WalletModalProvider } from '@solana/wallet-adapter-react-ui';
import { PhantomWalletAdapter, SolflareWalletAdapter } from '@solana/wallet-adapter-wallets';
import { clusterApiUrl } from '@solana/web3.js';

import '@solana/wallet-adapter-react-ui/styles.css';

import { AuthProvider } from './context/AuthContext';
import { Layout } from './components/Layout';
import { Home } from './pages/Home';
import { Lobby } from './pages/Lobby';
import { SlotsPage } from './pages/SlotsPage';
import { BlackjackPage } from './pages/BlackjackPage';
import { RoulettePage } from './pages/RoulettePage';
import { DicePage } from './pages/DicePage';
import { CrashPage } from './pages/CrashPage';
import { CoinflipPage } from './pages/CoinflipPage';
import { WalletPage } from './pages/WalletPage';
import { HistoryPage } from './pages/HistoryPage';

function networkFromEnv(): WalletAdapterNetwork {
  const n = (import.meta.env.VITE_SOLANA_NETWORK || 'devnet').toLowerCase();
  if (n === 'mainnet-beta' || n === 'mainnet') return WalletAdapterNetwork.Mainnet;
  if (n === 'testnet') return WalletAdapterNetwork.Testnet;
  return WalletAdapterNetwork.Devnet;
}

export default function App(): React.ReactElement {
  const network = networkFromEnv();
  const endpoint = import.meta.env.VITE_SOLANA_RPC_URL?.trim() || clusterApiUrl(network);
  const wallets = useMemo(
    () => [new PhantomWalletAdapter(), new SolflareWalletAdapter({ network })],
    [network]
  );

  return (
    <ConnectionProvider endpoint={endpoint}>
      <WalletProvider wallets={wallets} autoConnect>
        <WalletModalProvider>
          <AuthProvider>
            <Layout>
              <Routes>
                <Route path="/" element={<Home />} />
                <Route path="/lobby" element={<Lobby />} />
                <Route path="/games/slots" element={<SlotsPage />} />
                <Route path="/games/blackjack" element={<BlackjackPage />} />
                <Route path="/games/roulette" element={<RoulettePage />} />
                <Route path="/games/dice" element={<DicePage />} />
                <Route path="/games/crash" element={<CrashPage />} />
                <Route path="/games/coinflip" element={<CoinflipPage />} />
                <Route path="/wallet" element={<WalletPage />} />
                <Route path="/history" element={<HistoryPage />} />
                <Route path="*" element={<Navigate to="/" replace />} />
              </Routes>
            </Layout>
          </AuthProvider>
        </WalletModalProvider>
      </WalletProvider>
    </ConnectionProvider>
  );
}
