import { useEffect, useMemo, useState, type ReactNode } from "react";
import { isStaff, isSuperAdmin, useAuth } from "./auth";
import { loadCapabilities, screenIsLive, type CapInfo } from "./capabilities";
import { LANG_OPTIONS, useLang } from "./i18n";
import { LiveModuleScreen } from "./live-module-screen";
import { ModuleShell } from "./module-shell";
import { SCREEN_ENDPOINT } from "./module-endpoints";
import { NAV } from "./nav";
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
import {
  BiodataScreen,
  CounselingScreen,
  DataformsScreen,
  FaqScreen,
  MaintenanceScreen,
} from "./utility-screens";

const LIVE_RENDERERS: Record<string, (props: { onNavigate: (id: string) => void }) => ReactNode> = {
  dashboard: ({ onNavigate }) => <DashboardScreen onNavigate={onNavigate} />,
  horoscopes: () => <HoroscopesScreen />,
  panchang: () => <PanchangScreen />,
  match: () => <MatchScreen />,
  users: () => <UsersScreen />,
  usage: () => <UsageScreen />,
  settings: () => <SettingsScreen />,
  faq: () => <FaqScreen />,
  counseling: () => <CounselingScreen />,
  dataforms: () => <DataformsScreen />,
  biodata: () => <BiodataScreen />,
  maintenance: () => <MaintenanceScreen />,
};

export function App() {
  const { user, loading, logout } = useAuth();
  const { lang, setLanguage, t, screenLabel, groupLabel } = useLang();
  const [screen, setScreen] = useState("dashboard");
  const [navOpen, setNavOpen] = useState(false);
  const [capabilities, setCapabilities] = useState<Record<string, CapInfo>>({});
  const staff = isStaff(user?.role);
  const superadmin = isSuperAdmin(user?.role);

  useEffect(() => {
    const onResize = () => {
      if (window.innerWidth > 860) setNavOpen(false);
    };
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  useEffect(() => {
    document.body.classList.toggle("nav-lock", navOpen);
    return () => document.body.classList.remove("nav-lock");
  }, [navOpen]);

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  useEffect(() => {
    if (!user) return;
    void loadCapabilities(true).then((c) => setCapabilities(c.capabilities));
  }, [user]);

  function go(id: string) {
    setScreen(id);
    setNavOpen(false);
  }

  const visibleNav = useMemo(
    () =>
      NAV.filter((item) => {
        if (item.superadminOnly) return superadmin;
        if (item.staffOnly) return staff;
        return true;
      }),
    [staff, superadmin],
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
        <p>{t("loading")}</p>
      </div>
    );
  }

  if (!user) {
    return <LoginScreen />;
  }

  const Live = LIVE_RENDERERS[screen];
  const tabIds = ["dashboard", "horoscopes", "match", "panchang", "settings", "users", "usage"];
  const endpoint = SCREEN_ENDPOINT[screen];
  const capLive = screenIsLive(screen, capabilities);

  return (
    <div className={`proto-shell ${navOpen ? "nav-open" : ""}`} key={lang}>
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
              <div className="nav-group-title">{groupLabel(group)}</div>
              {items.map((item) => {
                const itemLive =
                  item.live || item.id === "settings" || screenIsLive(item.id, capabilities);
                return (
                  <button
                    key={item.id}
                    type="button"
                    className={`nav-item ${screen === item.id ? "active" : ""}`}
                    onClick={() => go(item.id)}
                  >
                    {screenLabel(item.id)}
                    {!itemLive ? <span className="nav-mock-dot" title={t("previewMock")} /> : null}
                  </button>
                );
              })}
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
              <strong>{screenLabel(screen)}</strong>
            </div>
          </div>
          <div className="topbar-right">
            <label className="muted topbar-lang" style={{ display: "flex", gap: 6, alignItems: "center", fontSize: 12 }}>
              <span className="lang-label">{t("language")}</span>
              <select value={lang} onChange={(e) => setLanguage(e.target.value as typeof lang)} aria-label={t("language")}>
                {LANG_OPTIONS.map((opt) => (
                  <option key={opt.id} value={opt.id}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </label>
            <span className="badge-mock" title={user.name || user.email}>
              {user.name || user.email}
            </span>
          </div>
        </div>

        <div className="frame-wrap">
          <div className="app-frame">
            <div className="app-chrome">
              <div className="app-toolbar">
                <div className="brand-mini">Astro Office</div>
                <button type="button" className="tool-btn" title={screenLabel("dashboard")} onClick={() => go("dashboard")}>
                  ⌂
                </button>
                <button type="button" className="tool-btn" title={screenLabel("horoscopes")} onClick={() => go("horoscopes")}>
                  ✦
                </button>
                <button type="button" className="tool-btn" title={screenLabel("match")} onClick={() => go("match")}>
                  ♡
                </button>
                <button type="button" className="tool-btn" title={screenLabel("panchang")} onClick={() => go("panchang")}>
                  ☀
                </button>
                {superadmin ? (
                  <button type="button" className="tool-btn" title={screenLabel("settings")} onClick={() => go("settings")}>
                    ⚙
                  </button>
                ) : null}
                <div style={{ flex: 1 }} />
                <button type="button" className="btn" onClick={logout}>
                  {t("signOut")}
                </button>
              </div>
              <div className="app-tabs">
                {visibleNav
                  .filter((n) => tabIds.includes(n.id))
                  .map((n) => (
                    <button key={n.id} type="button" className={screen === n.id ? "active" : ""} onClick={() => go(n.id)}>
                      {screenLabel(n.id)}
                    </button>
                  ))}
              </div>
              {Live ? (
                <Live onNavigate={go} />
              ) : endpoint ? (
                <LiveModuleScreen
                  screenId={screen}
                  capability={endpoint.path}
                  endpoint={endpoint.path}
                  live={capLive}
                  needsBirth={endpoint.needsBirth !== false}
                  match={Boolean(endpoint.match)}
                />
              ) : (
                <ModuleShell screenId={screen} />
              )}
              <div className="app-status">
                <span>{user.email}</span>
                <span>{user.role}</span>
                <span>
                  {Boolean(Live) || capLive || screen === "settings" ? t("live") : t("previewMock")}
                </span>
              </div>
              <AgentFab />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
