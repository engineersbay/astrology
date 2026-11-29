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
  demo: boolean;
  loading: boolean;
  authError: string | null;
  enterDemo: (username: string, password: string) => boolean;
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
  const [demo, setDemo] = useState(false);
  const [loading, setLoading] = useState(true);
  const [authError, setAuthError] = useState<string | null>(null);

  const enterSession = useCallback((nextUser: User, nextClients: Client[]) => {
    setUser(nextUser);
    setClients(nextClients);
    setDemo(false);
    setAuthError(null);
  }, []);

  const enterDemo = useCallback((username: string, password: string) => {
    if (username === "astro" && password === "demo123") {
      setUser({
        id: 0,
        email: "astro@demo.local",
        name: "Demo Astrologer",
        status: "approved",
        role: "superadmin",
      });
      setClients([
        {
          id: 1,
          name: "Aadesh Jayant Kulkarni",
          place: "Jalna/MS",
          notes: "Demo client",
          dob: "1985-03-12",
          tob: "06:15:00",
          lat: 19.841,
          lng: 75.8864,
          tz: "+05:30",
        },
      ]);
      setDemo(true);
      setAuthError(null);
      return true;
    }
    return false;
  }, []);

  const logout = useCallback(() => {
    setToken(null);
    setUser(null);
    setClients([]);
    setDemo(false);
  }, []);

  const refreshClients = useCallback(async () => {
    if (!hasApi() || demo) return;
    const body = await api<{ clients: Client[] }>("/v1/clients");
    setClients(body.clients || []);
  }, [demo]);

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
      demo,
      loading,
      authError,
      enterDemo,
      enterSession,
      refreshClients,
      logout,
      setAuthError,
      addClient,
    }),
    [
      user,
      clients,
      demo,
      loading,
      authError,
      enterDemo,
      enterSession,
      refreshClients,
      logout,
      addClient,
    ],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth outside provider");
  return ctx;
}
