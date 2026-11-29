/** @typedef {{ name: string, dob: string, tob: string, lat: number, lng: number, tz: string, ayanamsa?: string, place?: string }} BirthInput */

export function createMockAstrologyProvider() {
  return {
    name: "mock",
    /** @param {BirthInput} birth */
    async getKundli(birth) {
      return {
        provider: "mock",
        type: "kundli",
        birth,
        chart: {
          ascendant: "Virgo",
          moonSign: "Taurus",
          sunSign: "Leo",
          planets: [
            { name: "Sun", sign: "Leo", house: 12 },
            { name: "Moon", sign: "Taurus", house: 9 },
            { name: "Mars", sign: "Aries", house: 8 },
          ],
        },
      };
    },
    /** @param {BirthInput} birth */
    async getDosha(birth) {
      return {
        provider: "mock",
        type: "dosha",
        birth,
        mangal: { present: false, severity: "none" },
        kaalSarp: { present: false },
        summary: "No major dosha flagged (mock).",
      };
    },
    /**
     * @param {BirthInput} a
     * @param {BirthInput} b
     */
    async getMatch(a, b) {
      return {
        provider: "mock",
        type: "match",
        boy: a,
        girl: b,
        total: 28,
        max: 36,
        ashtakoot: [
          { name: "Varna", score: 1, max: 1 },
          { name: "Vashya", score: 2, max: 2 },
          { name: "Tara", score: 3, max: 3 },
          { name: "Yoni", score: 3, max: 4 },
          { name: "Graha Maitri", score: 4, max: 5 },
          { name: "Gana", score: 5, max: 6 },
          { name: "Bhakoot", score: 6, max: 7 },
          { name: "Nadi", score: 4, max: 8 },
        ],
        verdict: "Compatible (mock)",
      };
    },
    async getPanchang({ date, lat, lng, tz }) {
      return {
        provider: "mock",
        type: "panchang",
        date: date || new Date().toISOString().slice(0, 10),
        lat,
        lng,
        tz: tz || "+05:30",
        tithi: "Shukla Paksha Tritiya",
        nakshatra: "Rohini",
        yoga: "Siddha",
        karana: "Taitila",
        sunrise: "06:12",
        sunset: "18:24",
      };
    },
  };
}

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

function cacheKey(kind, payload) {
  return `${kind}:${JSON.stringify(payload)}`;
}

export function createCachingAstrologyProvider(inner, cacheStore) {
  async function cached(kind, keyPayload, loader) {
    const key = cacheKey(kind, keyPayload);
    if (cacheStore?.getCalc) {
      const hit = await cacheStore.getCalc(key);
      if (hit) return { ...hit, cached: true };
    }
    const value = await loader();
    if (cacheStore?.setCalc) {
      await cacheStore.setCalc(key, inner.name || "astrology", value);
    }
    return { ...value, cached: false };
  }

  return {
    name: `cache:${inner.name || "astrology"}`,
    async getKundli(birth) {
      assertBirth(birth);
      return cached("kundli", birth, () => inner.getKundli(birth));
    },
    async getDosha(birth) {
      assertBirth(birth);
      return cached("dosha", birth, () => inner.getDosha(birth));
    },
    async getMatch(a, b) {
      assertBirth(a);
      assertBirth(b);
      return cached("match", { a, b }, () => inner.getMatch(a, b));
    },
    async getPanchang(input) {
      return cached("panchang", input, () => inner.getPanchang(input));
    },
  };
}

/**
 * Prokerala free-tier adapter. Uses OAuth client-credentials then astrology endpoints.
 * Falls back behavior is handled by caller choosing mock when credentials missing.
 */
export function createProkeralaAstrologyProvider({
  clientId,
  clientSecret,
  fetchImpl = fetch,
  tokenUrl = "https://api.prokerala.com/token",
  baseUrl = "https://api.prokerala.com/v2/astrology",
}) {
  let tokenCache = null;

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
    async getKundli(birth) {
      const data = await apiGet("/kundli", birthParams(birth));
      return { provider: "prokerala", type: "kundli", birth, data };
    },
    async getDosha(birth) {
      const data = await apiGet("/kundli/advanced", { ...birthParams(birth), la: "en" });
      return { provider: "prokerala", type: "dosha", birth, data };
    },
    async getMatch(a, b) {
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
  };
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

export function createAstrologyProvider(config, cacheStore, fetchImpl = fetch) {
  const mode = String(config.astrologyProvider || "mock").toLowerCase();
  let inner;
  if (mode === "prokerala" && config.prokeralaClientId && config.prokeralaClientSecret) {
    inner = createProkeralaAstrologyProvider({
      clientId: config.prokeralaClientId,
      clientSecret: config.prokeralaClientSecret,
      fetchImpl,
    });
  } else {
    inner = createMockAstrologyProvider();
  }
  if (cacheStore?.getCalc && cacheStore?.setCalc) {
    return createCachingAstrologyProvider(inner, cacheStore);
  }
  return inner;
}
