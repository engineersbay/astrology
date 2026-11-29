/** Product capabilities — one method / screen family each. */
export const CAPABILITIES = [
  "kundli",
  "dosha",
  "match",
  "panchang",
  "dasha",
  "ashtakvarga",
  "shodash",
  "bhava",
  "muhurt",
  "transit",
  "gemstones",
  "numerology",
  "lalkitab",
  "kpPrashna",
  "kpCusps",
  "kpPredictions",
  "biorhythm",
  "babynames",
];

export const CAPABILITY_METHODS = {
  kundli: "getKundli",
  dosha: "getDosha",
  match: "getMatch",
  panchang: "getPanchang",
  dasha: "getDasha",
  ashtakvarga: "getAshtakvarga",
  shodash: "getShodash",
  bhava: "getBhava",
  muhurt: "getMuhurt",
  transit: "getTransit",
  gemstones: "getGemSuggestion",
  numerology: "getNumerology",
  lalkitab: "getLalKitab",
  kpPrashna: "getKpPrashna",
  kpCusps: "getKpCusps",
  kpPredictions: "getKpPredictions",
  biorhythm: "getBiorhythm",
  babynames: "getBabyNames",
};

/** Screen id → capability used for Live badge. */
export const SCREEN_CAPABILITY = {
  horoscopes: "kundli",
  analysis: "dasha",
  "report-viewer": "kundli",
  "instant-chart": "kundli",
  "print-email": "kundli",
  match: "match",
  panchang: "panchang",
  muhurt: "muhurt",
  gemstones: "gemstones",
  numerology: "numerology",
  lalkitab: "lalkitab",
  "ws-ashtakvarga": "ashtakvarga",
  "ws-shodash": "shodash",
  "ws-bhava": "bhava",
  "ws-powergraphs": "ashtakvarga",
  "ws-horoscopes": "kundli",
  "ws-matchmaking": "match",
  "ws-prashna": "kpPrashna",
  "ws-balwan": "kpPredictions",
  "tr-current": "transit",
  "tr-yearly": "transit",
  "tr-advanced": "transit",
  "tr-ruling": "transit",
  "tr-kp": "kpPredictions",
  "kp-prashna": "kpPrashna",
  "kp-cusps": "kpCusps",
  "kp-predictions": "kpPredictions",
  "kp-rectification": "kpCusps",
  "kp-subsub": "kpCusps",
  "kp-timing": "kpPredictions",
  babynames: "babynames",
  biorhythms: "biorhythm",
};

export function emptyCapabilities() {
  return Object.fromEntries(CAPABILITIES.map((c) => [c, false]));
}

export function unsupported(capability, detail = "") {
  const err = new Error("capability_unsupported");
  err.code = "capability_unsupported";
  err.capability = capability;
  err.detail = detail;
  return err;
}
