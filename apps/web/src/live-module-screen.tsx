import { useEffect, useState } from "react";
import { api, type ApiError, type Client } from "./api";
import { useAuth } from "./auth";
import { useLang } from "./i18n";
import { MODULE_MOCK } from "./mock-catalog";
import { ReportView } from "./report-view";

type Props = {
  screenId: string;
  capability: string;
  endpoint: string;
  live: boolean;
  needsBirth?: boolean;
  extraBody?: Record<string, unknown>;
};

export function LiveModuleScreen({
  screenId,
  capability,
  endpoint,
  live,
  needsBirth = true,
  extraBody = {},
}: Props) {
  const { clients } = useAuth();
  const { t, screenLabel } = useLang();
  const meta = MODULE_MOCK[screenId];
  const [clientId, setClientId] = useState<string>(clients[0] ? String(clients[0].id) : "");
  const [result, setResult] = useState<unknown>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!clientId && clients[0]) setClientId(String(clients[0].id));
  }, [clients, clientId]);

  async function run() {
    setBusy(true);
    setError("");
    try {
      const body: Record<string, unknown> = { ...extraBody };
      if (needsBirth) {
        if (!clientId) throw Object.assign(new Error("client_required"), { code: "client_required" });
        body.clientId = Number(clientId);
      }
      const data = await api(`/v1/calc/${endpoint}`, { method: "POST", body });
      setResult(data);
    } catch (err) {
      setError((err as ApiError).code || "calc_failed");
      setResult(null);
    } finally {
      setBusy(false);
    }
  }

  const selected: Client | undefined = clients.find((c) => String(c.id) === clientId);

  return (
    <div className="app-body screen-enter">
      <div className="panel">
        <div className="panel-title" style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" }}>
          <h2>{screenLabel(screenId)}</h2>
          <span className="badge-mock">{live ? t("live") : t("previewMock")}</span>
        </div>
        <p className="muted">{meta?.description || `Capability: ${capability}`}</p>
        {needsBirth ? (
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
        ) : null}
        <div className="action-bar" style={{ marginTop: 12 }}>
          <button className="btn btn-primary" type="button" disabled={busy || (needsBirth && !selected)} onClick={() => void run()}>
            {busy ? "Running…" : "Run"}
          </button>
        </div>
        {error ? <p className="error">{error}</p> : null}
        {result ? (
          <ReportView live={Boolean((result as { live?: boolean }).live ?? live)} data={result} />
        ) : !live && meta?.sample ? (
          <ReportView live={false} subtitle="Sample until Run (or vendor Live)" data={meta.sample} />
        ) : null}
      </div>
    </div>
  );
}
