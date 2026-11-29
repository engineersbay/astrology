import { useEffect, useMemo, useState, type ReactNode } from "react";
import { isStaff, useAuth } from "./auth";
import { getLang, LANG_OPTIONS, setLang, type Lang } from "./i18n";
import { ModuleShell } from "./module-shell";
import { LIVE_SCREEN_IDS, NAV, navLabel } from "./nav";
import {
  AgentFab,
  DashboardScreen,
  HoroscopesScreen,
  LoginScreen,
  MatchScreen,
  PanchangScreen,
  UsageScreen,
  UsersScreen,
} from "./screens";
import { SettingsScreen } from "./settings-screen";

const LIVE_RENDERERS: Record<string, (props: { onNavigate: (id: string) => void }) => ReactNode> = {
  dashboard: ({ onNavigate }) => <DashboardScreen onNavigate={onNavigate} />,
  horoscopes: () => <HoroscopesScreen />,
  panchang: () => <PanchangScreen />,
  match: () => <MatchScreen />,
  users: () => <UsersScreen />,
  usage: () => <UsageScreen />,
  settings: () => <SettingsScreen />,
};

export function App() {
  const { user, loading, logout } = useAuth();
  const [screen, setScreen] = useState("dashboard");
  const [navOpen, setNavOpen] = useState(false);
  const [lang, setLangState] = useState<Lang>(() => getLang());
  const staff = isStaff(user?.role);

  useEffect(() => {
    const onResize = () => {
      if (window.innerWidth > 860) setNavOpen(false);
    };
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  useEffect(() => {
    document.body.style.overflow = navOpen ? "hidden" : "";
  }, [navOpen]);

  function go(id: string) {
    setScreen(id);
    setNavOpen(false);
  }

  const visibleNav = useMemo(
    () => NAV.filter((item) => !item.staffOnly || staff),
    [staff],
  );

  const groups = useMemo(() => {
    return visibleNav.reduce<Record<string, typeof visibleNav>>((acc, item) => {
      (acc[item.group] ||= []).push(item);
      return acc;
    }, {});
  }, [visibleNav]);

  if (loading) {
    return (
      <div className="auth-loading">
        <div className="auth-loading-mark">Astro Office</div>
        <p>Loading…</p>
      </div>
    );
  }

  if (!user) {
    return <LoginScreen />;
  }

  const Live = LIVE_RENDERERS[screen];
  const tabIds = ["dashboard", "horoscopes", "match", "panchang", "settings", "users", "usage"];

  return (
    <div className={`proto-shell ${navOpen ? "nav-open" : ""}`}>
      <button
        type="button"
        className="nav-backdrop"
        aria-label="Close menu"
        hidden={!navOpen}
        onClick={() => setNavOpen(false)}
      />
      <aside className="proto-sidebar">
        <div className="sidebar-head">
          <div>
            <div className="proto-brand">Astro Office</div>
            <div className="proto-sub">Engineers Bay</div>
          </div>
          <button type="button" className="nav-close" aria-label="Close menu" onClick={() => setNavOpen(false)}>
            ✕
          </button>
        </div>
        <div id="screen-nav">
          {Object.entries(groups).map(([group, items]) => (
            <div key={group}>
              <div className="nav-group-title">{group}</div>
              {items.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  className={`nav-item ${screen === item.id ? "active" : ""}`}
                  onClick={() => go(item.id)}
                >
                  {item.label}
                  {!LIVE_SCREEN_IDS.has(item.id) && item.id !== "settings" ? (
                    <span className="nav-mock-dot" title="Preview (mock)" />
                  ) : null}
                </button>
              ))}
            </div>
          ))}
        </div>
      </aside>

      <div className="proto-main">
        <div className="proto-topbar">
          <div className="topbar-left">
            <button
              type="button"
              className="nav-toggle"
              aria-label="Open menu"
              aria-expanded={navOpen}
              onClick={() => setNavOpen((v) => !v)}
            >
              ☰
            </button>
            <div className="topbar-titles">
              <strong>{navLabel(screen)}</strong>
            </div>
          </div>
          <div className="topbar-right" style={{ display: "flex", gap: 8, alignItems: "center" }}>
            <label className="muted" style={{ display: "flex", gap: 6, alignItems: "center", fontSize: 12 }}>
              Lang
              <select
                value={lang}
                onChange={(e) => {
                  const next = e.target.value as Lang;
                  setLang(next);
                  setLangState(next);
                }}
              >
                {LANG_OPTIONS.map((opt) => (
                  <option key={opt.id} value={opt.id}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </label>
            <span className="badge-mock">{user.name || user.email}</span>
          </div>
        </div>

        <div className="frame-wrap">
          <div className="app-frame">
            <div className="app-chrome">
              <div className="app-toolbar">
                <div className="brand-mini">Astro Office</div>
                <button type="button" className="tool-btn" title="Dashboard" onClick={() => go("dashboard")}>
                  ⌂
                </button>
                <button type="button" className="tool-btn" title="Horoscopes" onClick={() => go("horoscopes")}>
                  ✦
                </button>
                <button type="button" className="tool-btn" title="Match" onClick={() => go("match")}>
                  ♡
                </button>
                <button type="button" className="tool-btn" title="Panchang" onClick={() => go("panchang")}>
                  ☀
                </button>
                {staff ? (
                  <button type="button" className="tool-btn" title="Settings" onClick={() => go("settings")}>
                    ⚙
                  </button>
                ) : null}
                <div style={{ flex: 1 }} />
                <button type="button" className="btn" onClick={logout}>
                  Sign out
                </button>
              </div>
              <div className="app-tabs">
                {visibleNav
                  .filter((n) => tabIds.includes(n.id))
                  .map((n) => (
                    <button key={n.id} type="button" className={screen === n.id ? "active" : ""} onClick={() => go(n.id)}>
                      {n.label}
                    </button>
                  ))}
              </div>
              {Live ? <Live onNavigate={go} /> : <ModuleShell screenId={screen} />}
              <div className="app-status">
                <span>{user.email}</span>
                <span>{user.role}</span>
                <span>{LIVE_SCREEN_IDS.has(screen) || screen === "settings" ? "Live" : "Preview (mock)"}</span>
              </div>
              <AgentFab />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
