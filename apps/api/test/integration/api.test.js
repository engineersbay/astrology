import assert from "node:assert/strict";
import test from "node:test";
import request from "supertest";
import { createApp } from "../../src/app.js";
import { createMemoryStore } from "../../src/memory-store.js";
import { createUnavailableStore } from "../../src/unavailable-store.js";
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

test("GET /health does not require a login", async () => {
  const app = createApp({
    config: config(),
    store: createUnavailableStore(),
  });
  const res = await request(app).get("/health");
  assert.equal(res.status, 200);
  assert.deepEqual(res.body, { ok: true, service: "astro-office-api" });
});

test("Google sign-in rejects a bad token, an unknown email, and a missing setup", async () => {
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
  });
  const notOnboarded = await request(unknown).post("/v1/auth/google").send({ idToken: "tok" });
  assert.equal(notOnboarded.status, 403);
  assert.equal(notOnboarded.body.error, "not_onboarded");

  const noGoogle = createApp({
    config: config({ googleClientId: "" }),
    store,
    fetchImpl: tokeninfo({}),
  });
  assert.equal((await request(noGoogle).post("/v1/auth/google").send({ idToken: "tok" })).status, 503);

  const noDb = createApp({
    config: config(),
    store: createUnavailableStore(),
    fetchImpl: tokeninfo({}),
  });
  assert.equal((await request(noDb).post("/v1/auth/google").send({ idToken: "tok" })).status, 503);

  const noSecret = createApp({
    config: config({ authSecret: "" }),
    store,
    fetchImpl: tokeninfo({}),
  });
  assert.equal((await request(noSecret).post("/v1/auth/google").send({ idToken: "tok" })).status, 503);

  const broken = createApp({
    config: config(),
    store,
    fetchImpl: tokeninfo("not-json"),
  });
  assert.equal((await request(broken).post("/v1/auth/google").send({ idToken: "tok" })).status, 401);
});

test("an onboarded Gmail can sign in, then create a client that is still listed", async () => {
  const store = createMemoryStore();
  await store.ensureUser({ email: "astro@example.com", name: "Astro" });
  await store.ensureUser({ email: "other@example.com", name: "Other" });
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
  });

  const denied = await request(app).get("/v1/me");
  assert.equal(denied.status, 401);
  const garbage = await request(app).get("/v1/clients").set("Authorization", "Bearer nope");
  assert.equal(garbage.status, 401);

  const login = await request(app).post("/v1/auth/google").send({ idToken: "astro@example.com" });
  assert.equal(login.status, 200);
  assert.equal(login.body.user.email, "astro@example.com");
  const token = login.body.token;
  assert.equal((await store.findUserByEmail("astro@example.com")).googleSub, "sub-astro@example.com");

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
    .send({ name: "  Meera  ", place: " Pune ", notes: " career " });
  assert.equal(created.status, 201);
  assert.equal(created.body.client.name, "Meera");

  const otherLogin = await request(app).post("/v1/auth/google").send({ idToken: "other" });
  await request(app)
    .post("/v1/clients")
    .set("Authorization", `Bearer ${otherLogin.body.token}`)
    .send({ name: "Hidden" });

  const listed = await request(app).get("/v1/clients").set("Authorization", `Bearer ${token}`);
  assert.equal(listed.status, 200);
  assert.deepEqual(listed.body.clients.map((item) => item.name), ["Meera"]);

  const expired = signSession({ sub: 1, email: "astro@example.com" }, "test-secret", 0);
  const old = await request(app).get("/v1/me").set("Authorization", `Bearer ${expired}`);
  assert.equal(old.status, 401);
});

test("CORS allows the static site origin and a database error stays a 500", async () => {
  const store = createMemoryStore();
  await store.ensureUser({ email: "astro@example.com", name: "Astro" });
  const app = createApp({ config: config(), store, fetchImpl: tokeninfo({}) });
  const login = await request(app)
    .post("/v1/auth/google")
    .set("Origin", "http://localhost:5175")
    .send({ idToken: "tok" });
  // tokeninfo above does not match this test's fetch — login uses tokeninfo({}) which fails aud.
  // Sign in with a dedicated app instead.
  assert.equal(login.status, 401);
  assert.equal(login.headers["access-control-allow-origin"], "http://localhost:5175");

  const preflight = await request(app).options("/v1/clients").set("Origin", "http://localhost:5175");
  assert.equal(preflight.status, 204);
  assert.equal(preflight.headers["access-control-allow-origin"], "http://localhost:5175");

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
  const app = createApp({ config: config(), store });
  const token = signSession({ sub: 404, email: "gone@example.com" }, "test-secret");
  const res = await request(app).get("/v1/me").set("Authorization", `Bearer ${token}`);
  assert.equal(res.status, 401);
});
