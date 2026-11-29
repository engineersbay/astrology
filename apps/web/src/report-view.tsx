type ReportViewProps = {
  title?: string;
  subtitle?: string;
  live?: boolean;
  data: unknown;
};

export function ReportView({ title, subtitle, live, data }: ReportViewProps) {
  return (
    <div className="panel" style={{ marginTop: 12 }}>
      {(title || live != null) && (
        <div className="panel-title" style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" }}>
          {title ? <h3 style={{ margin: 0 }}>{title}</h3> : null}
          {live != null ? <span className="badge-mock">{live ? "Live" : "Preview (mock)"}</span> : null}
        </div>
      )}
      {subtitle ? <p className="muted">{subtitle}</p> : null}
      <pre className="report-pane" style={{ marginTop: 10, whiteSpace: "pre-wrap" }}>
        {typeof data === "string" ? data : JSON.stringify(data, null, 2)}
      </pre>
    </div>
  );
}
