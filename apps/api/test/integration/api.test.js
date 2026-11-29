import assert from "node:assert/strict";
import test from "node:test";
import request from "supertest";
import { createApp } from "../../src/app.js";
import { createMemoryStore } from "../../src/memory-store.js";
import { createMockAstrologyProvider } from "../../src/providers/astrology.js";
import { createMockLlmProvider } from "../../src/providers/llm.js";
import { createUnavailableStore } from "../../src/unavailable-store.js";
import { USER_ROLE, USER_STATUS } from "../../src/user-access.js";
import { signSession } from "../../src/tokens.js";

const audience = "test-client-id";

function config(overrides = {}) {
  return {
    port: 0,
    databaseUrl: "memory",
    authSecret: "test-secret",
    googleClientId: audience,
    googleTokeninfoUrl: "https://oauth2.googleapis.com/tokeninfo",
    corsOrigins: ["http://localhost:5175"],
    seedUserEmail: "astro@example.com",
    seedUserName: "Astro",
    serviceName: "astro-office-api",
    astrologyProvider: "mock",
    llmProvider: "mock",
    ...overrides,
  };
}

function tokeninfo(body, status = 200) {
  return async (url) => {
    assert.match(String(url), /id_token=tok/);
    if (body === "not-json") return new Response("not-json", { status });
    return new Response(JSON.stringify(body), {
      status,
      headers: { "content-type": "application/json" },
    });
  };
}

function providers() {
  return {
    astrology: createMockAstrologyProvider(),
    llm: createMockLlmProvider(),
  };
}

test("GET /health does not require a login", async () => {
  const app = createApp({
    config: config(),
    store: createUnavailableStore(),
    ...providers(),
  });
  const res = await request(app).get("/health");
  assert.equal(res.status, 200);
  assert.equal(res.body.ok, true);
  assert.equal(res.body.service, "astro-office-api");
});

test("Google sign-in rejects a bad token and missing setup; unknown emails become pending", async () => {
  const store = createMemoryStore();
  const app = createApp({
    config: config(),
    store,
    fetchImpl: tokeninfo({
      aud: "someone-else",
      sub: "sub-1",
      email: "astro@example.com",
      email_verified: true,
    }),
    ...providers(),
  });

  const missing = await request(app).post("/v1/auth/google").send({});
  assert.equal(missing.status, 400);
  assert.equal(missing.body.error, "id_token_required");

  const badAud = await request(app).post("/v1/auth/google").send({ idToken: "tok" });
  assert.equal(badAud.status, 401);

  const unknown = createApp({
    config: config(),
    store,
    fetchImpl: tokeninfo({
      aud: audience,
      sub: "sub-1",
      email: "missing@example.com",
      email_verified: true,
    }),
    ...providers(),
  });
  const pending = await request(unknown).post("/v1/auth/google").send({ idToken: "tok" });
  assert.equal(pending.status, 403);
  assert.equal(pending.body.error, "pending_approval");
  assert.equal((await store.findUserByEmail("missing@example.com")).status, USER_STATUS.pending);

  const noGoogle = createApp({
    config: config({ googleClientId: "" }),
    store,
    fetchImpl: tokeninfo({}),
    ...providers(),
  });
  assert.equal((await request(noGoogle).post("/v1/auth/google").send({ idToken: "tok" })).status, 503);

  const noDb = createApp({
    config: config(),
    store: createUnavailableStore(),
    fetchImpl: tokeninfo({}),
    ...providers(),
  });
  assert.equal((await request(noDb).post("/v1/auth/google").send({ idToken: "tok" })).status, 503);

  const noSecret = createApp({
    config: config({ authSecret: "" }),
    store,
    fetchImpl: tokeninfo({}),
    ...providers(),
  });
  assert.equal((await request(noSecret).post("/v1/auth/google").send({ idToken: "tok" })).status, 503);

  const broken = createApp({
    config: config(),
    store,
    fetchImpl: tokeninfo("not-json"),
    ...providers(),
  });
  assert.equal((await request(broken).post("/v1/auth/google").send({ idToken: "tok" })).status, 401);
});

