import assert from "node:assert/strict";
import test from "node:test";
import request from "supertest";
import { createApp } from "../../src/app.js";
import { createMemoryStore } from "../../src/memory-store.js";
import { createAstrologyProvider } from "../../src/providers/astrology.js";
import { createMockLlmProvider } from "../../src/providers/llm.js";
import { signSession } from "../../src/tokens.js";
import { USER_ROLE, USER_STATUS } from "../../src/user-access.js";

test("capabilities + local numerology route", async () => {
  const store = createMemoryStore();
  const user = await store.ensureUser({
    email: "cap@example.com",
    name: "Cap",
    status: USER_STATUS.approved,
    role: USER_ROLE.user,
  });
  const astrology = createAstrologyProvider({
    astrologyProvider: "prokerala",
    prokeralaClientId: "",
    prokeralaClientSecret: "",
  });
  const app = createApp({
    config: {
      port: 0,
      databaseUrl: "memory",
      authSecret: "test-secret",
      googleClientId: "x",
      googleTokeninfoUrl: "https://oauth2.googleapis.com/tokeninfo",
      corsOrigins: [],
      seedUserEmail: "",
      seedUserName: "",
      serviceName: "astro-office-api",
      astrologyProvider: "mock",
      llmProvider: "mock",
    },
    store,
    astrology,
    llm: createMockLlmProvider(),
  });
  const token = signSession({ sub: user.id, email: user.email }, "test-secret");

  const caps = await request(app).get("/v1/astrology/capabilities").set("Authorization", `Bearer ${token}`);
  assert.equal(caps.status, 200);
  assert.equal(caps.body.capabilities.numerology.live, true);
  assert.equal(caps.body.capabilities.numerology.vendor, "local");

  const numero = await request(app)
    .post("/v1/calc/numerology")
    .set("Authorization", `Bearer ${token}`)
    .send({ name: "Asha", dob: "1990-01-15" });
  assert.equal(numero.status, 200);
  assert.equal(numero.body.provider, "local");
  assert.equal(numero.body.live, true);

  const client = await store.createClient(user.id, {
    name: "Bio",
    place: "Pune",
    notes: "",
    dob: "1990-01-15",
    tob: "06:00:00",
    lat: 18.5,
    lng: 73.8,
    gender: "female",
    fatherName: "F",
    motherName: "M",
    chartStyle: "south",
    ayanamsa: "lahiri",
    groupName: "Family",
  });
  assert.equal(client.gender, "female");
  assert.equal(client.groupName, "Family");

  const dasha = await request(app)
    .post("/v1/calc/dasha")
    .set("Authorization", `Bearer ${token}`)
    .send({ clientId: client.id });
  assert.equal(dasha.status, 200);

  const bio = await request(app)
    .post("/v1/calc/biorhythm")
    .set("Authorization", `Bearer ${token}`)
    .send({ clientId: client.id, date: "2026-01-01" });
  assert.equal(bio.status, 200);
  assert.equal(bio.body.provider, "local");

  const baby = await request(app)
    .post("/v1/calc/babynames")
    .set("Authorization", `Bearer ${token}`)
    .send({ nakshatra: "Rohini", pada: 2 });
  assert.equal(baby.status, 200);

  const muhurt = await request(app)
    .post("/v1/calc/muhurt")
    .set("Authorization", `Bearer ${token}`)
    .send({ date: "2026-01-01", lat: 19, lng: 72 });
  assert.equal(muhurt.status, 200);

  const kp = await request(app)
    .post("/v1/calc/kp/prashna")
    .set("Authorization", `Bearer ${token}`)
    .send({ number: 42, clientId: client.id });
  assert.equal(kp.status, 200);

  for (const path of [
    "/v1/calc/kundli",
    "/v1/calc/dosha",
    "/v1/calc/ashtakvarga",
    "/v1/calc/shodash",
    "/v1/calc/bhava",
    "/v1/calc/gemstones",
    "/v1/calc/lalkitab",
    "/v1/calc/kp/cusps",
    "/v1/calc/kp/predictions",
  ]) {
    const res = await request(app)
      .post(path)
      .set("Authorization", `Bearer ${token}`)
      .send({ clientId: client.id });
    assert.equal(res.status, 200, path);
  }

  const matchCalc = await request(app)
    .post("/v1/calc/match")
    .set("Authorization", `Bearer ${token}`)
    .send({ boyClientId: client.id, girlClientId: client.id });
  assert.equal(matchCalc.status, 200);

  const panchangCalc = await request(app)
    .post("/v1/calc/panchang")
    .set("Authorization", `Bearer ${token}`)
    .send({ date: "2026-01-01", lat: 19, lng: 72 });
  assert.equal(panchangCalc.status, 200);

  const transit = await request(app)
    .post("/v1/calc/transit")
    .set("Authorization", `Bearer ${token}`)
    .send({ date: "2026-01-01", lat: 19, lng: 72 });
  assert.equal(transit.status, 200);

  const ruling = await request(app)
    .post("/v1/calc/ruling")
    .set("Authorization", `Bearer ${token}`)
    .send({ date: "2026-01-01" });
  assert.equal(ruling.status, 200);

  const tara = await request(app)
    .post("/v1/calc/tara")
    .set("Authorization", `Bearer ${token}`)
    .send({ clientId: client.id });
  assert.equal(tara.status, 200);

  const denied = await request(app)
    .post("/v1/admin/maintenance/clear-cache")
    .set("Authorization", `Bearer ${token}`)
    .send({});
  assert.equal(denied.status, 403);

  const superadmin = await store.ensureUser({
    email: "super@example.com",
    name: "Super",
    status: USER_STATUS.approved,
    role: USER_ROLE.superadmin,
  });
  const superToken = signSession({ sub: superadmin.id, email: superadmin.email }, "test-secret");
  const clear = await request(app)
    .post("/v1/admin/maintenance/clear-cache")
    .set("Authorization", `Bearer ${superToken}`)
    .send({});
  assert.equal(clear.status, 200);
  assert.equal(clear.body.ok, true);
});
