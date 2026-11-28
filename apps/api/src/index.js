/* c8 ignore file */
import path from "node:path";
import { fileURLToPath } from "node:url";
import { isDirectRun } from "./direct-run.js";
import { loadEnvFile } from "./env-file.js";
import { buildServer, listen, prepareLocalMemory } from "./server.js";

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../..");
loadEnvFile(path.join(repoRoot, ".env"));

if (isDirectRun(import.meta.url)) {
  const { app, config, store } = buildServer();
  prepareLocalMemory(config, store)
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