test("an approved Gmail can sign in, create a geo client, and use calc routes", async () => {
  const store = createMemoryStore();
  await store.ensureUser({
    email: "astro@example.com",
    name: "Astro",
    status: USER_STATUS.approved,
    role: USER_ROLE.admin,
  });
  await store.ensureUser({
    email: "other@example.com",
    name: "Other",
    status: USER_STATUS.approved,
    role: USER_ROLE.user,
  });
  const app = createApp({
    config: config(),
    store,
    fetchImpl: async (url) => {
      const idToken = new URL(url).searchParams.get("id_token");
      const email = idToken === "other" ? "other@example.com" : "astro@example.com";
      return new Response(
        JSON.stringify({
          aud: audience,
          sub: `sub-${email}`,
          email,
          email_verified: "true",
        }),
        { status: 200, headers: { "content-type": "application/json" } },
      );
    },
    ...providers(),
  });

  const denied = await request(app).get("/v1/me");
  assert.equal(denied.status, 401);
  const garbage = await request(app).get("/v1/clients").set("Authorization", "Bearer nope");
  assert.equal(garbage.status, 401);

  const login = await request(app).post("/v1/auth/google").send({ idToken: "astro@example.com" });
  assert.equal(login.status, 200);
  assert.equal(login.body.user.email, "astro@example.com");
  assert.equal(login.body.user.role, USER_ROLE.admin);
  const token = login.body.token;

  const me = await request(app).get("/v1/me").set("Authorization", `Bearer ${token}`);
  assert.equal(me.status, 200);
  assert.equal(me.body.user.name, "Astro");

  const badClient = await request(app)
    .post("/v1/clients")
    .set("Authorization", `Bearer ${token}`)
    .send({ name: "   " });
  assert.equal(badClient.status, 400);

  const created = await request(app)
    .post("/v1/clients")
    .set("Authorization", `Bearer ${token}`)
    .send({
      name: "  Meera  ",
      place: " Pune ",
      notes: " career ",
      dob: "1991-04-02",
      tob: "09:30:00",
      lat: 18.52,
      lng: 73.85,
      tz: "+05:30",
    });
  assert.equal(created.status, 201);
  assert.equal(created.body.client.name, "Meera");
  assert.equal(created.body.client.dob, "1991-04-02");

  const kundli = await request(app)
    .post("/v1/charts/kundli")
    .set("Authorization", `Bearer ${token}`)
    .send({ clientId: created.body.client.id });
  assert.equal(kundli.status, 200);
  assert.equal(kundli.body.type, "kundli");

  const dosha = await request(app)
    .post("/v1/charts/dosha")
    .set("Authorization", `Bearer ${token}`)
    .send({
      name: "Meera",
      dob: "1991-04-02",
      tob: "09:30:00",
      lat: 18.52,
      lng: 73.85,
    });
  assert.equal(dosha.status, 200);

  const match = await request(app)
    .post("/v1/match")
    .set("Authorization", `Bearer ${token}`)
    .send({
      boy: { name: "A", dob: "1990-01-01", tob: "10:00:00", lat: 19, lng: 72 },
      girl: { name: "B", dob: "1992-02-02", tob: "11:00:00", lat: 18, lng: 73 },
    });
  assert.equal(match.status, 200);
  assert.equal(match.body.type, "match");

  const panchang = await request(app)
    .get("/v1/panchang")
    .query({ date: "2026-03-01", lat: 19.07, lng: 72.87 })
    .set("Authorization", `Bearer ${token}`);
  assert.equal(panchang.status, 200);
  assert.equal(panchang.body.type, "panchang");

  const agent = await request(app)
    .post("/v1/agent/chat")
    .set("Authorization", `Bearer ${token}`)
    .send({
      messages: [{ role: "user", content: "Show kundli summary" }],
      language: "en",
      clientId: created.body.client?.id || created.body.id,
    });
  assert.equal(agent.status, 200);
  assert.ok(agent.body.reply);

  const clientId = created.body.client.id;
  const history = await request(app)
    .get("/v1/agent/history")
    .query({ clientId })
    .set("Authorization", `Bearer ${token}`);
  assert.equal(history.status, 200);
  assert.ok(history.body.messages.length >= 2);
  assert.equal(history.body.messages[0].role, "user");

  const putHistory = await request(app)
    .put("/v1/agent/history")
    .set("Authorization", `Bearer ${token}`)
    .send({
      clientId,
      messages: [
        { role: "user", content: "hello again" },
        { role: "assistant", content: "continuing for this profile" },
        { role: "user", content: "" },
      ],
    });
  assert.equal(putHistory.status, 200);
  assert.equal(putHistory.body.messages.length, 2);
  assert.equal(putHistory.body.messages[1].role, "bot");

  const reloaded = await request(app)
    .get("/v1/agent/history")
    .query({ clientId })
    .set("Authorization", `Bearer ${token}`);
  assert.equal(reloaded.body.messages[1].content, "continuing for this profile");

  const cleared = await request(app)
    .delete("/v1/agent/history")
    .query({ clientId })
    .set("Authorization", `Bearer ${token}`);
  assert.equal(cleared.status, 200);
  assert.equal(cleared.body.messages.length, 0);

  const emptyScope = await request(app).get("/v1/agent/history").set("Authorization", `Bearer ${token}`);
  assert.equal(emptyScope.status, 200);
  assert.equal(emptyScope.body.clientId, 0);

  const users = await request(app).get("/v1/admin/users").set("Authorization", `Bearer ${token}`);
  assert.equal(users.status, 200);
  assert.ok(users.body.users.length >= 2);

  const usage = await request(app).get("/v1/admin/usage").set("Authorization", `Bearer ${token}`);
  assert.equal(usage.status, 200);
  assert.equal(usage.body.currency, "INR");
  assert.ok(usage.body.period?.label);
  assert.ok(Array.isArray(usage.body.items));
  assert.ok(Array.isArray(usage.body.users));
  assert.ok(usage.body.items.some((row) => row.eventType === "panchang" && row.units >= 1 && row.amountInr > 0));
  assert.ok(usage.body.items.some((row) => row.eventType === "agent_chat" && row.units >= 1));
  assert.ok(usage.body.totals.amountInr > 0);

  const pendingUser = await store.registerPendingUser({ email: "wait@example.com", name: "Wait" });
  const approved = await request(app)
    .post(`/v1/admin/users/${pendingUser.id}/approve`)
    .set("Authorization", `Bearer ${token}`);
  assert.equal(approved.status, 200);
  assert.equal(approved.body.user.status, USER_STATUS.approved);

  const rejected = await request(app)
    .post(`/v1/admin/users/${pendingUser.id}/reject`)
    .set("Authorization", `Bearer ${token}`);
  assert.equal(rejected.status, 200);
  assert.equal(rejected.body.user.status, USER_STATUS.rejected);

  const otherLogin = await request(app).post("/v1/auth/google").send({ idToken: "other" });
  assert.equal(otherLogin.status, 200);
  const otherUsers = await request(app)
    .get("/v1/admin/users")
    .set("Authorization", `Bearer ${otherLogin.body.token}`);
  assert.equal(otherUsers.status, 403);

  const listed = await request(app).get("/v1/clients").set("Authorization", `Bearer ${token}`);
  assert.equal(listed.status, 200);
  assert.deepEqual(
    listed.body.clients.map((item) => item.name),
    ["Meera"],
  );

  const expired = signSession({ sub: 1, email: "astro@example.com" }, "test-secret", 0);
  const old = await request(app).get("/v1/me").set("Authorization", `Bearer ${expired}`);
  assert.equal(old.status, 401);
});

