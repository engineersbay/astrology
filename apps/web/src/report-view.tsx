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

function asRecord(value: unknown): Record<string, unknown> | null {
  return value && typeof value === "object" && !Array.isArray(value) ? (value as Record<string, unknown>) : null;
}

function unwrapPayload(data: unknown): Record<string, unknown> | null {
  const root = asRecord(data);
  if (!root) return null;
  const nested = asRecord(root.data);
  if (nested && asRecord(nested.data)) return asRecord(nested.data);
  if (nested && (nested.dasha_periods || nested.nakshatra_details || nested.mangal_dosha)) return nested;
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

function Section({ heading, children }: { heading: string; children: ReactNode }) {
  return (
    <section style={{ marginTop: 18 }}>
      <h3 style={{ marginBottom: 8 }}>{heading}</h3>
      {children}
    </section>
  );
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

function DashaReport({ payload, envelope }: { payload: Record<string, unknown>; envelope: Record<string, unknown> }) {
  const birth = asRecord(envelope.birth) || {};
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
      const present = list
        .map((y) => asRecord(y) || {})
        .filter((y) => y.has_yoga === true);
      return {
        name: String(g.name || "Yogas"),
        description: String(g.description || ""),
        yogas: present,
      };
    })
    .filter((g) => g.yogas.length > 0);

  return (
    <div className="report-pane" style={{ marginTop: 10, maxHeight: "none" }}>
      <Section heading="Birth details">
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
          ]}
        />
      </Section>

      <Section heading="Nakshatra & rasi">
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
      </Section>

      <Section heading="Mangal dosha">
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
      </Section>

      <Section heading="Yogas present">
        {activeYogas.length === 0 ? (
          <p className="muted">No active yogas reported.</p>
        ) : (
          activeYogas.map((group) => (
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
          ))
        )}
      </Section>

      <Section heading="Dasha balance at birth">
        <KvTable
          rows={[
            ["Lord", lordLabel(balanceLord)],
            ["Balance", String(balance.description || balance.duration || "—")],
          ]}
        />
      </Section>

      <Section heading="Mahadasha periods">
        <p className="muted" style={{ marginBottom: 8 }}>
          Click a row to load its Antardasha. Current period is highlighted.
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
      </Section>

      {selectedMaha ? (
        <Section heading={`Antardasha — ${selectedMaha.name}`}>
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
        </Section>
      ) : null}

      {selectedAntar ? (
        <Section heading={`Pratyantardasha — ${selectedMaha?.name} / ${selectedAntar.name}`}>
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
                  <tr
                    key={`prat-${p.name}-${p.start}`}
                    style={{ background: current ? "#fff3c4" : undefined }}
                  >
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
        </Section>
      ) : null}
    </div>
  );
}

function GenericObjectTables({ data }: { data: Record<string, unknown> }) {
  const entries = Object.entries(data).filter(([, v]) => v != null && typeof v !== "object");
  const nested = Object.entries(data).filter(([, v]) => v && typeof v === "object");
  return (
    <div className="report-pane" style={{ marginTop: 10, maxHeight: "none" }}>
      {entries.length ? (
        <Section heading="Summary">
          <KvTable rows={entries.map(([k, v]) => [k, String(v)])} />
        </Section>
      ) : null}
      {nested.map(([k, v]) => (
        <Section key={k} heading={k}>
          {Array.isArray(v) ? (
            <table className="data">
              <thead>
                <tr>
                  <th>#</th>
                  <th>Value</th>
                </tr>
              </thead>
              <tbody>
                {v.slice(0, 50).map((item, idx) => (
                  <tr key={`${k}-${idx}`}>
                    <td>{idx + 1}</td>
                    <td>{typeof item === "object" ? JSON.stringify(item) : String(item)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <pre style={{ whiteSpace: "pre-wrap", margin: 0 }}>{JSON.stringify(v, null, 2)}</pre>
          )}
        </Section>
      ))}
    </div>
  );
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
