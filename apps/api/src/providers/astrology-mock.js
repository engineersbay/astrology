import { emptyCapabilities, CAPABILITIES } from "./astrology-capabilities.js";

function allTrue() {
  const c = emptyCapabilities();
  for (const k of CAPABILITIES) c[k] = true;
  return c;
}

/** Full-capability mock — last resort in vendor chain; never counts as Live. */
export function createMockAstrologyProvider() {
  return {
    name: "mock",
    live: false,
    capabilities: allTrue(),
    async getKundli(birth) {
      return {
        provider: "mock",
        type: "kundli",
        birth,
        chart: {
          ascendant: "Virgo",
          moonSign: "Taurus",
          sunSign: "Leo",
          planets: [
            { name: "Sun", sign: "Leo", house: 12 },
            { name: "Moon", sign: "Taurus", house: 9 },
            { name: "Mars", sign: "Aries", house: 8 },
          ],
        },
        pages: [
          "Lagna & planetary positions",
          "Dasha timeline (Vimshottari)",
          "Yogas & dosha synopsis",
          "Remedial notes",
        ],
      };
    },
    async getDosha(birth) {
      return {
        provider: "mock",
        type: "dosha",
        birth,
        mangal: { present: false, severity: "none" },
        kaalSarp: { present: false },
        summary: "No major dosha flagged (mock).",
      };
    },
    async getMatch(a, b) {
      return {
        provider: "mock",
        type: "match",
        boy: a,
        girl: b,
        total: 28,
        max: 36,
        ashtakoot: [
          { name: "Varna", score: 1, max: 1 },
          { name: "Vashya", score: 2, max: 2 },
          { name: "Tara", score: 3, max: 3 },
          { name: "Yoni", score: 3, max: 4 },
          { name: "Graha Maitri", score: 4, max: 5 },
          { name: "Gana", score: 5, max: 6 },
          { name: "Bhakoot", score: 6, max: 7 },
          { name: "Nadi", score: 4, max: 8 },
        ],
        verdict: "Compatible (mock)",
      };
    },
    async getPanchang({ date, lat, lng, tz }) {
      return {
        provider: "mock",
        type: "panchang",
        date: date || new Date().toISOString().slice(0, 10),
        lat,
        lng,
        tz: tz || "+05:30",
        tithi: "Shukla Paksha Tritiya",
        nakshatra: "Rohini",
        yoga: "Siddha",
        karana: "Taitila",
        sunrise: "06:12",
        sunset: "18:24",
      };
    },
    async getDasha(birth) {
      return {
        provider: "mock",
        type: "dasha",
        birth,
        system: "vimshottari",
        current: { lord: "Venus", from: "2024-01-01", to: "2027-06-01" },
        periods: [
          { lord: "Venus", years: 20 },
          { lord: "Sun", years: 6 },
          { lord: "Moon", years: 10 },
        ],
      };
    },
    async getAshtakvarga(birth) {
      return {
        provider: "mock",
        type: "ashtakvarga",
        birth,
        sav: [28, 31, 29, 34, 27, 33, 30, 32, 28, 31, 29, 30],
      };
    },
    async getShodash(birth) {
      return {
        provider: "mock",
        type: "shodash",
        birth,
        vargas: ["D1", "D9", "D10"],
        vargottama: ["Moon", "Jupiter"],
      };
    },
    async getBhava(birth) {
      return {
        provider: "mock",
        type: "bhava",
        birth,
        houses: Array.from({ length: 12 }, (_, i) => ({
          house: i + 1,
          madhya: `${(i * 30 + 12) % 360}°`,
        })),
      };
    },
    async getMuhurt({ date, lat, lng, tz, event }) {
      return {
        provider: "mock",
        type: "muhurt",
        date: date || new Date().toISOString().slice(0, 10),
        lat,
        lng,
        tz: tz || "+05:30",
        event: event || "general",
        windows: [{ start: "10:12", end: "11:48", note: "Favourable (mock)" }],
        avoid: [{ start: "13:30", end: "15:00", note: "Rahu Kaal" }],
      };
    },
    async getTransit({ date, lat, lng, tz }) {
      return {
        provider: "mock",
        type: "transit",
        date: date || new Date().toISOString().slice(0, 10),
        lat,
        lng,
        tz,
        planets: [
          { name: "Saturn", sign: "Aquarius" },
          { name: "Jupiter", sign: "Gemini" },
          { name: "Rahu", sign: "Pisces" },
        ],
      };
    },
    async getGemSuggestion(birth) {
      return {
        provider: "mock",
        type: "gemstones",
        birth,
        primary: { stone: "Emerald", planet: "Mercury", metal: "silver" },
        secondary: { stone: "Yellow Sapphire", note: "Caution if Saturn afflicted" },
      };
    },
    async getNumerology({ name, dob }) {
      const digits = String(dob || "1990-01-01").replace(/\D/g, "");
      const sum = [...digits].reduce((a, d) => a + Number(d), 0);
      const birthNumber = ((sum - 1) % 9) + 1;
      return {
        provider: "mock",
        type: "numerology",
        name: name || "",
        dob,
        birthNumber,
        destiny: birthNumber,
        luckyDays: ["Wed", "Fri"],
      };
    },
    async getLalKitab(birth) {
      return {
        provider: "mock",
        type: "lalkitab",
        birth,
        houses: [{ house: 6, note: "Health vigilance" }],
        remedies: ["Donate black sesame on Saturday (mock)"],
      };
    },
    async getKpPrashna({ number, birth }) {
      return {
        provider: "mock",
        type: "kpPrashna",
        number: number || 147,
        birth,
        significators: ["Mercury", "Venus", "Jupiter"],
        judgement: "Favourable for query (mock)",
      };
    },
    async getKpCusps(birth) {
      return {
        provider: "mock",
        type: "kpCusps",
        birth,
        cusps: Array.from({ length: 12 }, (_, i) => ({ house: i + 1, number: 20 + i * 18 })),
      };
    },
    async getKpPredictions(birth) {
      return {
        provider: "mock",
        type: "kpPredictions",
        birth,
        notes: ["7th cusp sub Venus — marriage timing window Q2 (mock)"],
      };
    },
    async getBiorhythm({ dob, date }) {
      const start = Date.parse(dob || "1990-01-01");
      const day = Math.floor((Date.parse(date || new Date().toISOString().slice(0, 10)) - start) / 86400000);
      const wave = (period) => Math.round(Math.sin((2 * Math.PI * day) / period) * 100);
      return {
        provider: "mock",
        type: "biorhythm",
        dob,
        date,
        physical: wave(23),
        emotional: wave(28),
        intellectual: wave(33),
      };
    },
    async getBabyNames({ nakshatra, pada }) {
      return {
        provider: "mock",
        type: "babynames",
        nakshatra: nakshatra || "Rohini",
        pada: pada || 2,
        syllables: ["Ma", "Me", "Mu", "Mi"],
        suggestions: ["Meera", "Milan", "Mukta"],
      };
    },
    async getRuling({ date, tz }) {
      return {
        provider: "mock",
        type: "ruling",
        date: date || new Date().toISOString().slice(0, 10),
        tz: tz || "+05:30",
        dayLord: "Moon",
        horaLord: "Mercury",
        weekday: "Monday",
        notes: "Mock ruling kundli lords",
      };
    },
    async getTara(birth) {
      return {
        provider: "mock",
        type: "tara",
        birth,
        moonNakshatra: "Rohini",
        pada: 2,
        taras: [
          { name: "Janma", nakshatra: "Rohini", index: 1, quality: "favorable" },
          { name: "Vipat", nakshatra: "Ardra", index: 3, quality: "caution" },
        ],
      };
    },
  };
}
