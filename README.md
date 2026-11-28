# Astro Office Web

Interactive **Figma-like HTML product prototype** (mock charts) plus a **free Render preview**: one Node API, one Vite static site, and a database outside Render. The paid product (React + TypeScript + Node on IIS) is still the cost document, not this folder.

## Quick start

```bash
npm install
cp .env.example .env
# set SEED_USER_EMAIL to the Gmail you will click
npm run dev:preview
```

Open http://127.0.0.1:5175 . Demo sign-in still works:

- **Username:** `astro`
- **Password:** `demo123`

Google sign-in uses SocietyHub’s existing Web client. The email must already be seeded (`SEED_USER_EMAIL`) and listed as an OAuth test user. See [`devops/render/README.md`](devops/render/README.md).

**Live preview (Engineers Bay Render):**

- Site: `https://astro-office.engineersbay.in` (DNS CNAME → `astro-office.onrender.com`)
- Fallback: https://astro-office.onrender.com
- API: https://astro-office-api.onrender.com/health
- Repo: https://github.com/engineersbay/astrology

Cost document: [`docs/developer-cost-estimates.html`](docs/developer-cost-estimates.html).

## What the prototype includes

- Login / logout with `sessionStorage`
- Full Astro-Office-style dashboard modules (Main, K.P., Worksheets, Transits, Personal, Useful, NEW)
- Top tabs: Horoscope, Panchang Power, Muhurt, Counseling, FAQ, Maintenance, Settings
- Horoscopes form + client list (sample: Aadesh Jayant Kulkarni, Jalna)
- Buttons that open **dummy reports**: Print, Analysis, View, Instant Display, E-Mail, Time Sensitivity K.P.
- Shared report viewer with multi-page mock content
- Product roadmap screen linking to the cost estimates

Left sidebar = Figma-like screen navigator for demos.

## Tech

The free preview in this folder is the HTML UI plus a Node API (`GET /health`, Google sign-in, saved clients). The table below is still the later paid product.

| Layer | Paid proposal |
|--------|--------|
| UI | React + TypeScript |
| API | Node.js (TypeScript) gateway |
| Data | Third-party astrology APIs |
| Host | Windows IIS (static SPA + reverse proxy to Node) |

**Client proposal:** **₹4 Lakh fixed** · **1 month** (Architect + Developer + Tester). Then **₹25,000 / month** maintenance (API + same team). See [`docs/developer-cost-estimates.html`](docs/developer-cost-estimates.html).

## Project layout

```
apps/web/          Vite static site (prototype UI)
apps/api/          Node API: /health, Google sign-in, clients
render.yaml        Render Hobby blueprint (free API + static site)
devops/render/     Preview runbook and limits
docs/              Developer cost estimates
```

## Notes

- Chart calculations and reports are still **dummy**. Clients saved from Horoscopes are stored when the preview API is signed in.
- Render hosting steps: [`devops/render/README.md`](devops/render/README.md).
- Reference materials: Astro-Office screenshots, `Demo - Astro-Office - 2025.pdf`, books such as *Computer Astrology*.
