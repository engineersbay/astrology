import assert from "node:assert/strict";
import test from "node:test";
import { realCliDeps, runMigrateCli, runSeedCli } from "../../src/cli.js";
import { createMemoryStore } from "../../src/memory-store.js";
import { createMysqlStore, openMysqlPool } from "../../src/mysql-store.js";
import { openStore } from "../../src/open-store.js";
import { SCHEMA_STATEMENTS } from "../../src/schema.js";
import { seedPreview } from "../../src/seed-preview.js";
import { buildServer, listen, prepareLocalMemory } from "../../src/server.js";
import { createUnavailableStore } from "../../src/unavailable-store.js";

test("memory store keeps a user's clients and ignores another user", async () => {
  const store = createMemoryStore();
  await store.migrate();
  await store.close();
  const user = await store.ensureUser({ email: "  A@Example.com ", name: "Asha" });
  const renamed = await store.ensureUser({ email: "a@example.com", name: "Asha K" });
  assert.equal(renamed.id, user.id);
  assert.equal(renamed.name, "Asha K");
  assert.equal(await store.findUserByEmail("missing@example.com"), null);
  assert.equal(await store.findUserById(99), null);
  await store.touchGoogleSub(99, "nope");
  await store.touchGoogleSub(user.id, "sub-1");
  assert.equal((await store.findUserById(user.id)).googleSub, "sub-1");
  assert.deepEqual(await store.listClients(user.id), []);

  const first = await store.createClient(user.id, { name: "One", place: "Pune", notes: "" });
  const second = await store.createClient(user.id, { name: "Two", place: "Jalna", notes: "n" });
  const other = await store.ensureUser({ email: "b@example.com", name: "B" });
  await store.createClient(other.id, { name: "Hidden", place: "", notes: "" });
  const listed = await store.listClients(user.id);
  assert.deepEqual(listed.map((item) => item.name), ["Two", "One"]);
  assert.equal(listed[1].id, first.id);
  assert.equal(second.place, "Jalna");
});

test("memory store records and summarizes usage per user", async () => {
  const store = createMemoryStore();
  const user = await store.ensureUser({ email: "bill@example.com", name: "Bill" });
  await store.recordUsage({ userId: user.id, eventType: "chart_kundli" });
  await store.recordUsage({ userId: user.id, eventType: "chart_kundli", units: 2 });
  await store.recordUsage({ userId: user.id, eventType: "agent_chat" });
  const summary = await store.summarizeUsage();
  assert.deepEqual(
    summary.map((row) => ({ eventType: row.eventType, units: row.units })),
    [
      { eventType: "agent_chat", units: 1 },
      { eventType: "chart_kundli", units: 3 },
    ],
  );
});

test("seedPreview inserts one sample client and does not duplicate it", async () => {
  const store = createMemoryStore();
  const user = await seedPreview(store, { email: "a@example.com", name: "Asha" });
  await seedPreview(store, { email: "a@example.com", name: "Asha" });
  const clients = await store.listClients(user.id);
  assert.equal(clients.length, 1);
  assert.equal(clients[0].name, "Aadesh Jayant Kulkarni");
  assert.equal(clients[0].place, "Jalna/MS");
});

test("unavailable store rejects every operation", async () => {
  const store = createUnavailableStore();
  assert.equal(store.available, false);
  for (const name of [
    "close",
    "migrate",
    "ensureUser",
    "registerPendingUser",
    "findUserByEmail",
    "findUserById",
    "touchGoogleSub",
    "listUsers",
    "setUserStatus",
    "getAppSettings",
    "setAppSettings",
    "listClients",
    "createClient",
    "recordUsage",
    "summarizeUsage",
    "getCalc",
    "setCalc",
    "getAgentChat",
    "saveAgentChat",
    "clearAgentChat",
  ]) {
    await assert.rejects(store[name](), /database_unavailable/);
  }
});

