/* c8 ignore file */
import path from "node:path";
import { fileURLToPath } from "node:url";
import { isDirectRun } from "./direct-run.js";
import { loadEnvFile } from "./env-file.js";
import { seedPreview } from "./seed-preview.js";
import { buildServer, listen, prepareLocalMemory } from "./server.js";

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../..");
loadEnvFile(path.join(repoRoot, ".env"));

async function prepareStore(config, store) {
  if (await prepareLocalMemory(config, store)) return;
  if (!store.available || config.databaseUrl === "memory") return;
  await store.migrate();
  if (config.seedUserEmail) {
    await seedPreview(store, { email: config.seedUserEmail, name: config.seedUserName });
  }
}

if (isDirectRun(import.meta.url)) {
  const { app, config, store, refreshProviders } = buildServer();
  prepareStore(config, store)
    .then(() => refreshProviders())
    .then(() => listen(app, config.port))
    .then((server) => {
      const address = server.address();
      console.log(`astro-office-api listening on ${address && address.port}`);
    })
    .catch((err) => {
      console.error(err);
      process.exit(1);
    });
}
