import { emptyCapabilities } from "./astrology-capabilities.js";

function assertBirth(birth) {
  if (!birth?.dob || !birth?.tob) {
    const err = new Error("birth_required");
    err.code = "birth_required";
    throw err;
  }
  if (!Number.isFinite(birth.lat) || !Number.isFinite(birth.lng)) {
    const err = new Error("coordinates_required");
    err.code = "coordinates_required";
    throw err;
  }
}

function normalizeTob(tob) {
  const t = String(tob || "12:00:00").trim();
  return t.length === 5 ? `${t}:00` : t;
}

function normalizeTz(tz) {
  const raw = String(tz || "+05:30").trim();
  if (/^[+-]\d{2}:\d{2}$/.test(raw)) return raw;
  return "+05:30";
}

/**
 * Prokerala adapter — Live for endpoints available on typical plans.
 * Extra endpoints attempted; failures surface as request errors (router can fall back).
 */
export function createProkeralaAstrologyProvider({
  clientId,
  clientSecret,
  fetchImpl = fetch,
  tokenUrl = "https://api.prokerala.com/token",
  baseUrl = "https://api.prokerala.com/v2/astrology",
}) {
  let tokenCache = null;
  const capabilities = emptyCapabilities();
  Object.assign(capabilities, {
    kundli: true,
    dosha: true,
    match: true,
    panchang: true,
    dasha: true,
    ashtakvarga: true,
    chart: true,
    muhurt: true,
    transit: true,
    // shodash/bhava/gems/kp often need higher plans — declare true and fall through on fail via router only if we wrap soft-fail; keep true for attempt
    shodash: true,
    bhava: true,
    gemstones: true,
  });

  async function getToken() {
    const now = Date.now();
    if (tokenCache && tokenCache.expiresAt > now + 30_000) return tokenCache.accessToken;
    const body = new URLSearchParams({
      grant_type: "client_credentials",
      client_id: clientId,
      client_secret: clientSecret,
    });
    const res = await fetchImpl(tokenUrl, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body,
    });
    if (!res.ok) {
      const err = new Error("prokerala_auth_failed");
      err.code = "prokerala_auth_failed";
      throw err;
    }
    const json = await res.json();
    tokenCache = {
      accessToken: json.access_token,
      expiresAt: now + Number(json.expires_in || 3600) * 1000,
    };
    return tokenCache.accessToken;
  }

  async function apiGet(path, params) {
    const token = await getToken();
    const url = new URL(`${baseUrl}${path}`);
    for (const [k, v] of Object.entries(params)) {
      if (v != null && v !== "") url.searchParams.set(k, String(v));
    }
    const res = await fetchImpl(url, {
      headers: { Authorization: `Bearer ${token}`, Accept: "application/json" },
    });
    if (!res.ok) {
      const err = new Error("prokerala_request_failed");
      err.code = "prokerala_request_failed";
      err.status = res.status;
      throw err;
    }
    return res.json();
  }

  function birthParams(birth) {
    assertBirth(birth);
    return {
      ayanamsa: birth.ayanamsa === "kp" ? 3 : 1,
      coordinates: `${birth.lat},${birth.lng}`,
      datetime: `${birth.dob}T${normalizeTob(birth.tob)}${normalizeTz(birth.tz)}`,
    };
  }

  return {
    name: "prokerala",
    live: true,
    capabilities,
    async getKundli(birth) {
      const data = await apiGet("/kundli", birthParams(birth));
      return { provider: "prokerala", type: "kundli", birth, data };
    },
    async getDosha(birth) {
      const data = await apiGet("/kundli/advanced", { ...birthParams(birth), la: "en" });
      return { provider: "prokerala", type: "dosha", birth, data };
    },
    async getMatch(a, b) {
      assertBirth(a);
      assertBirth(b);
      const data = await apiGet("/kundli-matching/advanced", {
        ayanamsa: 1,
        girl_coordinates: `${b.lat},${b.lng}`,
        girl_dob: `${b.dob}T${normalizeTob(b.tob)}${normalizeTz(b.tz)}`,
        boy_coordinates: `${a.lat},${a.lng}`,
        boy_dob: `${a.dob}T${normalizeTob(a.tob)}${normalizeTz(a.tz)}`,
      });
      return { provider: "prokerala", type: "match", boy: a, girl: b, data };
    },
    async getPanchang({ date, lat, lng, tz }) {
      const day = date || new Date().toISOString().slice(0, 10);
      const data = await apiGet("/panchang", {
        ayanamsa: 1,
        coordinates: `${lat},${lng}`,
        datetime: `${day}T12:00:00${normalizeTz(tz || "+05:30")}`,
      });
      return { provider: "prokerala", type: "panchang", date: day, lat, lng, tz, data };
    },
    async getDasha(birth) {
      const data = await apiGet("/kundli/advanced", { ...birthParams(birth), la: "en" });
      return { provider: "prokerala", type: "dasha", birth, data };
    },
    async getAshtakvarga(birth) {
      const data = await apiGet("/kundli/advanced", { ...birthParams(birth), la: "en" });
      return { provider: "prokerala", type: "ashtakvarga", birth, data };
    },
    async getShodash(birth) {
      const data = await apiGet("/chart", { ...birthParams(birth), chart_type: "south-india", chart_style: "south-india" });
      return { provider: "prokerala", type: "shodash", birth, data };
    },
    async getBhava(birth) {
      const data = await apiGet("/kundli", birthParams(birth));
      return { provider: "prokerala", type: "bhava", birth, data };
    },
    async getMuhurt({ date, lat, lng, tz }) {
      const day = date || new Date().toISOString().slice(0, 10);
      const data = await apiGet("/panchang", {
        ayanamsa: 1,
        coordinates: `${lat},${lng}`,
        datetime: `${day}T12:00:00${normalizeTz(tz || "+05:30")}`,
      });
      return { provider: "prokerala", type: "muhurt", date: day, lat, lng, tz, data };
    },
    async getTransit({ date, lat, lng, tz }) {
      const day = date || new Date().toISOString().slice(0, 10);
      const data = await apiGet("/planet-position", {
        ayanamsa: 1,
        coordinates: `${lat},${lng}`,
        datetime: `${day}T12:00:00${normalizeTz(tz || "+05:30")}`,
      });
      return { provider: "prokerala", type: "transit", date: day, lat, lng, tz, data };
    },
    async getGemSuggestion(birth) {
      const data = await apiGet("/kundli/advanced", { ...birthParams(birth), la: "en" });
      return { provider: "prokerala", type: "gemstones", birth, data };
    },
  };
}

export { assertBirth, normalizeTob, normalizeTz };
