import { parseCorsOrigins } from "./cors.js";

const DEV_AUTH_SECRET = "dev-only-auth-secret";

function readPort(value) {
  if (value === undefined || value === "") return 3001;
  const port = Number(value);
  if (!Number.isInteger(port) || port <= 0 || port > 65535) return 3001;
  return port;
}

export function loadConfig(env = process.env) {
  const production = env.NODE_ENV === "production";
  return {
    port: readPort(env.PORT),
    databaseUrl: env.DATABASE_URL || "",
    authSecret: env.AUTH_SECRET || (production ? "" : DEV_AUTH_SECRET),
    googleClientId: env.GOOGLE_CLIENT_ID || "",
    googleTokeninfoUrl: env.GOOGLE_TOKENINFO_URL || "https://oauth2.googleapis.com/tokeninfo",
    corsOrigins: parseCorsOrigins(env.CORS_ORIGIN || "", { devDefaults: !production }),
    seedUserEmail: String(env.SEED_USER_EMAIL || "").trim().toLowerCase(),
    seedUserName: env.SEED_USER_NAME || "Preview astrologer",
    serviceName: "astro-office-api",
    astrologyProvider: String(env.ASTROLOGY_PROVIDER || "mock").toLowerCase(),
    astrologyVendors: String(env.ASTROLOGY_VENDORS || "").trim(),
    astrologyFallbackProvider: String(env.ASTROLOGY_FALLBACK_PROVIDER || "").trim().toLowerCase(),
    prokeralaClientId: env.PROKERALA_CLIENT_ID || "",
    prokeralaClientSecret: env.PROKERALA_CLIENT_SECRET || "",
    astrologyApiUserId: env.ASTROLOGYAPI_USER_ID || "",
    astrologyApiKey: env.ASTROLOGYAPI_API_KEY || "",
    astrologyApiBaseUrl: env.ASTROLOGYAPI_BASE_URL || "",
    llmProvider: String(env.LLM_PROVIDER || "mock").toLowerCase(),
    azureOpenAiEndpoint: env.AZURE_OPENAI_ENDPOINT || "",
    azureOpenAiApiKey: env.AZURE_OPENAI_API_KEY || "",
    azureOpenAiDeployment: env.AZURE_OPENAI_DEPLOYMENT || "gpt-4.1-mini",
    azureOpenAiApiVersion: env.AZURE_OPENAI_API_VERSION || "2024-10-21",
  };
}
