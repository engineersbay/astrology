import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { api, getToken, hasApi, setToken, type Client, type User } from "./api";

type AuthState = {
  user: User | null;
  clients: Client[];
  loading: boolean;
  authError: string | null;
  enterSession: (user: User, clients: Client[]) => void;
  refreshClients: () => Promise<void>;
  logout: () => void;
  setAuthError: (msg: string | null) => void;
  addClient: (client: Client) => void;
};

const AuthContext = createContext<AuthState | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [clients, setClients] = useState<Client[]>([]);
  const [loading, setLoading] = useState(true);
  const [authError, setAuthError] = useState<string | null>(null);

  const enterSession = useCallback((nextUser: User, nextClients: Client[]) => {
    setUser(nextUser);
    setClients(nextClients);
    setAuthError(null);
  }, []);

  const logout = useCallback(() => {
    setToken(null);
    setUser(null);
    setClients([]);
  }, []);

  const refreshClients = useCallback(async () => {
    if (!hasApi()) return;
    const body = await api<{ clients: Client[] }>("/v1/clients");
    setClients(body.clients || []);
  }, []);

  const addClient = useCallback((client: Client) => {
    setClients((prev) => [client, ...prev.filter((c) => c.id !== client.id)]);
  }, []);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      if (!hasApi() || !getToken()) {
        if (!cancelled) setLoading(false);
        return;
      }
      try {
        const me = await api<{ user: User }>("/v1/me");
        const listed = await api<{ clients: Client[] }>("/v1/clients");
        if (!cancelled) enterSession(me.user, listed.clients || []);
      } catch {
        setToken(null);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [enterSession]);

  const value = useMemo(
    () => ({
      user,
      clients,
      loading,
      authError,
      enterSession,
      refreshClients,
      logout,
      setAuthError,
      addClient,
    }),
    [user, clients, loading, authError, enterSession, refreshClients, logout, addClient],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth outside provider");
  return ctx;
}

export function isStaff(role?: string) {
  return role === "admin" || role === "superadmin";
}

export function isSuperAdmin(role?: string) {
  return role === "superadmin";
}
