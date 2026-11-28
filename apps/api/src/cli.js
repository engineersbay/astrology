import { loadConfig } from "./config.js";
import { openStore } from "./open-store.js";
import { seedPreview } from "./seed-preview.js";

export function realCliDeps() {
  return {
    loadConfig,
    openStore,
    stdout: (message) => console.log(message),
    stderr: (message) => console.error(message),
  };
}

export async function runMigrateCli(env, deps) {
  const config = deps.loadConfig(env);
  if (!config.databaseUrl) {
    deps.stderr("DATABASE_URL is required");
    return 1;
  }
  const store = deps.openStore(config.databaseUrl);
  try {
    await store.migrate();
    deps.stdout("migrated");
    return 0;
  } finally {
    if (typeof store.close === "function") await store.close();
  }
}

export async function runSeedCli(env, deps) {
  const config = deps.loadConfig(env);
  if (!config.databaseUrl) {
    deps.stderr("DATABASE_URL is required");
    return 1;
  }
  if (!config.seedUserEmail) {
    deps.stderr("SEED_USER_EMAIL is required");
    return 1;
  }
  const store = deps.openStore(config.databaseUrl);
  try {
    await store.migrate();
    const user = await seedPreview(store, {
      email: config.seedUserEmail,
      name: config.seedUserName,
    });
    deps.stdout(`seeded ${user.email}`);
    return 0;
  } finally {
    if (typeof store.close === "function") await store.close();
  }
}
