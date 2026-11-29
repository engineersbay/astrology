import { useEffect, useState, type FormEvent } from "react";
import { api, type ApiError } from "./api";
import { isStaff, useAuth } from "./auth";

type SettingItem = {
  key: string;
  secret: boolean;
  hasOverride: boolean;
  set: boolean;
  masked: string;
  value: string;
};

function isSuper(role?: string) {
  return role === "superadmin";
}

export function SettingsScreen() {
  const { user } = useAuth();
  const staff = isStaff(user?.role);
  const superadmin = isSuper(user?.role);
  const [items, setItems] = useState<SettingItem[]>([]);
  const [error, setError] = useState("");
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);

  async function load() {
    if (!staff) return;
    setError("");
    try {
      const body = await api<{ items: SettingItem[] }>("/v1/admin/settings");
      setItems(body.items || []);
    } catch (err) {
      setError((err as ApiError).code || "settings_load_failed");
    }
  }

  useEffect(() => {
    void load();
  }, [staff]);

  function valueFor(key: string) {
    return items.find((i) => i.key === key);
  }

  async function onSave(e: FormEvent) {
    e.preventDefault();
    if (!superadmin) return;
    setBusy(true);
    setError("");
    setStatus("");
    const fd = new FormData(e.target as HTMLFormElement);
    const body: Record<string, string> = {};
    for (const key of [
      "ASTROLOGY_PROVIDER",
      "ASTROLOGY_VENDORS",
      "ASTROLOGY_FALLBACK_PROVIDER",
      "PROKERALA_CLIENT_ID",
      "ASTROLOGYAPI_USER_ID",
      "ASTROLOGYAPI_BASE_URL",
      "LLM_PROVIDER",
      "AZURE_OPENAI_ENDPOINT",
      "AZURE_OPENAI_DEPLOYMENT",
      "AZURE_OPENAI_API_VERSION",
    ]) {
      if (!fd.has(key)) continue;
      body[key] = String(fd.get(key) || "");
    }
    // Secrets are write-only: non-empty updates; explicit clear checkboxes remove override.
    for (const key of ["PROKERALA_CLIENT_SECRET", "ASTROLOGYAPI_API_KEY", "AZURE_OPENAI_API_KEY"]) {
      if (fd.get(`clear_${key}`) === "on") body[key] = "";
      else {
        const typed = String(fd.get(key) || "").trim();
        if (typed) body[key] = typed;
      }
    }
    try {
      const next = await api<{ items: SettingItem[] }>("/v1/admin/settings", {
        method: "PUT",
        body,
      });
      setItems(next.items || []);
      setStatus("Saved. Overrides apply immediately (above Render env). Clear a field and save to fall back.");
    } catch (err) {
      setError((err as ApiError).code || "settings_save_failed");
    } finally {
      setBusy(false);
    }
  }

  async function testAstrology() {
    setBusy(true);
    setError("");
    setStatus("");
    try {
      const body = await api<{ ok: boolean; provider: string }>("/v1/admin/settings/test-astrology", {
        method: "POST",
        body: {},
      });
      setStatus(`Astrology OK — provider ${body.provider}`);
    } catch (err) {
      setError((err as ApiError).code || "astrology_test_failed");
    } finally {
      setBusy(false);
    }
  }

  async function testLlm() {
    setBusy(true);
    setError("");
    setStatus("");
    try {
      const body = await api<{ ok: boolean; provider: string }>("/v1/admin/settings/test-llm", {
        method: "POST",
        body: {},
      });
      setStatus(`AI agent OK — provider ${body.provider}`);
    } catch (err) {
      setError((err as ApiError).code || "llm_test_failed");
    } finally {
      setBusy(false);
    }
  }

  if (!staff) {
    return (
      <div className="app-body screen-enter">
        <div className="panel">
          <p className="error">Admin access required.</p>
        </div>
      </div>
    );
  }

  const astrologyProvider = valueFor("ASTROLOGY_PROVIDER")?.value || "mock";
  const llmProvider = valueFor("LLM_PROVIDER")?.value || "mock";

  return (
    <div className="app-body screen-enter">
      <div className="panel" style={{ marginBottom: 14 }}>
        <div className="panel-title">
          <h2>Presentations & docs</h2>
        </div>
        <p className="muted">Product-safe links (not shown in marketing chrome).</p>
        <ul className="settings-links">
          <li>
            <a href="/internal/developer-cost-estimates.html" target="_blank" rel="noreferrer">
              Developer cost estimates
            </a>
          </li>
          <li>
            <a href="/internal/notes.html" target="_blank" rel="noreferrer">
              Internal notes summary
            </a>
          </li>
          <li>
            <a href="/internal/presentation-inventory.html" target="_blank" rel="noreferrer">
              Presentation prototype inventory
            </a>
          </li>
        </ul>
      </div>

      <form className="panel" onSubmit={onSave}>
        <div className="panel-title">
          <h2>Provider overrides</h2>
        </div>
        <p className="muted">
          Overrides Render env until cleared. Empty string on save removes the DB override.
          {superadmin ? "" : " View only — superadmin required to edit."}
        </p>

        <h3 style={{ marginTop: 16 }}>Astrology vendors (adapter chain)</h3>
        <p className="muted">Ordered ASTROLOGY_VENDORS wins when set (e.g. prokerala,astrologyapi,local,mock).</p>
        <div className="form-grid">
          <div className="field">
            <label>ASTROLOGY_PROVIDER</label>
            <select name="ASTROLOGY_PROVIDER" defaultValue={astrologyProvider} disabled={!superadmin} key={`a-${astrologyProvider}`}>
              <option value="mock">mock</option>
              <option value="prokerala">prokerala</option>
              <option value="astrologyapi">astrologyapi</option>
              <option value="local">local</option>
            </select>
          </div>
          <div className="field">
            <label>ASTROLOGY_FALLBACK_PROVIDER</label>
            <input
              name="ASTROLOGY_FALLBACK_PROVIDER"
              defaultValue={valueFor("ASTROLOGY_FALLBACK_PROVIDER")?.value || ""}
              disabled={!superadmin}
              placeholder="e.g. astrologyapi"
              key={`fb-${valueFor("ASTROLOGY_FALLBACK_PROVIDER")?.value || ""}`}
            />
          </div>
          <div className="field span-2">
            <label>ASTROLOGY_VENDORS</label>
            <input
              name="ASTROLOGY_VENDORS"
              defaultValue={valueFor("ASTROLOGY_VENDORS")?.value || ""}
              disabled={!superadmin}
              placeholder="prokerala,astrologyapi,local,mock"
              key={`v-${valueFor("ASTROLOGY_VENDORS")?.value || ""}`}
            />
          </div>
          <div className="field">
            <label>PROKERALA_CLIENT_ID</label>
            <input
              name="PROKERALA_CLIENT_ID"
              defaultValue={valueFor("PROKERALA_CLIENT_ID")?.value || ""}
              disabled={!superadmin}
              key={`id-${valueFor("PROKERALA_CLIENT_ID")?.value || ""}`}
            />
          </div>
          <div className="field">
            <label>ASTROLOGYAPI_USER_ID</label>
            <input
              name="ASTROLOGYAPI_USER_ID"
              defaultValue={valueFor("ASTROLOGYAPI_USER_ID")?.value || ""}
              disabled={!superadmin}
              key={`au-${valueFor("ASTROLOGYAPI_USER_ID")?.value || ""}`}
            />
          </div>
          <div className="field span-2">
            <label>PROKERALA_CLIENT_SECRET {valueFor("PROKERALA_CLIENT_SECRET")?.set ? `(${valueFor("PROKERALA_CLIENT_SECRET")?.masked})` : ""}</label>
            <input
              name="PROKERALA_CLIENT_SECRET"
              type="password"
              placeholder={superadmin ? "Leave blank to keep current override" : "••••"}
              disabled={!superadmin}
              autoComplete="off"
            />
            {superadmin ? (
              <label className="muted" style={{ display: "flex", gap: 8, marginTop: 6, alignItems: "center" }}>
                <input type="checkbox" name="clear_PROKERALA_CLIENT_SECRET" /> Clear secret override (use Render env)
              </label>
            ) : null}
          </div>
          <div className="field">
            <label>ASTROLOGYAPI_API_KEY {valueFor("ASTROLOGYAPI_API_KEY")?.set ? `(${valueFor("ASTROLOGYAPI_API_KEY")?.masked})` : ""}</label>
            <input
              name="ASTROLOGYAPI_API_KEY"
              type="password"
              placeholder={superadmin ? "Leave blank to keep current override" : "••••"}
              disabled={!superadmin}
              autoComplete="off"
            />
            {superadmin ? (
              <label className="muted" style={{ display: "flex", gap: 8, marginTop: 6, alignItems: "center" }}>
                <input type="checkbox" name="clear_ASTROLOGYAPI_API_KEY" /> Clear AstrologyAPI key override
              </label>
            ) : null}
          </div>
          <div className="field">
            <label>ASTROLOGYAPI_BASE_URL</label>
            <input
              name="ASTROLOGYAPI_BASE_URL"
              defaultValue={valueFor("ASTROLOGYAPI_BASE_URL")?.value || ""}
              disabled={!superadmin}
              placeholder="https://json.astrologyapi.com/v1"
              key={`ab-${valueFor("ASTROLOGYAPI_BASE_URL")?.value || ""}`}
            />
          </div>
        </div>

        <h3 style={{ marginTop: 16 }}>AI agent (Azure)</h3>
        <div className="form-grid">
          <div className="field">
            <label>LLM_PROVIDER</label>
            <select name="LLM_PROVIDER" defaultValue={llmProvider} disabled={!superadmin} key={`l-${llmProvider}`}>
              <option value="mock">mock</option>
              <option value="azure">azure</option>
            </select>
          </div>
          <div className="field">
            <label>AZURE_OPENAI_DEPLOYMENT</label>
            <input
              name="AZURE_OPENAI_DEPLOYMENT"
              defaultValue={valueFor("AZURE_OPENAI_DEPLOYMENT")?.value || ""}
              disabled={!superadmin}
              key={`d-${valueFor("AZURE_OPENAI_DEPLOYMENT")?.value || ""}`}
            />
          </div>
          <div className="field span-2">
            <label>AZURE_OPENAI_ENDPOINT</label>
            <input
              name="AZURE_OPENAI_ENDPOINT"
              defaultValue={valueFor("AZURE_OPENAI_ENDPOINT")?.value || ""}
              disabled={!superadmin}
              key={`e-${valueFor("AZURE_OPENAI_ENDPOINT")?.value || ""}`}
            />
          </div>
          <div className="field">
            <label>AZURE_OPENAI_API_VERSION</label>
            <input
              name="AZURE_OPENAI_API_VERSION"
              defaultValue={valueFor("AZURE_OPENAI_API_VERSION")?.value || ""}
              disabled={!superadmin}
              key={`v-${valueFor("AZURE_OPENAI_API_VERSION")?.value || ""}`}
            />
          </div>
          <div className="field">
            <label>AZURE_OPENAI_API_KEY {valueFor("AZURE_OPENAI_API_KEY")?.set ? `(${valueFor("AZURE_OPENAI_API_KEY")?.masked})` : ""}</label>
            <input
              name="AZURE_OPENAI_API_KEY"
              type="password"
              placeholder={superadmin ? "Leave blank to keep current override" : "••••"}
              disabled={!superadmin}
              autoComplete="off"
            />
            {superadmin ? (
              <label className="muted" style={{ display: "flex", gap: 8, marginTop: 6, alignItems: "center" }}>
                <input type="checkbox" name="clear_AZURE_OPENAI_API_KEY" /> Clear secret override (use Render env)
              </label>
            ) : null}
          </div>
        </div>

        <div className="action-bar" style={{ marginTop: 14 }}>
          {superadmin ? (
            <button className="btn btn-primary" type="submit" disabled={busy}>
              Save overrides
            </button>
          ) : null}
          {superadmin ? (
            <button className="btn" type="button" disabled={busy} onClick={() => void testAstrology()}>
              Test astrology
            </button>
          ) : null}
          {superadmin ? (
            <button className="btn" type="button" disabled={busy} onClick={() => void testLlm()}>
              Test AI chat
            </button>
          ) : null}
        </div>
        {error ? <p className="error">{error}</p> : null}
        {status ? <p className="muted">{status}</p> : null}
      </form>
    </div>
  );
}
