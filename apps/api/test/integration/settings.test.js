import assert from "node:assert/strict";
import test from "node:test";
import request from "supertest";
import { createApp } from "../../src/app.js";
import { createMemoryStore } from "../../src/memory-store.js";
import { createMockAstrologyProvider } from "../../src/providers/astrology.js";
import { createMockLlmProvider } from "../../src/providers/llm.js";
import { createAstrologyProvider } from "../../src/providers/astrology.js";
import { createLlmProvider } from "../../src/providers/llm.js";
import { mergeConfigWithSettings } from "../../src/settings.js";
import { signSession } from "../../src/tokens.js";
import { USER_ROLE, USER_STATUS } from "../../src/user-access.js";

function config(overrides = {}) {
  return {
    port: 0,
    databaseUrl: "memory",
    authSecret: "test-secret",
    googleClientId: "test-client-id",
    googleTokeninfoUrl: "https://oauth2.googleapis.com/tokeninfo",
    corsOrigins: ["http://localhost:5175"],
    seedUserEmail: "",
    seedUserName: "Astro",
    serviceName: "astro-office-api",
    astrologyProvider: "mock",
    prokeralaClientId: "env-id",
    prokeralaClientSecret: "env-secret",
    llmProvider: "mock",
    azureOpenAiEndpoint: "",
    azureOpenAiApiKey: "",
    azureOpenAiDeployment: "gpt-4.1-mini",
    azureOpenAiApiVersion: "2024-10-21",
    ...overrides,
  };
}

test("only superadmin can GET/PUT settings; admin and user get 403", async () => {
  const store = createMemoryStore();
  const base = config();
  const runtime = {
    config: base,
    astrology: createMockAstrologyProvider(),
    llm: createMockLlmProvider(),
  };
  async function refreshProviders() {
    const settingsMap = await store.getAppSettings();
    const effective = mergeConfigWithSettings(base, settingsMap);
    runtime.config = effective;
    runtime.astrology = createAstrologyProvider(effective, store);
    runtime.llm = createLlmProvider(effective);
    return effective;
  }

  const user = await store.ensureUser({
    email: "user@example.com",
    name: "User",
    status: USER_STATUS.approved,
    role: USER_ROLE.user,
  });
  const admin = await store.ensureUser({
    email: "admin@example.com",
    name: "Admin",
    status: USER_STATUS.approved,
    role: USER_ROLE.admin,
  });
  const superadmin = await store.ensureUser({
    email: "super@example.com",
    name: "Super",
    status: USER_STATUS.approved,
    role: USER_ROLE.superadmin,
  });

  const app = createApp({
    config: base,
    store,
    runtime,
    refreshProviders,
    astrology: runtime.astrology,
    llm: runtime.llm,
  });

  const userTok = signSession({ sub: user.id, email: user.email }, "test-secret");
  const adminTok = signSession({ sub: admin.id, email: admin.email }, "test-secret");
  const superTok = signSession({ sub: superadmin.id, email: superadmin.email }, "test-secret");

  const denied = await request(app).get("/v1/admin/settings").set("Authorization", `Bearer ${userTok}`);
  assert.equal(denied.status, 403);

  const adminGet = await request(app).get("/v1/admin/settings").set("Authorization", `Bearer ${adminTok}`);
  assert.equal(adminGet.status, 403);

  const listed = await request(app).get("/v1/admin/settings").set("Authorization", `Bearer ${superTok}`);
  assert.equal(listed.status, 200);
  assert.ok(Array.isArray(listed.body.items));

  const adminPut = await request(app)
    .put("/v1/admin/settings")
    .set("Authorization", `Bearer ${adminTok}`)
    .send({ ASTROLOGY_PROVIDER: "prokerala" });
  assert.equal(adminPut.status, 403);

  const saved = await request(app)
    .put("/v1/admin/settings")
    .set("Authorization", `Bearer ${superTok}`)
    .send({
      ASTROLOGY_PROVIDER: "mock",
      PROKERALA_CLIENT_ID: "override-id",
      LLM_PROVIDER: "mock",
    });
  assert.equal(saved.status, 200);
  const idItem = saved.body.items.find((i) => i.key === "PROKERALA_CLIENT_ID");
  assert.equal(idItem.value, "override-id");
  assert.equal(idItem.hasOverride, true);
  assert.equal(runtime.config.prokeralaClientId, "override-id");

  const cleared = await request(app)
    .put("/v1/admin/settings")
    .set("Authorization", `Bearer ${superTok}`)
    .send({ PROKERALA_CLIENT_ID: "" });
  assert.equal(cleared.status, 200);
  assert.equal(runtime.config.prokeralaClientId, "env-id");

  const kundli = await request(app)
    .post("/v1/charts/kundli")
    .set("Authorization", `Bearer ${superTok}`)
    .send({
      name: "Test",
      dob: "1990-01-15",
      tob: "06:30:00",
      lat: 19.07,
      lng: 72.87,
      tz: "+05:30",
    });
  assert.equal(kundli.status, 200);

  const testAstro = await request(app)
    .post("/v1/admin/settings/test-astrology")
    .set("Authorization", `Bearer ${superTok}`)
    .send({});
  assert.equal(testAstro.status, 200);
  assert.equal(testAstro.body.ok, true);

  const testLlm = await request(app)
    .post("/v1/admin/settings/test-llm")
    .set("Authorization", `Bearer ${superTok}`)
    .send({});
  assert.equal(testLlm.status, 200);
  assert.equal(testLlm.body.ok, true);

  const client = await store.createClient(superadmin.id, {
    name: "Scoped",
    place: "Pune",
    notes: "",
    dob: "1991-02-02",
    tob: "07:15:00",
    lat: 18.5,
    lng: 73.8,
  });
  const chat = await request(app)
    .post("/v1/agent/chat")
    .set("Authorization", `Bearer ${superTok}`)
    .send({
      clientId: client.id,
      messages: [{ role: "user", content: "hello" }],
    });
  assert.equal(chat.status, 200);
});

test("buildServer refreshProviders loads overrides and tolerates settings read errors", async () => {
  const { buildServer } = await import("../../src/server.js");
  const { app, store, refreshProviders, runtime } = buildServer({
    DATABASE_URL: "memory",
    AUTH_SECRET: "secret",
    NODE_ENV: "test",
    PROKERALA_CLIENT_ID: "from-env",
  });
  assert.ok(app);
  await store.setAppSettings({ PROKERALA_CLIENT_ID: "from-db" });
  await refreshProviders();
  assert.equal(runtime.config.prokeralaClientId, "from-db");

  store.getAppSettings = async () => {
    throw new Error("boom");
  };
  await refreshProviders();
  assert.equal(runtime.config.prokeralaClientId, "from-env");
});
