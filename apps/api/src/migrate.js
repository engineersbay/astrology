/* c8 ignore file */
import path from "node:path";
import { fileURLToPath } from "node:url";
import { realCliDeps, runMigrateCli } from "./cli.js";
import { isDirectRun } from "./direct-run.js";
import { loadEnvFile } from "./env-file.js";

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../..");
loadEnvFile(path.join(repoRoot, ".env"));

if (isDirectRun(import.meta.url)) {
  runMigrateCli(process.env, realCliDeps())
    .then((code) => {
      process.exit(code);
    })
    .catch((err) => {
      console.error(err);
      process.exit(1);
    });
}
