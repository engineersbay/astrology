const apiUrl = String(import.meta.env.VITE_API_URL || "").replace(/\/$/, "");
const googleClientId = String(import.meta.env.VITE_GOOGLE_CLIENT_ID || "").trim();

window.ASTRO_PREVIEW_CONFIG = { apiUrl, googleClientId };

let gisReady = null;
let gisInitialized = false;

function uiText(key) {
  const lang = sessionStorage.getItem("astro_proto_lang") || "en";
  const packs = window.ASTRO_I18N?.strings || {};
  const pack = packs[lang] || packs.en || {};
  return pack[key] || packs.en?.[key] || key;
}

async function api(path, options = {}) {
  const headers = { "Content-Type": "application/json" };
  if (options.auth !== false) {
    const token = sessionStorage.getItem("astro_preview_token");
    if (token) headers.Authorization = `Bearer ${token}`;
  }
  const response = await fetch(`${apiUrl}${path}`, {
    method: options.method || "GET",
    headers,
    body: options.body ? JSON.stringify(options.body) : undefined,
  });
  let payload = null;
  try {
    payload = await response.json();
  } catch {
    payload = null;
  }
  if (!response.ok) {
    const error = new Error(payload?.error || "request_failed");
    error.code = payload?.error || "request_failed";
    throw error;
  }
  return payload;
}

function authMessage(error) {
  if (error.code === "not_onboarded") return uiText("notOnboarded");
  if (error.code === "invalid_google_token") return uiText("googleFailed");
  return uiText("googleFailed");
}

function loadGis() {
  if (window.google?.accounts?.id) return Promise.resolve();
  if (!gisReady) {
    gisReady = new Promise((resolve, reject) => {
      const script = document.createElement("script");
      script.src = "https://accounts.google.com/gsi/client";
      script.async = true;
      script.onload = () => resolve();
      script.onerror = () => reject(new Error("gis"));
      document.head.appendChild(script);
    });
  }
  return gisReady;
}

async function onCredential(response) {
  const status = document.getElementById("google-signin-status");
  try {
    const body = await api("/v1/auth/google", {
      method: "POST",
      auth: false,
      body: { idToken: response.credential },
    });
    sessionStorage.setItem("astro_preview_token", body.token);
    const clients = await api("/v1/clients");
    window.AstroApp.enterSession(body.user, clients.clients || []);
  } catch (error) {
    if (status) status.textContent = authMessage(error);
  }
}

async function mountGoogleButton() {
  const slot = document.getElementById("google-signin-slot");
  if (!slot || !googleClientId) return;
  slot.innerHTML = "";
  try {
    await loadGis();
    if (!gisInitialized && window.google?.accounts?.id) {
      window.google.accounts.id.initialize({
        client_id: googleClientId,
        callback: onCredential,
      });
      gisInitialized = true;
    }
    window.google.accounts.id.renderButton(slot, {
      theme: "outline",
      size: "large",
      width: 320,
      text: "signin_with",
    });
  } catch {
    const status = document.getElementById("google-signin-status");
    if (status) status.textContent = uiText("googleLoadFailed");
  }
}

async function onPreviewSubmit(event) {
  event.preventDefault();
  const form = event.currentTarget;
  const status = document.getElementById("preview-save-error");
  const data = new FormData(form);
  try {
    const body = await api("/v1/clients", {
      method: "POST",
      body: {
        name: data.get("name"),
        place: data.get("place"),
        notes: data.get("notes"),
      },
    });
    window.AstroApp.addApiClient(body.client);
  } catch (error) {
    if (status) status.textContent = error.code === "name_required" ? uiText("name") : uiText("saveFailed");
  }
}

async function restoreSession() {
  if (!apiUrl || !sessionStorage.getItem("astro_preview_token")) return;
  try {
    const me = await api("/v1/me");
    const clients = await api("/v1/clients");
    window.AstroApp.enterSession(me.user, clients.clients || []);
  } catch {
    sessionStorage.removeItem("astro_preview_token");
  }
}

window.AstroPreview = {
  onRendered() {
    const hint = document.getElementById("google-hint");
    if (hint) hint.hidden = !googleClientId;
    const badge = document.getElementById("badge-mock");
    if (badge && apiUrl) badge.textContent = "● " + uiText("mockBadge");
    mountGoogleButton();
    const form = document.getElementById("preview-client-form");
    if (form) form.onsubmit = onPreviewSubmit;
  },
};

restoreSession().finally(() => {
  window.AstroApp?.refresh();
});
