import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut,
  updateProfile,
  type User,
} from 'firebase/auth';
import { getFirebaseAuth } from '../lib/firebase';
import type { LoginInput, RegisterInput } from './schemas';

interface AuthContextValue {
  user: User | null;
  loading: boolean;
  login: (input: LoginInput) => Promise<void>;
  register: (input: RegisterInput) => Promise<void>;
  logout: () => Promise<void>;
  getIdToken: () => Promise<string>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  // Subscribe exactly once. The old bug used deps [user, username], which
  // re-subscribed on every keystroke and leaked listeners.
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(getFirebaseAuth(), (next) => {
      setUser(next);
      setLoading(false);
    });
    return unsubscribe;
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      loading,
      async login({ email, password }) {
        await signInWithEmailAndPassword(getFirebaseAuth(), email, password);
      },
      async register({ email, password, username }) {
        const cred = await createUserWithEmailAndPassword(getFirebaseAuth(), email, password);
        // Set the display name once, at registration time, not in an effect.
        await updateProfile(cred.user, { displayName: username });
        setUser(cred.user);
      },
      async logout() {
        await signOut(getFirebaseAuth());
      },
      async getIdToken() {
        const current = getFirebaseAuth().currentUser;
        if (!current) throw new Error('Bạn cần đăng nhập trước.');
        return current.getIdToken();
      },
    }),
    [user, loading],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>');
  return ctx;
}
