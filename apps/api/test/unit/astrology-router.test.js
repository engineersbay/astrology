import assert from "node:assert/strict";
import test from "node:test";
import { createAstrologyProvider, createAstrologyRouter, createLocalAstrologyProvider, createMockAstrologyProvider } from "../../src/providers/astrology.js";

test("router prefers first vendor with capability and falls back", async () => {
  const primary = {
    name: "primary",
    live: true,
    capabilities: { kundli: true, numerology: false },
    async getKundli(birth) {
      return { provider: "primary", birth };
    },
  };
  const local = createLocalAstrologyProvider();
  const mock = createMockAstrologyProvider();
  const router = createAstrologyRouter([primary, local, mock]);
  const caps = router.getCapabilities();
  assert.equal(caps.kundli.vendor, "primary");
  assert.equal(caps.kundli.live, true);
  assert.equal(caps.numerology.vendor, "local");
  assert.equal(caps.numerology.live, true);
  assert.equal(caps.kpPrashna.vendor, "mock");
  assert.equal(caps.kpPrashna.live, false);

  const kundli = await router.getKundli({
    name: "A",
    dob: "1990-01-01",
    tob: "06:00:00",
    lat: 1,
    lng: 2,
    tz: "+05:30",
  });
  assert.equal(kundli.provider, "primary");
  assert.equal(kundli.live, true);

  const numero = await router.getNumerology({ name: "Asha", dob: "1990-01-15" });
  assert.equal(numero.provider, "local");
  assert.ok(numero.birthNumber >= 1);
});

test("router falls through when primary request fails", async () => {
  const failing = {
    name: "failing",
    live: true,
    capabilities: { kundli: true },
    async getKundli() {
      const err = new Error("prokerala_request_failed");
      err.code = "prokerala_request_failed";
      throw err;
    },
  };
  const mock = createMockAstrologyProvider();
  const router = createAstrologyRouter([failing, mock]);
  const kundli = await router.getKundli({
    dob: "1990-01-01",
    tob: "06:00:00",
    lat: 1,
    lng: 2,
    tz: "+05:30",
  });
  assert.equal(kundli.provider, "mock");
  assert.equal(kundli.live, false);
});

test("factory mock-only stays single mock; prokerala chain includes local+mock", () => {
  const mockOnly = createAstrologyProvider({ astrologyProvider: "mock" });
  assert.match(mockOnly.name, /mock/);

  const chained = createAstrologyProvider({
    astrologyProvider: "prokerala",
    prokeralaClientId: "id",
    prokeralaClientSecret: "secret",
  });
  assert.ok(chained.adapters.includes("prokerala"));
  assert.ok(chained.adapters.includes("local"));
  assert.ok(chained.adapters.includes("mock"));
});
