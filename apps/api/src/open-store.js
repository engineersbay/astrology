import { createMemoryStore } from "./memory-store.js";
import { createMysqlStore, openMysqlPool } from "./mysql-store.js";
import { createUnavailableStore } from "./unavailable-store.js";

export function openStore(databaseUrl, deps = {}) {
  if (!databaseUrl) return createUnavailableStore();
  if (databaseUrl === "memory") return createMemoryStore();
  const pool = (deps.openMysqlPool || openMysqlPool)(databaseUrl);
  return (deps.createMysqlStore || createMysqlStore)(pool);
}
