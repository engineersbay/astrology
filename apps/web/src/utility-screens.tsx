import { useEffect, useMemo, useState, type FormEvent } from "react";
import { api, type ApiError, type Client } from "./api";
import { isStaff, isSuperAdmin, useAuth } from "./auth";
import { ReportView } from "./report-view";

const FAQ_ITEMS = [
  {
    q: "How do I generate a live kundli?",
    a: "Open Horoscopes, select or create a client with accurate DOB/TOB/place, then run Kundli or Dosha. Live vendors are configured under Settings (superadmin).",
  },
  {
    q: "Why does a screen show Preview (mock)?",
    a: "That capability is not covered by your active vendor chain. Add AstrologyAPI for KP/Lal Kitab, Prokerala for dasha/kundli/match, or Local for numerology/biorhythm/baby names.",
  },
  {
    q: "How do K.P. screens work?",
    a: "KP Prashna, Cusps, Predictions, Sub-Sub, Rectification, and Timing call AstrologyAPI KP endpoints. Enter a prashna number (1–249) where prompted.",
  },
  {
    q: "Can I print or email a report?",
    a: "Use Print / E-Mail or any report screen — click Print in the report toolbar. Email SMTP can be configured later from Settings.",
  },
  {
    q: "Who can change Settings?",
    a: "Only the superadmin account. Staff can manage Users and Usage; all approved users can run charts for their own clients.",
  },
];

type CounselingNote = {
  id: string;
  clientId: number | null;
  clientName: string;
  topic: string;
  notes: string;
  createdAt: string;
};

function counselingKey(userId: number | string) {
  return `astro-office:counseling:${userId}`;
}