test("CORS allows the static site origin and a database error stays a 500", async () => {
  const store = createMemoryStore();
  await store.ensureUser({ email: "astro@example.com", name: "Astro" });
  const app = createApp({ config: config(), store, fetchImpl: tokeninfo({}), ...providers() });
  const login = await request(app)
    .post("/v1/auth/google")
    .set("Origin", "http://localhost:5175")
    .send({ idToken: "tok" });
  assert.equal(login.status, 401);
  assert.equal(login.headers["access-control-allow-origin"], "http://localhost:5175");

  const preflight = await request(app).options("/v1/clients").set("Origin", "http://localhost:5175");
  assert.equal(preflight.status, 204);
  assert.equal(preflight.headers["access-control-allow-origin"], "http://localhost:5175");
  assert.equal(preflight.headers["access-control-allow-methods"], "GET, POST, PUT, DELETE, OPTIONS");

  const settingsPreflight = await request(app)
    .options("/v1/admin/settings")
    .set("Origin", "http://localhost:5175")
    .set("Access-Control-Request-Method", "PUT");
  assert.equal(settingsPreflight.status, 204);
  assert.equal(settingsPreflight.headers["access-control-allow-origin"], "http://localhost:5175");
  assert.equal(settingsPreflight.headers["access-control-allow-methods"], "GET, POST, PUT, DELETE, OPTIONS");

  const blocked = await request(app).get("/health").set("Origin", "https://evil.example");
  assert.equal(blocked.status, 200);
  assert.equal(blocked.headers["access-control-allow-origin"], undefined);

  const raw = await request(app)
    .post("/v1/auth/google")
    .set("Content-Type", "application/json")
    .send("{");
  assert.equal(raw.status, 400);
  assert.equal(raw.body.error, "invalid_json");

  const user = await store.ensureUser({ email: "astro@example.com", name: "Astro" });
  const token = signSession({ sub: user.id, email: user.email }, "test-secret");
  store.listClients = async () => {
    throw new Error("boom");
  };
  const failed = await request(app).get("/v1/clients").set("Authorization", `Bearer ${token}`);
  assert.equal(failed.status, 500);
  assert.equal(failed.body.error, "internal");
});

test("a deleted user cannot keep using an old session", async () => {
  const store = createMemoryStore();
  const app = createApp({ config: config(), store, ...providers() });
  const token = signSession({ sub: 404, email: "gone@example.com" }, "test-secret");
  const res = await request(app).get("/v1/me").set("Authorization", `Bearer ${token}`);
  assert.equal(res.status, 401);
});

