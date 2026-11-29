import { useMemo, useState, type ReactNode } from "react";

type ReportViewProps = {
  title?: string;
  subtitle?: string;
  live?: boolean;
  data: unknown;
};

type Named = { id?: number; name?: string; vedic_name?: string };
type Period = {
  id?: number;
  name?: string;
  start?: string;
  end?: string;
  antardasha?: Period[];
  pratyantardasha?: Period[];
};

type TabDef = { id: string; label: string; content: ReactNode };

function asRecord(value: unknown): Record<string, unknown> | null {
  return value && typeof value === "object" && !Array.isArray(value) ? (value as Record<string, unknown>) : null;
}

function unwrapPayload(data: unknown): Record<string, unknown> | null {
  const root = asRecord(data);
  if (!root) return null;
  const nested = asRecord(root.data);
  if (nested && asRecord(nested.data)) return asRecord(nested.data);
  if (
    nested &&
    (nested.dasha_periods ||
      nested.nakshatra_details ||
      nested.mangal_dosha ||
      nested.planets ||
      nested.houses ||
      nested.cusps ||
      nested.chart)
  ) {
    return nested;
  }
  return root;
}

function fmtDate(value?: string) {
  if (!value) return "—";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return value.slice(0, 10);
  return d.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
}

function fmtDateTime(value?: string) {
  if (!value) return "—";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return value;
  return d.toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function inRange(start?: string, end?: string, now = Date.now()) {
  if (!start || !end) return false;
  const a = new Date(start).getTime();
  const b = new Date(end).getTime();
  if (Number.isNaN(a) || Number.isNaN(b)) return false;
  return now >= a && now <= b;
}

function lordLabel(lord?: Named | null) {
  if (!lord?.name) return "—";
  return lord.vedic_name ? `${lord.name} (${lord.vedic_name})` : lord.name;
}

function titleCase(key: string) {
  return key
    .replace(/[_-]+/g, " ")
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

function KvTable({ rows }: { rows: [string, string][] }) {
  return (
    <table className="data">
      <tbody>
        {rows.map(([k, v]) => (
          <tr key={k}>
            <th style={{ width: "34%" }}>{k}</th>
            <td>{v || "—"}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function TabShell({ tabs, initial }: { tabs: TabDef[]; initial?: string }) {
  const first = tabs[0]?.id || "";
  const [active, setActive] = useState(initial && tabs.some((t) => t.id === initial) ? initial : first);
  const current = tabs.find((t) => t.id === active) || tabs[0];
  if (!tabs.length) return null;
  return (
    <div className="report-pane" style={{ marginTop: 10, maxHeight: "none" }}>
      <div className="tabs-inline" role="tablist">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={tab.id === current?.id}
            className={tab.id === current?.id ? "active" : ""}
            onClick={() => setActive(tab.id)}
          >
            {tab.label}
          </button>
        ))}
      </div>
      <div role="tabpanel">{current?.content}</div>
    </div>
  );
}

function ArrayTable({ rows, max = 80 }: { rows: unknown[]; max?: number }) {
  if (!rows.length) return <p className="muted">No rows.</p>;
  const sample = asRecord(rows[0]);
  if (!sample) {
    return (
      <table className="data">
        <thead>
          <tr>
            <th>#</th>
            <th>Value</th>
          </tr>
        </thead>
        <tbody>
          {rows.slice(0, max).map((item, idx) => (
            <tr key={idx}>
              <td>{idx + 1}</td>
              <td>{String(item)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    );
  }
  const keys = Object.keys(sample).filter((k) => {
    const v = sample[k];
    return v == null || typeof v !== "object";
  });
  const cols = keys.length ? keys.slice(0, 8) : Object.keys(sample).slice(0, 6);
  return (
    <table className="data">
      <thead>
        <tr>
          <th>#</th>
          {cols.map((k) => (
            <th key={k}>{titleCase(k)}</th>
          ))}
        </tr>
      </thead>
      <tbody>
        {rows.slice(0, max).map((item, idx) => {
          const row = asRecord(item) || {};
          return (
            <tr key={idx}>
              <td>{idx + 1}</td>
              {cols.map((k) => {
                const v = row[k];
                return (
                  <td key={k}>
                    {v == null
                      ? "—"
                      : typeof v === "object"
                        ? JSON.stringify(v)
                        : String(v)}
                  </td>
                );
              })}
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}

function ObjectBlock({ value }: { value: unknown }) {
  if (Array.isArray(value)) return <ArrayTable rows={value} />;
  const rec = asRecord(value);
  if (!rec) return <p>{String(value ?? "—")}</p>;
  const scalars = Object.entries(rec).filter(([, v]) => v == null || typeof v !== "object");
  const nested = Object.entries(rec).filter(([, v]) => v && typeof v === "object");
  return (
    <div>
      {scalars.length ? <KvTable rows={scalars.map(([k, v]) => [titleCase(k), String(v)])} /> : null}
      {nested.map(([k, v]) => (
        <div key={k} style={{ marginTop: 14 }}>
          <p style={{ margin: "0 0 6px", fontWeight: 600 }}>{titleCase(k)}</p>
          {Array.isArray(v) ? (
            <ArrayTable rows={v} />
          ) : (
            <pre style={{ whiteSpace: "pre-wrap", margin: 0, fontSize: "0.85rem" }}>
              {JSON.stringify(v, null, 2)}
            </pre>
          )}
        </div>
      ))}
    </div>
  );
}

function BirthTab({ envelope }: { envelope: Record<string, unknown> }) {
  const birth = asRecord(envelope.birth) || {};
  return (
    <KvTable
      rows={[
        ["Name", String(birth.name || "—")],
        ["Date of birth", String(birth.dob || "—")],
        ["Time of birth", String(birth.tob || "—")],
        ["Place", String(birth.place || "—")],
        ["Coordinates", `${birth.lat ?? "—"}, ${birth.lng ?? "—"}`],
        ["Timezone", String(birth.tz || "—")],
        ["Ayanamsa", String(birth.ayanamsa || "—")],
        ["Provider", String(envelope.provider || "—")],
        ["Type", String(envelope.type || "—")],
      ]}
    />
  );
}

function DashaReport({ payload, envelope }: { payload: Record<string, unknown>; envelope: Record<string, unknown> }) {
  const nak = asRecord(payload.nakshatra_details) || {};
  const nakshatra = asRecord(nak.nakshatra) || {};
  const chandra = asRecord(nak.chandra_rasi) || {};
  const soorya = asRecord(nak.soorya_rasi) || {};
  const zodiac = asRecord(nak.zodiac) || {};
  const extra = asRecord(nak.additional_info) || {};
  const mangal = asRecord(payload.mangal_dosha) || {};
  const yogaGroups = Array.isArray(payload.yoga_details) ? payload.yoga_details : [];
  const periods = (Array.isArray(payload.dasha_periods) ? payload.dasha_periods : []) as Period[];
  const balance = asRecord(payload.dasha_balance) || {};
  const balanceLord = asRecord(balance.lord) as Named | null;

  const currentMaha = useMemo(() => periods.find((p) => inRange(p.start, p.end)) || periods[0], [periods]);
  const [selectedMahaName, setSelectedMahaName] = useState<string>("");
  const selectedMaha =
    periods.find((p) => p.name === (selectedMahaName || currentMaha?.name)) || currentMaha || null;
  const antars = selectedMaha?.antardasha || [];
  const currentAntar = antars.find((p) => inRange(p.start, p.end)) || antars[0];
  const [selectedAntarName, setSelectedAntarName] = useState<string>("");
  const selectedAntar =
    antars.find((p) => p.name === (selectedAntarName || currentAntar?.name)) || currentAntar || null;
  const pratyans = selectedAntar?.pratyantardasha || [];

  const activeYogas = yogaGroups
    .map((group) => {
      const g = asRecord(group) || {};
      const list = Array.isArray(g.yoga_list) ? g.yoga_list : [];
      const present = list.map((y) => asRecord(y) || {}).filter((y) => y.has_yoga === true);
      return {
        name: String(g.name || "Yogas"),
        description: String(g.description || ""),
        yogas: present,
      };
    })
    .filter((g) => g.yogas.length > 0);

  const dashaContent = (
    <div>
      <KvTable
        rows={[
          ["Lord", lordLabel(balanceLord)],
          ["Balance", String(balance.description || balance.duration || "—")],
          ["Mahadasha", String(selectedMaha?.name || "—")],
          ["Antardasha", String(selectedAntar?.name || "—")],
        ]}
      />
      <p className="muted" style={{ margin: "12px 0 8px" }}>
        Mahadasha — click a row for Antardasha. Current period highlighted.
      </p>
      <table className="data">
        <thead>
          <tr>
            <th>Lord</th>
            <th>Start</th>
            <th>End</th>
            <th>Status</th>
          </tr>
        </thead>
        <tbody>
          {periods.map((p) => {
            const current = inRange(p.start, p.end);
            const selected = selectedMaha?.name === p.name;
            return (
              <tr
                key={`maha-${p.name}-${p.start}`}
                onClick={() => {
                  setSelectedMahaName(String(p.name || ""));
                  setSelectedAntarName("");
                }}
                style={{
                  cursor: "pointer",
                  background: current ? "#fff3c4" : selected ? "#fffcf5" : undefined,
                }}
              >
                <td>
                  <strong>{p.name || "—"}</strong>
                </td>
                <td>{fmtDate(p.start)}</td>
                <td>{fmtDate(p.end)}</td>
                <td>{current ? "Current" : selected ? "Selected" : "—"}</td>
              </tr>
            );
          })}
        </tbody>
      </table>

      {selectedMaha ? (
        <>
          <p style={{ margin: "14px 0 8px", fontWeight: 600 }}>Antardasha — {selectedMaha.name}</p>
          <table className="data">
            <thead>
              <tr>
                <th>Lord</th>
                <th>Start</th>
                <th>End</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {antars.map((p) => {
                const current = inRange(p.start, p.end);
                const selected = selectedAntar?.name === p.name;
                return (
                  <tr
                    key={`antar-${p.name}-${p.start}`}
                    onClick={() => setSelectedAntarName(String(p.name || ""))}
                    style={{
                      cursor: "pointer",
                      background: current ? "#fff3c4" : selected ? "#fffcf5" : undefined,
                    }}
                  >
                    <td>
                      <strong>{p.name || "—"}</strong>
                    </td>
                    <td>{fmtDateTime(p.start)}</td>
                    <td>{fmtDateTime(p.end)}</td>
                    <td>{current ? "Current" : selected ? "Selected" : "—"}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </>
      ) : null}

      {selectedAntar ? (
        <>
          <p style={{ margin: "14px 0 8px", fontWeight: 600 }}>
            Pratyantardasha — {selectedMaha?.name} / {selectedAntar.name}
          </p>
          <table className="data">
            <thead>
              <tr>
                <th>Lord</th>
                <th>Start</th>
                <th>End</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {pratyans.map((p) => {
                const current = inRange(p.start, p.end);
                return (
                  <tr key={`prat-${p.name}-${p.start}`} style={{ background: current ? "#fff3c4" : undefined }}>
                    <td>
                      <strong>{p.name || "—"}</strong>
                    </td>
                    <td>{fmtDateTime(p.start)}</td>
                    <td>{fmtDateTime(p.end)}</td>
                    <td>{current ? "Current" : "—"}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </>
      ) : null}
    </div>
  );

  const tabs: TabDef[] = [
    { id: "birth", label: "Birth", content: <BirthTab envelope={envelope} /> },
    {
      id: "nakshatra",
      label: "Nakshatra",
      content: (
        <div>
          <table className="data">
            <thead>
              <tr>
                <th>Item</th>
                <th>Name</th>
                <th>Lord</th>
                <th>Notes</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>Nakshatra</td>
                <td>{String(nakshatra.name || "—")}</td>
                <td>{lordLabel(asRecord(nakshatra.lord) as Named)}</td>
                <td>Pada {String(nakshatra.pada ?? "—")}</td>
              </tr>
              <tr>
                <td>Moon sign (Chandra)</td>
                <td>{String(chandra.name || "—")}</td>
                <td>{lordLabel(asRecord(chandra.lord) as Named)}</td>
                <td>—</td>
              </tr>
              <tr>
                <td>Sun sign (Soorya)</td>
                <td>{String(soorya.name || "—")}</td>
                <td>{lordLabel(asRecord(soorya.lord) as Named)}</td>
                <td>—</td>
              </tr>
              <tr>
                <td>Western zodiac</td>
                <td>{String(zodiac.name || "—")}</td>
                <td>—</td>
                <td>—</td>
              </tr>
            </tbody>
          </table>
          <table className="data" style={{ marginTop: 10 }}>
            <thead>
              <tr>
                <th>Attribute</th>
                <th>Value</th>
              </tr>
            </thead>
            <tbody>
              {(
                [
                  ["Deity", extra.deity],
                  ["Ganam", extra.ganam],
                  ["Symbol", extra.symbol],
                  ["Animal sign", extra.animal_sign],
                  ["Nadi", extra.nadi],
                  ["Color", extra.color],
                  ["Best direction", extra.best_direction],
                  ["Syllables", extra.syllables],
                  ["Birth stone", extra.birth_stone],
                  ["Gender", extra.gender],
                  ["Planet", extra.planet],
                  ["Enemy yoni", extra.enemy_yoni],
                ] as [string, unknown][]
              ).map(([k, v]) => (
                <tr key={k}>
                  <td>{k}</td>
                  <td>{String(v || "—")}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ),
    },
    {
      id: "dosha",
      label: "Mangal dosha",
      content: (
        <div>
          <KvTable
            rows={[
              ["Has dosha", mangal.has_dosha ? "Yes" : "No"],
              ["Type", String(mangal.type || "—")],
              ["Has exception", mangal.has_exception ? "Yes" : "No"],
              ["Summary", String(mangal.description || "—")],
            ]}
          />
          {Array.isArray(mangal.exceptions) && mangal.exceptions.length > 0 ? (
            <>
              <p className="muted" style={{ marginTop: 10, marginBottom: 6 }}>
                Exceptions
              </p>
              <table className="data">
                <thead>
                  <tr>
                    <th>#</th>
                    <th>Exception</th>
                  </tr>
                </thead>
                <tbody>
                  {mangal.exceptions.map((item, idx) => (
                    <tr key={`ex-${idx}`}>
                      <td>{idx + 1}</td>
                      <td>{String(item)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </>
          ) : null}
          {Array.isArray(mangal.remedies) && mangal.remedies.length > 0 ? (
            <>
              <p className="muted" style={{ marginTop: 10, marginBottom: 6 }}>
                Remedies
              </p>
              <table className="data">
                <thead>
                  <tr>
                    <th>#</th>
                    <th>Remedy</th>
                  </tr>
                </thead>
                <tbody>
                  {mangal.remedies.map((item, idx) => (
                    <tr key={`rem-${idx}`}>
                      <td>{idx + 1}</td>
                      <td>{String(item)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </>
          ) : null}
        </div>
      ),
    },
    {
      id: "yogas",
      label: "Yogas",
      content:
        activeYogas.length === 0 ? (
          <p className="muted">No active yogas reported.</p>
        ) : (
          <div>
            {activeYogas.map((group) => (
              <div key={group.name} style={{ marginBottom: 12 }}>
                <p style={{ margin: "0 0 6px", fontWeight: 600 }}>{group.name}</p>
                {group.description ? <p className="muted">{group.description}</p> : null}
                <table className="data">
                  <thead>
                    <tr>
                      <th>Yoga</th>
                      <th>Description</th>
                    </tr>
                  </thead>
                  <tbody>
                    {group.yogas.map((y) => (
                      <tr key={String(y.name)}>
                        <td>{String(y.name || "—")}</td>
                        <td>{String(y.description || "—")}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ))}
          </div>
        ),
    },
    { id: "dasha", label: "Dasha", content: dashaContent },
  ];

  return <TabShell tabs={tabs} initial="dasha" />;
}

function StructuredReport({ envelope, payload }: { envelope: Record<string, unknown>; payload: Record<string, unknown> }) {
  const type = String(envelope.type || "").toLowerCase();
  const tabs: TabDef[] = [{ id: "birth", label: "Birth", content: <BirthTab envelope={envelope} /> }];

  const preferKeys = [
    "planets",
    "houses",
    "cusps",
    "chart",
    "significators",
    "notes",
    "horoscope",
    "sav",
    "vargas",
    "primary",
    "remedies",
    "windows",
    "suggestions",
    "guna",
    "score",
    "total",
  ];

  const dataKeys = Object.keys(payload).filter((k) => !["birth", "provider", "type", "live"].includes(k));
  const ordered = [
    ...preferKeys.filter((k) => dataKeys.includes(k)),
    ...dataKeys.filter((k) => !preferKeys.includes(k)),
  ];

  for (const key of ordered) {
    const value = payload[key];
    if (value == null) continue;
    tabs.push({
      id: key,
      label: titleCase(key),
      content: <ObjectBlock value={value} />,
    });
  }

  if (tabs.length === 1) {
    tabs.push({
      id: "raw",
      label: titleCase(type || "Details"),
      content: <ObjectBlock value={payload} />,
    });
  }

  return <TabShell tabs={tabs} initial={tabs[1]?.id || "birth"} />;
}

function GenericObjectTables({ data }: { data: Record<string, unknown> }) {
  const scalars = Object.entries(data).filter(([, v]) => v == null || typeof v !== "object");
  const nested = Object.entries(data).filter(([, v]) => v && typeof v === "object");
  const tabs: TabDef[] = [];
  if (scalars.length) {
    tabs.push({
      id: "summary",
      label: "Summary",
      content: <KvTable rows={scalars.map(([k, v]) => [titleCase(k), String(v)])} />,
    });
  }
  for (const [k, v] of nested) {
    tabs.push({ id: k, label: titleCase(k), content: <ObjectBlock value={v} /> });
  }
  if (!tabs.length) {
    return (
      <div className="report-pane" style={{ marginTop: 10 }}>
        <p className="muted">No tabular fields in this response.</p>
      </div>
    );
  }
  return <TabShell tabs={tabs} />;
}

export function ReportView({ title, subtitle, live, data }: ReportViewProps) {
  const envelope = asRecord(data);
  const payload = unwrapPayload(data);
  const type = String(envelope?.type || "").toLowerCase();
  const isDasha =
    type === "dasha" ||
    Boolean(payload && (payload.dasha_periods || payload.nakshatra_details || payload.dasha_balance));

  return (
    <div className="panel" style={{ marginTop: 12 }}>
      {(title || live != null) && (
        <div className="panel-title" style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" }}>
          {title ? <h3 style={{ margin: 0 }}>{title}</h3> : null}
          {live != null ? <span className="badge-mock">{live ? "Live" : "Preview (mock)"}</span> : null}
        </div>
      )}
      {subtitle ? <p className="muted">{subtitle}</p> : null}

      {typeof data === "string" ? (
        <pre className="report-pane" style={{ marginTop: 10, whiteSpace: "pre-wrap" }}>
          {data}
        </pre>
      ) : isDasha && payload && envelope ? (
        <DashaReport payload={payload} envelope={envelope} />
      ) : envelope && payload ? (
        <StructuredReport envelope={envelope} payload={payload} />
      ) : envelope ? (
        <GenericObjectTables data={envelope} />
      ) : (
        <pre className="report-pane" style={{ marginTop: 10, whiteSpace: "pre-wrap" }}>
          {JSON.stringify(data, null, 2)}
        </pre>
      )}
    </div>
  );
}