function loadNotes(userId: number | string): CounselingNote[] {
  try {
    const raw = localStorage.getItem(counselingKey(userId));
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveNotes(userId: number | string, notes: CounselingNote[]) {
  localStorage.setItem(counselingKey(userId), JSON.stringify(notes));
}

export function FaqScreen() {
  const [open, setOpen] = useState<string>(FAQ_ITEMS[0]?.q || "");
  return (
    <div className="app-body screen-enter">
      <div className="panel">
        <div className="panel-title">
          <h2>FAQ</h2>
          <span className="badge-mock">Live</span>
        </div>
        <p className="muted">Common questions about Astro Office modules and live vendors.</p>
        <div style={{ marginTop: 12 }}>
          {FAQ_ITEMS.map((item) => {
            const active = open === item.q;
            return (
              <div key={item.q} style={{ borderBottom: "1px solid var(--line)", padding: "10px 0" }}>
                <button
                  type="button"
                  className="btn"
                  style={{ width: "100%", textAlign: "left", justifyContent: "space-between" }}
                  onClick={() => setOpen(active ? "" : item.q)}
                >
                  <strong>{item.q}</strong>
                  <span>{active ? "−" : "+"}</span>
                </button>
                {active ? <p className="muted" style={{ margin: "8px 4px 0" }}>{item.a}</p> : null}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

export function CounselingScreen() {
  const { user, clients } = useAuth();
  const userId = user?.id ?? "anon";
  const [notes, setNotes] = useState<CounselingNote[]>([]);
  const [clientId, setClientId] = useState(clients[0] ? String(clients[0].id) : "");
  const [topic, setTopic] = useState("");
  const [body, setBody] = useState("");

  useEffect(() => {
    setNotes(loadNotes(userId));
  }, [userId]);

  useEffect(() => {
    if (!clientId && clients[0]) setClientId(String(clients[0].id));
  }, [clients, clientId]);

  function addNote(e: FormEvent) {
    e.preventDefault();
    const client = clients.find((c) => String(c.id) === clientId);
    const next: CounselingNote = {
      id: `${Date.now()}`,
      clientId: client ? Number(client.id) : null,
      clientName: client?.name || "General",
      topic: topic.trim() || "Session",
      notes: body.trim(),
      createdAt: new Date().toISOString(),
    };
    const updated = [next, ...notes];
    setNotes(updated);
    saveNotes(userId, updated);
    setTopic("");
    setBody("");
  }

  function removeNote(id: string) {
    const updated = notes.filter((n) => n.id !== id);
    setNotes(updated);
    saveNotes(userId, updated);
  }

  return (
    <div className="app-body screen-enter">
      <div className="panel">
        <div className="panel-title">
          <h2>Counseling</h2>
          <span className="badge-mock">Live</span>
        </div>
        <p className="muted">Session notes linked to clients (saved in this browser).</p>
        <form className="form-grid" onSubmit={addNote} style={{ marginTop: 12 }}>
          <div className="field">
            <label>Client</label>
            <select value={clientId} onChange={(e) => setClientId(e.target.value)}>
              {clients.map((c) => (
                <option key={c.id} value={String(c.id)}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>
          <div className="field">
            <label>Topic</label>
            <input value={topic} onChange={(e) => setTopic(e.target.value)} placeholder="Career / Marriage / Health" />
          </div>
          <div className="field span-2">
            <label>Notes</label>
            <textarea value={body} onChange={(e) => setBody(e.target.value)} rows={4} required />
          </div>
          <div className="action-bar span-2">
            <button className="btn btn-primary" type="submit">
              Save session
            </button>
          </div>
        </form>
        <table className="data" style={{ marginTop: 16 }}>
          <thead>
            <tr>
              <th>When</th>
              <th>Client</th>
              <th>Topic</th>
              <th>Notes</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {notes.length === 0 ? (
              <tr>
                <td colSpan={5} className="muted">
                  No sessions yet.
                </td>
              </tr>
            ) : (
              notes.map((n) => (
                <tr key={n.id}>
                  <td>{new Date(n.createdAt).toLocaleString("en-IN")}</td>
                  <td>{n.clientName}</td>
                  <td>{n.topic}</td>
                  <td>{n.notes}</td>
                  <td>
                    <button type="button" className="btn" onClick={() => removeNote(n.id)}>
                      Delete
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function DataformsScreen() {
  const { addClient } = useAuth();
  const [msg, setMsg] = useState("");
  const [error, setError] = useState("");
  const [tab, setTab] = useState<"birth" | "family" | "career">("birth");

  async function onSave(e: FormEvent) {
    e.preventDefault();
    setError("");
    setMsg("");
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
      setMsg(`Saved ${body.client.name}`);
      (e.target as HTMLFormElement).reset();
    } catch (err) {
      setError((err as ApiError).code || "save_failed");
    }
  }

  return (
    <div className="app-body screen-enter">
      <div className="panel">
        <div className="panel-title">
          <h2>Data Entry Forms</h2>
          <span className="badge-mock">Live</span>
        </div>
        <div className="tabs-inline" style={{ marginTop: 10 }}>
          {(
            [
              ["birth", "Form A — Birth"],
              ["family", "Form B — Family"],
              ["career", "Form C — Career"],
            ] as const
          ).map(([id, label]) => (
            <button key={id} type="button" className={tab === id ? "active" : ""} onClick={() => setTab(id)}>
              {label}
            </button>
          ))}
        </div>
        <form className="form-grid" onSubmit={onSave} style={{ marginTop: 12 }}>
          <div className="field">
            <label>Name</label>
            <input name="name" required />
          </div>
          <div className="field">
            <label>Gender</label>
            <select name="gender" defaultValue="">
              <option value="">—</option>
              <option value="male">Male</option>
              <option value="female">Female</option>
              <option value="other">Other</option>
            </select>
          </div>
          {(tab === "birth" || tab === "family") && (
            <>
              <div className="field">
                <label>Date of birth</label>
                <input name="dob" type="date" required />
              </div>
              <div className="field">
                <label>Time of birth</label>
                <input name="tob" type="time" step={1} required />
              </div>
              <div className="field">
                <label>Place</label>
                <input name="place" />
              </div>
              <div className="field">
                <label>Timezone</label>
                <input name="tz" defaultValue="+05:30" />
              </div>
              <div className="field">
                <label>Latitude</label>
                <input name="lat" />
              </div>
              <div className="field">
                <label>Longitude</label>
                <input name="lng" />
              </div>
            </>
          )}
          {(tab === "family" || tab === "career") && (
            <>
              <div className="field">
                <label>Father</label>
                <input name="father" />
              </div>
              <div className="field">
                <label>Mother</label>
                <input name="mother" />
              </div>
              <div className="field">
                <label>Group</label>
                <input name="group" placeholder="Family / Branch" />
              </div>
            </>
          )}
          {tab === "career" && (
            <div className="field span-2">
              <label>Career / notes</label>
              <textarea name="notes" rows={3} placeholder="Education, profession, questions…" />
            </div>
          )}
          {tab !== "career" && (
            <div className="field span-2">
              <label>Notes</label>
              <textarea name="notes" rows={2} />
            </div>
          )}
          <input type="hidden" name="chartStyle" value="north" />
          <input type="hidden" name="ayanamsa" value="lahiri" />
          <div className="action-bar span-2">
            <button className="btn btn-primary" type="submit">
              Save client
            </button>
          </div>
        </form>
        {msg ? <p className="muted">{msg}</p> : null}
        {error ? <p className="error">{error}</p> : null}
      </div>
    </div>
  );
}

export function BiodataScreen() {
  const { clients } = useAuth();
  const [clientId, setClientId] = useState(clients[0] ? String(clients[0].id) : "");
  const client = useMemo(() => clients.find((c) => String(c.id) === clientId), [clients, clientId]);

  useEffect(() => {
    if (!clientId && clients[0]) setClientId(String(clients[0].id));
  }, [clients, clientId]);

  const sheet = client
    ? {
        provider: "local",
        type: "biodata",
        birth: client,
        data: {
          name: client.name,
          gender: client.gender || "—",
          dob: client.dob,
          tob: client.tob,
          place: client.place || "—",
          coordinates: `${client.lat ?? "—"}, ${client.lng ?? "—"}`,
          timezone: client.tz || "+05:30",
          ayanamsa: client.ayanamsa || "lahiri",
          chartStyle: client.chartStyle || "north",
          father: client.fatherName || "—",
          mother: client.motherName || "—",
          group: client.groupName || "—",
          notes: client.notes || "—",
        },
      }
    : null;

  return (
    <div className="app-body screen-enter">
      <div className="panel">
        <div className="panel-title">
          <h2>BioData</h2>
          <span className="badge-mock">Live</span>
        </div>
        <div className="field" style={{ maxWidth: 360, marginTop: 12 }}>
          <label>Client</label>
          <select value={clientId} onChange={(e) => setClientId(e.target.value)}>
            {clients.map((c) => (
              <option key={c.id} value={String(c.id)}>
                {c.name}
              </option>
            ))}
          </select>
        </div>
        <div className="action-bar" style={{ marginTop: 12 }}>
          <button className="btn btn-primary" type="button" onClick={() => window.print()}>
            Print sheet
          </button>
        </div>
        {sheet ? <ReportView live title="Client biodata" data={sheet} /> : <p className="muted">No clients yet.</p>}
      </div>
    </div>
  );
}

export function MaintenanceScreen() {
  const { user, clients } = useAuth();
  const staff = isStaff(user?.role);
  const superadmin = isSuperAdmin(user?.role);
  const [msg, setMsg] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function clearCache() {
    setBusy(true);
    setError("");
    setMsg("");
    try {
      const body = await api<{ ok: boolean; cleared: number }>("/v1/admin/maintenance/clear-cache", {
        method: "POST",
        body: {},
      });
      setMsg(`Cleared ${body.cleared ?? 0} cached calculations.`);
    } catch (err) {
      setError((err as ApiError).code || "clear_failed");
    } finally {
      setBusy(false);
    }
  }

  function exportClients() {
    const rows = [
      ["id", "name", "dob", "tob", "place", "lat", "lng", "tz", "gender", "group"].join(","),
      ...clients.map((c) =>
        [c.id, c.name, c.dob, c.tob, c.place, c.lat, c.lng, c.tz, c.gender, c.groupName]
          .map((v) => `"${String(v ?? "").replace(/"/g, '""')}"`)
          .join(","),
      ),
    ].join("\n");
    const blob = new Blob([rows], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `astro-office-clients-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    setMsg(`Exported ${clients.length} clients.`);
  }

  if (!staff) {
    return (
      <div className="app-body screen-enter">
        <div className="panel">
          <h2>Maintenance</h2>
          <p className="error">Staff access required.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="app-body screen-enter">
      <div className="panel">
        <div className="panel-title">
          <h2>Maintenance</h2>
          <span className="badge-mock">Live</span>
        </div>
        <p className="muted">Ops tools for cache, exports, and health checks.</p>
        <div className="action-bar" style={{ marginTop: 14, flexWrap: "wrap", gap: 8 }}>
          <button className="btn" type="button" onClick={exportClients}>
            Export clients CSV
          </button>
          {superadmin ? (
            <button className="btn btn-primary" type="button" disabled={busy} onClick={() => void clearCache()}>
              {busy ? "Clearing…" : "Clear calc cache"}
            </button>
          ) : null}
          <button
            className="btn"
            type="button"
            onClick={() => void api("/health").then(() => setMsg("API health OK")).catch(() => setError("health_failed"))}
          >
            Ping API
          </button>
        </div>
        {msg ? <p className="muted" style={{ marginTop: 12 }}>{msg}</p> : null}
        {error ? <p className="error">{error}</p> : null}
        <table className="data" style={{ marginTop: 16 }}>
          <tbody>
            <tr>
              <th>Clients in session</th>
              <td>{clients.length}</td>
            </tr>
            <tr>
              <th>Role</th>
              <td>{user?.role}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  );
}
