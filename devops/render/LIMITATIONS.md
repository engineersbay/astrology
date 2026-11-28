# Render preview — limits (Engineers Bay)

- Astro and SocietyHub share one Hobby workspace and **750 free instance hours / month**.
- `astro-office-api` sleeps after ~15 minutes idle; cold start can take about a minute.
- Static sites do not spend those hours.
- Do not add a third free web service here.
- Hobby allows **two** custom domains without a payment method. SocietyHub already uses both, so Astro ships on `*.onrender.com` until a card is added or a SocietyHub domain is removed.
- Database is TiDB `astro_office`, not Render Postgres.
- No persistent disk; no file uploads on the API.
- Google reuses `societyhub-web`. Astro still needs its own onboarded emails.
- Secrets stay in Render env vars only.
