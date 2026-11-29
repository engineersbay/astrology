export const SETTING_KEYS = [
  "ASTROLOGY_PROVIDER",
  "ASTROLOGY_VENDORS",
  "ASTROLOGY_FALLBACK_PROVIDER",
  "PROKERALA_CLIENT_ID",
  "PROKERALA_CLIENT_SECRET",
  "ASTROLOGYAPI_USER_ID",
  "ASTROLOGYAPI_API_KEY",
  "ASTROLOGYAPI_BASE_URL",
  "LLM_PROVIDER",
  "AZURE_OPENAI_ENDPOINT",
  "AZURE_OPENAI_API_KEY",
  "AZURE_OPENAI_DEPLOYMENT",
  "AZURE_OPENAI_API_VERSION",
];

export const SECRET_KEYS = new Set([
  "PROKERALA_CLIENT_SECRET",
  "ASTROLOGYAPI_API_KEY",
  "AZURE_OPENAI_API_KEY",
]);

const CONFIG_MAP = {
  ASTROLOGY_PROVIDER: "astrologyProvider",
  ASTROLOGY_VENDORS: "astrologyVendors",
  ASTROLOGY_FALLBACK_PROVIDER: "astrologyFallbackProvider",
  PROKERALA_CLIENT_ID: "prokeralaClientId",
  PROKERALA_CLIENT_SECRET: "prokeralaClientSecret",
  ASTROLOGYAPI_USER_ID: "astrologyApiUserId",
  ASTROLOGYAPI_API_KEY: "astrologyApiKey",
  ASTROLOGYAPI_BASE_URL: "astrologyApiBaseUrl",
  LLM_PROVIDER: "llmProvider",
  AZURE_OPENAI_ENDPOINT: "azureOpenAiEndpoint",
  AZURE_OPENAI_API_KEY: "azureOpenAiApiKey",
  AZURE_OPENAI_DEPLOYMENT: "azureOpenAiDeployment",
  AZURE_OPENAI_API_VERSION: "azureOpenAiApiVersion",
};

export function maskSecret(value) {
  const text = String(value || "");
  if (!text) return { set: false, masked: "", last4: "" };
  if (text.length <= 4) return { set: true, masked: "••••", last4: text };
  return { set: true, masked: `••••${text.slice(-4)}`, last4: text.slice(-4) };
}

export function mergeConfigWithSettings(baseConfig, settingsMap = {}) {
  const next = { ...baseConfig };
  for (const key of SETTING_KEYS) {
    const raw = settingsMap[key];
    if (raw == null || String(raw).trim() === "") continue;
    const field = CONFIG_MAP[key];
    if (!field) continue;
    let value = String(raw).trim();
    if (key.endsWith("_PROVIDER") && key !== "ASTROLOGY_VENDORS") value = value.toLowerCase();
    if (key === "ASTROLOGY_FALLBACK_PROVIDER") value = value.toLowerCase();
    next[field] = value;
  }
  return next;
}

export function publicSettingsView(baseConfig, settingsMap = {}) {
  const effective = mergeConfigWithSettings(baseConfig, settingsMap);
  const items = SETTING_KEYS.map((key) => {
    const override = settingsMap[key];
    const hasOverride = override != null && String(override).trim() !== "";
    const field = CONFIG_MAP[key];
    const effectiveValue = effective[field] ?? "";
    const secret = SECRET_KEYS.has(key);
    if (secret) {
      const masked = maskSecret(effectiveValue);
      return {
        key,
        secret: true,
        hasOverride,
        set: masked.set,
        masked: masked.masked,
        value: "",
      };
    }
    return {
      key,
      secret: false,
      hasOverride,
      set: Boolean(effectiveValue),
      masked: "",
      value: String(effectiveValue || ""),
    };
  });
  return { items };
}

export function sanitizeSettingsInput(body = {}) {
  const updates = {};
  for (const key of SETTING_KEYS) {
    if (!Object.prototype.hasOwnProperty.call(body, key)) continue;
    const raw = body[key];
    if (raw == null) {
      updates[key] = "";
      continue;
    }
    updates[key] = String(raw).trim();
  }
  return updates;
}