test("mysql store runs schema SQL and maps rows", async () => {
  const existingCol = [[{ c: 1 }]];
  const pool = scripted([
    [[]], // users table
    [[]], // clients table
    [[]], // calc_cache table
    [[]], // usage_events table
    [[]], // app_settings table
    [[]], // agent_chats table
    ...Array.from({ length: 2 }, () => existingCol), // user columns
    ...Array.from({ length: 11 }, () => existingCol), // client columns
    [{ affectedRows: 1 }],
    [[{ id: 3, email: "a@example.com", name: "Asha", google_sub: null, status: "approved", role: "admin" }]],
    [[]],
    [[{ id: 3, email: "a@example.com", name: "Asha", google_sub: "sub", status: "approved", role: "admin" }]],
    [{ affectedRows: 1 }],
    [
      [
        {
          id: 9,
          name: "Child",
          place: "Pune",
          notes: "n",
          dob: "1990-01-01",
          tob: "10:00:00",
          lat: 18.5,
          lng: 73.8,
          tz: "+05:30",
          created_at: "2026-01-01",
        },
      ],
    ],
    [{ insertId: 9 }],
    [
      [
        {
          id: 9,
          name: "Child",
          place: "Pune",
          notes: "n",
          dob: "",
          tob: "",
          lat: null,
          lng: null,
          tz: "+05:30",
          created_at: "2026-01-01",
        },
      ],
    ],
    [{ affectedRows: 1 }],
    [[{ id: 3, email: "a@example.com", name: "Asha", google_sub: "sub", status: "pending", role: "user" }]],
    [[{ id: 3, email: "a@example.com", name: "Asha", google_sub: "sub", status: "pending", role: "user" }]],
    [{ affectedRows: 1 }],
    [[{ id: 3, email: "a@example.com", name: "Asha", google_sub: "sub", status: "approved", role: "user" }]],
    [[]],
    [{ affectedRows: 1 }],
    [[{ payload_json: '{"ok":true}' }]],
    [[{ payload_json: "{not-json" }]],
    [[{ setting_key: "ASTROLOGY_PROVIDER", setting_value: "mock" }]],
    [{ affectedRows: 1 }],
    [{ affectedRows: 1 }],
    [[{ setting_key: "PROKERALA_CLIENT_ID", setting_value: "x" }]],
  ]);
  const store = createMysqlStore(pool);
  await store.migrate();
  assert.equal(pool.calls.length, SCHEMA_STATEMENTS.length + 13);
  assert.match(pool.calls[0].sql, /CREATE TABLE IF NOT EXISTS users/);
  assert.match(pool.calls[1].sql, /CREATE TABLE IF NOT EXISTS clients/);
  assert.match(pool.calls[2].sql, /CREATE TABLE IF NOT EXISTS calc_cache/);
  assert.match(pool.calls[3].sql, /CREATE TABLE IF NOT EXISTS usage_events/);
  assert.match(pool.calls[4].sql, /CREATE TABLE IF NOT EXISTS app_settings/);
  assert.match(pool.calls[5].sql, /CREATE TABLE IF NOT EXISTS agent_chats/);

  const user = await store.ensureUser({ email: " A@Example.com ", name: "Asha" });
  assert.equal(user.email, "a@example.com");
  assert.equal(user.googleSub, null);
  assert.match(pool.calls[19].sql, /ON DUPLICATE KEY UPDATE/);

  assert.equal(await store.findUserByEmail("missing@example.com"), null);
  assert.equal((await store.findUserById(3)).googleSub, "sub");
  await store.touchGoogleSub(3, "sub");
  const listed = await store.listClients(3);
  assert.equal(listed[0].name, "Child");
  assert.equal(listed[0].createdAt, "2026-01-01");
  const created = await store.createClient(3, { name: "Child", place: "Pune", notes: "n" });
  assert.equal(created.id, 9);

  const pending = await store.registerPendingUser({ email: "a@example.com", name: "Asha" });
  assert.equal(pending.status, "pending");
  const users = await store.listUsers();
  assert.equal(users[0].email, "a@example.com");
  const approved = await store.setUserStatus(3, "approved");
  assert.equal(approved.status, "approved");
  assert.equal(await store.getCalc("missing"), null);
  await store.setCalc("k1", "mock", { ok: true });
  assert.deepEqual(await store.getCalc("k1"), { ok: true });
  assert.equal(await store.getCalc("bad"), null);

  assert.deepEqual(await store.getAppSettings(), { ASTROLOGY_PROVIDER: "mock" });
  const afterSet = await store.setAppSettings({ PROKERALA_CLIENT_ID: "x", ASTROLOGY_PROVIDER: "" }, 3);
  assert.deepEqual(afterSet, { PROKERALA_CLIENT_ID: "x" });

  await store.close();
  assert.equal(pool.calls.at(-1).end, true);
});

test("openMysqlPool can build a local pool and openStore selects a backend", async () => {
  const pool = openMysqlPool("mysql://root@127.0.0.1:3306/astro_office");
  assert.equal(typeof pool.query, "function");
  await pool.end();

  const memory = openStore("memory");
  assert.equal(memory.kind, "memory");
  const missing = openStore("");
  assert.equal(missing.available, false);

  const mysql = openStore("mysql://user:p%40ss@example.com:4000/astro_office", {
    openMysqlPool(url) {
      assert.match(url, /example.com/);
      return { end() {} };
    },
    createMysqlStore(given) {
      assert.equal(typeof given.end, "function");
      return { kind: "mysql", available: true };
    },
  });
  assert.equal(mysql.kind, "mysql");
});

