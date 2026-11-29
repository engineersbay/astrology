export type NavItem = {
  id: string;
  label: string;
  group: string;
  live?: boolean;
  staffOnly?: boolean;
  superadminOnly?: boolean;
  superOnly?: boolean;
};

/** Full presentation parity nav — Core / Main / KP / Worksheets / Transits / Personal / Useful / NEW / Tabs / System */
export const NAV: NavItem[] = [
  { id: "dashboard", label: "Dashboard", group: "Core", live: true },
  { id: "horoscopes", label: "Horoscopes", group: "Core", live: true },
  { id: "analysis", label: "Analysis / Pages", group: "Core" },
  { id: "report-viewer", label: "Report Viewer", group: "Core" },
  { id: "instant-chart", label: "Instant Display", group: "Core" },
  { id: "print-email", label: "Print / E-Mail", group: "Core" },
  { id: "kp-timing", label: "Time Sensitivity K.P.", group: "Core" },

  { id: "match", label: "Match-Making", group: "Main", live: true },
  { id: "gemstones", label: "Gem Stones", group: "Main" },
  { id: "numerology", label: "Numerology", group: "Main" },
  { id: "lalkitab", label: "Lal Kitab", group: "Main" },

  { id: "kp-prashna", label: "K.P. Prashna", group: "K.P." },
  { id: "kp-rectification", label: "Rectification", group: "K.P." },
  { id: "kp-predictions", label: "K.P. Predictions", group: "K.P." },
  { id: "kp-subsub", label: "Sub-Sub Lords", group: "K.P." },
  { id: "kp-cusps", label: "K.P. Cusps", group: "K.P." },

  { id: "ws-horoscopes", label: "WS Horoscopes", group: "Worksheets" },
  { id: "ws-matchmaking", label: "WS Match-Making", group: "Worksheets" },
  { id: "ws-prashna", label: "WS Prashna", group: "Worksheets" },
  { id: "ws-powergraphs", label: "Power Graphs", group: "Worksheets" },
  { id: "ws-ashtakvarga", label: "WS Ashtakvarga", group: "Worksheets" },
  { id: "ws-shodash", label: "WS Shodash", group: "Worksheets" },
  { id: "ws-bhava", label: "WS Bhava", group: "Worksheets" },
  { id: "ws-balwan", label: "Balwan Karyesh", group: "Worksheets" },

  { id: "tr-ruling", label: "Ruling Kundli", group: "Transits" },
  { id: "tr-current", label: "Current Transits", group: "Transits" },
  { id: "tr-yearly", label: "Yearly Transits", group: "Transits" },
  { id: "tr-kp", label: "K.P. Transits", group: "Transits" },
  { id: "tr-advanced", label: "Advanced Transits", group: "Transits" },
  { id: "tr-vital", label: "Vital Points", group: "Transits" },
  { id: "tr-sarvatovedh", label: "Sarvato Vedh", group: "Transits" },

  { id: "per-power", label: "Power Chart", group: "Personal" },
  { id: "per-tara", label: "Tara Chakra", group: "Personal" },
  { id: "per-rasi", label: "Rasi Changes", group: "Personal" },
  { id: "per-sarvato", label: "Sarvato Chakra", group: "Personal" },

  { id: "biodata", label: "BioData", group: "Useful", live: true },
  { id: "dataforms", label: "Data Entry Forms", group: "Useful", live: true },
  { id: "babynames", label: "Baby Names", group: "Useful" },
  { id: "biorhythms", label: "Bio-Rhythms", group: "Useful" },
  { id: "calendar", label: "Calendar", group: "Useful" },
  { id: "tithicalendar", label: "Tithi Calendar", group: "Useful" },

  { id: "new-ruling", label: "Ruling Analysis", group: "NEW" },
  { id: "new-lsrd", label: "LSRD Clock", group: "NEW" },
  { id: "new-vedic", label: "Vedic Calendar", group: "NEW" },

  { id: "panchang", label: "Panchang", group: "Tabs", live: true },
  { id: "muhurt", label: "Muhurt", group: "Tabs" },
  { id: "counseling", label: "Counseling", group: "Tabs", live: true },
  { id: "faq", label: "FAQ", group: "Tabs", live: true },
  { id: "maintenance", label: "Maintenance", group: "Tabs", live: true },

  { id: "settings", label: "Settings", group: "System", superadminOnly: true },
  { id: "users", label: "Users", group: "System", live: true, staffOnly: true },
  { id: "usage", label: "Usage", group: "System", live: true, staffOnly: true },
];

