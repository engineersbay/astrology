# Render preview (Engineers Bay)

Astro Office Web runs on the **societyhub** Render workspace (`sandesh@engineersbay.in`), next to SocietyHub. It shares the Hobby plan’s **750 free instance hours**.

## Live URLs (today)

| Role | URL |
|---|---|
| Site | https://astro-office.onrender.com |
| API | https://astro-office-api.onrender.com |
| Health | https://astro-office-api.onrender.com/health |
| Repo | https://github.com/engineersbay/astrology |

Custom domains `astroat.engineersbay.in` / `api.astroat.engineersbay.in` are the target brand URLs. This Hobby workspace already has **two** custom domains on SocietyHub (`societyhub-client.engineersbay.in`, `societyhub-manage.engineersbay.in`). Render rejected more without a payment method. Until you add a card or free a SocietyHub domain slot, use the `.onrender.com` hosts above.

## Services

| Service | Type | Notes |
|---|---|---|
| `astro-office-api` | Free Node web service, Singapore | Auto-deploy `main`, health `/health` |
| `astro-office` | Static site | Publish `apps/web/dist`, rewrite `/*` → `/index.html` |

Database: TiDB database **`astro_office`** (same cluster family as SocietyHub, **not** the `societyhub` schema). Do not create Render Postgres/Redis.

Google: reuse Web client `societyhub-web` / `583640086898-uhmdenf6kpv8iskvdaju4pk4gpbmae20.apps.googleusercontent.com`.

Seeded preview user: `sandesh@engineersbay.in` (must also be an OAuth test user while consent is Testing).

## Google console (required for Sign in)

On [societyhub-web](https://console.cloud.google.com/auth/clients?project=societyhub-507013) add to Authorised JavaScript origins **and** redirect URIs (keep SocietyHub entries):

- `https://astro-office.onrender.com`
- `http://localhost:5175`
- `http://127.0.0.1:5175`

When custom domains work, also add `https://astroat.engineersbay.in`. Do not add `onrender.com` as a branding authorised domain.

## Env (already set on Render)

API: `DATABASE_URL`, `AUTH_SECRET`, `GOOGLE_CLIENT_ID`, `CORS_ORIGIN` (`https://astroat.engineersbay.in,https://astro-office.onrender.com`), `SEED_USER_EMAIL`, `SEED_USER_NAME`.

Static: `VITE_API_URL=https://astro-office-api.onrender.com`, `VITE_GOOGLE_CLIENT_ID` = Web client ID.

Start command is `npm start`. First boot already ran `npm run db:prepare` once.

## Custom domain later

1. Add a payment method, **or** remove one SocietyHub custom domain to free a slot.
2. Attach `astroat.engineersbay.in` to `astro-office` and `api.astroat.engineersbay.in` to `astro-office-api`.
3. Point DNS CNAMEs as Render shows.
4. Set static `VITE_API_URL=https://api.astroat.engineersbay.in`, API `CORS_ORIGIN=https://astroat.engineersbay.in`, redeploy both, update Google origins.

## Local

```bash
cp .env.example .env
# set SEED_USER_EMAIL
npm install
npm run dev:preview
```

## Done when

- `/health` returns `{ "ok": true, "service": "astro-office-api" }`
- Site loads and CORS allows the static origin
- Google button appears after origins are saved
- Sign-in with the seeded email succeeds
- A saved client survives refresh
