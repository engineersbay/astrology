import assert from "node:assert/strict";
import test from "node:test";
import { loadConfig } from "../../src/config.js";
import { parseClientInput } from "../../src/input.js";
import { createMemoryStore } from "../../src/memory-store.js";
import { costInr, enrichUsageSummary, monthBounds } from "../../src/pricing.js";
import {
  createAstrologyProvider,
  createCachingAstrologyProvider,
  createMockAstrologyProvider,
  createProkeralaAstrologyProvider,
} from "../../src/providers/astrology.js";
import {
  createAzureOpenAiProvider,
  createLlmProvider,
  createMockLlmProvider,
} from "../../src/providers/llm.js";
import {
  authDenialCode,
  displayNameFromEmail,
  isAdmin,
  isApproved,
  isSuperAdmin,
  USER_ROLE,
  USER_STATUS,
} from "../../src/user-access.js";
import { seedPreview } from "../../src/seed-preview.js";
import { buildServer } from "../../src/server.js";

const birth = {
  name: "A",
  dob: "1990-01-15",
  tob: "10:30:00",
  lat: 19.076,
  lng: 72.8777,
  tz: "+05:30",
};

test("pricing computes INR monthly usage totals", () => {
  const bounds = monthBounds(new Date("2026-11-15T12:00:00Z"));
  assert.equal(bounds.label, "2026-11");
  assert.equal(costInr("match", 2), 50);
  const summary = enrichUsageSummary(
    [
      { userId: 1, email: "a@example.com", name: "A", eventType: "panchang", units: 3 },
      { userId: 1, email: "a@example.com", name: "A", eventType: "agent_chat", units: 1 },
      { userId: 2, email: "b@example.com", name: "B", eventType: "match", units: 1 },
    ],
    bounds,
  );
  assert.equal(summary.currency, "INR");
  assert.equal(summary.users[0].email, "b@example.com");
  assert.equal(summary.users[0].amountInr, 25);
  assert.equal(summary.totals.amountInr, 3 * 5 + 8 + 25);
});

test("user-access helpers", () => {
  assert.equal(isApproved({ status: USER_STATUS.approved }), true);
  assert.equal(isApproved({ status: USER_STATUS.pending }), false);
  assert.equal(isAdmin({ status: USER_STATUS.approved, role: USER_ROLE.admin }), true);
  assert.equal(isAdmin({ status: USER_STATUS.approved, role: USER_ROLE.superadmin }), true);
  assert.equal(isSuperAdmin({ status: USER_STATUS.approved, role: USER_ROLE.superadmin }), true);
  assert.equal(isSuperAdmin({ status: USER_STATUS.approved, role: USER_ROLE.admin }), false);
  assert.equal(isAdmin({ status: USER_STATUS.approved, role: USER_ROLE.user }), false);
  assert.equal(authDenialCode(null), "pending_approval");
  assert.equal(authDenialCode({ status: USER_STATUS.pending }), "pending_approval");
  assert.equal(authDenialCode({ status: USER_STATUS.rejected }), "access_denied");
  assert.equal(authDenialCode({ status: USER_STATUS.approved }), null);
  assert.equal(displayNameFromEmail("sandesh.salunke@example.com"), "Sandesh Salunke");
});

test("parseClientInput accepts geo fields", () => {
  assert.equal(parseClientInput({ name: "" }).error, "name_required");
  assert.equal(parseClientInput({ name: "x", lat: "nope" }).error, "lat_invalid");
  const ok = parseClientInput({
    name: " Meera ",
    place: "Pune",
    notes: "n",
    dob: "1991-01-01",
    tob: "08:00:00",
    lat: "18.5",
    lng: "73.8",
    tz: "+05:30",
  });
  assert.equal(ok.value.name, "Meera");
  assert.equal(ok.value.lat, 18.5);
});

test("mock astrology and cache", async () => {
  const store = createMemoryStore();
  const mock = createMockAstrologyProvider();
  const cached = createCachingAstrologyProvider(mock, store);
  const first = await cached.getKundli(birth);
  const second = await cached.getKundli(birth);
  assert.equal(first.cached, false);
  assert.equal(second.cached, true);
  assert.equal((await cached.getDosha(birth)).type, "dosha");
  assert.equal((await cached.getMatch(birth, { ...birth, name: "B" })).type, "match");
  assert.equal((await cached.getPanchang({ date: "2026-01-01", lat: 1, lng: 2 })).type, "panchang");
});

