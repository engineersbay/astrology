# Astro Office Web

React + TypeScript client and Node/Express API for Engineers Bay **Astro Office** (production product).

## Quick start

```bash
npm install
cp .env.example .env
# set SEED_USER_EMAIL to the Gmail you will use (becomes approved superadmin)
npm run dev:preview
```

Open http://127.0.0.1:5175

- **Sign in:** Google OAuth only (approved users). New emails stay `pending` until an admin approves them.
- **Internal notes / cost sheet / local smoke:** see [`docs/INTERNAL.md`](docs/INTERNAL.md) — not linked from the product UI.

**Live:**

- Site: https://astro-office.engineersbay.in
- API: https://astro-office-api.onrender.com/health
- Repo: https://github.com/engineersbay/astrology

## Product slice

| Area | Behavior |
|------|----------|
| Auth | Google OAuth only + pending/approved/rejected gate; seed user is superadmin |
| Users / Usage | Admin approve/reject + per-user usage metering (billing later) |
| Clients | Name, place, DOB/TOB, lat/lng/tz, notes |
| Astrology | `AstrologyProvider` → mock or Prokerala (+ TiDB `calc_cache`) |
| Agent | `LlmProvider` → mock or Azure OpenAI stage (`gpt-4.1-mini`) |
| Usage | `usage_events` per user (charts, match, panchang, agent, clients); `GET /v1/admin/usage` for billing prep |
| UI | React + TypeScript, mobile drawer nav |

## Env

See `.env.example`. Important keys:

- `ASTROLOGY_PROVIDER=mock|prokerala` + `PROKERALA_CLIENT_ID` / `PROKERALA_CLIENT_SECRET`
- `LLM_PROVIDER=mock|azure` + `AZURE_OPENAI_*`
- `SEED_USER_EMAIL` (approved **superadmin** on migrate/seed; production uses `sandesh@engineersbay.in`)

## Tests

```bash
npm run test:unit
npm run test:integration
npm run test:ci    # ≥95% lines/statements/functions on API
npm run build
```

## Layout

```
apps/web/     React + TypeScript (Vite)
apps/api/     Express API + providers
render.yaml   Render Hobby blueprint
devops/render Preview runbook
```
