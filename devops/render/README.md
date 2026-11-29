# Render preview (Engineers Bay)

Astro Office Web runs on the **societyhub** Render workspace (`sandesh@engineersbay.in`), next to SocietyHub. It shares the Hobby plan’s **750 free instance hours**.

## Live URLs

| Role | URL |
|---|---|
| Site (brand) | `https://astro-office.engineersbay.in` (after DNS below) |
| Site (fallback) | https://astro-office.onrender.com |
| API | https://astro-office-api.onrender.com |
| Health | https://astro-office-api.onrender.com/health |
| Repo | https://github.com/engineersbay/astrology |

Hobby allows **two** custom domains without a card. Slots in use:

1. `societyhub-client.engineersbay.in` (SocietyHub resident app)
2. `astro-office.engineersbay.in` (this app)

`societyhub-manage.engineersbay.in` was removed so Astro could take a slot. Manage is admin-only at https://societyhub-manage.onrender.com.

API stays on `.onrender.com` until another domain slot or a payment method is available (`api.astro-office.engineersbay.in`).

## DNS (Squarespace — required)

`engineersbay.in` nameservers are Squarespace DNS. Add:

| Type | Host | Value |
|---|---|---|
| CNAME | `astro-office` | `astro-office.onrender.com` |

Same pattern as `societyhub-client` → `societyhub-client.onrender.com`.

Then wait for Render to mark `astro-office.engineersbay.in` **verified** and issue TLS (can take a few minutes after DNS propagates).

## Services

| Service | Type | Notes |
|---|---|---|
| `astro-office-api` | Free Node web service, Singapore | Auto-deploy `main`, health `/health` |
| `astro-office` | Static site | Publish `apps/web/dist`, rewrite `/*` → `/index.html`, custom domain `astro-office.engineersbay.in` |

Database: TiDB **`astro_office`** (not the `societyhub` schema).

Google: reuse `societyhub-web` / `583640086898-uhmdenf6kpv8iskvdaju4pk4gpbmae20.apps.googleusercontent.com`.

Seeded user: `sandesh@engineersbay.in` (must be an OAuth test user while consent is Testing).

## Google console

On [societyhub-web](https://console.cloud.google.com/auth/clients?project=societyhub-507013) add to Authorised JavaScript origins **and** redirect URIs (keep SocietyHub entries):

- `https://astro-office.engineersbay.in`
- `https://astro-office.onrender.com`
- `http://localhost:5175`
- `http://127.0.0.1:5175`

Do not add `onrender.com` as a branding authorised domain.

## Env (Render)

API: `DATABASE_URL`, `AUTH_SECRET`, `GOOGLE_CLIENT_ID`, `CORS_ORIGIN` (`https://astro-office.engineersbay.in,https://astro-office.onrender.com`), `SEED_USER_EMAIL`.

Optional live providers (default mock until set):

- `ASTROLOGY_PROVIDER=prokerala` + `PROKERALA_CLIENT_ID` / `PROKERALA_CLIENT_SECRET`
- `LLM_PROVIDER=azure` + `AZURE_OPENAI_ENDPOINT` / `AZURE_OPENAI_API_KEY` / `AZURE_OPENAI_DEPLOYMENT`

Static: `VITE_API_URL=https://astro-office-api.onrender.com`, `VITE_GOOGLE_CLIENT_ID` = Web client ID.

On boot the API migrates schema (users status/role, client geo, `calc_cache`) and seeds `SEED_USER_EMAIL` as approved admin. New Google users stay `pending` until approved in the Users screen.

## Local

```bash
cp .env.example .env
npm install
npm run dev:preview
```
