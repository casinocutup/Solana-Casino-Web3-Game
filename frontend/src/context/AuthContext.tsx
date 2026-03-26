import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { useWallet } from '@solana/wallet-adapter-react';
import bs58 from 'bs58';
import { api, setToken, type UserSummary } from '../api';

type AuthContextValue = {
  token: string | null;
  user: UserSummary | null;
  loading: boolean;
  error: string | null;
  login: () => Promise<void>;
  logout: () => void;
  refreshMe: () => Promise<UserSummary | null>;
  isAuthed: boolean;
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }): React.ReactElement {
  const { publicKey, signMessage, connected } = useWallet();
  const [token, setTok] = useState<string | null>(() => localStorage.getItem('casino_jwt'));
  const [user, setUser] = useState<UserSummary | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const wasConnected = useRef(false);
  const prevPk = useRef<string | null>(null);

  const refreshMe = useCallback(async (): Promise<UserSummary | null> => {
    if (!token) {
      setUser(null);
      return null;
    }
    try {
      const { user: u } = await api.me();
      setUser(u);
      return u;
    } catch {
      setToken(null);
      setTok(null);
      setUser(null);
      return null;
    }
  }, [token]);

  useEffect(() => {
    void refreshMe();
  }, [refreshMe]);

  useEffect(() => {
    if (wasConnected.current && !connected) {
      setToken(null);
      setTok(null);
      setUser(null);
    }
    wasConnected.current = connected;
  }, [connected]);

  useEffect(() => {
    const pk = publicKey?.toBase58() ?? null;
    if (prevPk.current && pk && prevPk.current !== pk) {
      setToken(null);
      setTok(null);
      setUser(null);
    }
    prevPk.current = pk;
  }, [publicKey]);

  const login = useCallback(async () => {
    setError(null);
    if (!publicKey || !signMessage) {
      setError('Connect a wallet that supports message signing');
      return;
    }
    const wallet = publicKey.toBase58();
    setLoading(true);
    try {
      const { message } = await api.nonce(wallet);
      const encoded = new TextEncoder().encode(message);
      const sigBytes = await signMessage(encoded);
      const signature = bs58.encode(sigBytes);
      const { token: jwt, user: u } = await api.verify(wallet, signature);
      setToken(jwt);
      setTok(jwt);
      setUser(u);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Login failed');
    } finally {
      setLoading(false);
    }
  }, [publicKey, signMessage]);

  const logout = useCallback(() => {
    setToken(null);
    setTok(null);
    setUser(null);
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      token,
      user,
      loading,
      error,
      login,
      logout,
      refreshMe,
      isAuthed: Boolean(token && user),
    }),
    [token, user, loading, error, login, logout, refreshMe]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return ctx;
}