test("calc routes require birth data and admin 404s unknown users", async () => {
  const store = createMemoryStore();
  const admin = await store.ensureUser({
    email: "astro@example.com",
    name: "Astro",
    status: USER_STATUS.approved,
    role: USER_ROLE.admin,
  });
  const token = signSession({ sub: admin.id, email: admin.email }, "test-secret");
  const app = createApp({ config: config(), store, ...providers() });

  const missingBirth = await request(app)
    .post("/v1/charts/kundli")
    .set("Authorization", `Bearer ${token}`)
    .send({ name: "X" });
  assert.equal(missingBirth.status, 400);

  const missingClient = await request(app)
    .post("/v1/charts/dosha")
    .set("Authorization", `Bearer ${token}`)
    .send({ clientId: 999 });
  assert.equal(missingClient.status, 404);

  const missingUser = await request(app)
    .post("/v1/admin/users/999/approve")
    .set("Authorization", `Bearer ${token}`);
  assert.equal(missingUser.status, 404);

  const missingReject = await request(app)
    .post("/v1/admin/users/999/reject")
    .set("Authorization", `Bearer ${token}`);
  assert.equal(missingReject.status, 404);

  const client = await store.createClient(admin.id, {
    name: "NoDob",
    place: "",
    notes: "",
  });
  const noDob = await request(app)
    .post("/v1/charts/kundli")
    .set("Authorization", `Bearer ${token}`)
    .send({ clientId: client.id });
  assert.equal(noDob.status, 400);
});

test("rejected users cannot sign in", async () => {
  const store = createMemoryStore();
  await store.ensureUser({
    email: "nope@example.com",
    name: "Nope",
    status: USER_STATUS.rejected,
    role: USER_ROLE.user,
  });
  const app = createApp({
    config: config(),
    store,
    fetchImpl: tokeninfo({
      aud: audience,
      sub: "x",
      email: "nope@example.com",
      email_verified: true,
    }),
    ...providers(),
  });
  const res = await request(app).post("/v1/auth/google").send({ idToken: "tok" });
  assert.equal(res.status, 403);
  assert.equal(res.body.error, "access_denied");
});

test("agent history tolerates missing methods and save failures", async () => {
  const store = createMemoryStore();
  const user = await store.ensureUser({
    email: "hist@example.com",
    name: "Hist",
    status: USER_STATUS.approved,
    role: USER_ROLE.user,
  });
  const token = signSession({ sub: user.id, email: user.email }, "test-secret");

  // GET with no getAgentChat → empty history payload
  const bare = Object.assign(store, { getAgentChat: undefined });
  const appMissingGet = createApp({
    config: config(),
    store: bare,
    ...providers(),
  });
  const empty = await request(appMissingGet)
    .get("/v1/agent/history")
    .set("Authorization", `Bearer ${token}`);
  assert.equal(empty.status, 200);
  assert.deepEqual(empty.body.messages, []);

  // DELETE without clearAgentChat → 503
  const noClear = createMemoryStore();
  await noClear.ensureUser({
    email: "hist@example.com",
    name: "Hist",
    status: USER_STATUS.approved,
    role: USER_ROLE.user,
  });
  Object.assign(noClear, { clearAgentChat: undefined });
  const appNoClear = createApp({ config: config(), store: noClear, ...providers() });
  const denied = await request(appNoClear)
    .delete("/v1/agent/history")
    .set("Authorization", `Bearer ${token}`);
  assert.equal(denied.status, 503);

  // Chat still succeeds when saveAgentChat throws
  const flaky = createMemoryStore();
  await flaky.ensureUser({
    email: "hist@example.com",
    name: "Hist",
    status: USER_STATUS.approved,
    role: USER_ROLE.user,
  });
  flaky.saveAgentChat = async () => {
    throw new Error("persist_failed");
  };
  flaky.recordUsage = async () => {
    throw new Error("meter_failed");
  };
  const appFlaky = createApp({ config: config(), store: flaky, ...providers() });
  const chat = await request(appFlaky)
    .post("/v1/agent/chat")
    .set("Authorization", `Bearer ${token}`)
    .send({ messages: [{ role: "user", content: "hi" }] });
  assert.equal(chat.status, 200);
  assert.ok(chat.body.reply);

  // PUT without saveAgentChat → 503
  Object.assign(flaky, { saveAgentChat: undefined });
  const putDenied = await request(appFlaky)
    .put("/v1/agent/history")
    .set("Authorization", `Bearer ${token}`)
    .send({ messages: [{ role: "user", content: "x" }] });
  assert.equal(putDenied.status, 503);
});
