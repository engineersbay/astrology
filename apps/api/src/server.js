import { loadConfig } from "./config.js";
import { createApp } from "./app.js";
import { openStore } from "./open-store.js";
import { seedPreview } from "./seed-preview.js";

export { openStore } from "./open-store.js";

export function buildServer(env = process.env, fetchImpl = globalThis.fetch) {
  const config = loadConfig(env);
  const store = openStore(config.databaseUrl);
  const app = createApp({ config, store, fetchImpl });
  return { app, config, store };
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
