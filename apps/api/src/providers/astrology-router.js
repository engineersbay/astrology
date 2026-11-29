import { CAPABILITIES, CAPABILITY_METHODS, unsupported } from "./astrology-capabilities.js";
import { assertBirth } from "./astrology-prokerala.js";

/**
 * Routes each capability to the first adapter that advertises it.
 * Mock vendors are never preferred over non-mock when both claim a capability
 * if ordered correctly by the factory (mock last).
 */
export function createAstrologyRouter(adapters = []) {
  const list = adapters.filter(Boolean);
  const name = list.map((a) => a.name).join("+") || "none";

  function resolve(capability) {
    for (const adapter of list) {
      if (adapter.capabilities?.[capability]) return adapter;
    }
    return null;
  }

  function capabilityMap() {
    const map = {};
    for (const cap of CAPABILITIES) {
      const adapter = resolve(cap);
      map[cap] = adapter
        ? {
            supported: true,
            vendor: adapter.name,
            live: adapter.live !== false && adapter.name !== "mock",
          }
        : { supported: false, vendor: null, live: false };
    }
    return map;
  }

  async function call(capability, methodName, args) {
    const candidates = list.filter((a) => a.capabilities?.[capability] && typeof a[methodName] === "function");
    if (candidates.length === 0) throw unsupported(capability);
    let lastErr = null;
    for (const adapter of candidates) {
      try {
        const result = await adapter[methodName](...args);
        return {
          ...result,
          provider: result?.provider || adapter.name,
          capability,
          live: adapter.live !== false && adapter.name !== "mock",
        };
      } catch (err) {
        lastErr = err;
        // Auth/validation errors should not silently fall through
        if (
          err?.code === "birth_required" ||
          err?.code === "coordinates_required" ||
          err?.code === "prokerala_auth_failed"
        ) {
          throw err;
        }
      }
    }
    throw lastErr || unsupported(capability);
  }

  const api = {
    name: `router:${name}`,
    adapters: list.map((a) => a.name),
    capabilities: capabilityMap(),
    getCapabilities() {
      return capabilityMap();
    },
  };

  for (const [cap, method] of Object.entries(CAPABILITY_METHODS)) {
    api[method] = (...args) => call(cap, method, args);
  }

  return api;
}

export function createCachingAstrologyProvider(inner, cacheStore) {
  async function cached(kind, keyPayload, loader) {
    const key = `${kind}:${JSON.stringify(keyPayload)}`;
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

  const wrap = {
    ...inner,
    name: `cache:${inner.name || "astrology"}`,
    adapters: inner.adapters,
  };
  for (const [cap, method] of Object.entries(CAPABILITY_METHODS)) {
    const original = inner[method]?.bind(inner);
    if (!original) continue;
    wrap[method] = (...args) => {
      if (cap === "match") {
        assertBirth(args[0]);
        assertBirth(args[1]);
        return cached(cap, { a: args[0], b: args[1] }, () => original(...args));
      }
      if (["kundli", "dosha", "dasha", "ashtakvarga", "shodash", "bhava", "gemstones", "lalkitab", "kpCusps", "kpPredictions", "tara"].includes(cap)) {
        assertBirth(args[0]);
      }
      return cached(cap, args[0] ?? {}, () => original(...args));
    };
  }
  wrap.getCapabilities = () => inner.getCapabilities?.() || capabilityFromAdapter(inner);
  return wrap;
}

function capabilityFromAdapter(adapter) {
  const map = {};
  for (const cap of CAPABILITIES) {
    const on = Boolean(adapter.capabilities?.[cap]);
    map[cap] = {
      supported: on,
      vendor: on ? adapter.name : null,
      live: on && adapter.live !== false && adapter.name !== "mock",
    };
  }
  return map;
}
