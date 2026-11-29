# Astro Office Web

React + TypeScript client and Node/Express API for the Engineers Bay Astro Office preview.

## Quick start

```bash
npm install
cp .env.example .env
# set SEED_USER_EMAIL to the Gmail you will use (becomes approved superadmin)
npm run dev:preview
```

Open http://127.0.0.1:5175

- **Demo login:** `astro` / `demo123` (mock data, no API required for UI smoke)
- **Google:** SocietyHub Web client; new emails register as `pending` until an admin approves them

**Live:**

- Site: https://astro-office.engineersbay.in
- API: https://astro-office-api.onrender.com/health
- Repo: https://github.com/engineersbay/astrology

## Product slice

| Area | Behavior |
|------|----------|
| Auth | Google OAuth + pending/approved/rejected gate; seed user is admin |
| Users | Admin screen to approve/reject |
| Clients | Name, place, DOB/TOB, lat/lng/tz, notes |
| Astrology | `AstrologyProvider` → mock or Prokerala (+ TiDB `calc_cache`) |
| Agent | `LlmProvider` → mock or Azure OpenAI stage (`gpt-4.1-mini`) |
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
