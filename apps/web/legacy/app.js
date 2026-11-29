(() => {
  const M = window.ASTRO_MOCK;
  const R = window.AstroReports;
  const I18N = window.ASTRO_I18N;

  const state = {
    loggedIn: sessionStorage.getItem("astro_proto_auth") === "1",
    screen: sessionStorage.getItem("astro_proto_auth") === "1" ? "dashboard" : "login",
    selectedClientId: M.clients[0].id,
    analysisTab: "pages",
    selectedReportPage: "yp2025",
    reportMode: "single", // single | all | custom
    customReportHtml: "",
    customReportTitle: "",
    settingsCat: "general",
    modal: null,
    toast: null,
    lang: sessionStorage.getItem("astro_proto_lang") || "en",
    sessionUser: null,
    apiClients: [],
    agentChatOpen: false,
    agentChatMessages: [],
    recent: (() => {
      try {
        const raw = sessionStorage.getItem("astro_proto_recent");
        if (raw) return JSON.parse(raw);
      } catch (_) {}
      return (M.recentDefaults || []).map((r) => ({ ...r }));
    })(),
  };

  function t(key, vars) {
    const pack = I18N.strings[state.lang] || I18N.strings.en;
    let s = pack[key] ?? I18N.strings.en[key] ?? key;
    if (vars) {
      Object.keys(vars).forEach((k) => {
        s = s.replace(new RegExp("\\{" + k + "\\}", "g"), vars[k]);
      });
    }
    return s;
  }

  function screenLabel(id, fallback) {
    const map = I18N.screens[state.lang] || I18N.screens.en || {};
    const enMap = I18N.screens.en || {};
    return map[id] || enMap[id] || fallback || id;
  }

  function groupLabel(g) {
    return (I18N.groups[state.lang] || I18N.groups.en)[g] || g;
  }

  function agentMeta(agent) {
    const over = (I18N.agents[state.lang] || {})[agent.id];
    return {
      name: over?.name || agent.name,
      blurb: over?.blurb || agent.blurb,
      icon: agent.icon,
      id: agent.id,
    };
  }

  function setLang(lang) {
    if (!I18N.strings[lang]) return;
    state.lang = lang;
    sessionStorage.setItem("astro_proto_lang", lang);
    document.documentElement.lang =
      lang === "mr" ? "mr" : lang === "hi" ? "hi" : lang === "kn" ? "kn" : lang === "gu" ? "gu" : "en";
    // Reset greeting in current language if chat only has default hello
    if (state.agentChatMessages.length <= 1) {
      state.agentChatMessages = [{ role: "agent", text: t("agentHello") }];
    }
    render();
  }

  function langSelectHtml(id) {
    return `<label class="lang-select"><span class="sr-only">${esc(t("language"))}</span>
      <select id="${id}" title="${esc(t("language"))}">
        ${I18N.langs
          .map(
            (l) =>
              `<option value="${l.id}" ${state.lang === l.id ? "selected" : ""}>${esc(l.native)}</option>`
          )
          .join("")}
      </select></label>`;
  }

  if (!state.agentChatMessages.length) {
    state.agentChatMessages = [{ role: "agent", text: t("agentHello") }];
  }

  const EXTRA_NAV = [
    { id: "kp-prashna", label: "K.P. Prashna", group: "K.P." },
    { id: "kp-rectification", label: "Rectification", group: "K.P." },
    { id: "kp-predictions", label: "K.P. Predictions", group: "K.P." },
    { id: "kp-subsub", label: "Sub-Sub Lords", group: "K.P." },
    { id: "kp-cusps", label: "K.P. Cusps", group: "K.P." },
    { id: "ws-horoscopes", label: "WS Horoscopes", group: "Worksheets" },
    { id: "ws-matchmaking", label: "WS Match-Making", group: "Worksheets" },
    { id: "ws-prashna", label: "WS Prashna", group: "Worksheets" },
    { id: "ws-powergraphs", label: "Power Graphs", group: "Worksheets" },
    { id: "ws-ashtakvarga", label: "WS Ashtakvarga", group: "Worksheets" },
    { id: "ws-shodash", label: "WS Shodash", group: "Worksheets" },
    { id: "ws-bhava", label: "WS Bhava", group: "Worksheets" },
    { id: "ws-balwan", label: "Balwan Karyesh", group: "Worksheets" },
    { id: "tr-ruling", label: "Ruling Kundli", group: "Transits" },
    { id: "tr-current", label: "Current Transits", group: "Transits" },
    { id: "tr-yearly", label: "Yearly Transits", group: "Transits" },
    { id: "tr-kp", label: "K.P. Transits", group: "Transits" },
    { id: "tr-advanced", label: "Advanced Transits", group: "Transits" },
    { id: "tr-vital", label: "Vital Points", group: "Transits" },
    { id: "tr-sarvatovedh", label: "Sarvato Vedh", group: "Transits" },
    { id: "per-power", label: "Power Chart", group: "Personal" },
    { id: "per-tara", label: "Tara Chakra", group: "Personal" },
    { id: "per-rasi", label: "Rasi Changes", group: "Personal" },
    { id: "per-sarvato", label: "Sarvato Chakra", group: "Personal" },
    { id: "biodata", label: "BioData", group: "Useful" },
    { id: "dataforms", label: "Data Entry Forms", group: "Useful" },
    { id: "babynames", label: "Baby Names", group: "Useful" },
    { id: "biorhythms", label: "Bio-Rhythms", group: "Useful" },
    { id: "calendar", label: "Calendar", group: "Useful" },
    { id: "tithicalendar", label: "Tithi Calendar", group: "Useful" },
    { id: "new-ruling", label: "Ruling Analysis", group: "NEW" },
    { id: "new-lsrd", label: "LSRD Clock", group: "NEW" },
    { id: "new-vedic", label: "Vedic Calendar", group: "NEW" },
    { id: "kp-timing", label: "Time Sensitivity K.P.", group: "Core" },
  ];

  const ALL_NAV = [...M.navScreens, ...EXTRA_NAV];

  function client() {
    return M.clients.find((c) => c.id === state.selectedClientId) || M.clients[0];
  }

  function toast(msg) {
    state.toast = msg;
    render();
    setTimeout(() => {
      state.toast = null;
      render();
    }, 2200);
  }

  function pushRecent(screenId) {
    if (!screenId || screenId === "login" || screenId === "dashboard") return;
    const navItem = ALL_NAV.find((s) => s.id === screenId);
    const label = navItem?.label || screenId;
    state.recent = [{ id: screenId, label }, ...state.recent.filter((r) => r.id !== screenId)].slice(0, 8);
    try {
      sessionStorage.setItem("astro_proto_recent", JSON.stringify(state.recent));
    } catch (_) {}
  }

  function setMobileNav(open) {
    const shell = document.getElementById("proto-shell");
    const backdrop = document.getElementById("nav-backdrop");
    const toggle = document.getElementById("nav-toggle");
    if (!shell) return;
    shell.classList.toggle("nav-open", !!open);
    if (backdrop) backdrop.hidden = !open;
    if (toggle) toggle.setAttribute("aria-expanded", open ? "true" : "false");
    document.body.style.overflow = open ? "hidden" : "";
  }

  function closeMobileNav() {
    setMobileNav(false);
  }

  function go(screen, opts = {}) {
    if (!state.loggedIn && screen !== "login") {
      state.screen = "login";
      closeMobileNav();
      render();
      return;
    }
    state.screen = screen;
    pushRecent(screen);
    if (opts.reportMode) state.reportMode = opts.reportMode;
    if (opts.page) state.selectedReportPage = opts.page;
    if (opts.analysisTab) state.analysisTab = opts.analysisTab;
    if (opts.customHtml != null) {
      state.customReportHtml = opts.customHtml;
      state.customReportTitle = opts.customTitle || "Generated Report";
      state.reportMode = "custom";
    }
    closeMobileNav();
    render();
  }

  function login(username, password) {
    if (username === M.credentials.username && password === M.credentials.password) {
      state.loggedIn = true;
      sessionStorage.setItem("astro_proto_auth", "1");
      state.screen = "dashboard";
      toast(t("welcome"));
      render();
      return true;
    }
    return false;
  }

  function logout() {
    state.loggedIn = false;
    state.sessionUser = null;
    state.apiClients = [];
    sessionStorage.removeItem("astro_proto_auth");
    sessionStorage.removeItem("astro_preview_token");
    M.clients = M.clients.filter((c) => !String(c.id).startsWith("api-"));
    state.screen = "login";
    state.modal = null;
    render();
  }

  function mergeApiClients(rows) {
    const mocks = M.clients.filter((c) => !String(c.id).startsWith("api-"));
    const base = mocks.find((c) => c.id === "c1") || mocks[0] || {};
    state.apiClients = Array.isArray(rows) ? rows : [];
    const mapped = state.apiClients.map((row) => ({
      ...base,
      id: "api-" + row.id,
      apiId: row.id,
      name: row.name,
      place: row.place || "",
      group: "Preview",
      summary: row.notes || [row.name, row.place].filter(Boolean).join(" · "),
    }));
    M.clients = mapped.concat(mocks);
    if (!M.clients.some((c) => c.id === state.selectedClientId)) {
      state.selectedClientId = M.clients[0] ? M.clients[0].id : null;
    }
  }

  function esc(s) {
    return String(s)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  /* ——— Screen builders ——— */

  function renderLogin() {
    return `
    <div class="login-screen screen-enter">
      <div class="login-hero">
        <div style="font-size:0.8rem;letter-spacing:0.2em;text-transform:uppercase;opacity:0.7;margin-bottom:12px">${esc(t("proposed"))}</div>
        <h1>${esc(t("brand"))}</h1>
        <p>Kundli · Dosha · Match-Making · K.P. · Panchang · Muhurt · Reports</p>
      </div>
      <div class="login-card">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:8px">
          <h2 style="margin:0">${esc(t("loginTitle"))}</h2>
          ${langSelectHtml("login-lang")}
        </div>
        <p class="login-hint" id="google-hint" hidden>${esc(t("googleHint"))}</p>
        <div id="google-signin-slot" class="google-slot"></div>
        <p class="login-error" id="google-signin-status"></p>
        <p class="login-hint">${esc(t("loginHint"))}</p>
        <form id="login-form">
          <div class="field">
            <label>${esc(t("username"))}</label>
            <input name="username" autocomplete="username" value="astro" required />
          </div>
          <div class="field">
            <label>${esc(t("password"))}</label>
            <input name="password" type="password" autocomplete="current-password" value="demo123" required />
          </div>
          <div class="row-inline">
            <label><input type="checkbox" checked /> ${esc(t("remember"))}</label>
          </div>
          <p class="login-error" id="login-error"></p>
          <button class="btn btn-primary btn-block" type="submit">${esc(t("enterApp"))}</button>
        </form>
      </div>
    </div>`;
  }

  function chrome(inner) {
    const tabs = [
      ["dashboard", t("tabHoroscope")],
      ["panchang", t("tabPanchang")],
      ["muhurt", t("tabMuhurt")],
      ["counseling", t("tabCounseling")],
      ["faq", t("tabFaq")],
      ["maintenance", t("tabMaintenance")],
    ];
    const activeTab = tabs.find(([id]) => id === state.screen)?.[0] ||
      (["horoscopes", "matchmaking", "gemstones", "numerology", "lalkitab"].includes(state.screen) ||
      state.screen.startsWith("kp-") ||
      state.screen.startsWith("ws-") ||
      state.screen.startsWith("tr-") ||
      state.screen.startsWith("per-") ||
      state.screen.startsWith("new-") ||
      ["biodata", "dataforms", "babynames", "biorhythms", "calendar", "tithicalendar", "analysis", "report-viewer", "instant-chart", "kp-timing"].includes(state.screen)
        ? "dashboard"
        : state.screen);

    return `
    <div class="app-chrome screen-enter">
      <div class="app-toolbar">
        <span class="brand-mini">${esc(t("brand"))}</span>
        <button class="tool-btn" data-go="dashboard" title="Home">⌂</button>
        <button class="tool-btn" data-go="horoscopes" title="Horoscopes">☿</button>
        <button class="tool-btn" data-go="settings" title="Settings">⚙</button>
        <button class="tool-btn" data-go="roadmap" title="Roadmap">◎</button>
        <button class="tool-btn" data-go="faq" title="Help">?</button>
        <div style="flex:1"></div>
        ${langSelectHtml("app-lang")}
        <span class="muted" style="font-size:0.8rem">${esc(state.sessionUser?.email || t("userLocal"))}</span>
        <button class="btn btn-ghost btn-sm" id="btn-logout">${esc(t("logout"))}</button>
      </div>
      <div class="app-tabs">
        ${tabs
          .map(
            ([id, label]) =>
              `<button data-go="${id}" class="${activeTab === id ? "active" : ""}">${label}</button>`
          )
          .join("")}
      </div>
      <div class="app-body">${inner}</div>
      <div class="app-status">
        <span>Astrocomp Softwares · Web Prototype</span>
        <span>L: Gu · S: Ra · R: Ch · Ready</span>
      </div>
      ${state.modal || ""}
      ${state.toast ? `<div class="toast">${esc(state.toast)}</div>` : ""}
      <button type="button" class="agent-fab" id="agent-fab" title="${esc(t("chatWithAgent"))}">${state.agentChatOpen ? "✕" : "✦"}<span>${esc(t("chatWithAgent"))}</span></button>
      <div class="agent-chat ${state.agentChatOpen ? "open" : ""}" id="agent-chat">
        <div class="agent-chat-head">
          <strong>${esc(t("agentLauncher"))}</strong>
          <button type="button" class="btn btn-ghost btn-sm" id="agent-chat-close">${esc(t("close"))}</button>
        </div>
        <div class="agent-chat-body" id="agent-chat-body">
          ${state.agentChatMessages
            .map(
              (m) =>
                `<div class="agent-msg ${m.role === "user" ? "user" : "bot"}">${esc(m.text)}</div>`
            )
            .join("")}
        </div>
        <form class="agent-chat-form" id="agent-chat-form">
          <input name="q" placeholder="${esc(t("chatPlaceholder"))}" autocomplete="off" />
          <button class="btn btn-primary btn-sm" type="submit">${esc(t("send"))}</button>
        </form>
        <div class="agent-chat-quick">
          ${(M.agents || [])
            .slice(0, 4)
            .map((a) => {
              const meta = agentMeta(a);
              return `<button type="button" class="chip" data-agent-id="${a.id}">${esc(meta.icon)} ${esc(meta.name)}</button>`;
            })
            .join("")}
        </div>
      </div>
    </div>`;
  }

  function renderDashboard() {
    const agents = (M.agents || [])
      .map((a) => {
        const meta = agentMeta(a);
        return `
      <button type="button" class="agent-card" data-agent-id="${a.id}">
        <div class="agent-icon">${esc(meta.icon)}</div>
        <div>
          <strong>${esc(meta.name)}</strong>
          <p>${esc(meta.blurb)}</p>
          <span class="chip">${esc(t("start"))}</span>
        </div>
      </button>`;
      })
      .join("");

    const recent = (state.recent || [])
      .map((r) => {
        const label = screenLabel(r.id, r.label);
        return `<button type="button" class="recent-chip" data-go="${r.id}">${esc(label)}</button>`;
      })
      .join("");

    const cats = Object.entries(M.dashboard);
    const box = ([title, items]) => `
      <div class="module-box">
        <h3>${esc(groupLabel(title))}</h3>
        <ol>${items
          .map((it) => `<li><button type="button" data-go="${it.screen}">${esc(screenLabel(it.screen, it.label))}</button></li>`)
          .join("")}</ol>
      </div>`;

    return chrome(`
      <div class="dash-home">
        <div class="panel-title" style="margin-bottom:10px">
          <div>
            <h2 style="margin:0;font-family:var(--font-display);color:var(--maroon-deep);font-size:1.6rem">${esc(t("agentDesk"))}</h2>
            <p class="muted" style="margin:4px 0 0">${esc(t("agentDeskSub"))}</p>
          </div>
          <button type="button" class="btn btn-maroon btn-sm" id="open-agent-chat">${esc(t("openAgentChat"))}</button>
        </div>

        <div class="agent-grid">${agents}</div>

        <div class="recent-block">
          <h3>${esc(t("recentTitle"))}</h3>
          <div class="recent-row">${recent || `<span class="muted">${esc(t("recentEmpty"))}</span>`}</div>
        </div>

        <details class="modules-details" open>
          <summary>${esc(t("allModules"))}</summary>
          <div class="dash-grid" style="margin-top:12px">
            <div class="dash-cols">${cats.slice(0, 3).map(box).join("")}</div>
            <div class="dash-cols">${cats.slice(3).map(box).join("")}</div>
            <div class="zodiac-panel">
              ${R.zodiacWheelSVG()}
              <h4>${esc(t("vedicDesk"))}</h4>
              <p class="muted">${esc(t("vedicDeskSub"))}</p>
              <button type="button" class="btn btn-maroon btn-sm" data-go="horoscopes" style="margin-top:8px">${esc(t("openHoroscopes"))}</button>
            </div>
          </div>
        </details>
      </div>`);
  }

  function renderHoroscopes() {
    const c = client();
    const list = M.clients
      .map(
        (cl) => `
      <button class="client-row ${cl.id === c.id ? "selected" : ""}" data-select-client="${cl.id}">
        <span>${esc(cl.name)}<br/><small>${String(cl.dob.d).padStart(2, "0")}/${String(cl.dob.m).padStart(2, "0")}/${cl.dob.y} — ${String(cl.tob.h).padStart(2, "0")}:${String(cl.tob.min).padStart(2, "0")}:${String(cl.tob.s).padStart(2, "0")}</small></span>
        <small>${esc(cl.group)}</small>
      </button>`
      )
      .join("");

    return chrome(`
      <div class="panel">
        <div class="panel-title">
          <h2>${esc(t("horoscopes"))}</h2>
          <span class="chip">${esc(t("record"))} · ${esc(c.name)}</span>
        </div>
        <div class="horo-layout">
          <div>
            <div class="form-grid">
              <div class="field span-2"><label>${esc(t("name"))}</label><input value="${esc(c.name)}" readonly /></div>
              <div class="field"><label>${esc(t("gender"))}</label><input value="${esc(c.gender)}" readonly /></div>
              <div class="field"><label>${esc(t("astrologer"))}</label><input value="${esc(c.astrologer)}" readonly /></div>
              <div class="field span-2"><label>${esc(t("father"))}</label><input value="${esc(c.father)}" readonly /></div>
              <div class="field span-2"><label>${esc(t("mother"))}</label><input value="${esc(c.mother)}" readonly /></div>
              <div class="field"><label>${esc(t("dob"))}</label><input value="${c.dob.d}/${c.dob.m}/${c.dob.y} (${c.dob.weekday})" readonly /></div>
              <div class="field"><label>${esc(t("tob"))}</label><input value="${c.tob.h}:${String(c.tob.min).padStart(2,"0")}:${String(c.tob.s).padStart(2,"0")} · Ghatipal ${c.ghatipal}" readonly /></div>
              <div class="field"><label>${esc(t("country"))}</label><input value="${esc(c.country)}" readonly /></div>
              <div class="field"><label>${esc(t("place"))}</label><input value="${esc(c.place)}" readonly /></div>
              <div class="field"><label>${esc(t("lat"))}</label><input value="${esc(c.lat)}" readonly /></div>
              <div class="field"><label>${esc(t("lng"))}</label><input value="${esc(c.lng)}" readonly /></div>
              <div class="field"><label>${esc(t("tz"))}</label><input value="${esc(c.tz)}" readonly /></div>
              <div class="field"><label>${esc(t("dstWartime"))}</label><input value="${c.dst} / ${c.wartime}" readonly /></div>
              <div class="field"><label>${esc(t("outputSize"))}</label><input value="${esc(c.outputSize)}" readonly /></div>
              <div class="field"><label>${esc(t("language"))}</label><input value="${esc(c.language)}" readonly /></div>
              <div class="field"><label>${esc(t("ayanamsa"))}</label><input value="${esc(c.ayanamsa)}" readonly /></div>
              <div class="field"><label>${esc(t("moduleChart"))}</label><input value="${esc(c.module)} · ${esc(c.chartStyle)}" readonly /></div>
            </div>
          </div>
          <div>
            <div class="field"><label>${esc(t("selectGroup"))}</label>
              <select><option>All</option><option>Marriage</option><option>Career</option></select>
            </div>
            <div class="client-list">${list}</div>
          </div>
        </div>
        <div class="summary-bar">${esc(c.summary)}</div>
        <div class="action-bar">
          <button class="btn btn-ghost" data-action="print-report">${esc(t("print"))}</button>
          <button class="btn btn-analysis" data-go="analysis">${esc(t("analysis"))}</button>
          <button class="btn btn-primary" data-action="view-report">${esc(t("view"))}</button>
          <button class="btn btn-ghost" data-action="email">${esc(t("email"))}</button>
          <button class="btn btn-maroon" data-go="instant-chart">${esc(t("instantDisplay"))}</button>
          <button class="btn btn-ghost" data-go="kp-timing">${esc(t("timeSensitivityKp"))}</button>
          <button class="btn btn-ghost" data-action="save">${esc(t("save"))}</button>
          <button class="btn btn-ghost" data-go="dashboard">${esc(t("close"))}</button>
        </div>
        ${
          window.ASTRO_PREVIEW_CONFIG && window.ASTRO_PREVIEW_CONFIG.apiUrl && state.sessionUser
            ? `<form id="preview-client-form" class="preview-save">
                <h3>${esc(t("saveToPreview"))}</h3>
                <div class="form-grid">
                  <div class="field"><label>${esc(t("name"))}</label><input name="name" required /></div>
                  <div class="field"><label>${esc(t("place"))}</label><input name="place" /></div>
                  <div class="field span-2"><label>${esc(t("notes"))}</label><input name="notes" /></div>
                </div>
                <button class="btn btn-primary" type="submit">${esc(t("save"))}</button>
                <p class="login-error" id="preview-save-error"></p>
              </form>`
            : ""
        }
      </div>`);
  }

  function renderAnalysis() {
    const pages = M.reportPages
      .map(
        (p) => `
      <button class="page-item ${state.selectedReportPage === p.id ? "active" : ""}" data-report-page="${p.id}">
        <input type="checkbox" checked onclick="event.stopPropagation()" />
        <span>${esc(p.title)}<br/><small>Pages ${esc(p.pages)}</small></span>
      </button>`
      )
      .join("");

    const tabContent = {
      pages: `
        <div class="split-2">
          <div class="page-list">${pages}</div>
          <div class="options-box">
            <strong>Selections</strong>
            <label><input type="checkbox" id="chk-all-pages" /> All Pages</label>
            <label><input type="checkbox" /> Odd Pages</label>
            <label><input type="checkbox" checked /> Even Pages</label>
            <hr style="border:0;border-top:1px solid var(--line);margin:12px 0"/>
            <strong>Directions</strong>
            <label><input type="checkbox" checked /> Print in Reverse</label>
            <label><input type="checkbox" /> Even then Odd</label>
            <hr style="border:0;border-top:1px solid var(--line);margin:12px 0"/>
            <strong>Mirror Margins for</strong>
            <label><input type="checkbox" /> Even Pages</label>
            <label><input type="checkbox" /> Odd Pages</label>
          </div>
        </div>`,
      defaults: `<div class="panel"><p>Default chart style: <strong>North</strong> · Language: <strong>Marathi</strong> · Ayanamsa: <strong>CP</strong></p><p class="muted">Dummy defaults mirrored from Astro-Office settings.</p></div>`,
      issues: `<div class="panel"><ul><li>No critical calculation issues (mock).</li><li>Partial Mangal dosha flagged for match-making.</li></ul></div>`,
      report: `<div class="panel"><p>Ready to generate multi-page dummy report for <strong>${esc(client().name)}</strong>.</p><button class="btn btn-primary" data-action="view-report">Open Report Viewer</button></div>`,
    };

    return chrome(`
      <div class="panel">
        <div class="panel-title">
          <h2>${esc(screenLabel("analysis", "Analysis"))} : ${esc(client().name)}</h2>
          <button class="btn btn-ghost btn-sm" data-go="horoscopes">← Back</button>
        </div>
        <div class="tabs-inline">
          <button data-analysis-tab="pages" class="${state.analysisTab === "pages" ? "active" : ""}">Page Selection</button>
          <button data-analysis-tab="defaults" class="${state.analysisTab === "defaults" ? "active" : ""}">Default Settings</button>
          <button data-analysis-tab="issues" class="${state.analysisTab === "issues" ? "active" : ""}">Issues</button>
          <button data-analysis-tab="report" class="${state.analysisTab === "report" ? "active" : ""}">Report</button>
        </div>
        ${tabContent[state.analysisTab]}
        <div class="action-bar">
          <button class="btn btn-primary" data-action="view-report">View Report</button>
          <button class="btn btn-maroon" data-action="print-report">Start Printing</button>
          <button class="btn btn-ghost" data-action="view-all-pages">Apply · All Pages</button>
          <button class="btn btn-ghost" data-go="horoscopes">Close</button>
        </div>
      </div>`);
  }

  function renderReportViewer() {
    const c = client();
    const pageList = M.reportPages
      .map(
        (p) => `
      <button type="button" class="page-item ${state.selectedReportPage === p.id ? "active" : ""}" data-report-page="${p.id}">
        <span>${esc(p.title)}<br/><small>${esc(p.pages)}</small></span>
      </button>`
      )
      .join("");

    let body;
    let titleExtra = "";
    if (state.reportMode === "all") {
      body = R.allPagesHtml(M);
      titleExtra = " · All pages";
    } else if (state.reportMode === "custom") {
      body = state.customReportHtml || "<p>Empty report</p>";
      titleExtra = state.customReportTitle ? ` · ${esc(state.customReportTitle)}` : " · Generated";
    } else {
      const content = M.reportContent[state.selectedReportPage];
      body = content ? content.html : "<p>No content</p>";
    }

    return chrome(`
      <div class="panel">
        <div class="panel-title">
          <div>
            <h2>${esc(t("reportViewer"))}${titleExtra}</h2>
            <p class="muted" style="margin:4px 0 0">${esc(c.name)} · ${c.dob.d}/${c.dob.m}/${c.dob.y} · ${esc(c.place)} · ${esc(c.language)} · ${esc(c.chartStyle)}</p>
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap">
            <button type="button" class="btn btn-primary btn-sm" data-action="view-report">${esc(t("singlePage"))}</button>
            <button type="button" class="btn btn-ghost btn-sm" data-action="view-all-pages">${esc(t("allPages"))}</button>
            <button type="button" class="btn btn-maroon btn-sm" onclick="window.print()">${esc(t("print"))}</button>
            <button type="button" class="btn btn-ghost btn-sm" data-go="analysis">${esc(t("pageSelection"))}</button>
          </div>
        </div>
        <div class="split-report">
          <div class="page-list">${pageList}</div>
          <div class="report-pane" id="report-pane">${body}</div>
        </div>
      </div>`);
  }

  function renderInstantChart() {
    const rows = M.planets
      .map(
        (p) =>
          `<tr><td>${esc(p.name)}</td><td>${esc(p.sign)}</td><td>${esc(p.deg)}</td><td>${esc(p.nakshatra)}</td><td>${esc(p.lord)}</td><td>${p.house}</td></tr>`
      )
      .join("");
    const chips = M.doshas
      .map((d) => {
        const cls = d.status.includes("Not") ? "ok" : d.status === "Partial" || d.status === "Mild" ? "warn" : "bad";
        return `<span class="chip ${cls}">${esc(d.name)}: ${esc(d.status)}</span>`;
      })
      .join("");

    return chrome(`
      <div class="panel">
        <div class="panel-title">
          <h2>${esc(screenLabel("instant-chart", t("instantDisplay")))} — ${esc(client().name)}</h2>
          <button class="btn btn-ghost btn-sm" data-go="horoscopes">← Back</button>
        </div>
        <div class="chips" style="margin-bottom:12px">${chips}</div>
        <div class="chart-layout">
          <div class="north-chart">${R.northChartSVG()}</div>
          <div>
            <table class="data">
              <thead><tr><th>Planet</th><th>Sign</th><th>Degree</th><th>Nakshatra</th><th>Lord</th><th>H</th></tr></thead>
              <tbody>${rows}</tbody>
            </table>
            <div class="action-bar">
              <button class="btn btn-primary" data-action="view-report">Open Full Report</button>
              <button class="btn btn-maroon" data-go="analysis">Analysis Pages</button>
            </div>
          </div>
        </div>
      </div>`);
  }

  function renderMatchmaking() {
    const mm = M.matchMaking;
    const rows = mm.gunas
      .map((g) => `<tr><td>${esc(g.name)}</td><td>${g.score}</td><td>${g.max}</td></tr>`)
      .join("");
    return chrome(`
      <div class="panel">
        <div class="panel-title"><h2>${esc(t("matchMaking"))}</h2></div>
        <div class="stat-row">
          <div class="stat-card"><div class="label">Boy</div><div class="value" style="font-size:1.1rem">${esc(mm.boy)}</div></div>
          <div class="stat-card"><div class="label">Girl</div><div class="value" style="font-size:1.1rem">${esc(mm.girl)}</div></div>
          <div class="stat-card"><div class="label">Guna Milan</div><div class="value">${mm.total}/${mm.max}</div></div>
          <div class="stat-card"><div class="label">Verdict</div><div class="value" style="font-size:1.1rem">Acceptable</div></div>
        </div>
        <table class="data"><thead><tr><th>Guna</th><th>Score</th><th>Max</th></tr></thead><tbody>${rows}</tbody></table>
        <p style="margin-top:12px">${esc(mm.conclusion)}</p>
        <div class="action-bar">
          <button class="btn btn-primary" data-action="module-report" data-module="match">View Compatibility Report</button>
          <button class="btn btn-ghost" data-action="print-module" data-module="match">Print</button>
        </div>
      </div>`);
  }

  function moduleShell(title, body, moduleKey) {
    const heading = screenLabel(state.screen, title);
    return chrome(`
      <div class="panel">
        <div class="panel-title">
          <h2>${esc(heading)}</h2>
          <button class="btn btn-ghost btn-sm" data-go="dashboard">${esc(t("dashboard"))}</button>
        </div>
        ${body}
        <div class="action-bar">
          <button class="btn btn-primary" data-action="module-report" data-module="${moduleKey}">${esc(t("generateReport"))}</button>
          <button class="btn btn-maroon" data-action="print-module" data-module="${moduleKey}">${esc(t("printDummy"))}</button>
          <button class="btn btn-ghost" data-go="dashboard">${esc(t("close"))}</button>
        </div>
      </div>`);
  }

  function renderGemstones() {
    const rows = M.gems.map((g) => `<tr><td>${esc(g.planet)}</td><td>${esc(g.gem)}</td><td>${esc(g.weight)}</td><td>${esc(g.finger)}</td><td>${esc(g.day)}</td></tr>`).join("");
    return moduleShell("Gem Stones", `<table class="data"><thead><tr><th>Planet</th><th>Gem</th><th>Weight</th><th>Finger</th><th>Day</th></tr></thead><tbody>${rows}</tbody></table>`, "gems");
  }

  function renderNumerology() {
    const n = M.numerology;
    return moduleShell(
      "Numerology",
      `<div class="stat-row">
        <div class="stat-card"><div class="label">Name</div><div class="value">${n.nameNumber}</div></div>
        <div class="stat-card"><div class="label">Destiny</div><div class="value">${n.destiny}</div></div>
        <div class="stat-card"><div class="label">Soul</div><div class="value">${n.soul}</div></div>
        <div class="stat-card"><div class="label">Personality</div><div class="value">${n.personality}</div></div>
      </div><p>${esc(n.forecast)}</p>`,
      "numero"
    );
  }

  function renderLalKitab() {
    const rows = M.lalKitab.map((r) => `<tr><td>${r.house}</td><td>${esc(r.planet)}</td><td>${esc(r.remedy)}</td></tr>`).join("");
    return moduleShell("Lal Kitab", `<table class="data"><thead><tr><th>House</th><th>Planet</th><th>Remedy</th></tr></thead><tbody>${rows}</tbody></table>`, "lal");
  }

  function renderPanchang() {
    const p = M.panchang;
    return chrome(`
      <div class="panel">
        <div class="panel-title"><h2>${esc(t("panchangPower"))}</h2><span class="chip">${esc(p.date)}</span></div>
        <div class="stat-row">
          <div class="stat-card"><div class="label">Tithi</div><div class="value" style="font-size:1.15rem">${esc(p.tithi)}</div></div>
          <div class="stat-card"><div class="label">Nakshatra</div><div class="value" style="font-size:1.15rem">${esc(p.nakshatra)}</div></div>
          <div class="stat-card"><div class="label">Yoga</div><div class="value" style="font-size:1.15rem">${esc(p.yoga)}</div></div>
          <div class="stat-card"><div class="label">Karana</div><div class="value" style="font-size:1.15rem">${esc(p.karana)}</div></div>
        </div>
        <table class="data">
          <tbody>
            <tr><td>Place</td><td>${esc(p.place)}</td><td>Sunrise</td><td>${p.sunrise}</td></tr>
            <tr><td>Sunset</td><td>${p.sunset}</td><td>Moonrise</td><td>${p.moonrise}</td></tr>
            <tr><td>Rahu Kaal</td><td>${p.rahukaal}</td><td>Abhijit</td><td>${p.abhijit}</td></tr>
            <tr><td>Gulikai</td><td>${p.gulikai}</td><td>Yamaghanta</td><td>${p.yamaghanta}</td></tr>
          </tbody>
        </table>
        <div class="action-bar">
          <button class="btn btn-primary" data-action="module-report" data-module="panchang">View Panchang Report</button>
          <button class="btn btn-ghost" data-action="print-module" data-module="panchang">Print</button>
        </div>
      </div>`);
  }

  function renderMuhurt() {
    const rows = M.muhurt.map((m) => `<tr><td>${esc(m.event)}</td><td>${esc(m.window)}</td><td><span class="chip ok">${esc(m.score)}</span></td></tr>`).join("");
    return moduleShell("Muhurt", `<table class="data"><thead><tr><th>Event</th><th>Auspicious Window</th><th>Score</th></tr></thead><tbody>${rows}</tbody></table>`, "muhurt");
  }

  function renderKpPrashna() {
    const rows = M.kpPrashna.map((r) => `<tr><td>${r.no}</td><td>${esc(r.significator)}</td><td>${esc(r.verdict)}</td><td>${esc(r.note)}</td></tr>`).join("");
    return moduleShell("Prashna Kundli (1 to 249)", `<p class="muted">Showing sample rows 1–15 of 249-style listing.</p><table class="data"><thead><tr><th>#</th><th>Significators</th><th>Verdict</th><th>Note</th></tr></thead><tbody>${rows}</tbody></table>`, "kp");
  }

  function renderKpCusps() {
    const rows = M.kpCusps.map((r) => `<tr><td>${r.cusp}</td><td>${r.sign}</td><td>${r.degree}</td><td>${r.starLord}</td><td>${r.subLord}</td></tr>`).join("");
    return moduleShell("K.P. Cusps", `<table class="data"><thead><tr><th>Cusp</th><th>Sign</th><th>Degree</th><th>Star Lord</th><th>Sub Lord</th></tr></thead><tbody>${rows}</tbody></table>`, "kp");
  }

  function renderKpGeneric(title, extra) {
    return moduleShell(
      title,
      `${extra}<table class="data"><thead><tr><th>Factor</th><th>Value</th><th>Remark</th></tr></thead>
      <tbody>
        <tr><td>Day Lord</td><td>Sun</td><td>Query weekday</td></tr>
        <tr><td>Asc Star Lord</td><td>Rahu</td><td>Lagna star</td></tr>
        <tr><td>Moon Star Lord</td><td>Mercury</td><td>Current moon</td></tr>
        <tr><td>Cuspal Sub (11)</td><td>Jupiter</td><td>Gains significator</td></tr>
      </tbody></table>`,
      "kp"
    );
  }

  function renderTransits(title) {
    const rows = M.transits.map((t) => `<tr><td>${esc(t.planet)}</td><td>${esc(t.from)} → ${esc(t.to)}</td><td>${esc(t.date)}</td><td>${esc(t.effect)}</td></tr>`).join("");
    return moduleShell(title, `<table class="data"><thead><tr><th>Planet</th><th>Move</th><th>Date</th><th>Effect</th></tr></thead><tbody>${rows}</tbody></table>`, "transit");
  }

  function renderWorksheet(title, kind) {
    if (kind === "ashtak") return moduleShell(title, M.reportContent.ashtak.html, "ws");
    if (kind === "shodash") return moduleShell(title, M.reportContent.shodash.html, "ws");
    if (kind === "bhava") return moduleShell(title, M.reportContent.bhava.html, "ws");
    if (kind === "power") {
      return moduleShell(
        title,
        `<div class="stat-row">
          ${["Lagna", "Moon", "Sun", "Jupiter"]
            .map((n, i) => `<div class="stat-card"><div class="label">${n} Power</div><div class="value">${70 + i * 5}</div><div class="progress"><span style="width:${70 + i * 5}%"></span></div></div>`)
            .join("")}
        </div>`,
        "ws"
      );
    }
    return moduleShell(title, `<p class="muted">Worksheet view with dummy dataset for <strong>${esc(client().name)}</strong>.</p>${M.reportContent.param.html}`, "ws");
  }

  function renderPersonal(title, kind) {
    if (kind === "tara") {
      const taras = ["Janma", "Sampat", "Vipat", "Kshema", "Pratyak", "Sadhana", "Naidhana", "Mitra", "Param Mitra"];
      return moduleShell(
        title,
        `<div class="chips">${taras.map((t, i) => `<span class="chip ${i === 0 ? "warn" : i === 1 || i === 8 ? "ok" : ""}">${t}</span>`).join("")}</div>
         <p style="margin-top:12px">Moon nakshatra Ashlesha → current tara cycle emphasis on <strong>Janma</strong> (mock).</p>`,
        "personal"
      );
    }
    return moduleShell(title, M.reportContent.rasi.html + (kind === "power" ? `<div style="margin-top:12px">${R.northChartSVG()}</div>` : ""), "personal");
  }

  function renderBabyNames() {
    const rows = M.babyNames.map((b) => `<tr><td>${esc(b.name)}</td><td>${esc(b.meaning)}</td><td>${esc(b.rashi)}</td><td>${esc(b.nakshatra)}</td></tr>`).join("");
    return moduleShell("Baby Names", `<table class="data"><thead><tr><th>Name</th><th>Meaning</th><th>Rashi</th><th>Nakshatra</th></tr></thead><tbody>${rows}</tbody></table>`, "baby");
  }

  function renderBioRhythms() {
    const blocks = M.bioRhythms
      .map(
        (b) =>
          `<div class="stat-card"><div class="label">${esc(b.cycle)}</div><div class="value">${b.value}%</div><div class="progress"><span style="width:${b.value}%"></span></div><span class="chip">${esc(b.phase)}</span></div>`
      )
      .join("");
    return moduleShell("Bio-Rhythms", `<div class="stat-row" style="grid-template-columns:repeat(3,1fr)">${blocks}</div>`, "bio");
  }

  function renderBiodata() {
    const c = client();
    return moduleShell(
      "BioData",
      `<div class="form-grid">
        <div class="field span-2"><label>Full Name</label><input value="${esc(c.name)}" readonly/></div>
        <div class="field"><label>DOB</label><input value="${c.dob.d}/${c.dob.m}/${c.dob.y}" readonly/></div>
        <div class="field"><label>Place</label><input value="${esc(c.place)}" readonly/></div>
        <div class="field span-2"><label>Education / Occupation</label><input value="B.E. Computer · Seeking opportunities (mock)" readonly/></div>
        <div class="field span-2"><label>Height / Complexion</label><input value="5 ft 8 in · Fair (mock)" readonly/></div>
      </div>`,
      "biodata"
    );
  }

  function renderCalendar(title) {
    const days = Array.from({ length: 31 }, (_, i) => i + 1)
      .map((d) => `<div style="padding:10px;border:1px solid var(--line);border-radius:8px;background:#fff;text-align:center"><strong>${d}</strong><div class="muted" style="font-size:0.7rem">${d % 5 === 0 ? "Purnima*" : "Tithi " + ((d % 15) + 1)}</div></div>`)
      .join("");
    return moduleShell(title, `<p class="muted">July 2026 · dummy lunar markers</p><div style="display:grid;grid-template-columns:repeat(7,1fr);gap:6px">${days}</div>`, "cal");
  }

  function renderCounseling() {
    const rows = M.counseling.map((s) => `<tr><td>${s.date}</td><td>${esc(s.client)}</td><td>${esc(s.topic)}</td><td>${esc(s.notes)}</td></tr>`).join("");
    return chrome(`
      <div class="panel">
        <div class="panel-title"><h2>${esc(t("counseling"))}</h2><button class="btn btn-primary btn-sm" data-action="save">+ New Session</button></div>
        <table class="data"><thead><tr><th>Date</th><th>Client</th><th>Topic</th><th>Notes</th></tr></thead><tbody>${rows}</tbody></table>
      </div>`);
  }

  function renderFaq() {
    const items = M.faq.map((f) => `<details><summary>${esc(f.q)}</summary><p>${esc(f.a)}</p></details>`).join("");
    return chrome(`<div class="panel"><div class="panel-title"><h2>${esc(t("faq"))}</h2></div><div class="accordion">${items}</div></div>`);
  }

  function renderMaintenance() {
    return chrome(`
      <div class="panel">
        <div class="panel-title"><h2>${esc(t("maintenance"))}</h2></div>
        <div class="stat-row">
          <div class="stat-card"><div class="label">Last Backup</div><div class="value" style="font-size:1.1rem">22 Jul 2026</div></div>
          <div class="stat-card"><div class="label">Clients</div><div class="value">${M.clients.length}</div></div>
          <div class="stat-card"><div class="label">License</div><div class="value" style="font-size:1.1rem">Local Demo</div></div>
          <div class="stat-card"><div class="label">DB Size</div><div class="value" style="font-size:1.1rem">12 MB</div></div>
        </div>
        <div class="action-bar">
          <button class="btn btn-primary" data-action="save">Run Backup (mock)</button>
          <button class="btn btn-ghost" data-action="save">Rebuild Indexes</button>
          <button class="btn btn-ghost" data-action="save">Export Clients CSV</button>
        </div>
      </div>`);
  }

  function renderSettings() {
    const tree = [
      ["general", "General", ["Auto Backup", "Defaults", "More Planets", "Page Selection Information"]],
      ["print", "Print", ["Border and Lines", "Chart Styles", "Color Schemes", "Duplexing", "Page Margins"]],
      ["view", "View", ["Desktop"]],
      ["email", "E-Mail", []],
      ["calc", "Calculations", ["Ayanamsas", "Combust Orbits", "Match-Making"]],
    ];
    const g = M.settingsGeneral;
    const opts = g.options
      .map(
        (o) =>
          `<label><input type="checkbox" ${o.checked ? "checked" : ""} /> ${o.id}. ${esc(o.label)}</label>`
      )
      .join("");

    let pane = "";
    if (state.settingsCat === "general") {
      pane = `
        <div class="field"><label>Language for Predictions — South Indian</label><input value="${esc(g.southIndianLang)}" readonly/></div>
        <div class="field"><label>For Others</label><input value="${esc(g.othersLang)}" readonly/></div>
        <div class="options-box" style="margin:12px 0">${opts}</div>
        <strong>Print Policy</strong>
        <div class="chips" style="margin-top:8px">
          ${["Light", "Normal", "Dark", "Heavy"]
            .map((p) => `<span class="chip ${p === g.printPolicy ? "ok" : ""}">${p}</span>`)
            .join("")}
        </div>`;
    } else {
      pane = `<p class="muted">Category <strong>${esc(state.settingsCat)}</strong> — dummy configuration panel for prototype.</p>
        <table class="data"><thead><tr><th>Option</th><th>Value</th></tr></thead>
        <tbody><tr><td>Enabled</td><td>Yes</td></tr><tr><td>Profile</td><td>Astrologer Default</td></tr></tbody></table>`;
    }

    return chrome(`
      <div class="panel">
        <div class="panel-title"><h2>${esc(t("settings"))}</h2></div>
        <div class="settings-layout">
          <div class="settings-tree">
            <strong style="display:block;margin-bottom:8px">Category</strong>
            ${tree
              .map(
                ([id, label, children]) => `
              <button data-settings-cat="${id}" class="${state.settingsCat === id ? "active" : ""}">${esc(label)}</button>
              ${children.map((ch) => `<button class="child" data-settings-cat="${id}">${esc(ch)}</button>`).join("")}`
              )
              .join("")}
          </div>
          <div>
            ${pane}
            <div class="action-bar">
              <button class="btn btn-ghost" data-action="save">Reset ALL to factory default</button>
              <button class="btn btn-ghost" data-action="save">Reset General</button>
              <button class="btn btn-primary" data-action="save">Apply</button>
              <button class="btn btn-ghost" data-go="dashboard">Close</button>
            </div>
          </div>
        </div>
      </div>`);
  }

  function renderRoadmap() {
    return chrome(`
      <div class="panel">
        <div class="roadmap-hero">
          <h2>Product Vision</h2>
          <p>React + TypeScript · Node.js · Astrology APIs · Local IIS.</p>
          <p style="margin:10px 0 0;font-size:1.25rem;color:#f0c14b"><strong>₹4 Lakh fixed · 1 month</strong> <span style="opacity:0.85;font-size:0.95rem">(Architect + Developer + Tester)</span></p>
          <p style="margin:8px 0 0;opacity:0.9">Then <strong>₹25,000 / month</strong> maintenance (API + same three roles).</p>
          <p style="margin:12px 0 0"><a href="../docs/developer-cost-estimates.html" style="color:#f0c14b;font-weight:600">Open cost &amp; timeline (simple + detailed) →</a></p>
        </div>
        <div class="phase-cards">
          <div class="phase-card"><h4>Week 1</h4><p class="muted">Login, clients, kundli + dosha, chart, IIS setup.</p></div>
          <div class="phase-card"><h4>Week 2–3</h4><p class="muted">Match, panchang, muhurt, reports, worksheets, utilities.</p></div>
          <div class="phase-card"><h4>Week 4</h4><p class="muted">K.P. &amp; transits, testing, handoff.</p></div>
        </div>
        <p class="muted" style="margin-top:14px">Client view: one fixed price, one month. Prototype uses mock data only.</p>
      </div>`);
  }

  function renderKpTiming() {
    return moduleShell(
      "Time Sensitivity K.P.",
      `<p>Current ruling planets (mock) for <strong>${esc(client().name)}</strong> at query time.</p>
       <table class="data"><thead><tr><th>Level</th><th>Planet</th><th>Significators</th></tr></thead>
       <tbody>
         <tr><td>Day</td><td>Venus</td><td>2, 7, 11</td></tr>
         <tr><td>Asc Star</td><td>Rahu</td><td>1, 10, 11</td></tr>
         <tr><td>Moon Star</td><td>Mercury</td><td>3, 6, 10</td></tr>
         <tr><td>Lagna Sub</td><td>Jupiter</td><td>5, 9, 11</td></tr>
       </tbody></table>
       <p class="muted">Favourable window today: 10:40–12:05 (dummy).</p>`,
      "kp"
    );
  }

  function renderDataForms() {
    return moduleShell(
      "Data Entry Forms",
      `<div class="form-grid">
        <div class="field"><label>Form Type</label><select><option>Birth Details</option><option>Marriage Bio</option><option>Prashna</option></select></div>
        <div class="field"><label>Template</label><select><option>Standard A4</option><option>Compact</option></select></div>
        <div class="field span-2"><label>Notes</label><textarea rows="3">Pre-filled dummy form for rapid client intake.</textarea></div>
      </div>`,
      "forms"
    );
  }

  function renderLSRD() {
    return moduleShell(
      "LSRD Clock",
      `<div class="stat-row">
        <div class="stat-card"><div class="label">Lagna</div><div class="value">Aq</div></div>
        <div class="stat-card"><div class="label">Sun</div><div class="value">Sg</div></div>
        <div class="stat-card"><div class="label">Rahu</div><div class="value">Aq</div></div>
        <div class="stat-card"><div class="label">Day</div><div class="value">Fr</div></div>
      </div>
      <p>Live LSRD-style ruling clock (static mock). Updates in production via transit API.</p>`,
      "lsrd"
    );
  }

  function moduleReportHtml(module) {
    const c = client();
    const doshaRows = M.doshas
      .map((d) => `<tr><td>${esc(d.name)}</td><td>${esc(d.status)}</td><td>${esc(d.note)}</td></tr>`)
      .join("");
    const map = {
      match: `<h3>Compatibility Report</h3><p>${esc(M.matchMaking.conclusion)}</p><p>Score <strong>${M.matchMaking.total}/${M.matchMaking.max}</strong> · ${esc(M.matchMaking.boy)} × ${esc(M.matchMaking.girl)}</p>
        <table><thead><tr><th>Guna</th><th>Score</th><th>Max</th></tr></thead><tbody>${M.matchMaking.gunas.map((g) => `<tr><td>${esc(g.name)}</td><td>${g.score}</td><td>${g.max}</td></tr>`).join("")}</tbody></table>`,
      gems: `<h3>Gem Recommendation Report</h3><p>For <strong>${esc(c.name)}</strong></p><table><thead><tr><th>Planet</th><th>Gem</th><th>Day</th></tr></thead><tbody>${M.gems.map((g) => `<tr><td>${esc(g.planet)}</td><td>${esc(g.gem)}</td><td>${esc(g.day)}</td></tr>`).join("")}</tbody></table>`,
      numero: `<h3>Numerology Report</h3><p>${esc(M.numerology.forecast)}</p><p>Name ${M.numerology.nameNumber} · Destiny ${M.numerology.destiny} · Soul ${M.numerology.soul}</p>`,
      lal: `<h3>Lal Kitab Report</h3><table><thead><tr><th>House</th><th>Planet</th><th>Remedy</th></tr></thead><tbody>${M.lalKitab.map((r) => `<tr><td>${r.house}</td><td>${esc(r.planet)}</td><td>${esc(r.remedy)}</td></tr>`).join("")}</tbody></table>`,
      panchang: `<h3>Panchang Report — ${esc(M.panchang.date)}</h3><p>Tithi ${esc(M.panchang.tithi)} · Nakshatra ${esc(M.panchang.nakshatra)} · Yoga ${esc(M.panchang.yoga)}</p><p>Rahu Kaal ${M.panchang.rahukaal} · Abhijit ${M.panchang.abhijit}</p>`,
      muhurt: `<h3>Muhurt Shortlist</h3><table><thead><tr><th>Event</th><th>Window</th><th>Score</th></tr></thead><tbody>${M.muhurt.map((m) => `<tr><td>${esc(m.event)}</td><td>${esc(m.window)}</td><td>${esc(m.score)}</td></tr>`).join("")}</tbody></table>`,
      kp: `<h3>K.P. Report — ${esc(c.name)}</h3>${M.reportContent.kpconcise.html}`,
      transit: `<h3>Transit Report</h3><table><thead><tr><th>Planet</th><th>Move</th><th>Date</th><th>Effect</th></tr></thead><tbody>${M.transits.map((t) => `<tr><td>${esc(t.planet)}</td><td>${esc(t.from)} → ${esc(t.to)}</td><td>${esc(t.date)}</td><td>${esc(t.effect)}</td></tr>`).join("")}</tbody></table>`,
      ws: `<h3>Worksheet Report — ${esc(c.name)}</h3>${M.reportContent.ashtak.html}${M.reportContent.shodash.html}`,
      personal: `<h3>Personal Chart Report</h3>${M.reportContent.rasi.html}`,
      baby: `<h3>Baby Name Suggestions</h3><table><thead><tr><th>Name</th><th>Meaning</th><th>Rashi</th></tr></thead><tbody>${M.babyNames.map((b) => `<tr><td>${esc(b.name)}</td><td>${esc(b.meaning)}</td><td>${esc(b.rashi)}</td></tr>`).join("")}</tbody></table>`,
      bio: `<h3>Bio-Rhythm Report</h3><table><thead><tr><th>Cycle</th><th>Value</th><th>Phase</th></tr></thead><tbody>${M.bioRhythms.map((b) => `<tr><td>${esc(b.cycle)}</td><td>${b.value}%</td><td>${esc(b.phase)}</td></tr>`).join("")}</tbody></table>`,
      biodata: `<h3>Marriage BioData</h3><p>${esc(c.name)} · ${c.dob.d}/${c.dob.m}/${c.dob.y} · ${esc(c.place)}</p><p>Father: ${esc(c.father)} · Mother: ${esc(c.mother)}</p>`,
      cal: `<h3>Calendar Extract</h3><p>July 2026 lunar highlights (dummy) for ${esc(c.place)}.</p>`,
      forms: `<h3>Data Form Printout</h3><p>Intake form for ${esc(c.name)}.</p>`,
      lsrd: `<h3>LSRD Snapshot</h3><p>Lagna Aquarius · Sun Sagittarius · Rahu Aquarius · Day Friday.</p>`,
      dosha: `<h3>Dosha Analysis — ${esc(c.name)}</h3><table><thead><tr><th>Dosha</th><th>Status</th><th>Note</th></tr></thead><tbody>${doshaRows}</tbody></table>${M.reportContent.dosh.html}`,
      shodash: `<h3>Shodashvarga Report — ${esc(c.name)}</h3>${M.reportContent.shodash.html}`,
    };
    return map[module] || `<h3>Module Report</h3><p>Dummy report for <strong>${esc(c.name)}</strong>.</p><p class="muted">Module key: ${esc(module || "general")}</p>${M.reportContent.param.html}`;
  }

  function showModuleReport(module, print) {
    const html = moduleReportHtml(module);
    state.modal = `
      <div class="modal-backdrop" id="modal-back">
        <div class="modal" style="width:min(720px,100%);max-height:80vh;overflow:auto">
          <h3>${print ? esc(t("printPreview")) : esc(t("generatedReport"))}</h3>
          <div class="report-pane" style="max-height:none;border:0;padding:0">${html}</div>
          <div class="action-bar">
            <button type="button" class="btn btn-primary" data-action="open-custom-report" data-module="${esc(module)}">${esc(t("openInViewer"))}</button>
            ${print ? `<button type="button" class="btn btn-maroon" onclick="window.print()">${esc(t("print"))}</button>` : ""}
            <button type="button" class="btn btn-ghost" id="modal-close">${esc(t("close"))}</button>
          </div>
        </div>
      </div>`;
    render();
  }

  function runAgent(agentId) {
    const agent = (M.agents || []).find((a) => a.id === agentId);
    if (!agent) return;
    state.agentChatMessages.push({ role: "user", text: `Start ${agent.name}` });
    if (agent.action === "full-report") {
      state.agentChatMessages.push({ role: "agent", text: M.agentReplies.report });
      state.modal = null;
      go("report-viewer", { reportMode: "all" });
      toast(t("fullReportGen"));
      return;
    }
    if (agent.action === "report") {
      const key = agent.module || "ws";
      state.agentChatMessages.push({
        role: "agent",
        text: M.agentReplies[key] || M.agentReplies.default,
      });
      go(agent.screen);
      showModuleReport(key, false);
      return;
    }
    state.agentChatMessages.push({
      role: "agent",
      text: M.agentReplies.kundli || M.agentReplies.default,
    });
    const meta = agentMeta(agent);
    go(agent.screen);
    toast(t("agentReady", { name: meta.name }));
  }

  function replyToChat(q) {
    const qLower = (q || "").toLowerCase();
    let reply = M.agentReplies.default;
    let follow;
    if (/kundli|कुंडली|ಜಾತಕ|horoscope|chart/.test(qLower)) {
      reply = M.agentReplies.kundli;
      follow = () => go("horoscopes");
    } else if (/match|guna|गुण|ಗುಣ|compat/.test(qLower)) {
      reply = M.agentReplies.match;
      follow = () => {
        go("matchmaking");
        showModuleReport("match", false);
      };
    } else if (/panchang|पंचांग|ಪಂಚಾಂಗ|tithi/.test(qLower)) {
      reply = M.agentReplies.panchang;
      follow = () => {
        go("panchang");
        showModuleReport("panchang", false);
      };
    } else if (/dosha|दोष|ದೋಷ|mangal|kaal/.test(qLower)) {
      reply = M.agentReplies.dosha;
      follow = () => {
        go("instant-chart");
        showModuleReport("dosha", false);
      };
    } else if (/\bkp\b|के\.?पी|ಕೆ\.?ಪಿ|cusp|prashna/.test(qLower)) {
      reply = M.agentReplies.kp;
      follow = () => go("kp-cusps");
    } else if (/report|रिपोर्ट|ವರದಿ|print|generat/.test(qLower)) {
      reply = M.agentReplies.report;
      follow = () => go("report-viewer", { reportMode: "all" });
    }
    state.agentChatMessages.push({ role: "user", text: q });
    state.agentChatMessages.push({ role: "agent", text: reply });
    state.agentChatOpen = true;
    render();
    if (follow) setTimeout(follow, 80);
  }

  function showEmailModal() {
    const c = client();
    state.modal = `
      <div class="modal-backdrop" id="modal-back">
        <div class="modal">
          <h3>E-Mail Report (Mock)</h3>
          <div class="field"><label>To</label><input value="client@example.com" /></div>
          <div class="field"><label>Subject</label><input value="Horoscope Report — ${esc(c.name)}" /></div>
          <div class="field"><label>Body</label><textarea rows="4">Please find attached the kundli analysis for ${esc(c.name)}. (Dummy email)</textarea></div>
          <div class="action-bar">
            <button class="btn btn-primary" id="modal-send">Send</button>
            <button class="btn btn-ghost" id="modal-close">Cancel</button>
          </div>
        </div>
      </div>`;
    render();
  }

  const SCREEN_MAP = {
    login: renderLogin,
    dashboard: renderDashboard,
    horoscopes: renderHoroscopes,
    analysis: renderAnalysis,
    "report-viewer": renderReportViewer,
    "instant-chart": renderInstantChart,
    matchmaking: renderMatchmaking,
    gemstones: renderGemstones,
    numerology: renderNumerology,
    lalkitab: renderLalKitab,
    panchang: renderPanchang,
    muhurt: renderMuhurt,
    "kp-prashna": renderKpPrashna,
    "kp-cusps": renderKpCusps,
    "kp-rectification": () => renderKpGeneric("Rectification", "<p class=\"muted\">Birth time rectification worksheet (dummy events).</p>"),
    "kp-predictions": () => renderKpGeneric("K.P. Predictions", "<p class=\"muted\">Significator-based prediction summary.</p>"),
    "kp-subsub": () => renderKpGeneric("Sub-Sub Lord Changes", "<p class=\"muted\">SSL change timeline (mock).</p>"),
    "kp-timing": renderKpTiming,
    "ws-horoscopes": () => renderWorksheet("Worksheet — Horoscopes", "horo"),
    "ws-matchmaking": () => renderMatchmaking(),
    "ws-prashna": () => renderKpPrashna(),
    "ws-powergraphs": () => renderWorksheet("Power Graphs", "power"),
    "ws-ashtakvarga": () => renderWorksheet("Ashtakvarga", "ashtak"),
    "ws-shodash": () => moduleShell("Shodash", M.reportContent.shodash.html, "shodash"),
    "ws-bhava": () => renderWorksheet("Bhava Kundli", "bhava"),
    "ws-balwan": () => renderKpGeneric("K.P. Balwan Karyesh", "<p class=\"muted\">Strong significators worksheet.</p>"),
    "tr-ruling": () => renderTransits("Ruling Kundli"),
    "tr-current": () => renderTransits("Current Transits"),
    "tr-yearly": () => renderTransits("Yearly Transits"),
    "tr-kp": () => renderTransits("K.P. Transits"),
    "tr-advanced": () => renderTransits("Advanced Transits"),
    "tr-vital": () => moduleShell("Vital Points", `<table class="data"><thead><tr><th>Point</th><th>Degree</th><th>Note</th></tr></thead><tbody>
      <tr><td>Asc</td><td>12° Aq 18′</td><td>Self</td></tr><tr><td>MC</td><td>04° Sc 40′</td><td>Career</td></tr>
      <tr><td>Fortune</td><td>22° Cn 10′</td><td>Part of Fortune (mock)</td></tr></tbody></table>`, "transit"),
    "tr-sarvatovedh": () => moduleShell("Sarvato-Bhadra Vedh", `<p>Vedh analysis for current Moon transit (dummy).</p><table class="data"><thead><tr><th>From</th><th>Vedh On</th><th>Result</th></tr></thead>
      <tbody><tr><td>Magha</td><td>Purva Phalguni</td><td>Caution in speech</td></tr><tr><td>Ashlesha</td><td>Hasta</td><td>Delay in paperwork</td></tr></tbody></table>`, "transit"),
    "per-power": () => renderPersonal("Power Chart", "power"),
    "per-tara": () => renderPersonal("Tara Chakra", "tara"),
    "per-rasi": () => renderPersonal("Rasi Changes", "rasi"),
    "per-sarvato": () => moduleShell("Sarvato-Bhadra Chakra", `<p class="muted">Chakra grid (simplified mock)</p><div style="display:grid;grid-template-columns:repeat(8,1fr);gap:4px">${Array.from({ length: 64 }, (_, i) => `<div style="aspect-ratio:1;background:${i % 9 === 0 ? "#f0c14b" : "#fff"};border:1px solid #d4c4a8;font-size:0.65rem;display:grid;place-items:center">${i + 1}</div>`).join("")}</div>`, "personal"),
    biodata: renderBiodata,
    dataforms: renderDataForms,
    babynames: renderBabyNames,
    biorhythms: renderBioRhythms,
    calendar: () => renderCalendar("Calendar"),
    tithicalendar: () => renderCalendar("Tithi Calendar"),
    "new-ruling": () => moduleShell("Ruling Kundli Analysis", M.reportContent.param.html + M.reportContent.dosh.html, "personal"),
    "new-lsrd": renderLSRD,
    "new-vedic": () => renderCalendar("Vedic Calendar"),
    counseling: renderCounseling,
    faq: renderFaq,
    maintenance: renderMaintenance,
    settings: renderSettings,
    roadmap: renderRoadmap,
  };

  function renderNav() {
    const nav = document.getElementById("screen-nav");
    if (!nav) return;
    if (!state.loggedIn) {
      nav.innerHTML = `<div class="nav-group-title">${esc(t("session"))}</div><button class="nav-item active" data-go="login">${esc(t("login"))}</button>`;
      return;
    }
    const groups = {};
    ALL_NAV.forEach((s) => {
      if (!groups[s.group]) groups[s.group] = [];
      groups[s.group].push(s);
    });
    nav.innerHTML = Object.entries(groups)
      .map(
        ([g, items]) =>
          `<div class="nav-group-title">${esc(groupLabel(g))}</div>` +
          items
            .map((s) => {
              const label = screenLabel(s.id, s.label);
              return `<button class="nav-item ${state.screen === s.id ? "active" : ""}" data-go="${s.id}">${esc(label)}</button>`;
            })
            .join("")
      )
      .join("");
  }

  function render() {
    const frame = document.getElementById("app-frame");
    const label = document.getElementById("top-screen-label");
    const fn = SCREEN_MAP[state.screen] || renderDashboard;
    if (!state.loggedIn) {
      state.screen = "login";
      frame.innerHTML = renderLogin();
    } else {
      frame.innerHTML = fn();
    }
    if (label) {
      const navItem = ALL_NAV.find((s) => s.id === state.screen);
      label.textContent = state.loggedIn
        ? screenLabel(state.screen, navItem?.label || state.screen)
        : t("login");
    }
    renderNav();
    bindFrame();
    if (window.AstroPreview && typeof window.AstroPreview.onRendered === "function") {
      window.AstroPreview.onRendered();
    }
    const chatBody = document.getElementById("agent-chat-body");
    if (chatBody) chatBody.scrollTop = chatBody.scrollHeight;
  }

  function bindFrame() {
    const loginForm = document.getElementById("login-form");
    if (loginForm) {
      loginForm.onsubmit = (e) => {
        e.preventDefault();
        const fd = new FormData(loginForm);
        const ok = login(fd.get("username"), fd.get("password"));
        if (!ok) {
          const err = document.getElementById("login-error");
          if (err) err.textContent = t("loginError");
        }
      };
    }

    ["login-lang", "app-lang"].forEach((id) => {
      const sel = document.getElementById(id);
      if (sel) {
        sel.onchange = () => setLang(sel.value);
      }
    });

    const costLink = document.getElementById("cost-link");
    if (costLink) costLink.textContent = t("costLink");
    const protoSub = document.getElementById("proto-sub");
    if (protoSub) protoSub.textContent = t("interactive");
    const badge = document.getElementById("badge-mock");
    if (badge) badge.textContent = "● " + t("mockBadge");
    const brand = document.getElementById("proto-brand");
    if (brand) brand.textContent = t("brand");
    const interactive = document.getElementById("proto-interactive");
    if (interactive) interactive.textContent = t("interactive");

    const logoutBtn = document.getElementById("btn-logout");
    if (logoutBtn) logoutBtn.onclick = () => logout();

    const fab = document.getElementById("agent-fab");
    if (fab) {
      fab.onclick = () => {
        state.agentChatOpen = !state.agentChatOpen;
        render();
      };
    }
    const chatClose = document.getElementById("agent-chat-close");
    if (chatClose) {
      chatClose.onclick = () => {
        state.agentChatOpen = false;
        render();
      };
    }
    const openChat = document.getElementById("open-agent-chat");
    if (openChat) {
      openChat.onclick = () => {
        state.agentChatOpen = true;
        render();
      };
    }
    const chatForm = document.getElementById("agent-chat-form");
    if (chatForm) {
      chatForm.onsubmit = (e) => {
        e.preventDefault();
        const fd = new FormData(chatForm);
        const q = String(fd.get("q") || "").trim();
        if (q) replyToChat(q);
      };
    }
  }

  // One-time delegated clicks — left blades + in-app buttons always work
  document.addEventListener("click", (e) => {
    const t = e.target.closest("[data-go]");
    if (t) {
      e.preventDefault();
      const id = t.getAttribute("data-go");
      if (id) go(id);
      return;
    }

    const agentBtn = e.target.closest("[data-agent-id]");
    if (agentBtn) {
      e.preventDefault();
      runAgent(agentBtn.getAttribute("data-agent-id"));
      return;
    }

    const clientBtn = e.target.closest("[data-select-client]");
    if (clientBtn) {
      state.selectedClientId = clientBtn.getAttribute("data-select-client");
      render();
      return;
    }

    const anal = e.target.closest("[data-analysis-tab]");
    if (anal) {
      state.analysisTab = anal.getAttribute("data-analysis-tab");
      render();
      return;
    }

    const pageBtn = e.target.closest("[data-report-page]");
    if (pageBtn) {
      state.selectedReportPage = pageBtn.getAttribute("data-report-page");
      state.reportMode = "single";
      if (state.screen === "analysis") render();
      else go("report-viewer");
      return;
    }

    const setCat = e.target.closest("[data-settings-cat]");
    if (setCat) {
      state.settingsCat = setCat.getAttribute("data-settings-cat");
      render();
      return;
    }

    const actionEl = e.target.closest("[data-action]");
    if (actionEl) {
      const action = actionEl.getAttribute("data-action");
      const mod = actionEl.getAttribute("data-module");
      if (action === "view-report") {
        state.reportMode = "single";
        go("report-viewer");
      } else if (action === "print-report") {
        state.reportMode = "all";
        go("report-viewer");
        setTimeout(() => toast(t("printReady")), 50);
      } else if (action === "view-all-pages") {
        state.reportMode = "all";
        go("report-viewer");
      } else if (action === "email") {
        showEmailModal();
      } else if (action === "save") {
        toast(t("savedMock"));
      } else if (action === "module-report") {
        showModuleReport(mod, false);
      } else if (action === "print-module") {
        showModuleReport(mod, true);
      } else if (action === "open-custom-report") {
        state.modal = null;
        go("report-viewer", {
          customHtml: moduleReportHtml(mod) + R.allPagesHtml(M),
          customTitle: "Agent / Module Pack",
        });
        toast(t("mockReportOpened"));
      }
      return;
    }

    if (e.target.id === "modal-close" || e.target.closest("#modal-close")) {
      state.modal = null;
      render();
      return;
    }
    if (e.target.id === "modal-back") {
      state.modal = null;
      render();
      return;
    }
    if (e.target.id === "modal-send" || e.target.closest("#modal-send")) {
      state.modal = null;
      toast(t("emailSent"));
      render();
    }
  });

  window.AstroApp = {
    refresh() {
      render();
    },
    enterSession(user, rows) {
      state.sessionUser = user;
      state.loggedIn = true;
      sessionStorage.setItem("astro_proto_auth", "1");
      mergeApiClients(rows || []);
      if (state.screen === "login") state.screen = "dashboard";
      render();
    },
    addApiClient(row) {
      const rest = state.apiClients.filter((item) => item.id !== row.id);
      mergeApiClients([row, ...rest]);
      state.selectedClientId = "api-" + row.id;
      state.screen = "horoscopes";
      toast(t("savedDb"));
    },
  };

  const navToggle = document.getElementById("nav-toggle");
  if (navToggle) {
    navToggle.addEventListener("click", () => {
      const shell = document.getElementById("proto-shell");
      setMobileNav(!shell?.classList.contains("nav-open"));
    });
  }
  const navClose = document.getElementById("nav-close");
  if (navClose) navClose.addEventListener("click", closeMobileNav);
  const navBackdrop = document.getElementById("nav-backdrop");
  if (navBackdrop) navBackdrop.addEventListener("click", closeMobileNav);
  window.addEventListener("resize", () => {
    if (window.innerWidth > 860) closeMobileNav();
  });

  render();
})();
