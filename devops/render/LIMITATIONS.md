# Render preview — limits (Engineers Bay)

Astro Office Web preview runs on the **societyhub** Render Hobby workspace with SocietyHub.

- One free Astro web service (`astro-office-api`) plus SocietyHub’s `societyhub-api` share **750 instance hours / month**.
- Services sleep after about 15 minutes idle. Cold start can take about a minute.
- Static sites (`astro-office`, SocietyHub client/manage) do not spend those hours.
- A third always-on free web service can exhaust the quota and suspend the **whole** workspace.
- No Render Postgres and no Render Redis. Database is TiDB Cloud Serverless (Astro’s own database name).
- No persistent disk. This preview does not upload files to the API.
- If usage grows, move Astro to another host or upgrade — do not keep burning shared free hours.
- Google sign-in reuses SocietyHub’s Web client `societyhub-web`. That does not copy SocietyHub users; Astro still needs the email in its own database.
- Secrets stay in Render env vars. Do not commit `DATABASE_URL`, `AUTH_SECRET`, or the Google client secret.
