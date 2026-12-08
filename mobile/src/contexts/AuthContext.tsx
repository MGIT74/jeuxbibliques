import { createContext, useCallback, useContext, useEffect, useState, ReactNode } from 'react';
import { api, loadToken, setToken } from '../lib/api';
import type { Profile } from '../lib/types';

interface AuthValue {
  user: Profile | null;
  loading: boolean;
  signIn: (email: string, password: string) => Promise<string | null>;
  signUp: (email: string, password: string, username: string) => Promise<string | null>;
  signOut: () => Promise<void>;
  refreshProfile: () => Promise<void>;
  setUser: (u: Profile) => void;
  clearSession: () => Promise<void>;
}

const AuthContext = createContext<AuthValue | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      const token = await loadToken();
      if (token) {
        try {
          setUser(await api.get<Profile>('/me'));
        } catch {
          setUser(null);
        }
      }
      setLoading(false);
    })();
  }, []);

  const signIn = useCallback(async (email: string, password: string) => {
    try {
      const { user, token } = await api.post<{ user: Profile; token: string }>('/login', { email, password });
      await setToken(token);
      setUser(user);
      return null;
    } catch (e) {
      return (e as Error).message;
    }
  }, []);

  const signUp = useCallback(async (email: string, password: string, username: string) => {
    try {
      const { user, token } = await api.post<{ user: Profile; token: string }>('/register', { email, password, username });
      await setToken(token);
      setUser(user);
      return null;
    } catch (e) {
      return (e as Error).message;
    }
  }, []);

  const signOut = useCallback(async () => {
    try {
      await api.post('/logout');
    } catch {
      /* déconnexion locale quoi qu'il arrive */
    }
    await setToken(null);
    setUser(null);
  }, []);

  // Après suppression du compte : on efface la session sans appeler le serveur
  const clearSession = useCallback(async () => {
    await setToken(null);
    setUser(null);
  }, []);

  const refreshProfile = useCallback(async () => {
    try {
      setUser(await api.get<Profile>('/me'));
    } catch {
      /* ignore */
    }
  }, []);

  return (
    <AuthContext.Provider value={{ user, loading, signIn, signUp, signOut, refreshProfile, setUser, clearSession }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth doit être utilisé dans AuthProvider');
  return ctx;
}
