import { emptyCapabilities } from "./astrology-capabilities.js";

/**
 * Local deterministic adapter for capabilities that do not need a paid astrology API.
 * Counts as Live for numerology / biorhythm / babynames.
 */
export function createLocalAstrologyProvider() {
  const capabilities = emptyCapabilities();
  Object.assign(capabilities, {
    numerology: true,
    biorhythm: true,
    babynames: true,
  });

  return {
    name: "local",
    live: true,
    capabilities,
    async getNumerology({ name, dob }) {
      const digits = String(dob || "").replace(/\D/g, "");
      const reduce = (n) => {
        while (n > 9 && n !== 11 && n !== 22) {
          n = String(n)
            .split("")
            .reduce((a, d) => a + Number(d), 0);
        }
        return n || 0;
      };
      const birthNumber = reduce([...digits].reduce((a, d) => a + Number(d), 0));
      const nameSum = [...String(name || "").toUpperCase()]
        .filter((c) => c >= "A" && c <= "Z")
        .reduce((a, c) => a + ((c.charCodeAt(0) - 64 - 1) % 9) + 1, 0);
      const destiny = reduce(nameSum);
      return {
        provider: "local",
        type: "numerology",
        name: name || "",
        dob,
        birthNumber,
        destiny,
        luckyDays: birthNumber % 2 === 0 ? ["Tue", "Fri"] : ["Wed", "Thu"],
      };
    },
    async getBiorhythm({ dob, date }) {
      const start = Date.parse(dob || "1990-01-01");
      const end = Date.parse(date || new Date().toISOString().slice(0, 10));
      const day = Math.floor((end - start) / 86400000);
      const wave = (period) => Math.round(Math.sin((2 * Math.PI * day) / period) * 100);
      return {
        provider: "local",
        type: "biorhythm",
        dob,
        date: date || new Date().toISOString().slice(0, 10),
        physical: wave(23),
        emotional: wave(28),
        intellectual: wave(33),
      };
    },
    async getBabyNames({ nakshatra, pada }) {
      const map = {
        Ashwini: ["Chu", "Che", "Cho", "La"],
        Bharani: ["Li", "Lu", "Le", "Lo"],
        Krittika: ["A", "I", "U", "E"],
        Rohini: ["O", "Va", "Vi", "Vu"],
        Mrigashira: ["Ve", "Vo", "Ka", "Ki"],
      };
      const key = Object.keys(map).find((k) => k.toLowerCase() === String(nakshatra || "Rohini").toLowerCase()) || "Rohini";
      const syllables = map[key];
      const p = Math.min(4, Math.max(1, Number(pada) || 1));
      const root = syllables[p - 1];
      return {
        provider: "local",
        type: "babynames",
        nakshatra: key,
        pada: p,
        syllables,
        suggestions: [`${root}yan`, `${root}sha`, `${root}vi`].map((s) => s.replace(/^./, (c) => c.toUpperCase())),
      };
    },
  };
}
