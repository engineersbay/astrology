import assert from "node:assert/strict";
import test from "node:test";
import {
  createAstrologyApiProvider,
  createAstrologyProvider,
  createLocalAstrologyProvider,
  createMockAstrologyProvider,
  createProkeralaAstrologyProvider,
} from "../../src/providers/astrology.js";
import { unsupported } from "../../src/providers/astrology-capabilities.js";
import { handleError } from "../../src/app.js";

const birth = {
  name: "A",
  dob: "1990-01-15",
  tob: "06:30:00",
  lat: 19.07,
  lng: 72.87,
  tz: "+05:30",
};

test("memory store agent chat history is scoped by client", async () => {
  const { createMemoryStore } = await import("../../src/memory-store.js");
  const store = createMemoryStore();
  await store.saveAgentChat(1, 9, [
    { role: "user", content: "career?", at: "2026-01-01T10:00:00.000Z" },
    { role: "bot", content: "Mercury dasha", at: "2026-01-01T10:00:01.000Z" },
  ]);
  const a = await store.getAgentChat(1, 9);
  assert.equal(a.messages.length, 2);
  const b = await store.getAgentChat(1, 10);
  assert.equal(b.messages.length, 0);
  await store.clearAgentChat(1, 9);
  assert.equal((await store.getAgentChat(1, 9)).messages.length, 0);
});

test("mock adapter covers extended capabilities", async () => {
  const mock = createMockAstrologyProvider();
  assert.equal(mock.live, false);
  assert.ok((await mock.getDasha(birth)).periods);
  assert.ok((await mock.getAshtakvarga(birth)).sav);
  assert.ok((await mock.getShodash(birth)).vargas);
  assert.ok((await mock.getBhava(birth)).houses);
  assert.ok((await mock.getMuhurt({ date: "2026-01-01", lat: 1, lng: 2 })).windows);
  assert.ok((await mock.getTransit({ date: "2026-01-01", lat: 1, lng: 2 })).planets);
  assert.ok((await mock.getGemSuggestion(birth)).primary);
  assert.ok((await mock.getNumerology({ name: "A", dob: birth.dob })).birthNumber);
  assert.ok((await mock.getLalKitab(birth)).remedies);
  assert.ok((await mock.getKpPrashna({ number: 10, birth })).significators);
  assert.ok((await mock.getKpCusps(birth)).cusps);
  assert.ok((await mock.getKpPredictions(birth)).notes);
  assert.ok((await mock.getBiorhythm({ dob: birth.dob })).physical != null);
  assert.ok((await mock.getBabyNames({ nakshatra: "Rohini", pada: 2 })).suggestions);
});

test("local adapter numerology biorhythm babynames muhurt ruling tara", async () => {
  const local = createLocalAstrologyProvider();
  const n = await local.getNumerology({ name: "Asha", dob: "1990-01-15" });
  assert.equal(n.provider, "local");
  const b = await local.getBiorhythm({ dob: "1990-01-15", date: "2026-01-01" });
  assert.ok(typeof b.physical === "number");
  const names = await local.getBabyNames({ nakshatra: "Ashwini", pada: 1 });
  assert.ok(names.suggestions.length);
  const muhurt = await local.getMuhurt({ date: "2026-01-01", lat: 19, lng: 72, event: "marriage" });
  assert.ok(muhurt.windows.length);
  const ruling = await local.getRuling({ date: "2026-01-01" });
  assert.ok(ruling.dayLord);
  const tara = await local.getTara(birth);
  assert.equal(tara.taras.length, 9);
});

