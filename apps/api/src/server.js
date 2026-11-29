import { loadConfig } from "./config.js";
import { createApp } from "./app.js";
import { openStore } from "./open-store.js";
import { createAstrologyProvider } from "./providers/astrology.js";
import { createLlmProvider } from "./providers/llm.js";
import { seedPreview } from "./seed-preview.js";
import { mergeConfigWithSettings } from "./settings.js";

export { openStore } from "./open-store.js";

export function buildServer(env = process.env, fetchImpl = globalThis.fetch) {
  const baseConfig = loadConfig(env);
  const store = openStore(baseConfig.databaseUrl);
  const runtime = {
    config: baseConfig,
    astrology: createAstrologyProvider(baseConfig, store, fetchImpl),
    llm: createLlmProvider(baseConfig, fetchImpl),
  };

  async function refreshProviders() {
    let settingsMap = {};
    if (store.available && typeof store.getAppSettings === "function") {
      try {
        settingsMap = await store.getAppSettings();
      } catch {
        settingsMap = {};
      }
    }
    const effective = mergeConfigWithSettings(baseConfig, settingsMap);
    runtime.config = effective;
    runtime.astrology = createAstrologyProvider(effective, store, fetchImpl);
    runtime.llm = createLlmProvider(effective, fetchImpl);
    return effective;
  }

  const app = createApp({
    config: baseConfig,
    store,
    fetchImpl,
    runtime,
    refreshProviders,
  });

  return {
    app,
    config: baseConfig,
    store,
    runtime,
    refreshProviders,
    get astrology() {
      return runtime.astrology;
    },
    get llm() {
      return runtime.llm;
    },
  };
}

export async function prepareLocalMemory(config, store) {
  if (config.databaseUrl !== "memory" || !config.seedUserEmail) return false;
  await store.migrate();
  await seedPreview(store, { email: config.seedUserEmail, name: config.seedUserName });
  return true;
}

export function listen(app, port) {
  return new Promise((resolve, reject) => {
    const server = app.listen(port, "0.0.0.0", () => resolve(server));
    server.on("error", (err) => {
      server.close(() => reject(err));
    });
  });
}