test("migrate and seed commands", async () => {
  const logs = [];
  const errors = [];
  const deps = {
    loadConfig(env) {
      return {
        databaseUrl: env.DATABASE_URL || "",
        seedUserEmail: env.SEED_USER_EMAIL || "",
        seedUserName: "Preview",
      };
    },
    openStore(url) {
      assert.equal(url, "memory");
      return createMemoryStore();
    },
    stdout: (message) => logs.push(message),
    stderr: (message) => errors.push(message),
  };

  assert.equal(await runMigrateCli({}, deps), 1);
  assert.match(errors[0], /DATABASE_URL/);
  assert.equal(await runMigrateCli({ DATABASE_URL: "memory" }, deps), 0);
  assert.equal(logs.at(-1), "migrated");

  assert.equal(await runSeedCli({ DATABASE_URL: "memory" }, deps), 1);
  assert.match(errors.at(-1), /SEED_USER_EMAIL/);
  assert.equal(await runSeedCli({ DATABASE_URL: "" }, deps), 1);
  assert.equal(
    await runSeedCli({ DATABASE_URL: "memory", SEED_USER_EMAIL: "a@example.com" }, deps),
    0,
  );
  assert.match(logs.at(-1), /seeded a@example.com/);

  let closed = false;
  await assert.rejects(
    runMigrateCli(
      { DATABASE_URL: "memory" },
      {
        ...deps,
        openStore: () => ({
          async migrate() {
            throw new Error("nope");
          },
          async close() {
            closed = true;
          },
        }),
      },
    ),
    /nope/,
  );
  assert.equal(closed, true);

  assert.equal(
    await runMigrateCli(
      { DATABASE_URL: "memory" },
      {
        ...deps,
        openStore: () => ({
          async migrate() {},
        }),
      },
    ),
    0,
  );
});

test("realCliDeps exposes the process helpers", () => {
  const deps = realCliDeps();
  deps.stdout("astro-cli-stdout");
  deps.stderr("astro-cli-stderr");
  assert.equal(typeof deps.loadConfig, "function");
  assert.equal(typeof deps.openStore, "function");
  assert.equal(deps.loadConfig({ NODE_ENV: "test" }).serviceName, "astro-office-api");
});

test("prepareLocalMemory seeds only the in-process memory database", async () => {
  const store = createMemoryStore();
  const skipped = await prepareLocalMemory(
    { databaseUrl: "mysql://localhost/astro", seedUserEmail: "a@example.com", seedUserName: "A" },
    store,
  );
  assert.equal(skipped, false);
  assert.equal((await store.listClients(1)).length, 0);

  const seeded = await prepareLocalMemory(
    { databaseUrl: "memory", seedUserEmail: "a@example.com", seedUserName: "Asha" },
    store,
  );
  assert.equal(seeded, true);
  const user = await store.findUserByEmail("a@example.com");
  assert.equal((await store.listClients(user.id))[0].name, "Aadesh Jayant Kulkarni");
  assert.equal(await prepareLocalMemory({ databaseUrl: "memory", seedUserEmail: "" }, store), false);
});

test("buildServer answers /health on an open port", async () => {
  const { app } = buildServer({
    NODE_ENV: "test",
    DATABASE_URL: "memory",
    AUTH_SECRET: "test-secret",
    PORT: "3001",
  });
  const server = await listen(app, 0);
  try {
    const port = server.address().port;
    const res = await fetch(`http://127.0.0.1:${port}/health`);
    const body = await res.json();
    assert.equal(res.status, 200);
    assert.equal(body.ok, true);
    assert.equal(body.service, "astro-office-api");
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});

test("listen rejects when the port is already taken", async () => {
  const first = buildServer({ NODE_ENV: "test", DATABASE_URL: "memory", AUTH_SECRET: "s" });
  const second = buildServer({ NODE_ENV: "test", DATABASE_URL: "memory", AUTH_SECRET: "s" });
  const server = await listen(first.app, 0);
  try {
    await assert.rejects(listen(second.app, server.address().port));
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});

function scripted(responses) {
  const calls = [];
  return {
    calls,
    async query(sql, params) {
      calls.push({ sql, params });
      const next = responses.shift();
      if (!next) throw new Error(`unexpected query ${sql}`);
      return next;
    },
    async end() {
      calls.push({ end: true });
    },
  };
}
