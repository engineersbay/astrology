import { emptyCapabilities } from "./astrology-capabilities.js";
import { assertBirth, normalizeTob } from "./astrology-prokerala.js";

/**
 * Second vendor: AstrologyAPI.com (VedicRishi JSON API).
 * Fills KP / Lal Kitab / extended chart gaps when credentials are set.
 * Auth:
 * - Trial / access tokens (`ak-…`): header `x-astrologyapi-key`
 * - Legacy dashboard keys: Basic Auth userId:apiKey
 */
export function usesAstrologyApiHeaderAuth(apiKey, userId) {
  const key = String(apiKey || "").trim();
  if (!key) return false;
  if (key.startsWith("ak-")) return true;
  return !String(userId || "").trim();
}

export function createAstrologyApiProvider({
  userId,
  apiKey,
  fetchImpl = fetch,
  baseUrl = "https://json.astrologyapi.com/v1",
}) {
  const capabilities = emptyCapabilities();
  Object.assign(capabilities, {
    kundli: true,
    match: true,
    panchang: true,
    ashtakvarga: true,
    kpPrashna: true,
    kpCusps: true,
    kpPredictions: true,
    lalkitab: true,
    transit: true,
    gemstones: true,
    shodash: true,
    bhava: true,
  });

  function authHeader() {
    const headers = { "Content-Type": "application/json", Accept: "application/json" };
    if (usesAstrologyApiHeaderAuth(apiKey, userId)) {
      headers["x-astrologyapi-key"] = String(apiKey).trim();
      return headers;
    }
    const token = Buffer.from(`${userId}:${apiKey}`).toString("base64");
    headers.Authorization = `Basic ${token}`;
    return headers;
  }

  async function apiPost(path, body) {
    const res = await fetchImpl(`${baseUrl}${path}`, {
      method: "POST",
      headers: authHeader(),
      body: JSON.stringify(body),
    });
    if (!res.ok) {
      const err = new Error("astrologyapi_request_failed");
      err.code = "astrologyapi_request_failed";
      err.status = res.status;
      throw err;
    }
    return res.json();
  }

  function birthBody(birth) {
    assertBirth(birth);
    const [yy, mm, dd] = String(birth.dob).split("-").map(Number);
    const [hh, min, ss] = normalizeTob(birth.tob).split(":").map(Number);
    return {
      day: dd,
      month: mm,
      year: yy,
      hour: hh,
      min,
      sec: ss || 0,
      lat: birth.lat,
      lon: birth.lng,
      tzone: tzToHours(birth.tz),
    };
  }

  return {
    name: "astrologyapi",
    live: true,
    capabilities,
    async getKundli(birth) {
      const data = await apiPost("/planets/tropical", birthBody(birth));
      return { provider: "astrologyapi", type: "kundli", birth, data };
    },
    async getMatch(a, b) {
      const data = await apiPost("/match_ashtakoot_points", {
        m_day: Number(String(a.dob).split("-")[2]),
        m_month: Number(String(a.dob).split("-")[1]),
        m_year: Number(String(a.dob).split("-")[0]),
        m_hour: Number(normalizeTob(a.tob).split(":")[0]),
        m_min: Number(normalizeTob(a.tob).split(":")[1]),
        m_lat: a.lat,
        m_lon: a.lng,
        m_tzone: tzToHours(a.tz),
        f_day: Number(String(b.dob).split("-")[2]),
        f_month: Number(String(b.dob).split("-")[1]),
        f_year: Number(String(b.dob).split("-")[0]),
        f_hour: Number(normalizeTob(b.tob).split(":")[0]),
        f_min: Number(normalizeTob(b.tob).split(":")[1]),
        f_lat: b.lat,
        f_lon: b.lng,
        f_tzone: tzToHours(b.tz),
      });
      return { provider: "astrologyapi", type: "match", boy: a, girl: b, data };
    },
    async getPanchang({ date, lat, lng, tz }) {
      const day = date || new Date().toISOString().slice(0, 10);
      const [yy, mm, dd] = day.split("-").map(Number);
      const data = await apiPost("/panchang", {
        day: dd,
        month: mm,
        year: yy,
        hour: 12,
        min: 0,
        lat,
        lon: lng,
        tzone: tzToHours(tz),
      });
      return { provider: "astrologyapi", type: "panchang", date: day, lat, lng, tz, data };
    },
    async getAshtakvarga(birth) {
      // Trial catalog uses planets + house chart as a bindu-style worksheet fallback.
      const [planets, houses] = await Promise.all([
        apiPost("/planets", birthBody(birth)),
        apiPost("/horo_chart/D1", birthBody(birth)),
      ]);
      return { provider: "astrologyapi", type: "ashtakvarga", birth, data: { planets, houses } };
    },
    async getShodash(birth) {
      const bb = birthBody(birth);
      const charts = ["D1", "D2", "D3", "D4", "D7", "D9", "D10", "D12", "D16", "D20", "D24", "D27", "D30", "D40", "D45", "D60"];
      const entries = await Promise.all(
        charts.map(async (code) => {
          try {
            const data = await apiPost(`/horo_chart/${code}`, bb);
            return [code, data];
          } catch {
            return [code, null];
          }
        }),
      );
      const vargas = Object.fromEntries(entries.filter(([, data]) => data != null));
      return { provider: "astrologyapi", type: "shodash", birth, data: { vargas, primary: vargas.D9 || null } };
    },
    async getBhava(birth) {
      const data = await apiPost("/bhav_madhya", birthBody(birth));
      return { provider: "astrologyapi", type: "bhava", birth, data };
    },
    async getTransit({ date, lat, lng, tz }) {
      const day = date || new Date().toISOString().slice(0, 10);
      const [yy, mm, dd] = day.split("-").map(Number);
      const data = await apiPost("/planets", {
        day: dd,
        month: mm,
        year: yy,
        hour: 12,
        min: 0,
        lat,
        lon: lng,
        tzone: tzToHours(tz),
      });
      return { provider: "astrologyapi", type: "transit", date: day, lat, lng, tz, data };
    },
    async getGemSuggestion(birth) {
      const data = await apiPost("/basic_gem_suggestion", birthBody(birth));
      return { provider: "astrologyapi", type: "gemstones", birth, data };
    },
    async getLalKitab(birth) {
      const data = await apiPost("/lalkitab_horoscope", birthBody(birth));
      return { provider: "astrologyapi", type: "lalkitab", birth, data };
    },
    async getKpPrashna({ number, birth }) {
      const body = birth ? birthBody(birth) : {};
      const data = await apiPost("/kp_birth_chart", { ...body, question: number || 1 });
      return { provider: "astrologyapi", type: "kpPrashna", number, birth, data };
    },
    async getKpCusps(birth) {
      const data = await apiPost("/kp_house_cusps", birthBody(birth));
      return { provider: "astrologyapi", type: "kpCusps", birth, data };
    },
    async getKpPredictions(birth) {
      const bb = birthBody(birth);
      const [houses, planets, horoscope] = await Promise.all([
        apiPost("/kp_house_significator", bb),
        apiPost("/kp_planet_significator", bb),
        apiPost("/kp_horoscope", bb),
      ]);
      return {
        provider: "astrologyapi",
        type: "kpPredictions",
        birth,
        data: { houses, planets, horoscope },
      };
    },
  };
}

function tzToHours(tz) {
  const m = /^([+-])(\d{2}):(\d{2})$/.exec(String(tz || "+05:30"));
  if (!m) return 5.5;
  const sign = m[1] === "-" ? -1 : 1;
  return sign * (Number(m[2]) + Number(m[3]) / 60);
}
