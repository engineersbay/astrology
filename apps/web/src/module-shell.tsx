import { useLang } from "./i18n";
import { MODULE_MOCK } from "./mock-catalog";

export function ModuleShell({ screenId }: { screenId: string }) {
  const { t, screenLabel } = useLang();
  const meta = MODULE_MOCK[screenId];
  const title = screenLabel(screenId) || meta?.title || screenId;
  const description = meta?.description || "Module preview from the classic Astro-Office presentation.";
  const sample = meta?.sample || "Sample content coming soon.";

  return (
    <div className="app-body screen-enter">
      <div className="panel">
        <div className="panel-title" style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" }}>
          <h2>{title}</h2>
          <span className="badge-mock">{t("previewMock")}</span>
        </div>
        <p className="muted">{description}</p>
        <pre className="report-pane" style={{ marginTop: 14, whiteSpace: "pre-wrap" }}>
          {sample}
        </pre>
      </div>
    </div>
  );
}
