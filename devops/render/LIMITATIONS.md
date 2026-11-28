# Render preview — limits (Engineers Bay)

- Astro and SocietyHub share one Hobby workspace and **750 free instance hours / month**.
- `astro-office-api` sleeps after ~15 minutes idle; cold start can take about a minute.
- Hobby allows **two** custom domains without a card. Current use: SocietyHub client + `astro-office.engineersbay.in`. Manage uses `societyhub-manage.onrender.com` only.
- Astro API stays on `astro-office-api.onrender.com` until another domain slot or a payment method exists.
- Database is TiDB `astro_office`, not Render Postgres.
- No persistent disk; no file uploads on the API.
- Google reuses `societyhub-web`. Astro still needs its own onboarded emails.
- Secrets stay in Render env vars only.