test("createAstrologyProvider defaults to mock and uses prokerala when configured", async () => {
  const store = createMemoryStore();
  const mockMode = createAstrologyProvider({ astrologyProvider: "mock" }, store);
  assert.match(mockMode.name, /mock/);

  let calls = 0;
  const fetchImpl = async (url, init) => {
    calls += 1;
    if (String(url).includes("/token")) {
      return {
        ok: true,
        async json() {
          return { access_token: "t", expires_in: 3600 };
        },
      };
    }
    assert.equal(init.headers.Authorization, "Bearer t");
    return {
      ok: true,
      async json() {
        return { ok: true, path: String(url) };
      },
    };
  };
  const prokerala = createAstrologyProvider(
    {
      astrologyProvider: "prokerala",
      prokeralaClientId: "id",
      prokeralaClientSecret: "secret",
    },
    store,
    fetchImpl,
  );
  const kundli = await prokerala.getKundli(birth);
  assert.equal(kundli.provider, "prokerala");
  assert.ok(calls >= 2);
});

test("prokerala provider fails on auth error", async () => {
  const provider = createProkeralaAstrologyProvider({
    clientId: "id",
    clientSecret: "secret",
    fetchImpl: async () => ({ ok: false, status: 401 }),
  });
  await assert.rejects(() => provider.getKundli(birth), /prokerala_auth_failed/);
});

test("mock and azure llm providers", async () => {
  const astrology = createMockAstrologyProvider();
  const mock = createMockLlmProvider();
  const kundliChat = await mock.chatWithTools({
    messages: [{ role: "user", content: "kundli please" }],
    astrology,
    language: "en",
  });
  assert.match(kundliChat.reply, /Mock agent/);
  assert.ok(kundliChat.toolResult);

  assert.ok(
    (
      await mock.chatWithTools({
        messages: [{ role: "user", content: "mangal dosha?" }],
        astrology,
      })
    ).toolResult,
  );
  assert.ok(
    (
      await mock.chatWithTools({
        messages: [{ role: "user", content: "guna match please" }],
        astrology,
      })
    ).toolResult,
  );
  assert.ok(
    (
      await mock.chatWithTools({
        messages: [{ role: "user", content: "today tithi panchang" }],
        astrology,
      })
    ).toolResult,
  );

  const hi = await mock.chatWithTools({
    messages: [{ role: "user", content: "hello" }],
    language: "hi",
  });
  assert.match(hi.reply, /मॉक/);

  const azure = createAzureOpenAiProvider({
    endpoint: "https://example.openai.azure.com/",
    apiKey: "key",
    deployment: "gpt-4.1-mini",
    fetchImpl: async () => ({
      ok: true,
      async json() {
        return { choices: [{ message: { content: "Azure says hi" } }] };
      },
    }),
  });
  const azureReply = await azure.chatWithTools({
    messages: [{ role: "user", content: "panchang today" }],
    astrology,
    language: "en",
    user: { name: "Astro" },
  });
  assert.equal(azureReply.reply, "Azure says hi");

  const azureKundli = await azure.chatWithTools({
    messages: [{ role: "user", content: "explain kundli" }],
    astrology,
  });
  assert.equal(azureKundli.reply, "Azure says hi");

  let capturedBody = null;
  const azureWithClient = createAzureOpenAiProvider({
    endpoint: "https://example.openai.azure.com/",
    apiKey: "key",
    deployment: "gpt-4.1-mini",
    fetchImpl: async (_url, init) => {
      capturedBody = JSON.parse(String(init.body));
      return {
        ok: true,
        async json() {
          return { choices: [{ message: { content: "Future dasha focus for Sandesh" } }] };
        },
      };
    },
  });
  const clientChat = await azureWithClient.chatWithTools({
    messages: [
      { role: "user", content: "career timing?" },
      { role: "assistant", content: "Mercury periods look busy." },
      { role: "user", content: "this is in past, i would like to see future" },
    ],
    astrology,
    clientContext: {
      name: "Sandesh Salunke",
      dob: "1990-03-14",
      tob: "06:14:00",
      place: "Ratnagiri",
      lat: 17.72,
      lng: 73.38,
      tz: "+05:30",
    },
  });
  assert.equal(clientChat.reply, "Future dasha focus for Sandesh");
  assert.equal(clientChat.clientAttached, true);
  assert.ok(capturedBody.messages.some((m) => /Sandesh Salunke/.test(m.content)));
  assert.ok(capturedBody.messages.some((m) => /CRITICAL CLOCK: Today is /.test(m.content)));
  assert.ok(capturedBody.messages.some((m) => m.role === "assistant"));
  assert.equal(capturedBody.messages.filter((m) => m.role === "user").length, 2);

  const mockClient = await mock.chatWithTools({
    messages: [{ role: "user", content: "future career" }],
    astrology,
    clientContext: {
      name: "Sandesh",
      dob: "1990-03-14",
      tob: "06:14:00",
      place: "Ratnagiri",
      lat: 17.72,
      lng: 73.38,
    },
  });
  assert.match(mockClient.reply, /Sandesh/);
  assert.equal(mockClient.clientAttached, true);

  const azureFail = createAzureOpenAiProvider({
    endpoint: "https://example.openai.azure.com",
    apiKey: "key",
    deployment: "gpt-4.1-mini",
    fetchImpl: async () => ({ ok: false, status: 500 }),
  });
  await assert.rejects(
    () => azureFail.chatWithTools({ messages: [{ role: "user", content: "hi" }] }),
    /azure_openai_failed/,
  );

  const llm = createLlmProvider({
    llmProvider: "azure",
    azureOpenAiEndpoint: "https://example.openai.azure.com",
    azureOpenAiApiKey: "key",
    azureOpenAiDeployment: "gpt-4.1-mini",
  });
  assert.equal(llm.name, "azure");
  assert.equal(createLlmProvider({ llmProvider: "mock" }).name, "mock");
});