test("astrologyapi adapter posts with basic auth", async () => {
  const calls = [];
  const provider = createAstrologyApiProvider({
    userId: "u",
    apiKey: "k",
    fetchImpl: async (url, init) => {
      calls.push({ url: String(url), init });
      return { ok: true, async json() { return { ok: true }; } };
    },
  });
  await provider.getKundli(birth);
  await provider.getMatch(birth, birth);
  await provider.getPanchang({ date: "2026-01-01", lat: 1, lng: 2, tz: "+05:30" });
  await provider.getAshtakvarga(birth);
  await provider.getShodash(birth);
  await provider.getBhava(birth);
  await provider.getKpCusps(birth);
  await provider.getKpPrashna({ number: 7, birth });
  await provider.getKpPredictions(birth);
  await provider.getGemSuggestion(birth);
  await provider.getLalKitab(birth);
  await provider.getTransit({ date: "2026-01-01", lat: 1, lng: 2, tz: "+05:30" });
  assert.ok(calls.length >= 10);
  assert.match(calls[0].init.headers.Authorization, /^Basic /);
  assert.ok(calls.some((c) => c.url.includes("/kp_house_cusps")));
  assert.ok(calls.some((c) => c.url.includes("/kp_house_significator")));
  assert.ok(calls.some((c) => c.url.includes("/kp_planet_significator")));
  assert.ok(calls.some((c) => c.url.includes("/kp_horoscope")));
  assert.ok(!calls.some((c) => c.url.includes("/kp_cusps")));
  assert.ok(!calls.some((c) => c.url.includes("/kp_house_significators")));

  const failing = createAstrologyApiProvider({
    userId: "u",
    apiKey: "k",
    fetchImpl: async () => ({ ok: false, status: 500 }),
  });
  await assert.rejects(() => failing.getKundli(birth), /astrologyapi_request_failed/);
});

test("astrologyapi adapter uses x-astrologyapi-key for ak- tokens", async () => {
  const calls = [];
  const provider = createAstrologyApiProvider({
    userId: "",
    apiKey: "ak-test-token",
    fetchImpl: async (url, init) => {
      calls.push({ url: String(url), init });
      return { ok: true, async json() { return { ok: true }; } };
    },
  });
  await provider.getKundli(birth);
  assert.equal(calls[0].init.headers["x-astrologyapi-key"], "ak-test-token");
  assert.equal(calls[0].init.headers.Authorization, undefined);

  const chained = createAstrologyProvider(
    {
      astrologyVendors: "astrologyapi,mock",
      astrologyApiKey: "ak-only",
      astrologyApiUserId: "",
    },
    null,
    async () => ({ ok: true, async json() { return {}; } }),
  );
  assert.ok(chained.adapters.includes("astrologyapi"));
});

test("prokerala extended endpoints and unsupported helper", async () => {
  const provider = createProkeralaAstrologyProvider({
    clientId: "id",
    clientSecret: "secret",
    fetchImpl: async (url) => {
      if (String(url).includes("/token")) {
        return { ok: true, async json() { return { access_token: "t", expires_in: 3600 }; } };
      }
      return { ok: true, async json() { return { data: true, url: String(url) }; } };
    },
  });
  assert.ok((await provider.getDasha(birth)).data);
  assert.ok((await provider.getAshtakvarga(birth)).data);
  assert.ok((await provider.getShodash(birth)).data);
  assert.ok((await provider.getBhava(birth)).data);
  assert.ok((await provider.getGemSuggestion(birth)).data);
  assert.ok((await provider.getMuhurt({ date: "2026-01-01", lat: 1, lng: 2 })).data);
  assert.ok((await provider.getTransit({ date: "2026-01-01", lat: 1, lng: 2 })).data);
  const err = unsupported("kpPrashna", "x");
  assert.equal(err.code, "capability_unsupported");
});

test("ASTROLOGY_VENDORS env list and factory astrologyapi", () => {
  const chained = createAstrologyProvider(
    {
      astrologyVendors: "astrologyapi,local,mock",
      astrologyApiUserId: "u",
      astrologyApiKey: "k",
    },
    null,
    async () => ({ ok: true, async json() { return {}; } }),
  );
  assert.ok(chained.adapters.includes("astrologyapi"));
  assert.ok(chained.adapters.includes("local"));
});

test("handleError maps capability_unsupported and astrologyapi failures", () => {
  const res = {
    headersSent: false,
    statusCode: 0,
    body: null,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(body) {
      this.body = body;
    },
  };
  handleError(Object.assign(new Error("x"), { code: "capability_unsupported", capability: "kp" }), {}, res, () => {});
  assert.equal(res.statusCode, 501);
  handleError(Object.assign(new Error("x"), { code: "astrologyapi_request_failed" }), {}, res, () => {});
  assert.equal(res.statusCode, 502);
});
