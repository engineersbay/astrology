/** Sample panels ported from legacy presentation mocks for Preview (mock) screens. */
export const MODULE_MOCK: Record<
  string,
  { title: string; description: string; sample: string }
> = {
  analysis: {
    title: "Analysis / Pages",
    description: "Multi-page analysis pack with planetary notes and yogas.",
    sample:
      "Page 1 — Lagna & planetary positions\nPage 2 — Dasha timeline (Vimshottari)\nPage 3 — Yogas & dosha synopsis\nPage 4 — Remedial notes",
  },
  "report-viewer": {
    title: "Report Viewer",
    description: "Browse generated report pages for the selected client.",
    sample:
      "Report: Full Horoscope — Sample Client\n• Cover & birth particulars\n• Rasi / Navamsa charts\n• Ashtakvarga summary\n• Dasha predictions (preview text)",
  },
  "instant-chart": {
    title: "Instant Display",
    description: "Quick chart view without full report workflow.",
    sample: "Lagna: Vrishabha 12°14'\nMoon: Karka 04°52'\nSun: Mithuna 22°01'\nCurrent MD/AD: Venus / Mercury",
  },
  "print-email": {
    title: "Print / E-Mail",
    description: "Print layout and email delivery for reports.",
    sample: "Recipients: client@example.com\nAttachment: horoscope-sample.pdf (mock)\nStatus: queued for send (preview)",
  },
  muhurt: {
    title: "Muhurt",
    description: "Electional astrology windows for events.",
    sample: "Event: Griha Pravesh\nWindow: 10:12–11:48 IST\nAvoid: Rahu Kaal 13:30–15:00\nBest tithi: Shukla Tritiya",
  },
  counseling: {
    title: "Counseling",
    description: "Session notes and counseling worksheets.",
    sample: "Session focus: Career timing\nNotes: Saturn transit on 10th — patience through Dec\nFollow-up: review after Venus MD change",
  },
  faq: {
    title: "FAQ",
    description: "Common client questions and standard answers.",
    sample:
      "Q: What ayanamsa do you use?\nA: Lahiri (default), configurable in Settings.\n\nQ: Can I export PDF?\nA: Print / E-Mail module (preview).",
  },
  maintenance: {
    title: "Maintenance",
    description: "Database cleanup and cache tools (operator).",
    sample: "Calc cache entries: 128 (mock)\nOrphan clients: 0\nLast vacuum: preview only",
  },
  gemstones: {
    title: "Gem Stones",
    description: "Gem recommendations by lagna and dasha.",
    sample: "Primary: Emerald (Mercury) — ring finger, silver\nSecondary: Yellow Sapphire — caution if Saturn afflicted\nWear day: Wednesday sunrise",
  },
  numerology: {
    title: "Numerology",
    description: "Name and birth number analysis.",
    sample: "Birth number: 5\nDestiny: 9\nName vibration: 7\nLucky days: Wed / Fri",
  },
  lalkitab: {
    title: "Lal Kitab",
    description: "Lal Kitab houses, debts, and remedies.",
    sample: "House 6 active — health vigilance\nPitri rin: mild\nRemedy: donate black sesame on Saturday (preview)",
  },
  "kp-prashna": {
    title: "K.P. Prashna",
    description: "Prashna kundli on 1–249 number chart.",
    sample: "Number: 147\nSignificators: Mercury, Venus, Jupiter\nJudgement: Favourable for query (mock)",
  },
  "kp-rectification": {
    title: "Rectification",
    description: "Birth time rectification using KP events.",
    sample: "Working TOB: 06:42:18\nEvent fit score: 0.82 (mock)\nSuggested adjust: +2m 14s",
  },
  "kp-predictions": {
    title: "K.P. Predictions",
    description: "KP-style predictive notes by house.",
    sample: "7th cusp sub: Venus — marriage timing window Q2\n10th: Saturn — slow career climb, stable",
  },
  "kp-subsub": {
    title: "Sub-Sub Lords",
    description: "Sub-sub lord changes and sensitivity.",
    sample: "Moon SSL change @ 14:22 IST\nSensitive houses: 4, 7, 11",
  },
  "kp-cusps": {
    title: "K.P. Cusps",
    description: "Cusp positions on 1–249 scale.",
    sample: "Asc: 23 | 2nd: 41 | 3rd: 58 …\n(mock table truncated)",
  },
  "kp-timing": {
    title: "Time Sensitivity K.P.",
    description: "Timing sensitivity analysis for KP charts.",
    sample: "High sensitivity: Moon / Mercury SSL\nStable window: next 3 days (preview)",
  },
  "ws-horoscopes": {
    title: "WS Horoscopes",
    description: "Worksheet print of horoscope grids.",
    sample: "Worksheet A — planet/house grid\nWorksheet B — aspects list\n(mock sheets)",
  },
  "ws-matchmaking": {
    title: "WS Match-Making",
    description: "Match worksheet with guna breakdown.",
    sample: "Varna 1 | Vashya 2 | Tara 3 | Yoni 3 | Graha Maitri 4 | Gana 5 | Bhakoot 6 | Nadi 8\nTotal: 32/36 (mock)",
  },
  "ws-prashna": {
    title: "WS Prashna",
    description: "Prashna worksheet layout.",
    sample: "Question house: 7\nMoon star: Rohini\nAnswer lean: positive (mock)",
  },
  "ws-powergraphs": {
    title: "Power Graphs",
    description: "Planetary power / shadbala style graphs.",
    sample: "Sun ███░░ 62\nMoon ████░ 78\nMars ██░░░ 41\n(mock bars)",
  },
  "ws-ashtakvarga": {
    title: "WS Ashtakvarga",
    description: "Ashtakvarga bindu tables.",
    sample: "SAV: 28 31 29 34 27 33 30 32 28 31 29 30\nMoon AV peak in 4th (mock)",
  },
  "ws-shodash": {
    title: "WS Shodash",
    description: "Shodashvarga worksheet set.",
    sample: "D1 D9 D10 highlighted\nVargottama: Moon, Jupiter (mock)",
  },
  "ws-bhava": {
    title: "WS Bhava",
    description: "Bhava kundli worksheet.",
    sample: "Bhava madhya Asc 12°14'\n10th madhya 14°02'\n(mock)",
  },
  "ws-balwan": {
    title: "Balwan Karyesh",
    description: "KP Balwan Karyesh worksheet.",
    sample: "Strongest: Jupiter\nKaryesh for 10th: Saturn + Mercury (mock)",
  },
  "tr-ruling": {
    title: "Ruling Kundli",
    description: "Ruling planet chart for the day/period.",
    sample: "Day lord: Moon\nHour lord: Mercury\nRuling blend: Moon-Mercury (mock)",
  },
  "tr-current": {
    title: "Current Transits",
    description: "Live-style transit overlay (preview data).",
    sample: "Saturn → Kumbha\nJupiter → Mithuna\nRahu → Meena (mock positions)",
  },
  "tr-yearly": {
    title: "Yearly Transits",
    description: "Annual transit highlights.",
    sample: "2026 Q1: Mars transit 1st — energy spike\nQ3: Saturn aspect 7th — relationship diligence",
  },
  "tr-kp": {
    title: "K.P. Transits",
    description: "KP transit significators.",
    sample: "Transit Moon in fruitful star for 11th\n(mock)",
  },
  "tr-advanced": {
    title: "Advanced Transits",
    description: "Multi-planet transit combinations.",
    sample: "Venus-Jupiter trine window: 12–18 Mar (mock)",
  },
  "tr-vital": {
    title: "Vital Points",
    description: "Vital / sensitive transit points.",
    sample: "Vital Asc degree hit by Mars: 22 Apr 06:10 IST (mock)",
  },
  "tr-sarvatovedh": {
    title: "Sarvato Vedh",
    description: "Sarvato-Bhadra vedh analysis.",
    sample: "Vedh on Moon day 3 — caution speech/travel (mock)",
  },
  "per-power": {
    title: "Power Chart",
    description: "Personal power chart summary.",
    sample: "Physical 72 | Emotional 64 | Mental 81 (mock)",
  },
  "per-tara": {
    title: "Tara Chakra",
    description: "Tara chakra for the natal moon.",
    sample: "Janma | Sampat | Vipat | Kshema | Pratyak | Sadhana | Naidhana | Mitra | Ati Mitra",
  },
  "per-rasi": {
    title: "Rasi Changes",
    description: "Upcoming rasi ingresses for natal planets.",
    sample: "Mercury → Simha: 03 Jun\nVenus → Karka: 19 May (mock)",
  },
  "per-sarvato": {
    title: "Sarvato Chakra",
    description: "Sarvato-Bhadra chakra personal view.",
    sample: "Letter grid + planet placements (mock diagram text)",
  },
  biodata: {
    title: "BioData",
    description: "Client biodata sheet for sharing.",
    sample: "Name / DOB / TOB / Place / Gotra / Education — printable mock sheet",
  },
  dataforms: {
    title: "Data Entry Forms",
    description: "Alternate intake forms.",
    sample: "Form A: Birth particulars\nForm B: Family & marriage\nForm C: Career history (mock)",
  },
  babynames: {
    title: "Baby Names",
    description: "Nakshatra-based baby name suggestions.",
    sample: "Pada 2 — Ma / Me / Mu / Mi\nSuggestions: Meera, Milan, Mukta (mock)",
  },
  biorhythms: {
    title: "Bio-Rhythms",
    description: "Physical / emotional / intellectual cycles.",
    sample: "Today: P +12 | E −4 | I +8 (mock curves)",
  },
  calendar: {
    title: "Calendar",
    description: "Civil calendar with festival markers.",
    sample: "This month: Ekadashi ×2, Purnima 1, Amavasya 1 (mock)",
  },
  tithicalendar: {
    title: "Tithi Calendar",
    description: "Tithi-focused month view.",
    sample: "Shukla Paksha day 5 — favorable starts (mock)",
  },
  "new-ruling": {
    title: "Ruling Analysis",
    description: "Extended ruling kundli analysis.",
    sample: "Composite ruling: Moon + Mercury + Venus\nTheme: communication & agreements (mock)",
  },
  "new-lsrd": {
    title: "LSRD Clock",
    description: "Lagna / Star / Rasi / Day clock.",
    sample: "L 14° | S Rohini | R Vrishabha | D Sunday (mock)",
  },
  "new-vedic": {
    title: "Vedic Calendar",
    description: "Vedic month and masa view.",
    sample: "Masa: Jyeshtha | Paksha: Krishna | Yoga: Siddhi (mock)",
  },
};
