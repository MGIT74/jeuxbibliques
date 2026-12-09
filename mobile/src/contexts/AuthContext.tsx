import { createContext, useCallback, useContext, useEffect, useRef, useState, ReactNode } from 'react';
import { api, loadToken, setToken } from '../lib/api';
import type { Card, Difficulty, Profile } from '../lib/types';

type ScoreSubmission = { game_slug: string; score: number; max_score: number; difficulty: Difficulty | null; time_spent: number };
type ScoreResponse = { newly_unlocked_cards?: Card[]; total_points?: number; hearts?: number };

interface AuthValue {
  user: Profile | null;
  loading: boolean;
  signIn: (email: string, password: string) => Promise<string | null>;
  signUp: (email: string, password: string, username: string) => Promise<string | null>;
  signOut: () => Promise<void>;
  refreshProfile: () => Promise<void>;
  setUser: (u: Profile) => void;
  clearSession: () => Promise<void>;
  saveScore: (score: ScoreSubmission) => Promise<ScoreResponse>;
  spendHeart: () => Promise<number>;
}

const AuthContext = createContext<AuthValue | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUserState] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);
  const userRef = useRef<Profile | null>(null);
  const session = useRef(0);
  const revision = useRef(0);
  const pending = useRef(0);
  const walletQueue = useRef<Promise<unknown>>(Promise.resolve());

  const setUser = useCallback((profile: Profile | null) => {
    if (profile?.id !== userRef.current?.id) session.current++;
    revision.current++;
    userRef.current = profile;
    setUserState(profile);
  }, []);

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
  }, [setUser]);

  const signIn = useCallback(async (email: string, password: string) => {
    try {
      const { user, token } = await api.post<{ user: Profile; token: string }>('/login', { email, password });
      await setToken(token);
      setUser(user);
      return null;
    } catch (e) {
      return (e as Error).message;
    }
  }, [setUser]);

  const signUp = useCallback(async (email: string, password: string, username: string) => {
    try {
      const { user, token } = await api.post<{ user: Profile; token: string }>('/register', { email, password, username });
      await setToken(token);
      setUser(user);
      return null;
    } catch (e) {
      return (e as Error).message;
    }
  }, [setUser]);

  const signOut = useCallback(async () => {
    try {
      await api.post('/logout');
    } catch {
      /* déconnexion locale quoi qu'il arrive */
    }
    await setToken(null);
    setUser(null);
  }, [setUser]);

  const clearSession = useCallback(async () => {
    await setToken(null);
    setUser(null);
  }, [setUser]);

  const refreshProfile = useCallback(async () => {
    const id = userRef.current?.id;
    if (!id || pending.current > 0) return;
    const generation = session.current;
    const read = ++revision.current;
    try {
      const profile = await api.get<Profile>('/me');
      if (profile.id === id && generation === session.current && read === revision.current && pending.current === 0) {
        setUser(profile);
      }
    } catch { /* conserve le dernier solde confirmé */ }
  }, [setUser]);

  // Serialize wallet mutations and ignore profile reads older than a mutation.
  // Never apply a response to a different logged-in session.
  const changeWallet = useCallback(<T,>(
    request: () => Promise<T>,
    update: (before: Profile, response: T) => Profile,
  ): Promise<T> => {
    const generation = session.current;
    const id = userRef.current?.id;
    if (!id) return Promise.reject(new Error('Connecte-toi pour continuer.'));
    pending.current++;
    revision.current++;
    const task = walletQueue.current.then(async () => {
      if (session.current !== generation || userRef.current?.id !== id) throw new Error('Session terminée.');
      const response = await request();
      const before = userRef.current;
      if (session.current === generation && before?.id === id) setUser(update(before, response));
      return response;
    });
    const result = task.finally(() => {
      pending.current--;
      if (pending.current === 0) void refreshProfile();
    });
    walletQueue.current = result.catch(() => undefined);
    return result;
  }, [refreshProfile, setUser]);

  const saveScore = useCallback((score: ScoreSubmission) => changeWallet(
    () => api.post<ScoreResponse>('/scores', score),
    (before, response) => {
      // The existing server credits points at the end of each completed game.
      // Its confirmed score and newly unlocked cards allow immediate display,
      // with a profile refresh afterwards to reconcile the authoritative totals.
      const multiplier = score.difficulty === 'hard' ? 3 : score.difficulty === 'medium' ? 2 : 1;
      const earned = Math.round(score.score / score.max_score * 10 * multiplier);
      const hearts = (response.newly_unlocked_cards ?? []).reduce((sum, card) => sum + Number(card.hearts_reward || 0), 0);
      return { ...before, total_points: response.total_points ?? Number(before.total_points) + earned, hearts: response.hearts ?? Number(before.hearts) + hearts };
    },
  ), [changeWallet]);

  const spendHeart = useCallback(async () => {
    const result = await changeWallet(
      () => api.post<{ hearts: number }>('/hearts/use'),
      (before, response) => ({ ...before, hearts: response.hearts }),
    );
    return result.hearts;
  }, [changeWallet]);

  return (
    <AuthContext.Provider value={{ user, loading, signIn, signUp, signOut, refreshProfile, setUser, clearSession, saveScore, spendHeart }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth doit être utilisé dans AuthProvider');
  return ctx;
}
