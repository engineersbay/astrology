# Render preview (Engineers Bay)

One Node API and one static site for Astro Office Web on the **societyhub** Render workspace (`sandesh@engineersbay.in`). This shares the Hobby plan’s **750 free instance hours** with SocietyHub. If usage grows, move Astro to another host or a paid plan.

Public URLs:

| Role | Domain |
|---|---|
| Site | `https://astroat.engineersbay.in` |
| API | `https://api.astroat.engineersbay.in` |

## One-time setup

1. Render workspace **societyhub** (already live for SocietyHub). Hobby. Watch Billing → Monthly Included Usage.
2. Connect GitHub → grant **engineersbay/astrology** (this repo only for these services).
3. [TiDB Cloud Serverless](https://tidbcloud.com/) → **new database** for Astro (same cluster is fine; do **not** reuse SocietyHub’s schema/database name). Do not create Render Postgres or Redis.
4. Build `DATABASE_URL` as `mysql://USER:PASSWORD@HOST:4000/dbname`. Encode `@` in the password as `%40`.
5. Google stays on the existing Web client. Console user `sandesh@engineersbay.in`, project `societyhub-507013`, client `societyhub-web`.
   - Client ID: `583640086898-uhmdenf6kpv8iskvdaju4pk4gpbmae20.apps.googleusercontent.com`
   - Clients: https://console.cloud.google.com/auth/clients?project=societyhub-507013
6. Live git branch: **main**. Daily work on feature branches / PRs.

## Services

Region: **Singapore**. One free web service for Astro (`astro-office-api`). Static site does not use instance hours. Do not add a third free web service in this workspace.

### API (`astro-office-api`)

| Setting | Value |
|---|---|
| Runtime | Node |
| Instance type | Free |
| Health check | `/health` |
| Auto-deploy | On |
| Build | `npm ci` |
| Start | `npm start` |
| Custom domain | `api.astroat.engineersbay.in` |

Env vars (dashboard, not git):

| Variable | Value |
|---|---|
| `NODE_ENV` | `production` |
| `DATABASE_URL` | TiDB `mysql://` URL for the Astro database |
| `AUTH_SECRET` | long random string |
| `GOOGLE_CLIENT_ID` | the Web client ID above |
| `CORS_ORIGIN` | `https://astroat.engineersbay.in` |
| `SEED_USER_EMAIL` | Gmail allowed to sign in |
| `SEED_USER_NAME` | display name |

### Static site (`astro-office`)

| Setting | Value |
|---|---|
| Build | `npm ci && npm run build -w @astro-office/web` |
| Publish directory | `apps/web/dist` |
| Rewrite | source `/*`, destination `/index.html`, type rewrite |
| Custom domain | `astroat.engineersbay.in` |
| `VITE_API_URL` | `https://api.astroat.engineersbay.in` |
| `VITE_GOOGLE_CLIENT_ID` | the same Web client ID |

`VITE_*` is baked in at build time. Redeploy the static site after changing either value.

### DNS

At the DNS host for `engineersbay.in`, add the CNAME (or ALIAS) records Render shows for:

- `astroat.engineersbay.in` → static site
- `api.astroat.engineersbay.in` → web service

Wait for Render-managed TLS.

### Google console

On `societyhub-web`, add to Authorised JavaScript origins **and** redirect URIs (leave SocietyHub entries):

- `https://astroat.engineersbay.in`
- `http://localhost:5175`
- `http://127.0.0.1:5175`

Do not add `onrender.com` as a branding authorised domain. Consent stays SocietyHub / Testing. The sign-in Gmail must be an OAuth test user and match `SEED_USER_EMAIL`.

### First seed

Free services have no shell. Temporarily set the API start command to:

`npm run db:prepare && npm start`

Deploy, confirm `/health` and a sign-in, then set the start command back to `npm start`.

## Later deploys

Feature branch → pull request → merge to `main` → Render rebuilds. Do not upload a build by hand.

## Local

```bash
cp .env.example .env
# set SEED_USER_EMAIL to your test Gmail
npm install
npm run dev:preview
```

`DATABASE_URL=memory` is only for a laptop. The Render API must use TiDB.

## Done when

- `https://api.astroat.engineersbay.in/health` is OK
- `https://astroat.engineersbay.in` loads and can call the API
- Google button appears
- Sign-in with a seeded test-user Gmail succeeds
- A saved client is still there after refresh
