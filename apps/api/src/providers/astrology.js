import { createAstrologyApiProvider } from "./astrology-astrologyapi.js";
import { createLocalAstrologyProvider } from "./astrology-local.js";
import { createMockAstrologyProvider } from "./astrology-mock.js";
import { createProkeralaAstrologyProvider } from "./astrology-prokerala.js";
import { createAstrologyRouter, createCachingAstrologyProvider } from "./astrology-router.js";

export { createMockAstrologyProvider } from "./astrology-mock.js";
export { createProkeralaAstrologyProvider } from "./astrology-prokerala.js";
export { createLocalAstrologyProvider } from "./astrology-local.js";
export { createAstrologyApiProvider } from "./astrology-astrologyapi.js";
export { createAstrologyRouter, createCachingAstrologyProvider } from "./astrology-router.js";
export { CAPABILITIES, SCREEN_CAPABILITY } from "./astrology-capabilities.js";

function parseVendorList(config) {
  const raw = String(config.astrologyVendors || "").trim();
  if (raw) {
    return raw
      .split(",")
      .map((s) => s.trim().toLowerCase())
      .filter(Boolean);
  }
  const primary = String(config.astrologyProvider || "mock").toLowerCase();
  const fallback = String(config.astrologyFallbackProvider || "").trim().toLowerCase();
  // Backward-compatible single-vendor mock for tests
  if (primary === "mock" && !fallback) return ["mock"];
  const list = [];
  if (primary) list.push(primary);
  if (fallback && fallback !== primary) list.push(fallback);
  if (primary !== "astrologyapi" && fallback !== "astrologyapi") list.push("astrologyapi");
  if (!list.includes("local")) list.push("local");
  if (!list.includes("mock")) list.push("mock");
  return [...new Set(list)];
}

function buildAdapter(name, config, fetchImpl) {
  switch (name) {
    case "prokerala":
      if (!config.prokeralaClientId || !config.prokeralaClientSecret) return null;
      return createProkeralaAstrologyProvider({
        clientId: config.prokeralaClientId,
        clientSecret: config.prokeralaClientSecret,
        fetchImpl,
      });
    case "astrologyapi":
      // ak- trial tokens need only ASTROLOGYAPI_API_KEY; legacy keys need userId + apiKey.
      if (!config.astrologyApiKey) return null;
      if (!config.astrologyApiUserId && !String(config.astrologyApiKey).startsWith("ak-")) return null;
      return createAstrologyApiProvider({
        userId: config.astrologyApiUserId || "",
        apiKey: config.astrologyApiKey,
        fetchImpl,
        baseUrl: config.astrologyApiBaseUrl || undefined,
      });
    case "local":
      return createLocalAstrologyProvider();
    case "mock":
      return createMockAstrologyProvider();
    default:
      return null;
  }
}

/**
 * Capability-based multi-vendor factory.
 * Ordered vendors from ASTROLOGY_VENDORS (or primary+fallback+local+mock).
 */
export function createAstrologyProvider(config, cacheStore, fetchImpl = fetch) {
  const order = parseVendorList(config);
  const adapters = [];
  for (const name of order) {
    const adapter = buildAdapter(name, config, fetchImpl);
    if (adapter) adapters.push(adapter);
  }
  if (adapters.length === 0) adapters.push(createMockAstrologyProvider());

  const router = createAstrologyRouter(adapters);
  if (cacheStore?.getCalc && cacheStore?.setCalc) {
    return createCachingAstrologyProvider(router, cacheStore);
  }
  return router;
}