export const DASHBOARD_GROUPS: Record<string, { id: string; label: string; screen: string }[]> = {
  Main: [
    { id: "horoscopes", label: "Horoscopes", screen: "horoscopes" },
    { id: "match", label: "Match-Making", screen: "match" },
    { id: "gems", label: "Gem Stones", screen: "gemstones" },
    { id: "numero", label: "Numerology", screen: "numerology" },
    { id: "lal", label: "Lal Kitab", screen: "lalkitab" },
  ],
  "K.P.": [
    { id: "prashna", label: "Prashna Kundli (1 to 249)", screen: "kp-prashna" },
    { id: "rect", label: "Rectification", screen: "kp-rectification" },
    { id: "kppred", label: "K.P. Predictions", screen: "kp-predictions" },
    { id: "subsub", label: "Sub-Sub Lord Changes", screen: "kp-subsub" },
    { id: "cusps", label: "K.P. Cusps (1 to 249)", screen: "kp-cusps" },
  ],
  Worksheets: [
    { id: "ws-horo", label: "Horoscopes", screen: "ws-horoscopes" },
    { id: "ws-match", label: "Match-Making", screen: "ws-matchmaking" },
    { id: "ws-prashna", label: "Prashna Kundli", screen: "ws-prashna" },
    { id: "ws-power", label: "Power Graphs", screen: "ws-powergraphs" },
    { id: "ws-ashtak", label: "Ashtakvarga", screen: "ws-ashtakvarga" },
    { id: "ws-shodash", label: "Shodash", screen: "ws-shodash" },
    { id: "ws-bhava", label: "Bhava Kundli", screen: "ws-bhava" },
    { id: "ws-balwan", label: "K.P. Balwan Karyesh", screen: "ws-balwan" },
  ],
  Transits: [
    { id: "tr-ruling", label: "Ruling Kundli", screen: "tr-ruling" },
    { id: "tr-current", label: "Current Transits", screen: "tr-current" },
    { id: "tr-yearly", label: "Yearly Transits", screen: "tr-yearly" },
    { id: "tr-kp", label: "K.P. Transits", screen: "tr-kp" },
    { id: "tr-adv", label: "Advanced Transits", screen: "tr-advanced" },
    { id: "tr-vital", label: "Vital Points", screen: "tr-vital" },
    { id: "tr-sarvato", label: "Sarvato-Bhadra Vedh", screen: "tr-sarvatovedh" },
  ],
  Personal: [
    { id: "per-power", label: "Power Chart", screen: "per-power" },
    { id: "per-tara", label: "Tara Chakra", screen: "per-tara" },
    { id: "per-rasi", label: "Rasi Changes", screen: "per-rasi" },
    { id: "per-sarvato", label: "Sarvato-Bhadra Chakra", screen: "per-sarvato" },
  ],
  Useful: [
    { id: "bio", label: "BioData", screen: "biodata" },
    { id: "forms", label: "Data Entry Forms", screen: "dataforms" },
    { id: "baby", label: "Baby Names", screen: "babynames" },
    { id: "bior", label: "Bio-Rhythms", screen: "biorhythms" },
    { id: "cal", label: "Calendar", screen: "calendar" },
    { id: "tithi", label: "Tithi Calendar", screen: "tithicalendar" },
  ],
  NEW: [
    { id: "new-ruling", label: "Ruling Kundli Analysis", screen: "new-ruling" },
    { id: "new-lsrd", label: "LSRD Clock", screen: "new-lsrd" },
    { id: "new-vedic", label: "Vedic Calendar", screen: "new-vedic" },
  ],
};

export const LIVE_SCREEN_IDS = new Set(NAV.filter((n) => n.live).map((n) => n.id));

export function navLabel(id: string) {
  return NAV.find((n) => n.id === id)?.label || id;
}
