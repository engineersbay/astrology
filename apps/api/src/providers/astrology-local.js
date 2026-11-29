import { emptyCapabilities } from "./astrology-capabilities.js";

const NAKSHATRAS = [
  "Ashwini",
  "Bharani",
  "Krittika",
  "Rohini",
  "Mrigashira",
  "Ardra",
  "Punarvasu",
  "Pushya",
  "Ashlesha",
  "Magha",
  "Purva Phalguni",
  "Uttara Phalguni",
  "Hasta",
  "Chitra",
  "Swati",
  "Vishakha",
  "Anuradha",
  "Jyeshtha",
  "Mula",
  "Purva Ashadha",
  "Uttara Ashadha",
  "Shravana",
  "Dhanishta",
  "Shatabhisha",
  "Purva Bhadrapada",
  "Uttara Bhadrapada",
  "Revati",
];

const DAY_LORDS = ["Sun", "Moon", "Mars", "Mercury", "Jupiter", "Venus", "Saturn"];
const HORA_LORDS = ["Sun", "Venus", "Mercury", "Moon", "Saturn", "Jupiter", "Mars"];
const TARA_NAMES = ["Janma", "Sampat", "Vipat", "Kshema", "Pratyak", "Sadhana", "Naidhana", "Mitra", "Parama Mitra"];

const BABY_MAP = {
  Ashwini: ["Chu", "Che", "Cho", "La"],
  Bharani: ["Li", "Lu", "Le", "Lo"],
  Krittika: ["A", "I", "U", "E"],
  Rohini: ["O", "Va", "Vi", "Vu"],
  Mrigashira: ["Ve", "Vo", "Ka", "Ki"],
  Ardra: ["Ku", "Gha", "Ng", "Chha"],
  Punarvasu: ["Ke", "Ko", "Ha", "Hi"],
  Pushya: ["Hu", "He", "Ho", "Da"],
  Ashlesha: ["Di", "Du", "De", "Do"],
  Magha: ["Ma", "Mi", "Mu", "Me"],
  "Purva Phalguni": ["Mo", "Ta", "Ti", "Tu"],
  "Uttara Phalguni": ["Te", "To", "Pa", "Pi"],
  Hasta: ["Pu", "Sha", "Na", "Tha"],
  Chitra: ["Pe", "Po", "Ra", "Ri"],
  Swati: ["Ru", "Re", "Ro", "Ta"],
  Vishakha: ["Ti", "Tu", "Te", "To"],
  Anuradha: ["Na", "Ni", "Nu", "Ne"],
  Jyeshtha: ["No", "Ya", "Yi", "Yu"],
  Mula: ["Ye", "Yo", "Bha", "Bhi"],
  "Purva Ashadha": ["Bhu", "Dha", "Pha", "Dha"],
  "Uttara Ashadha": ["Bhe", "Bho", "Ja", "Ji"],
  Shravana: ["Khi", "Khu", "Khe", "Kho"],
  Dhanishta: ["Ga", "Gi", "Gu", "Ge"],
  Shatabhisha: ["Go", "Sa", "Si", "Su"],
  "Purva Bhadrapada": ["Se", "So", "Da", "Di"],
  "Uttara Bhadrapada": ["Du", "Tha", "Jha", "Da"],
  Revati: ["De", "Do", "Cha", "Chi"],
};

function reduceNumber(n) {
  while (n > 9 && n !== 11 && n !== 22) {
    n = String(n)
      .split("")
      .reduce((a, d) => a + Number(d), 0);
  }
  return n || 0;
}

function parseDay(date) {
  const d = new Date(`${date || new Date().toISOString().slice(0, 10)}T12:00:00`);
  return Number.isNaN(d.getTime()) ? new Date() : d;
}

function nakshatraFromBirth(birth) {
  const digits = String(birth?.dob || "1990-01-01").replace(/\D/g, "");
  const sum = [...digits].reduce((a, d) => a + Number(d), 0) + Number(String(birth?.tob || "0").replace(/\D/g, "").slice(0, 4) || 0);
  const idx = sum % 27;
  return { name: NAKSHATRAS[idx], index: idx, pada: (sum % 4) + 1 };
}

