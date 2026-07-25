# Astro Office Web

Interactive **Figma-like HTML product prototype** (mock data) plus a separate **developer cost & estimates** document for a React + TypeScript + Node.js astrology suite, inspired by Astro-Office, targeting local **IIS** deployment.

## Quick start

1. Open the prototype in a browser (no build step):

   [`presentation/index.html`](presentation/index.html)

2. Sign in with demo credentials:

   - **Username:** `astro`
   - **Password:** `demo123`

3. Open the cost document:

   [`docs/developer-cost-estimates.html`](docs/developer-cost-estimates.html)

## What the prototype includes

- Login / logout with `sessionStorage`
- Full Astro-Office-style dashboard modules (Main, K.P., Worksheets, Transits, Personal, Useful, NEW)
- Top tabs: Horoscope, Panchang Power, Muhurt, Counseling, FAQ, Maintenance, Settings
- Horoscopes form + client list (sample: Aadesh Jayant Kulkarni, Jalna)
- Buttons that open **dummy reports**: Print, Analysis, View, Instant Display, E-Mail, Time Sensitivity K.P.
- Shared report viewer with multi-page mock content
- Product roadmap screen linking to the cost estimates

Left sidebar = Figma-like screen navigator for demos.

## Tech (future build — not in this folder yet)

| Layer | Choice |
|--------|--------|
| UI | React + TypeScript |
| API | Node.js (TypeScript) gateway |
| Data | Third-party astrology APIs |
| Host | Windows IIS (static SPA + reverse proxy to Node) |

**Client proposal:** **₹4 Lakh fixed** · **1 month** (Architect + Developer + Tester). Then **₹25,000 / month** maintenance (API + same team). See [`docs/developer-cost-estimates.html`](docs/developer-cost-estimates.html).

## Project layout

```
presentation/
  index.html      # Prototype shell
  styles.css
  app.js          # Navigation, auth, screens
  mock-data.js    # Dummy clients, reports, modules
  reports.js      # Chart SVG / report helpers
docs/
  developer-cost-estimates.html
```

## Notes

- All calculations and reports are **dummy** — no live astrology API calls.
- Reference materials: Astro-Office screenshots, `Demo - Astro-Office - 2025.pdf`, books such as *Computer Astrology*.
