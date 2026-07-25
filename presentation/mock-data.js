/* Astro Office Web — mock payloads for Figma-like HTML prototype */
window.ASTRO_MOCK = {
  credentials: { username: "astro", password: "demo123" },

  clients: [
    {
      id: "c1",
      name: "Aadesh Jayant Kulkarni",
      gender: "M",
      father: "Mr Jayant Balkrishna Kulkarni",
      mother: "Mrs Sampada Jayant Kulkarni",
      dob: { d: 16, m: 12, y: 2007, weekday: "Sunday" },
      tob: { h: 10, min: 50, s: 0 },
      ghatipal: "26:52:30",
      country: "India",
      place: "Jalna/MS",
      lat: "019° 48′ N",
      lng: "075° 54′ E",
      tz: "+05:30",
      dst: "00",
      wartime: "00",
      outputSize: "A4 (Full page)",
      language: "Marathi",
      ayanamsa: "CP",
      module: "ALL",
      chartStyle: "North",
      astrologer: "Shree Ujjwal Pawale",
      group: "All",
      summary: "16/12/2007 - 10:50:00, jalna/ms / india, 019:48:n, 075:54:e, +05:30, 00, 00",
    },
    {
      id: "c2",
      name: "Aaditi Rajesh Patil",
      gender: "F",
      father: "Mr Rajesh Patil",
      mother: "Mrs Meena Patil",
      dob: { d: 4, m: 3, y: 1998, weekday: "Wednesday" },
      tob: { h: 14, min: 22, s: 10 },
      ghatipal: "18:10:05",
      country: "India",
      place: "Pune/MH",
      lat: "018° 31′ N",
      lng: "073° 51′ E",
      tz: "+05:30",
      dst: "00",
      wartime: "00",
      outputSize: "A4 (Full page)",
      language: "English",
      ayanamsa: "CP",
      module: "ALL",
      chartStyle: "North",
      astrologer: "Shree Ujjwal Pawale",
      group: "Marriage",
      summary: "04/03/1998 - 14:22:10, pune/mh / india, 018:31:n, 073:51:e, +05:30",
    },
    {
      id: "c3",
      name: "Rohan Suresh Deshmukh",
      gender: "M",
      father: "Mr Suresh Deshmukh",
      mother: "Mrs Kavita Deshmukh",
      dob: { d: 21, m: 7, y: 1992, weekday: "Tuesday" },
      tob: { h: 6, min: 5, s: 0 },
      ghatipal: "12:40:00",
      country: "India",
      place: "Nagpur/MH",
      lat: "021° 09′ N",
      lng: "079° 05′ E",
      tz: "+05:30",
      dst: "00",
      wartime: "00",
      outputSize: "A4 (Full page)",
      language: "Marathi",
      ayanamsa: "Lahiri",
      module: "ALL",
      chartStyle: "South",
      astrologer: "Shree Ujjwal Pawale",
      group: "Career",
      summary: "21/07/1992 - 06:05:00, nagpur/mh / india",
    },
    {
      id: "c4",
      name: "Sneha Anil Joshi",
      gender: "F",
      father: "Mr Anil Joshi",
      mother: "Mrs Sunita Joshi",
      dob: { d: 9, m: 11, y: 2001, weekday: "Friday" },
      tob: { h: 19, min: 45, s: 30 },
      ghatipal: "31:15:20",
      country: "India",
      place: "Mumbai/MH",
      lat: "018° 58′ N",
      lng: "072° 50′ E",
      tz: "+05:30",
      dst: "00",
      wartime: "00",
      outputSize: "A4 (Full page)",
      language: "English",
      ayanamsa: "CP",
      module: "ALL",
      chartStyle: "North",
      astrologer: "Shree Ujjwal Pawale",
      group: "All",
      summary: "09/11/2001 - 19:45:30, mumbai/mh / india",
    },
  ],

  planets: [
    { name: "Lagna", sign: "Aquarius", deg: "12° 18′", nakshatra: "Shatabhisha", lord: "Rahu", house: 1 },
    { name: "Sun", sign: "Sagittarius", deg: "00° 42′", nakshatra: "Mula", lord: "Ketu", house: 11 },
    { name: "Moon", sign: "Cancer", deg: "18° 05′", nakshatra: "Ashlesha", lord: "Mercury", house: 6 },
    { name: "Mars", sign: "Gemini", deg: "24° 11′", nakshatra: "Punarvasu", lord: "Jupiter", house: 5 },
    { name: "Mercury", sign: "Scorpio", deg: "15° 33′", nakshatra: "Anuradha", lord: "Saturn", house: 10 },
    { name: "Jupiter", sign: "Sagittarius", deg: "28° 40′", nakshatra: "Uttara Ashadha", lord: "Sun", house: 11 },
    { name: "Venus", sign: "Capricorn", deg: "09° 22′", nakshatra: "Uttara Ashadha", lord: "Sun", house: 12 },
    { name: "Saturn", sign: "Leo", deg: "04° 55′", nakshatra: "Magha", lord: "Ketu", house: 7 },
    { name: "Rahu", sign: "Aquarius", deg: "21° 08′", nakshatra: "Purva Bhadrapada", lord: "Jupiter", house: 1 },
    { name: "Ketu", sign: "Leo", deg: "21° 08′", nakshatra: "Purva Phalguni", lord: "Venus", house: 7 },
  ],

  doshas: [
    { name: "Mangal Dosha", status: "Partial", note: "Mars in 5th — consider Ardh Manglik in match-making." },
    { name: "Kaal Sarp Dosha", status: "Not Found", note: "All planets not hemmed by Rahu–Ketu." },
    { name: "Pitra Dosha", status: "Mild", note: "Sun afflicted by Saturn aspect (mock)." },
    { name: "Shani Dosha", status: "Watch", note: "Saturn in 7th — relationship timing caution." },
  ],

  reportPages: [
    { id: "yp2025", title: "Yearly Predictions — 2025", pages: "2–5" },
    { id: "fav", title: "Favourable Points", pages: "6" },
    { id: "kpconcise", title: "K.P. Concise Page", pages: "7" },
    { id: "param", title: "Paramparik Concise Page", pages: "8" },
    { id: "rasi", title: "Rasi Changes over Dasa (Maha Dasa — Guru)", pages: "46–54" },
    { id: "ashtak", title: "Ashtakvarga", pages: "12–15" },
    { id: "shodash", title: "Shodashvarga with Ashtakvarga", pages: "16–22" },
    { id: "ashtakdasa", title: "Ashtakvarga Dasa", pages: "23–25" },
    { id: "kaal", title: "Kaal Vibhag Type — 1", pages: "26" },
    { id: "dosh", title: "Dosha Analysis", pages: "27–28" },
    { id: "bhava", title: "Bhava Kundli Summary", pages: "29–30" },
    { id: "dasha", title: "Vimshottari Dasha Overview", pages: "31–35" },
  ],

  reportContent: {
    yp2025: {
      title: "Yearly Predictions — 2025",
      html: `
        <h3>Overview</h3>
        <p>For <strong>Aadesh Jayant Kulkarni</strong>, year 2025 runs under residual <em>Guru Mahadasha</em> with <em>Shani Antardasha</em> from March. Career visibility improves after June; health needs routine discipline in Q1.</p>
        <table>
          <thead><tr><th>Period</th><th>Focus</th><th>Score</th></tr></thead>
          <tbody>
            <tr><td>Jan–Mar</td><td>Studies / skill upgrade</td><td>72</td></tr>
            <tr><td>Apr–Jun</td><td>Family support, short travel</td><td>78</td></tr>
            <tr><td>Jul–Sep</td><td>Opportunity window — interviews</td><td>85</td></tr>
            <tr><td>Oct–Dec</td><td>Consolidation, savings</td><td>74</td></tr>
          </tbody>
        </table>
        <p class="muted">Dummy narrative for prototype — replace with API text in production.</p>`,
    },
    fav: {
      title: "Favourable Points",
      html: `
        <h3>Favourable Points (Mock)</h3>
        <ul>
          <li><strong>Lucky numbers:</strong> 3, 12, 21</li>
          <li><strong>Favourable days:</strong> Thursday, Sunday</li>
          <li><strong>Colours:</strong> Yellow, Cream</li>
          <li><strong>Directions:</strong> North-East for study; West for travel</li>
          <li><strong>Gem suggestion:</strong> Yellow Sapphire (Pukhraj) — consult gemologist</li>
        </ul>`,
    },
    kpconcise: {
      title: "K.P. Concise Page",
      html: `
        <h3>K.P. Snapshot</h3>
        <table>
          <thead><tr><th>Cusp</th><th>Sign Lord</th><th>Star Lord</th><th>Sub Lord</th></tr></thead>
          <tbody>
            <tr><td>1</td><td>Saturn</td><td>Rahu</td><td>Mercury</td></tr>
            <tr><td>2</td><td>Jupiter</td><td>Ketu</td><td>Venus</td></tr>
            <tr><td>7</td><td>Sun</td><td>Ketu</td><td>Saturn</td></tr>
            <tr><td>10</td><td>Mars</td><td>Saturn</td><td>Jupiter</td></tr>
          </tbody>
        </table>
        <p>Ruling planets at query time (mock): <strong>Day Lord Sun · Asc Star Rahu · Moon Star Mercury</strong>.</p>`,
    },
    param: {
      title: "Paramparik Concise Page",
      html: `
        <h3>Traditional Summary</h3>
        <p>Lagna Aquarius, Moon Cancer. Jupiter in own sign supports dharma &amp; higher learning. 10th house Scorpio with Mercury indicates analytical career path.</p>
        <p><strong>Yoga:</strong> Budha-Aditya (mild) · Hamsa Yoga influence via Jupiter.</p>`,
    },
    rasi: {
      title: "Rasi Changes over Dasa — Guru",
      html: `
        <h3>Maha Dasa — Guru (sample pages 46–54)</h3>
        <table>
          <thead><tr><th>Antardasha</th><th>From</th><th>To</th><th>Rasi emphasis</th></tr></thead>
          <tbody>
            <tr><td>Guru–Guru</td><td>12/03/2018</td><td>30/04/2020</td><td>Sagittarius / 11H</td></tr>
            <tr><td>Guru–Shani</td><td>30/04/2020</td><td>12/11/2022</td><td>Leo / 7H</td></tr>
            <tr><td>Guru–Budha</td><td>12/11/2022</td><td>18/02/2025</td><td>Scorpio / 10H</td></tr>
            <tr><td>Guru–Ketu</td><td>18/02/2025</td><td>25/01/2026</td><td>Leo / 7H</td></tr>
          </tbody>
        </table>`,
    },
    ashtak: {
      title: "Ashtakvarga",
      html: `
        <h3>Sarvashtakavarga (Mock Bindus)</h3>
        <table>
          <thead><tr><th>Sign</th><th>Bindus</th><th>Sign</th><th>Bindus</th></tr></thead>
          <tbody>
            <tr><td>Aries</td><td>28</td><td>Libra</td><td>25</td></tr>
            <tr><td>Taurus</td><td>31</td><td>Scorpio</td><td>29</td></tr>
            <tr><td>Gemini</td><td>27</td><td>Sagittarius</td><td>34</td></tr>
            <tr><td>Cancer</td><td>26</td><td>Capricorn</td><td>24</td></tr>
            <tr><td>Leo</td><td>30</td><td>Aquarius</td><td>32</td></tr>
            <tr><td>Virgo</td><td>28</td><td>Pisces</td><td>27</td></tr>
          </tbody>
        </table>`,
    },
    shodash: {
      title: "Shodashvarga",
      html: `
        <h3>Divisional Charts — Sample</h3>
        <table>
          <thead><tr><th>Varga</th><th>Lagna</th><th>Focus</th></tr></thead>
          <tbody>
            <tr><td>D-1 Rasi</td><td>Aquarius</td><td>Personality</td></tr>
            <tr><td>D-9 Navamsa</td><td>Libra</td><td>Marriage / dharma</td></tr>
            <tr><td>D-10 Dasamsa</td><td>Gemini</td><td>Career</td></tr>
            <tr><td>D-7 Saptamsa</td><td>Aries</td><td>Children</td></tr>
            <tr><td>D-12 Dwadasamsa</td><td>Virgo</td><td>Parents</td></tr>
          </tbody>
        </table>`,
    },
    ashtakdasa: {
      title: "Ashtakvarga Dasa",
      html: `<h3>Ashtakvarga Dasa (Mock)</h3><p>Current Kakshya: Jupiter · Strength 5/8 · Favourable for education and mentoring roles through mid-2026.</p>`,
    },
    kaal: {
      title: "Kaal Vibhag Type — 1",
      html: `<h3>Kaal Vibhag</h3><p>Day divided into 8 kaals. Birth falls in <strong>Ketu Kaal</strong> (mock). Remedial mantra count: 17,000.</p>`,
    },
    dosh: {
      title: "Dosha Analysis",
      html: `
        <h3>Dosha Summary</h3>
        <table>
          <thead><tr><th>Dosha</th><th>Status</th><th>Note</th></tr></thead>
          <tbody>
            <tr><td>Mangal</td><td>Partial</td><td>5th house Mars</td></tr>
            <tr><td>Kaal Sarp</td><td>Not Found</td><td>—</td></tr>
            <tr><td>Pitra</td><td>Mild</td><td>Sun–Saturn</td></tr>
            <tr><td>Shani</td><td>Watch</td><td>7th house</td></tr>
          </tbody>
        </table>`,
    },
    bhava: {
      title: "Bhava Kundli Summary",
      html: `
        <h3>House Highlights</h3>
        <ol>
          <li><strong>1H:</strong> Rahu with Lagna — unconventional path, networking.</li>
          <li><strong>5H:</strong> Mars — sharp intellect, competitive exams.</li>
          <li><strong>7H:</strong> Saturn + Ketu — delayed but stable partnerships.</li>
          <li><strong>10H:</strong> Mercury — communication / tech / analysis.</li>
          <li><strong>11H:</strong> Sun + Jupiter — gains via mentors &amp; father figures.</li>
        </ol>`,
    },
    dasha: {
      title: "Vimshottari Dasha Overview",
      html: `
        <h3>Current Dasha Tree</h3>
        <p><strong>Maha:</strong> Jupiter · <strong>Antar:</strong> Mercury · <strong>Pratyantar:</strong> Venus (mock dates).</p>
        <table>
          <thead><tr><th>Level</th><th>Lord</th><th>Start</th><th>End</th></tr></thead>
          <tbody>
            <tr><td>MD</td><td>Jupiter</td><td>12/03/2018</td><td>12/03/2034</td></tr>
            <tr><td>AD</td><td>Mercury</td><td>12/11/2022</td><td>18/02/2025</td></tr>
            <tr><td>PD</td><td>Venus</td><td>02/09/2024</td><td>18/02/2025</td></tr>
          </tbody>
        </table>`,
    },
  },

  matchMaking: {
    boy: "Rohan Suresh Deshmukh",
    girl: "Aaditi Rajesh Patil",
    total: 28,
    max: 36,
    gunas: [
      { name: "Varna", score: 1, max: 1 },
      { name: "Vashya", score: 2, max: 2 },
      { name: "Tara", score: 3, max: 3 },
      { name: "Yoni", score: 3, max: 4 },
      { name: "Graha Maitri", score: 4, max: 5 },
      { name: "Gana", score: 5, max: 6 },
      { name: "Bhakoot", score: 6, max: 7 },
      { name: "Nadi", score: 4, max: 8 },
    ],
    conclusion: "Match is Acceptable (28/36). Nadi partial; Mangal consideration advised per settings.",
  },

  panchang: {
    date: "Friday, 24 July 2026",
    place: "Pune, Maharashtra",
    tithi: "Shukla Paksha Tritiya",
    nakshatra: "Magha",
    yoga: "Siddha",
    karana: "Taitila",
    sunrise: "06:08",
    sunset: "19:12",
    moonrise: "09:40",
    rahukaal: "10:40 – 12:10",
    abhijit: "12:00 – 12:48",
    gulikai: "07:35 – 09:05",
    yamaghanta: "15:10 – 16:40",
  },

  muhurt: [
    { event: "Marriage", window: "07 Nov 2026 · 10:15–11:45", score: "Excellent" },
    { event: "Griha Pravesh", window: "18 Sep 2026 · 09:00–10:30", score: "Good" },
    { event: "Vehicle Purchase", window: "02 Aug 2026 · 11:00–12:20", score: "Good" },
    { event: "Business Start", window: "14 Oct 2026 · 08:40–10:10", score: "Excellent" },
    { event: "Namakaran", window: "05 Aug 2026 · 07:30–09:00", score: "Fair" },
  ],

  kpCusps: Array.from({ length: 12 }, (_, i) => ({
    cusp: i + 1,
    sign: ["Aq", "Pi", "Ar", "Ta", "Ge", "Cn", "Le", "Vi", "Li", "Sc", "Sg", "Cp"][i],
    degree: `${(i * 2 + 5) % 30}° ${(i * 7) % 60}′`,
    starLord: ["Rahu", "Jupiter", "Saturn", "Mercury", "Ketu", "Venus", "Sun", "Moon", "Mars", "Rahu", "Jupiter", "Saturn"][i],
    subLord: ["Mercury", "Venus", "Saturn", "Jupiter", "Mars", "Moon", "Sun", "Ketu", "Rahu", "Mercury", "Venus", "Saturn"][i],
  })),

  kpPrashna: Array.from({ length: 15 }, (_, i) => ({
    no: i + 1,
    significator: ["1, 5, 9", "2, 6, 11", "3, 7, 10", "4, 8, 12"][i % 4],
    verdict: ["Favourable", "Mixed", "Delayed", "Favourable"][i % 4],
    note: `Sample Prashna row ${i + 1} (of 249 style listing).`,
  })),

  transits: [
    { planet: "Saturn", from: "Aquarius", to: "Pisces", date: "29 Mar 2025", effect: "Career restructuring" },
    { planet: "Jupiter", from: "Taurus", to: "Gemini", date: "14 May 2025", effect: "Learning / sibling gains" },
    { planet: "Rahu", from: "Pisces", to: "Aquarius", date: "18 Oct 2025", effect: "Network expansion" },
    { planet: "Mars", from: "Leo", to: "Virgo", date: "02 Aug 2026", effect: "Health vigilance" },
  ],

  gems: [
    { planet: "Jupiter", gem: "Yellow Sapphire", weight: "3–5 ratti", finger: "Index", day: "Thursday" },
    { planet: "Venus", gem: "Diamond / White Sapphire", weight: "1–2 ratti", finger: "Middle", day: "Friday" },
    { planet: "Moon", gem: "Pearl", weight: "4–6 ratti", finger: "Little", day: "Monday" },
  ],

  numerology: {
    nameNumber: 7,
    destiny: 4,
    soul: 9,
    personality: 5,
    forecast: "Year 2026 personal year 3 — creative expansion, publishing, short courses.",
  },

  lalKitab: [
    { house: 1, planet: "Rahu", remedy: "Keep silver coin in pocket on Saturdays." },
    { house: 5, planet: "Mars", remedy: "Donate red lentils on Tuesdays." },
    { house: 7, planet: "Saturn", remedy: "Feed crows; avoid alcohol near family disputes." },
  ],

  babyNames: [
    { name: "Aarav", meaning: "Peaceful", rashi: "Mesha", nakshatra: "Ashwini" },
    { name: "Anaya", meaning: "Care", rashi: "Vrishabha", nakshatra: "Rohini" },
    { name: "Vihaan", meaning: "Dawn", rashi: "Mithuna", nakshatra: "Mriga" },
    { name: "Myra", meaning: "Beloved", rashi: "Karka", nakshatra: "Pushya" },
    { name: "Kabir", meaning: "Great", rashi: "Simha", nakshatra: "Magha" },
  ],

  bioRhythms: [
    { cycle: "Physical", value: 72, phase: "High" },
    { cycle: "Emotional", value: 41, phase: "Critical" },
    { cycle: "Intellectual", value: 88, phase: "Peak" },
  ],

  counseling: [
    { id: 1, client: "Aadesh Jayant Kulkarni", date: "12 Jul 2026", topic: "Education & career path", notes: "Discussed Guru–Budha period; suggested skill certifications." },
    { id: 2, client: "Aaditi Rajesh Patil", date: "08 Jul 2026", topic: "Marriage timing", notes: "Guna 28/36 with Rohan; Nadi remedies shared." },
    { id: 3, client: "Rohan Suresh Deshmukh", date: "01 Jul 2026", topic: "Business expansion", notes: "Saturn transit caution till Sep; partnership after Muhurt window." },
  ],

  faq: [
    { q: "Which Ayanamsa should I use?", a: "Default CP matches Astro-Office demos; Lahiri available in settings under Calculations → Ayanamsas." },
    { q: "How do I print only odd pages?", a: "Open Analysis → Page Selection → check Odd Pages, then Start Printing / View Report." },
    { q: "Is Kaal Sarp ignored?", a: "Settings → General option 2 can ignore Ardh Kaal Sarp in conclusions (mock toggle)." },
    { q: "Can reports be in Marathi?", a: "Set Language on the Horoscopes form; prediction language also under Settings → General." },
  ],

  settingsGeneral: {
    southIndianLang: "English",
    othersLang: "Auto (Same as calculations)",
    options: [
      { id: 1, label: "Ignore Mangal dosh consideration in Match-Making conclusion", checked: false },
      { id: 2, label: "Ignore Ardh Kaal Sarp Dosh if found", checked: false },
      { id: 3, label: "Ignore double dates if birthtime is between midnight and sunrise", checked: false },
      { id: 4, label: "Show Parashara Rating in Bhava Kundli", checked: true },
      { id: 5, label: "Use default styles in languages", checked: true },
      { id: 6, label: "Always change date format and reset back on exit", checked: false },
    ],
    printPolicy: "Normal",
  },

  dashboard: {
    Main: [
      { id: "horoscopes", label: "Horoscopes", screen: "horoscopes" },
      { id: "match", label: "Match-Making", screen: "matchmaking" },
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
  },

  navScreens: [
    { id: "dashboard", label: "Dashboard", group: "Core" },
    { id: "horoscopes", label: "Horoscopes", group: "Core" },
    { id: "analysis", label: "Analysis / Pages", group: "Core" },
    { id: "report-viewer", label: "Report Viewer", group: "Core" },
    { id: "instant-chart", label: "Instant Display", group: "Core" },
    { id: "matchmaking", label: "Match-Making", group: "Main" },
    { id: "gemstones", label: "Gem Stones", group: "Main" },
    { id: "numerology", label: "Numerology", group: "Main" },
    { id: "lalkitab", label: "Lal Kitab", group: "Main" },
    { id: "panchang", label: "Panchang Power", group: "Tabs" },
    { id: "muhurt", label: "Muhurt", group: "Tabs" },
    { id: "counseling", label: "Counseling", group: "Tabs" },
    { id: "faq", label: "FAQ", group: "Tabs" },
    { id: "maintenance", label: "Maintenance", group: "Tabs" },
    { id: "settings", label: "Settings", group: "System" },
    { id: "roadmap", label: "Product Roadmap", group: "System" },
  ],

  agents: [
    {
      id: "ag-kundli",
      name: "Kundli Agent",
      blurb: "Open birth chart, planets & dosha for a client.",
      screen: "horoscopes",
      action: "open",
      icon: "☿",
    },
    {
      id: "ag-match",
      name: "Match-Making Agent",
      blurb: "Guna Milan score and compatibility summary.",
      screen: "matchmaking",
      action: "report",
      module: "match",
      icon: "♡",
    },
    {
      id: "ag-panchang",
      name: "Panchang Agent",
      blurb: "Today’s tithi, nakshatra, rahukaal & muhurat.",
      screen: "panchang",
      action: "report",
      module: "panchang",
      icon: "☀",
    },
    {
      id: "ag-dosha",
      name: "Dosha Agent",
      blurb: "Mangal, Kaal Sarp & related flags with notes.",
      screen: "instant-chart",
      action: "report",
      module: "dosha",
      icon: "⚠",
    },
    {
      id: "ag-kp",
      name: "K.P. Agent",
      blurb: "Cusps, sub-lords & time-sensitivity snapshot.",
      screen: "kp-cusps",
      action: "report",
      module: "kp",
      icon: "◎",
    },
    {
      id: "ag-report",
      name: "Report Writer",
      blurb: "Generate a full multi-page dummy kundli pack.",
      screen: "report-viewer",
      action: "full-report",
      icon: "▤",
    },
  ],

  recentDefaults: [
    { id: "horoscopes", label: "Horoscopes" },
    { id: "matchmaking", label: "Match-Making" },
    { id: "panchang", label: "Panchang Power" },
    { id: "report-viewer", label: "Report Viewer" },
  ],

  agentReplies: {
    default:
      "I can help with kundli, match-making, panchang, dosha, K.P., or reports. Try: “open kundli”, “match score”, or “generate report”.",
    kundli:
      "Opening Horoscopes for the selected client. Use Analysis or View for the full dummy report pack.",
    match:
      "Guna Milan mock score is 28/36 (Acceptable). Nadi is partial — see Match-Making for the full table.",
    panchang:
      "Today’s mock panchang: Shukla Tritiya · Magha · Siddha yoga. Avoid Rahu Kaal mid-morning.",
    dosha:
      "Dosha Agent: Mangal Partial, Kaal Sarp Not Found, Pitra Mild. Open Instant Display for chips & chart.",
    report:
      "Generating a multi-page dummy report now. You can also use Print / View on Horoscopes.",
    kp: "K.P. snapshot ready — cusp 1 sub Mercury, day lord Sun. Open K.P. Cusps or Time Sensitivity for tables.",
  },
};
