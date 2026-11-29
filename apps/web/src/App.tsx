import { useEffect, useState } from "react";
import { isStaff, useAuth } from "./auth";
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

const NAV = [
  { id: "dashboard", label: "Dashboard", group: "Main" },
  { id: "horoscopes", label: "Horoscopes", group: "Main" },
  { id: "panchang", label: "Panchang", group: "Main" },
  { id: "match", label: "Match", group: "Main" },
  { id: "users", label: "Users", group: "Admin" },
  { id: "usage", label: "Usage", group: "Admin" },
] as const;

type ScreenId = (typeof NAV)[number]["id"];

export function App() {
  const { user, loading, logout } = useAuth();
  const [screen, setScreen] = useState<ScreenId>("dashboard");
  const [navOpen, setNavOpen] = useState(false);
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

  function go(id: ScreenId) {
    setScreen(id);
    setNavOpen(false);
  }

  if (loading) {
    return (
      <div className="proto-shell">
        <div className="proto-main" style={{ placeItems: "center", display: "grid", color: "#f0c14b" }}>
          Loading…
        </div>
      </div>
    );
  }

  const groups = NAV.reduce<Record<string, (typeof NAV)[number][]>>((acc, item) => {
    if ((item.id === "users" || item.id === "usage") && !staff) return acc;
    (acc[item.group] ||= []).push(item);
    return acc;
  }, {});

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
          {user ? (
            Object.entries(groups).map(([group, items]) => (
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
                  </button>
                ))}
              </div>
            ))
          ) : (
            <>
              <div className="nav-group-title">Session</div>
              <button type="button" className="nav-item active">
                Sign in
              </button>
            </>
          )}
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
              <strong>{user ? NAV.find((n) => n.id === screen)?.label || screen : "Sign in"}</strong>
            </div>
          </div>
          {user ? <span className="badge-mock">{user.name || user.email}</span> : null}
        </div>

        <div className="frame-wrap">
          <div className="app-frame">
            {!user ? (
              <LoginScreen />
            ) : (
              <div className="app-chrome">
                <div className="app-toolbar">
                  <div className="brand-mini">Astro Office</div>
                  <button type="button" className="tool-btn" title="Dashboard" onClick={() => go("dashboard")}>
                    ⌂
                  </button>
                  <button type="button" className="tool-btn" title="Horoscopes" onClick={() => go("horoscopes")}>
                    ✦
                  </button>
                  <div style={{ flex: 1 }} />
                  <button type="button" className="btn" onClick={logout}>
                    Sign out
                  </button>
                </div>
                <div className="app-tabs">
                  {NAV.filter((n) => (n.id !== "users" && n.id !== "usage") || staff).map((n) => (
                    <button key={n.id} type="button" className={screen === n.id ? "active" : ""} onClick={() => go(n.id)}>
                      {n.label}
                    </button>
                  ))}
                </div>
                {screen === "dashboard" ? <DashboardScreen onNavigate={(id) => go(id as ScreenId)} /> : null}
                {screen === "horoscopes" ? <HoroscopesScreen /> : null}
                {screen === "panchang" ? <PanchangScreen /> : null}
                {screen === "match" ? <MatchScreen /> : null}
                {screen === "users" ? <UsersScreen /> : null}
                {screen === "usage" ? <UsageScreen /> : null}
                <div className="app-status">
                  <span>{user.email}</span>
                  <span>{user.role}</span>
                </div>
                <AgentFab />
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
