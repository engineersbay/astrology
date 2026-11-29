import { useEffect, useRef, useState, type FormEvent } from "react";
import { api, googleClientId, hasApi, setToken, type ApiError, type Client, type User } from "./api";
import { useAuth } from "./auth";

function authMessage(code?: string) {
  if (code === "pending_approval") return "Your Google account is awaiting admin approval.";
  if (code === "access_denied") return "Access denied. Contact an administrator.";
  if (code === "not_onboarded") return "Your Google account is awaiting admin approval.";
  return "Google sign-in failed.";
}

export function LoginScreen() {
  const { enterDemo, enterSession, authError, setAuthError } = useAuth();
  const [error, setError] = useState("");
  const slotRef = useRef<HTMLDivElement>(null);
  const gisInit = useRef(false);

  useEffect(() => {
    if (!hasApi() || !googleClientId || !slotRef.current) return;
    let cancelled = false;
    (async () => {
      try {
        if (!window.google?.accounts?.id) {
          await new Promise<void>((resolve, reject) => {
            const script = document.createElement("script");
            script.src = "https://accounts.google.com/gsi/client";
            script.async = true;
            script.onload = () => resolve();
            script.onerror = () => reject(new Error("gis"));
            document.head.appendChild(script);
          });
        }
        if (cancelled || !slotRef.current || !window.google?.accounts?.id) return;
        if (!gisInit.current) {
          window.google.accounts.id.initialize({
            client_id: googleClientId,
            callback: async (response) => {
              try {
                const body = await api<{ token: string; user: User }>("/v1/auth/google", {
                  method: "POST",
                  auth: false,
                  body: { idToken: response.credential },
                });
                setToken(body.token);
                const clients = await api<{ clients: Client[] }>("/v1/clients");
                enterSession(body.user, clients.clients || []);
              } catch (err) {
                setAuthError(authMessage((err as ApiError).code));
              }
            },
          });
          gisInit.current = true;
        }
        slotRef.current.innerHTML = "";
        window.google.accounts.id.renderButton(slotRef.current, {
          theme: "outline",
          size: "large",
          width: 320,
          text: "signin_with",
        });
      } catch {
        setAuthError("Could not load Google Sign-In.");
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [enterSession, setAuthError]);

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    const fd = new FormData(e.target as HTMLFormElement);
    const ok = enterDemo(String(fd.get("username") || ""), String(fd.get("password") || ""));
    setError(ok ? "" : "Invalid demo credentials (astro / demo123).");
  }

  return (
    <div className="login-screen screen-enter">
      <div className="login-hero">
        <h1>Astro Office</h1>
        <p>Vedic astrology workspace — Engineers Bay preview with live API adapters.</p>
      </div>
      <div className="login-card">
        <h2>Sign in</h2>
        <p className="login-hint">Demo: astro / demo123 · or Google (approved users)</p>
        <form id="login-form" onSubmit={onSubmit}>
          <div className="field">
            <label htmlFor="username">Username</label>
            <input id="username" name="username" autoComplete="username" defaultValue="astro" />
          </div>
          <div className="field">
            <label htmlFor="password">Password</label>
            <input id="password" name="password" type="password" autoComplete="current-password" defaultValue="demo123" />
          </div>
          {error ? <p className="error">{error}</p> : null}
          <button className="btn btn-primary" type="submit" style={{ width: "100%" }}>
            Enter demo
          </button>
        </form>
        {hasApi() && googleClientId ? (
          <div className="preview-save">
            <h3>Google</h3>
            <div className="google-slot" ref={slotRef} />
            {(authError || null) && <p className="error">{authError}</p>}
          </div>
        ) : null}
      </div>
    </div>
  );
}

export function DashboardScreen({ onNavigate }: { onNavigate: (id: string) => void }) {
  const { user, clients, demo } = useAuth();
  return (
    <div className="app-body screen-enter">
      <div className="dash-home">
        <div className="panel">
          <div className="panel-title">
            <h2>Welcome, {user?.name}</h2>
          </div>
          <p className="muted">
            {demo ? "Demo mode (mock data)." : "Live session."} Clients: {clients.length}
          </p>
          <div className="agent-grid" style={{ marginTop: 12 }}>
            {[
              ["horoscopes", "Horoscopes", "Save clients and run kundli / dosha"],
              ["panchang", "Panchang", "Daily tithi and nakshatra"],
              ["match", "Match", "Ashtakoot compatibility"],
              ["users", "Users", "Approve pending Google accounts"],
            ].map(([id, title, desc]) => (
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
      </div>
    </div>
  );
}

export function HoroscopesScreen() {
  const { clients, demo, addClient } = useAuth();
  const [selected, setSelected] = useState<Client | null>(clients[0] || null);
  const [result, setResult] = useState<string>("");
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
    };
    if (demo || !hasApi()) {
      const client: Client = { id: Date.now(), ...payload };
      addClient(client);
      setSelected(client);
      setResult("Saved locally (demo).");
      return;
    }
    try {
      const body = await api<{ client: Client }>("/v1/clients", { method: "POST", body: payload });
      addClient(body.client);
      setSelected(body.client);
      setResult("Saved to database.");
    } catch (err) {
      setError((err as ApiError).code || "save_failed");
    }
  }

  async function runChart(kind: "kundli" | "dosha") {
    if (!selected) return;
    setBusy(true);
    setError("");
    try {
      if (demo || !hasApi()) {
        setResult(JSON.stringify({ provider: "mock", type: kind, client: selected.name }, null, 2));
        return;
      }
      const body = await api<Record<string, unknown>>(`/v1/charts/${kind}`, {
        method: "POST",
        body: { clientId: selected.id },
      });
      setResult(JSON.stringify(body, null, 2));
    } catch (err) {
      setError((err as ApiError).code || "chart_failed");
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
          <form onSubmit={onSave} className="form-grid">
            <div className="field">
              <label>Name</label>
              <input name="name" required defaultValue={selected?.name || ""} />
            </div>
            <div className="field">
              <label>Place</label>
              <input name="place" defaultValue={selected?.place || ""} />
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
          {result ? (
            <pre className="report-pane" style={{ marginTop: 12, whiteSpace: "pre-wrap" }}>
              {result}
            </pre>
          ) : null}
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
  const { demo } = useAuth();
  const [result, setResult] = useState("");
  const [error, setError] = useState("");

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    const fd = new FormData(e.target as HTMLFormElement);
    const date = String(fd.get("date") || "");
    const lat = String(fd.get("lat") || "19.076");
    const lng = String(fd.get("lng") || "72.8777");
    try {
      if (demo || !hasApi()) {
        setResult(JSON.stringify({ provider: "mock", type: "panchang", date, lat, lng }, null, 2));
        return;
      }
      const qs = new URLSearchParams({ date, lat, lng, tz: "+05:30" });
      const body = await api<Record<string, unknown>>(`/v1/panchang?${qs}`);
      setResult(JSON.stringify(body, null, 2));
    } catch (err) {
      setError((err as ApiError).code || "panchang_failed");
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
          </div>
        </form>
        {error ? <p className="error">{error}</p> : null}
        {result ? <pre className="report-pane" style={{ marginTop: 12, whiteSpace: "pre-wrap" }}>{result}</pre> : null}
      </div>
    </div>
  );
}

export function MatchScreen() {
  const { clients, demo } = useAuth();
  const [result, setResult] = useState("");
  const [error, setError] = useState("");

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    const fd = new FormData(e.target as HTMLFormElement);
    const boyClientId = String(fd.get("boy") || "");
    const girlClientId = String(fd.get("girl") || "");
    try {
      if (demo || !hasApi()) {
        setResult(JSON.stringify({ provider: "mock", type: "match", total: 28, max: 36 }, null, 2));
        return;
      }
      const body = await api<Record<string, unknown>>("/v1/match", {
        method: "POST",
        body: { boyClientId, girlClientId },
      });
      setResult(JSON.stringify(body, null, 2));
    } catch (err) {
      setError((err as ApiError).code || "match_failed");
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
            <label>Boy / Person A</label>
            <select name="boy" required>
              {clients.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>
          <div className="field">
            <label>Girl / Person B</label>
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
          </div>
        </form>
        {error ? <p className="error">{error}</p> : null}
        {result ? <pre className="report-pane" style={{ marginTop: 12, whiteSpace: "pre-wrap" }}>{result}</pre> : null}
      </div>
    </div>
  );
}

export function UsersScreen() {
  const { user, demo } = useAuth();
  const [users, setUsers] = useState<User[]>([]);
  const [error, setError] = useState("");
  const isAdmin = user?.role === "admin" || user?.role === "superadmin";

  async function load() {
    if (demo || !hasApi()) {
      setUsers([
        user!,
        { id: 99, email: "pending@example.com", name: "Pending User", status: "pending", role: "user" },
      ]);
      return;
    }
    try {
      const body = await api<{ users: User[] }>("/v1/admin/users");
      setUsers(body.users || []);
    } catch (err) {
      setError((err as ApiError).code || "admin_required");
    }
  }

  useEffect(() => {
    if (isAdmin) void load();
  }, [isAdmin]);

  async function setStatus(id: number, action: "approve" | "reject") {
    if (demo || !hasApi()) {
      setUsers((prev) =>
        prev.map((u) => (u.id === id ? { ...u, status: action === "approve" ? "approved" : "rejected" } : u)),
      );
      return;
    }
    try {
      const body = await api<{ user: User }>(`/v1/admin/users/${id}/${action}`, { method: "POST" });
      setUsers((prev) => prev.map((u) => (u.id === body.user.id ? body.user : u)));
    } catch (err) {
      setError((err as ApiError).code || "update_failed");
    }
  }

  if (!isAdmin) {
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

export function AgentFab() {
  const { demo } = useAuth();
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<{ role: "user" | "bot"; content: string }[]>([
    { role: "bot", content: "Ask about kundli, dosha, match, or panchang." },
  ]);
  const [q, setQ] = useState("");

  async function send(text: string) {
    const next = text.trim();
    if (!next) return;
    setMessages((m) => [...m, { role: "user", content: next }]);
    setQ("");
    try {
      if (demo || !hasApi()) {
        setMessages((m) => [...m, { role: "bot", content: `Mock reply for: ${next}` }]);
        return;
      }
      const body = await api<{ reply: string }>("/v1/agent/chat", {
        method: "POST",
        body: { messages: [{ role: "user", content: next }], language: "en" },
      });
      setMessages((m) => [...m, { role: "bot", content: body.reply }]);
    } catch (err) {
      const code = (err as ApiError).code || "failed";
      const hint =
        code === "azure_openai_failed"
          ? "Azure OpenAI request failed (check stage firewall / deployment). Try again in a moment."
          : `Error: ${code}`;
      setMessages((m) => [...m, { role: "bot", content: hint }]);
    }
  }

  return (
    <>
      <button type="button" className="agent-fab" onClick={() => setOpen((v) => !v)}>
        ✦ <span>Agent</span>
      </button>
      <div className={`agent-chat ${open ? "open" : ""}`}>
        <div className="agent-chat-head">
          <strong>Astro Agent</strong>
          <button type="button" onClick={() => setOpen(false)}>
            ✕
          </button>
        </div>
        <div className="agent-chat-body">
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
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Ask…" />
          <button className="btn btn-primary" type="submit">
            Send
          </button>
        </form>
      </div>
    </>
  );
}