/**
 * Local deterministic adapter for capabilities that do not need a paid astrology API.
 */
export function createLocalAstrologyProvider() {
  const capabilities = emptyCapabilities();
  Object.assign(capabilities, {
    numerology: true,
    biorhythm: true,
    babynames: true,
    muhurt: true,
    ruling: true,
    tara: true,
  });

  return {
    name: "local",
    live: true,
    capabilities,
    async getNumerology({ name, dob }) {
      const digits = String(dob || "").replace(/\D/g, "");
      const birthNumber = reduceNumber([...digits].reduce((a, d) => a + Number(d), 0));
      const nameSum = [...String(name || "").toUpperCase()]
        .filter((c) => c >= "A" && c <= "Z")
        .reduce((a, c) => a + ((c.charCodeAt(0) - 64 - 1) % 9) + 1, 0);
      const destiny = reduceNumber(nameSum);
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
      const key =
        Object.keys(BABY_MAP).find((k) => k.toLowerCase() === String(nakshatra || "Rohini").toLowerCase()) || "Rohini";
      const syllables = BABY_MAP[key];
      const p = Math.min(4, Math.max(1, Number(pada) || 1));
      const root = syllables[p - 1];
      return {
        provider: "local",
        type: "babynames",
        nakshatra: key,
        pada: p,
        syllables,
        suggestions: [`${root}yan`, `${root}sha`, `${root}vi`, `${root}na`].map((s) =>
          s.replace(/^./, (c) => c.toUpperCase()),
        ),
      };
    },
    async getMuhurt({ date, lat, lng, tz, event }) {
      const day = parseDay(date);
      const weekday = day.getDay();
      const rahuStartHour = [7, 15, 12, 13.5, 9, 10.5, 6][weekday];
      const windows = [
        {
          name: "Rahu Kaal (avoid)",
          start: `${String(Math.floor(rahuStartHour)).padStart(2, "0")}:${String(Math.round((rahuStartHour % 1) * 60)).padStart(2, "0")}`,
          end: `${String(Math.floor(rahuStartHour + 1.5)).padStart(2, "0")}:${String(Math.round(((rahuStartHour + 1.5) % 1) * 60)).padStart(2, "0")}`,
          quality: "inauspicious",
        },
        { name: "Abhijit muhurta", start: "11:48", end: "12:36", quality: "auspicious" },
        { name: "Godhuli", start: "17:45", end: "18:30", quality: "mixed" },
      ];
      return {
        provider: "local",
        type: "muhurt",
        date: date || day.toISOString().slice(0, 10),
        lat,
        lng,
        tz: tz || "+05:30",
        event: event || "general",
        dayLord: DAY_LORDS[weekday],
        windows,
      };
    },
    async getRuling({ date, tz }) {
      const day = parseDay(date);
      const weekday = day.getDay();
      const hour = day.getHours();
      const horaIndex = (weekday * 24 + hour) % 7;
      return {
        provider: "local",
        type: "ruling",
        date: date || day.toISOString().slice(0, 10),
        tz: tz || "+05:30",
        dayLord: DAY_LORDS[weekday],
        horaLord: HORA_LORDS[horaIndex],
        weekday: day.toLocaleDateString("en-IN", { weekday: "long" }),
        notes: `Day ruled by ${DAY_LORDS[weekday]}; current hora by ${HORA_LORDS[horaIndex]}.`,
      };
    },
    async getTara(birth) {
      const moon = nakshatraFromBirth(birth);
      const janma = moon.index;
      const taras = TARA_NAMES.map((name, i) => ({
        name,
        nakshatra: NAKSHATRAS[(janma + i) % 27],
        index: i + 1,
        quality: [1, 2, 4, 6, 8, 9].includes(i + 1) ? "favorable" : "caution",
      }));
      return {
        provider: "local",
        type: "tara",
        birth,
        moonNakshatra: moon.name,
        pada: moon.pada,
        taras,
      };
    },
  };
}