test("prokerala match dosha panchang and request failure", async () => {
  const fetchImpl = async (url) => {
    if (String(url).includes("/token")) {
      return {
        ok: true,
        async json() {
          return { access_token: "t", expires_in: 3600 };
        },
      };
    }
    if (String(url).includes("fail")) {
      return { ok: false, status: 502 };
    }
    return {
      ok: true,
      async json() {
        return { data: true };
      },
    };
  };
  const provider = createProkeralaAstrologyProvider({
    clientId: "id",
    clientSecret: "secret",
    fetchImpl,
  });
  assert.equal((await provider.getDosha(birth)).provider, "prokerala");
  assert.equal((await provider.getMatch(birth, birth)).provider, "prokerala");
  assert.equal((await provider.getPanchang({ lat: 1, lng: 2, tz: "bad" })).provider, "prokerala");

  const failing = createProkeralaAstrologyProvider({
    clientId: "id",
    clientSecret: "secret",
    baseUrl: "https://api.prokerala.com/v2/astrology/fail",
    fetchImpl,
  });
  await assert.rejects(() => failing.getKundli(birth), /prokerala_request_failed/);
});

test("seedPreview creates admin and sample client", async () => {
  const store = createMemoryStore();
  const user = await seedPreview(store, { email: "seed@example.com", name: "Seed" });
  assert.equal(user.role, USER_ROLE.superadmin);
  assert.equal(isAdmin(user), true);
  const clients = await store.listClients(user.id);
  assert.equal(clients.length, 1);
  assert.equal(clients[0].dob, "1985-03-12");
});

test("loadConfig reads provider env", () => {
  const cfg = loadConfig({
    ASTROLOGY_PROVIDER: "prokerala",
    LLM_PROVIDER: "azure",
    PROKERALA_CLIENT_ID: "a",
    AZURE_OPENAI_ENDPOINT: "https://x",
  });
  assert.equal(cfg.astrologyProvider, "prokerala");
  assert.equal(cfg.llmProvider, "azure");
});

test("buildServer injects providers", () => {
  const { app, astrology, llm } = buildServer({
    DATABASE_URL: "memory",
    AUTH_SECRET: "secret",
    NODE_ENV: "test",
  });
  assert.ok(app);
  assert.ok(astrology);
  assert.ok(llm);
});

test("caching provider validates birth and schema can add missing columns", async () => {
  const { ensureClientColumns, ensureUserColumns } = await import("../../src/schema.js");
  const { handleError } = await import("../../src/app.js");
  const store = createMemoryStore();
  const cached = createCachingAstrologyProvider(createMockAstrologyProvider(), store);
  await assert.rejects(async () => cached.getKundli({ ...birth, dob: "" }), /birth_required/);
  await assert.rejects(
    async () => cached.getKundli({ ...birth, lat: Number.NaN }),
    /coordinates_required/,
  );

  const queries = [];
  const query = async (sql, params) => {
    queries.push({ sql, params });
    if (/information_schema/.test(sql)) return [[{ c: 0 }]];
    return [{}];
  };
  await ensureUserColumns(query);
  await ensureClientColumns(query);
  assert.ok(queries.some((q) => /ALTER TABLE users/.test(q.sql)));
  assert.ok(queries.some((q) => /ALTER TABLE clients/.test(q.sql)));

  const res = {
    headersSent: false,
    statusCode: 200,
    body: null,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(payload) {
      this.body = payload;
    },
  };
  handleError(Object.assign(new Error("x"), { code: "prokerala_auth_failed" }), {}, res, () => {});
  assert.equal(res.statusCode, 502);
  handleError(Object.assign(new Error("x"), { code: "azure_openai_failed" }), {}, res, () => {});
  assert.equal(res.statusCode, 502);
  handleError(Object.assign(new Error("x"), { code: "birth_required" }), {}, res, () => {});
  assert.equal(res.statusCode, 400);
});
