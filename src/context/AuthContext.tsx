import {
  createContext,
  useContext,
  useEffect,
  useState,
  useCallback,
  type ReactNode,
} from "react";
import { authApi, getStoredAuth, saveStoredAuth } from "../services/api";
import type { AuthResponse, UserProfile } from "../types";

interface AuthContextValue {
  user: UserProfile | null;
  token: string | null;
  loading: boolean;
  setSession: (auth: AuthResponse) => void;
  updateUser: (user: UserProfile) => void;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<UserProfile | null>(() => getStoredAuth()?.user ?? null);
  const [token, setToken] = useState<string | null>(() => getStoredAuth()?.token ?? null);
  const [loading, setLoading] = useState<boolean>(() => Boolean(getStoredAuth()?.token));

  const clearSession = useCallback(() => {
    saveStoredAuth(null);
    setToken(null);
    setUser(null);
  }, []);

  useEffect(() => {
    const onUnauthorized = () => clearSession();
    window.addEventListener("supportdesk:unauthorized", onUnauthorized);
    return () => window.removeEventListener("supportdesk:unauthorized", onUnauthorized);
  }, [clearSession]);

  useEffect(() => {
    const existing = getStoredAuth();
    if (!existing?.token) {
      setLoading(false);
      return;
    }

    authApi
      .me()
      .then((profile) => {
        saveStoredAuth({ ...existing, user: profile });
        setUser(profile);
      })
      .catch(() => {
        // 401 handler clears session automatically.
      })
      .finally(() => setLoading(false));
  }, []);

  const setSession = useCallback((auth: AuthResponse) => {
    saveStoredAuth(auth);
    setToken(auth.token);
    setUser(auth.user);
    setLoading(false);
  }, []);

  const updateUser = useCallback((updated: UserProfile) => {
    const existing = getStoredAuth();
    if (existing) saveStoredAuth({ ...existing, user: updated });
    setUser(updated);
  }, []);

  const signOut = useCallback(async () => {
    try {
      if (getStoredAuth()?.token) await authApi.logout();
    } catch {
      // Sign out locally even if the network request fails.
    } finally {
      clearSession();
    }
  }, [clearSession]);

  return (
    <AuthContext.Provider value={{ user, token, loading, setSession, updateUser, signOut }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider.");
  return ctx;
}
