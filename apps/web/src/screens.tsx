import { useEffect, useRef, useState, type FormEvent } from "react";
import { api, googleClientId, hasApi, setToken, type ApiError, type Client, type User } from "./api";
import { isStaff, isSuperAdmin, useAuth } from "./auth";
import { loadCapabilities, screenIsLive, type CapInfo } from "./capabilities";
import { useLang } from "./i18n";
import { DASHBOARD_GROUPS, LIVE_SCREEN_IDS } from "./nav";
import { ReportView } from "./report-view";

function authMessage(code?: string) {
  if (code === "pending_approval") return "Your Google account is awaiting admin approval.";
  if (code === "access_denied") return "Access denied. Contact an administrator.";
  if (code === "not_onboarded") return "Your Google account is awaiting admin approval.";
  return "Google sign-in failed.";
}

/** GIS initialize() may only run once per page load (survives Strict Mode remounts). */
let gisInitialized = false;

export function LoginScreen() {
  const { enterSession, authError, setAuthError } = useAuth();
  const slotRef = useRef<HTMLDivElement>(null);
  const googleReady = hasApi() && Boolean(googleClientId);
  const credentialHandler = useRef<(response: { credential: string }) => void>(() => {});

  credentialHandler.current = async (response) => {
    try {
      const body = await api<{ token: string; user: User }>("/v1/auth/google", {
        method: "POST",
        auth: false,
        body: { idToken: response.credential },
      });
      setToken(body.token);
      // Enter session immediately so UI leaves the login gate even if clients fail.
      enterSession(body.user, []);
      try {
        const clients = await api<{ clients: Client[] }>("/v1/clients");
        enterSession(body.user, clients.clients || []);
      } catch {
        // Token + user already applied; clients can refresh after navigation.
      }
    } catch (err) {
      setAuthError(authMessage((err as ApiError).code));
    }
  };

  useEffect(() => {
    if (!googleReady || !slotRef.current) return;
    let cancelled = false;
    (async () => {
      try {
        if (!window.google?.accounts?.id) {
          await new Promise<void>((resolve, reject) => {
            const existing = document.querySelector<HTMLScriptElement>('script[src="https://accounts.google.com/gsi/client"]');
            if (existing) {
              existing.addEventListener("load", () => resolve());
              existing.addEventListener("error", () => reject(new Error("gis")));
              if (window.google?.accounts?.id) resolve();
              return;
            }
            const script = document.createElement("script");
            script.src = "https://accounts.google.com/gsi/client";
            script.async = true;
            script.onload = () => resolve();
            script.onerror = () => reject(new Error("gis"));
            document.head.appendChild(script);
          });
        }
        if (cancelled || !slotRef.current || !window.google?.accounts?.id) return;
        if (!gisInitialized) {
          window.google.accounts.id.initialize({
            client_id: googleClientId,
            callback: (response) => {
              void credentialHandler.current(response);
            },
          });
          gisInitialized = true;
        }
        slotRef.current.innerHTML = "";
        window.google.accounts.id.renderButton(slotRef.current, {
          theme: "outline",
          size: "large",
          width: 320,
          text: "signin_with",
        });
      } catch {
        if (!cancelled) setAuthError("Could not load Google Sign-In.");
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [googleReady, setAuthError]);

  return (
    <div className="auth-gate">
      <div className="auth-sky" aria-hidden="true">
        <span className="auth-orb auth-orb-a" />
        <span className="auth-orb auth-orb-b" />
        <span className="auth-orb auth-orb-c" />
        <span className="auth-stars" />
      </div>

      <header className="auth-top">
        <div className="auth-wordmark">
          <span className="auth-wordmark-title">Astro Office</span>
          <span className="auth-wordmark-sub">Engineers Bay</span>
        </div>
      </header>

      <main className="auth-main">
        <section className="auth-brand">
          <p className="auth-kicker">Vedic workspace</p>
          <h1 className="auth-title">Astro Office</h1>
          <p className="auth-lead">
            Clients, kundli, match, and panchang — built for professional astrologers.
          </p>
          <ul className="auth-points">
            <li>Live chart & match calculations</li>
            <li>Panchang and agent assistance</li>
            <li>Secure Google sign-in</li>
          </ul>
        </section>

        <section className="auth-panel" aria-label="Sign in">
          <h2>Sign in</h2>
          <p className="auth-panel-copy">Use your Google account to continue. New accounts need admin approval.</p>
          {googleReady ? (
            <div className="auth-google">
              <div className="google-slot" ref={slotRef} />
              {authError ? <p className="error">{authError}</p> : null}
            </div>
          ) : (
            <p className="error">Sign-in is not configured. Contact support.</p>
          )}
        </section>
      </main>
    </div>
  );
}

export function DashboardScreen({ onNavigate }: { onNavigate: (id: string) => void }) {
  const { user, clients } = useAuth();
  const { t, screenLabel, groupLabel } = useLang();
  const staff = isStaff(user?.role);
  const superadmin = isSuperAdmin(user?.role);
  const [capabilities, setCapabilities] = useState<Record<string, CapInfo>>({});

  useEffect(() => {
    void loadCapabilities().then((c) => setCapabilities(c.capabilities));
  }, []);

  const agents = [
    ["horoscopes", t("kundliAgent"), t("kundliAgentBlurb")],
    ["match", t("matchAgent"), t("matchAgentBlurb")],
    ["panchang", t("panchangAgent"), t("panchangAgentBlurb")],
    ...(superadmin ? [["settings", screenLabel("settings"), t("settingsBlurb")] as const] : []),
    ...(staff
      ? [
          ["users", screenLabel("users"), t("usersBlurb")],
          ["usage", screenLabel("usage"), t("usageBlurb")],
        ]
      : []),
  ] as const;

  return (
    <div className="app-body screen-enter">
      <div className="dash-home">
        <div className="panel">
          <div className="panel-title">
            <h2>{t("welcome", { name: user?.name || "" })}</h2>
          </div>
          <p className="muted">{t("clientsLine", { count: clients.length })}</p>
          <div className="agent-grid" style={{ marginTop: 12 }}>
            {agents.map(([id, title, desc]) => (
              <button key={id} className="agent-card" type="button" onClick={() => onNavigate(id)}>
                <div className="agent-icon">{title[0]}</div>
                <div>
                  <strong>{title}</strong>
                  <p>{desc}</p>
                </div>
              </button>
            ))}
          </div>
        </div>
        {Object.entries(DASHBOARD_GROUPS).map(([group, items]) => (
          <div className="panel" key={group} style={{ marginTop: 12 }}>
            <div className="panel-title">
              <h2>{groupLabel(group)}</h2>
            </div>
            <div className="module-grid">
              {items.map((item) => (
                <button key={item.id} type="button" className="module-tile" onClick={() => onNavigate(item.screen)}>
                  <strong>{screenLabel(item.screen)}</strong>
                  <span className="muted">
                    {LIVE_SCREEN_IDS.has(item.screen) || screenIsLive(item.screen, capabilities)
                      ? t("live")
                      : t("previewMock")}
                  </span>
                </button>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function HoroscopesScreen() {
  const { clients, addClient } = useAuth();
  const [selected, setSelected] = useState<Client | null>(clients[0] || null);
  const [result, setResult] = useState<unknown>(null);
  const [saveMsg, setSaveMsg] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!selected && clients[0]) setSelected(clients[0]);
  }, [clients, selected]);

  async function onSave(e: FormEvent) {
    e.preventDefault();
    setError("");
    const fd = new FormData(e.target as HTMLFormElement);
    const payload = {
      name: String(fd.get("name") || ""),
      place: String(fd.get("place") || ""),
      notes: String(fd.get("notes") || ""),
      dob: String(fd.get("dob") || ""),
      tob: String(fd.get("tob") || ""),
      lat: fd.get("lat") ? Number(fd.get("lat")) : null,
      lng: fd.get("lng") ? Number(fd.get("lng")) : null,
      tz: String(fd.get("tz") || "+05:30"),
      gender: String(fd.get("gender") || ""),
      fatherName: String(fd.get("father") || ""),
      motherName: String(fd.get("mother") || ""),
      chartStyle: String(fd.get("chartStyle") || "north"),
      ayanamsa: String(fd.get("ayanamsa") || "lahiri"),
      groupName: String(fd.get("group") || ""),
    };
    try {
      const body = await api<{ client: Client }>("/v1/clients", { method: "POST", body: payload });
      addClient(body.client);
      setSelected(body.client);
      setSaveMsg("Client saved.");
    } catch (err) {
      setError((err as ApiError).code || "save_failed");
    }
  }

  async function runChart(kind: "kundli" | "dosha") {
    if (!selected) return;
    setBusy(true);
    setError("");
    setSaveMsg("");
    try {
      const body = await api<Record<string, unknown>>(`/v1/charts/${kind}`, {
        method: "POST",
        body: { clientId: selected.id },
      });
      setResult(body);
    } catch (err) {
      setError((err as ApiError).code || "chart_failed");
      setResult(null);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="app-body screen-enter">
      <div className="horo-layout">
        <div className="panel">
          <div className="panel-title">
            <h2>Horoscopes</h2>
          </div>
          <form key={selected?.id ?? "new"} onSubmit={onSave} className="form-grid">
            <div className="field">
              <label>Name</label>
              <input name="name" required defaultValue={selected?.name || ""} />
            </div>
            <div className="field">
              <label>Gender</label>
              <select name="gender" defaultValue={selected?.gender || "unspecified"}>
                <option value="unspecified">Unspecified</option>
                <option value="male">Male</option>
                <option value="female">Female</option>
              </select>
            </div>
            <div className="field">
              <label>Place</label>
              <input name="place" defaultValue={selected?.place || ""} />
            </div>
            <div className="field">
              <label>Chart style</label>
              <select name="chartStyle" defaultValue={selected?.chartStyle || "north"}>
                <option value="north">North Indian</option>
                <option value="south">South Indian</option>
                <option value="east">East Indian</option>
              </select>
            </div>
            <div className="field">
              <label>DOB</label>
              <input name="dob" type="date" defaultValue={selected?.dob || ""} />
            </div>
            <div className="field">
              <label>TOB</label>
              <input name="tob" type="time" step={1} defaultValue={(selected?.tob || "").slice(0, 8)} />
            </div>
            <div className="field">
              <label>Latitude</label>
              <input name="lat" type="number" step="any" defaultValue={selected?.lat ?? ""} />
            </div>
            <div className="field">
              <label>Longitude</label>
              <input name="lng" type="number" step="any" defaultValue={selected?.lng ?? ""} />
            </div>
            <div className="field">
              <label>Timezone</label>
              <input name="tz" defaultValue={selected?.tz || "+05:30"} />
            </div>
            <div className="field">
              <label>Ayanamsa</label>
              <select name="ayanamsa" defaultValue={selected?.ayanamsa || "lahiri"}>
                <option value="lahiri">Lahiri</option>
                <option value="raman">Raman</option>
                <option value="kp">KP</option>
              </select>
            </div>
            <div className="field">
              <label>Father</label>
              <input name="father" placeholder="Optional" defaultValue={selected?.fatherName || ""} />
            </div>
            <div className="field">
              <label>Mother</label>
              <input name="mother" placeholder="Optional" defaultValue={selected?.motherName || ""} />
            </div>
            <div className="field">
              <label>Group</label>
              <input name="group" placeholder="e.g. Family / VIP" defaultValue={selected?.groupName || ""} />
            </div>
            <div className="field span-2">
              <label>Notes</label>
              <textarea name="notes" rows={2} defaultValue={selected?.notes || ""} />
            </div>
            <div className="action-bar span-2">
              <button className="btn btn-primary" type="submit">
                Save client
              </button>
              <button className="btn" type="button" disabled={busy} onClick={() => runChart("kundli")}>
                Kundli
              </button>
              <button className="btn" type="button" disabled={busy} onClick={() => runChart("dosha")}>
                Dosha
              </button>
            </div>
          </form>
          {error ? <p className="error">{error}</p> : null}
          {saveMsg ? <p className="muted">{saveMsg}</p> : null}
          {result ? <ReportView live title="Chart result" data={result} /> : null}
        </div>
        <div className="panel">
          <div className="panel-title">
            <h2>Clients</h2>
          </div>
          <div className="client-list">
            {clients.map((c) => (
              <button
                key={c.id}
                type="button"
                className={`client-row ${selected?.id === c.id ? "selected" : ""}`}
                onClick={() => setSelected(c)}
              >
                <strong>{c.name}</strong>
                <span className="muted">{c.place}</span>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

export function PanchangScreen() {
  const [result, setResult] = useState<unknown>(null);
  const [error, setError] = useState("");

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError("");
    const fd = new FormData(e.target as HTMLFormElement);
    const date = String(fd.get("date") || "");
    const lat = String(fd.get("lat") || "19.076");
    const lng = String(fd.get("lng") || "72.8777");
    try {
      const qs = new URLSearchParams({ date, lat, lng, tz: "+05:30" });
      const body = await api<Record<string, unknown>>(`/v1/panchang?${qs}`);
      setResult(body);
    } catch (err) {
      setError((err as ApiError).code || "panchang_failed");
      setResult(null);
    }
  }

  return (
    <div className="app-body screen-enter">
      <div className="panel">
        <div className="panel-title">
          <h2>Panchang</h2>
        </div>
        <form className="form-grid" onSubmit={onSubmit}>
          <div className="field">
            <label>Date</label>
            <input name="date" type="date" defaultValue={new Date().toISOString().slice(0, 10)} />
          </div>
          <div className="field">
            <label>Lat</label>
            <input name="lat" defaultValue="19.076" />
          </div>
          <div className="field">
            <label>Lng</label>
            <input name="lng" defaultValue="72.8777" />
          </div>
          <div className="action-bar span-2">
            <button className="btn btn-primary" type="submit">
              Load panchang
            </button>
            {result ? (
              <button className="btn" type="button" onClick={() => window.print()}>
                Print
              </button>
            ) : null}
          </div>
        </form>
        {error ? <p className="error">{error}</p> : null}
        {result ? <ReportView live title="Panchang" data={result} /> : null}
      </div>
    </div>
  );
}

export function MatchScreen() {
  const { clients } = useAuth();
  const [result, setResult] = useState<unknown>(null);
  const [error, setError] = useState("");

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError("");
    const fd = new FormData(e.target as HTMLFormElement);
    const boyClientId = String(fd.get("boy") || "");
    const girlClientId = String(fd.get("girl") || "");
    try {
      const body = await api<Record<string, unknown>>("/v1/match", {
        method: "POST",
        body: { boyClientId, girlClientId },
      });
      setResult(body);
    } catch (err) {
      setError((err as ApiError).code || "match_failed");
      setResult(null);
    }
  }

  return (
    <div className="app-body screen-enter">
      <div className="panel">
        <div className="panel-title">
          <h2>Match</h2>
        </div>
        <form className="form-grid" onSubmit={onSubmit}>
          <div className="field">
            <label>Person A</label>
            <select name="boy" required>
              {clients.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>
          <div className="field">
            <label>Person B</label>
            <select name="girl" required>
              {clients.map((c) => (
                <option key={`g-${c.id}`} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>
          <div className="action-bar span-2">
            <button className="btn btn-primary" type="submit">
              Run match
            </button>
            {result ? (
              <button className="btn" type="button" onClick={() => window.print()}>
                Print
              </button>
            ) : null}
          </div>
        </form>
        {error ? <p className="error">{error}</p> : null}
        {result ? <ReportView live title="Match result" data={result} /> : null}
      </div>
    </div>
  );
}

export function UsersScreen() {
  const { user } = useAuth();
  const [users, setUsers] = useState<User[]>([]);
  const [error, setError] = useState("");
  const staff = isStaff(user?.role);

  async function load() {
    try {
      const body = await api<{ users: User[] }>("/v1/admin/users");
      setUsers(body.users || []);
    } catch (err) {
      setError((err as ApiError).code || "admin_required");
    }
  }

  useEffect(() => {
    if (staff) void load();
  }, [staff]);

  async function setStatus(id: number, action: "approve" | "reject") {
    try {
      const body = await api<{ user: User }>(`/v1/admin/users/${id}/${action}`, { method: "POST" });
      setUsers((prev) => prev.map((u) => (u.id === body.user.id ? body.user : u)));
    } catch (err) {
      setError((err as ApiError).code || "update_failed");
    }
  }

  if (!staff) {
    return (
      <div className="app-body">
        <div className="panel">
          <p>Admin access required.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="app-body screen-enter">
      <div className="panel">
        <div className="panel-title">
          <h2>Users</h2>
          <button className="btn" type="button" onClick={() => void load()}>
            Refresh
          </button>
        </div>
        {error ? <p className="error">{error}</p> : null}
        <table className="data">
          <thead>
            <tr>
              <th>Name</th>
              <th>Email</th>
              <th>Status</th>
              <th>Role</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {users.map((u) => (
              <tr key={u.id}>
                <td>{u.name}</td>
                <td>{u.email}</td>
                <td>{u.status}</td>
                <td>{u.role}</td>
                <td>
                  {u.status !== "approved" ? (
                    <button className="btn btn-primary" type="button" onClick={() => void setStatus(u.id, "approve")}>
                      Approve
                    </button>
                  ) : null}{" "}
                  {u.status !== "rejected" ? (
                    <button className="btn" type="button" onClick={() => void setStatus(u.id, "reject")}>
                      Reject
                    </button>
                  ) : null}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

type UsageRow = {
  userId: number;
  email: string;
  name: string;
  eventType: string;
  units: number;
  rateInr?: number;
  amountInr?: number;
};

type UsageUser = {
  userId: number;
  email: string;
  name: string;
  units: number;
  amountInr: number;
};

type UsagePayload = {
  currency: string;
  period: { label?: string | null };
  ratesInr: Record<string, number>;
  items: UsageRow[];
  users: UsageUser[];
  totals: { units: number; amountInr: number };
};

function inr(amount: number) {
  return `₹${Number(amount || 0).toLocaleString("en-IN", { maximumFractionDigits: 0 })}`;
}

export function UsageScreen() {
  const { user } = useAuth();
  const [data, setData] = useState<UsagePayload | null>(null);
  const [error, setError] = useState("");
  const staff = isStaff(user?.role);

  async function load() {
    try {
      const body = await api<UsagePayload>("/v1/admin/usage");
      setData(body);
    } catch (err) {
      setError((err as ApiError).code || "admin_required");
    }
  }

  useEffect(() => {
    if (staff) void load();
  }, [staff]);

  if (!staff) {
    return (
      <div className="app-body">
        <div className="panel">
          <p>Admin access required.</p>
        </div>
      </div>
    );
  }

  const period = data?.period?.label || "this month";
  const users = data?.users || [];
  const items = data?.items || [];
  const rates = data?.ratesInr || {};

  return (
    <div className="app-body screen-enter">
      <div className="panel">
        <div className="panel-title">
          <h2>Usage · {period}</h2>
          <button className="btn" type="button" onClick={() => void load()}>
            Refresh
          </button>
        </div>
        <p className="muted">
          Monthly INR cost by product user (list rates). Total this month:{" "}
          <strong>{inr(data?.totals?.amountInr || 0)}</strong>
        </p>
        {error ? <p className="error">{error}</p> : null}

        <h3 style={{ marginTop: 16, color: "var(--maroon)" }}>By user</h3>
        <table className="data">
          <thead>
            <tr>
              <th>User</th>
              <th>Email</th>
              <th>Units</th>
              <th>Cost (INR)</th>
            </tr>
          </thead>
          <tbody>
            {users.map((row) => (
              <tr key={row.userId}>
                <td>{row.name}</td>
                <td>{row.email}</td>
                <td>{row.units}</td>
                <td>{inr(row.amountInr)}</td>
              </tr>
            ))}
            {users.length === 0 ? (
              <tr>
                <td colSpan={4} className="muted">
                  No usage this month yet.
                </td>
              </tr>
            ) : null}
          </tbody>
        </table>

        <h3 style={{ marginTop: 20, color: "var(--maroon)" }}>Event detail</h3>
        <table className="data">
          <thead>
            <tr>
              <th>User</th>
              <th>Event</th>
              <th>Units</th>
              <th>Rate</th>
              <th>Amount</th>
            </tr>
          </thead>
          <tbody>
            {items.map((row) => (
              <tr key={`${row.userId}-${row.eventType}`}>
                <td>{row.email}</td>
                <td>{row.eventType}</td>
                <td>{row.units}</td>
                <td>{inr(row.rateInr ?? rates[row.eventType] ?? 0)}</td>
                <td>{inr(row.amountInr || 0)}</td>
              </tr>
            ))}
          </tbody>
        </table>

        <h3 style={{ marginTop: 20, color: "var(--maroon)" }}>List rates (INR / unit)</h3>
        <table className="data">
          <thead>
            <tr>
              <th>Event</th>
              <th>INR</th>
            </tr>
          </thead>
          <tbody>
            {Object.entries(rates).map(([event, rate]) => (
              <tr key={event}>
                <td>{event}</td>
                <td>{inr(rate)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

type AgentMsg = { role: "user" | "bot"; content: string };

function agentStorageKey(clientId: string) {
  return `astro-office:agent-session:${clientId || "none"}`;
}

function defaultAgentWelcome(clientName?: string): AgentMsg[] {
  return [
    {
      role: "bot",
      content: clientName
        ? `${clientName}'s chart is attached. Ask about career, marriage, health, or upcoming dasha — I already have birth details.`
        : "Select a client to attach their kundli, then ask about kundli, dosha, match, panchang, or future timing.",
    },
  ];
}

function loadAgentSession(clientId: string): AgentMsg[] {
  try {
    const raw = sessionStorage.getItem(agentStorageKey(clientId));
    if (!raw) return defaultAgentWelcome();
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) && parsed.length ? parsed : defaultAgentWelcome();
  } catch {
    return defaultAgentWelcome();
  }
}

function saveAgentSession(clientId: string, messages: AgentMsg[]) {
  try {
    sessionStorage.setItem(agentStorageKey(clientId), JSON.stringify(messages.slice(-40)));
  } catch {
    // ignore quota
  }
}

export function AgentFab() {
  const { clients } = useAuth();
  const [open, setOpen] = useState(false);
  const [clientId, setClientId] = useState<string>("");
  const [messages, setMessages] = useState<AgentMsg[]>(() => loadAgentSession(""));
  const [q, setQ] = useState("");
  const [busy, setBusy] = useState(false);
  const bodyRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!clientId && clients[0]) setClientId(String(clients[0].id));
  }, [clients, clientId]);

  useEffect(() => {
    const client = clients.find((c) => String(c.id) === clientId);
    const key = agentStorageKey(clientId);
    const raw = sessionStorage.getItem(key);
    if (raw) {
      try {
        const parsed = JSON.parse(raw) as AgentMsg[];
        if (Array.isArray(parsed) && parsed.length) {
          setMessages(parsed);
          return;
        }
      } catch {
        // fall through to welcome
      }
    }
    const welcome = defaultAgentWelcome(client?.name);
    setMessages(welcome);
    saveAgentSession(clientId, welcome);
  }, [clientId, clients]);

  useEffect(() => {
    if (bodyRef.current) bodyRef.current.scrollTop = bodyRef.current.scrollHeight;
  }, [messages, open]);

  async function send(text: string) {
    const next = text.trim();
    if (!next || busy) return;
    const history = [...messages, { role: "user" as const, content: next }];
    setMessages(history);
    saveAgentSession(clientId, history);
    setQ("");
    setBusy(true);
    try {
      const apiMessages = history
        .filter((m) => m.role === "user" || m.role === "bot")
        .map((m) => ({
          role: m.role === "bot" ? "assistant" : "user",
          content: m.content,
        }));
      const body = await api<{ reply: string }>("/v1/agent/chat", {
        method: "POST",
        body: {
          messages: apiMessages,
          language: "en",
          clientId: clientId ? Number(clientId) : undefined,
        },
      });
      const withReply = [...history, { role: "bot" as const, content: body.reply }];
      setMessages(withReply);
      saveAgentSession(clientId, withReply);
    } catch (err) {
      const code = (err as ApiError).code || "failed";
      const hint =
        code === "azure_openai_failed"
          ? "Assistant is temporarily unavailable. Try again in a moment."
          : `Error: ${code}`;
      const withErr = [...history, { role: "bot" as const, content: hint }];
      setMessages(withErr);
      saveAgentSession(clientId, withErr);
    } finally {
      setBusy(false);
    }
  }

  function clearSession() {
    const client = clients.find((c) => String(c.id) === clientId);
    const welcome = defaultAgentWelcome(client?.name);
    setMessages(welcome);
    saveAgentSession(clientId, welcome);
  }

  return (
    <>
      <button type="button" className="agent-fab" onClick={() => setOpen((v) => !v)}>
        ✦ <span>Agent</span>
      </button>
      <div className={`agent-chat ${open ? "open" : ""}`}>
        <div className="agent-chat-head">
          <strong>Astro Agent</strong>
          <div style={{ display: "flex", gap: 6, alignItems: "center" }}>
            <button type="button" className="btn" style={{ padding: "2px 8px", fontSize: "0.75rem" }} onClick={clearSession}>
              New chat
            </button>
            <button type="button" onClick={() => setOpen(false)}>
              ✕
            </button>
          </div>
        </div>
        <div style={{ padding: "8px 12px" }}>
          <select value={clientId} onChange={(e) => setClientId(e.target.value)} style={{ width: "100%" }}>
            <option value="">No client scope</option>
            {clients.map((c) => (
              <option key={c.id} value={String(c.id)}>
                {c.name}
              </option>
            ))}
          </select>
          {clientId ? (
            <p className="muted" style={{ margin: "6px 0 0", fontSize: "0.78rem" }}>
              Chart attached · session remembered
            </p>
          ) : null}
        </div>
        <div className="agent-chat-body" ref={bodyRef}>
          {messages.map((m, i) => (
            <div key={i} className={`agent-msg ${m.role === "user" ? "user" : "bot"}`}>
              {m.content}
            </div>
          ))}
        </div>
        <form
          className="agent-chat-form"
          onSubmit={(e) => {
            e.preventDefault();
            void send(q);
          }}
        >
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Ask about the future…" disabled={busy} />
          <button className="btn btn-primary" type="submit" disabled={busy}>
            {busy ? "…" : "Send"}
          </button>
        </form>
      </div>
    </>
  );
}
