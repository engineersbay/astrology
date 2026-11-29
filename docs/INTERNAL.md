# Astro Office — internal / presentation notes

**Not linked from the product UI.** Keep sales decks, cost sheets, and engineering smoke notes here.

## Cost estimates (presentation)

Open from the repo only (not served on the live product site):

- [`developer-cost-estimates.html`](./developer-cost-estimates.html)

Legacy HTML prototype assets (if needed for demos offline):

- `apps/web/legacy/`

## Sign-in

Product UI is **Google sign-in only**. Approved / pending / rejected is enforced by the API.

Seed superadmin on migrate: `SEED_USER_EMAIL=sandesh@engineersbay.in`

## Usage & billing (future)

API records billable events in `usage_events`:

| Event | When |
|-------|------|
| `client_create` | Client saved |
| `chart_kundli` | Kundli calc |
| `chart_dosha` | Dosha calc |
| `match` | Compatibility |
| `panchang` | Panchang |
| `agent_chat` | Agent message |

Admin product screens:

- **Users** — approve / reject
- **Usage** — per-user unit counts

API: `GET /v1/admin/usage?from=&to=`

Metering is storage-only today. Plans / invoices come later.
