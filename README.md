# Oversight-AI

Prototyping oversight for managing AI credit for SME B2B potential users for the biz.

Oversight AI shows an SME where every AI subscription, seat and credit is going, which tools
are no longer earning their keep, and what each cancellation, downgrade or reclaimed seat
would save — before the next renewal.

## What's here

- `web/` — React + Vite app: a public landing page, test-account sign-up, a self-serve
  workspace (dashboard, subscriptions, thresholds, analysis) and the seeded sample portfolio.
- `server/` — Express API computing spend, utilisation, savings recommendations and alerts
  from a seed-driven JSON store. No external services or credentials needed.

## Run it

```bash
docker compose -f docker-compose.base44.yml up -d
```

Then open <http://localhost:3000>. The app is served on port 3000 and `/api` is proxied
to the API service, so there is a single origin in development.

## Deploy

`Dockerfile` builds a production image in which one Node process serves the built React app
and the API on the same origin (no CORS, no separate frontend host):

```bash
docker build -t oversight-ai .
docker run -p 8000:8000 -v oversight_data:/data oversight-ai
```

Open <http://localhost:8000>. Environment:

| Variable | Default | Purpose |
| --- | --- | --- |
| `PORT` | `8000` | Port the server listens on (bind to the host's `$PORT` if it sets one) |
| `DATA_DIR` | `/data` | Directory holding `db.json` — **must be a persistent volume** |

Accounts, workspaces, check-ins and alert/approval decisions all live in `DATA_DIR/db.json`,
so without a persistent volume mounted there, every redeploy resets the app to the seed. The
container needs no external services or credentials. Any Docker host works (Render, Railway,
Fly.io, a VPS); mount a disk/volume at `/data` and expose the server's port.

### Render

`render.yaml` is a Render blueprint for exactly that setup — Docker service, health check on
`/api/health`, and a 1 GB disk mounted at `/data`:

1. In the [Render dashboard](https://dashboard.render.com), choose **New → Blueprint** and pick
   this repository. Render reads `render.yaml` and shows the `oversight-ai` service.
2. **Apply** — the first build takes a few minutes and produces
   `https://oversight-ai.onrender.com` (Render appends a suffix if that name is taken).
3. Send testers the URL. They create their own account on `/signup`; nothing else is needed.

Render injects `PORT` itself; the server listens on it. The disk requires a paid instance type
(Starter) — persistent disks are not available on the free plan, and without one the app resets
to the seed on every deploy or spin-down. `autoDeploy` rebuilds the service on each push to the
tracked branch.

## Routes

| Route | What it shows |
| --- | --- |
| `/` | Landing page when signed out; redirects to `/workspace` when signed in |
| `/signup`, `/signin` | Create a test account or sign back in |
| `/workspace` | The account's own dashboard: KPIs, savings actions, thresholds in force |
| `/workspace/subscriptions` | Add, edit and remove the account's AI/SaaS subscriptions |
| `/workspace/settings` | Configurable efficiency thresholds, plus delete-account |
| `/workspace/analysis` | Savings projection, check-in history and spend/savings trend |
| `/demo` | Seeded four-client sample portfolio (overview) |
| `/subscriptions`, `/seats`, `/alerts`, `/approvals`, `/clients` | Sample portfolio pages |

## Accounts and workspaces

Sign-up asks for a name, email, password and whether the user is tracking a business or their
own tools. Each account gets its own workspace stored on the user record in the local store:
subscriptions, thresholds and check-ins. Passwords are salted and hashed with scrypt; sessions
are random tokens with a 30-day expiry, sent as an HttpOnly `SameSite=Lax` cookie and also
returned to the SPA as a bearer token kept in `localStorage`. The token keeps sessions alive in
embedded previews where third-party cookies are blocked; the server accepts either transport.
Signing out destroys the session and clears both. `DELETE /api/auth/account` removes the account
and its workspace (exposed as "Delete my account" in the workspace settings).

## Configurable thresholds

Every workspace stores its own thresholds, edited on `/workspace/settings`:

| Setting | Default | Effect |
| --- | --- | --- |
| `cancelBelowPct` | 25% | Below this utilisation the tool is flagged to cancel |
| `downgradeBelowPct` | 45% | Between the two cut-offs a smaller plan is suggested |
| `reclaimMinSeats` | 2 | Idle seats needed before a seat-reclaim flag |
| `reviewScoreBelow` | 55 | Value-score cut-off for a usage review |
| `idleDays` | 21 | How long a seat must be unused to count as idle |

The workspace value score blends utilisation with the user's own importance rating:
`round(60 × utilisation + 40 × (usefulness − 1) / 4)`. Flags run in order
cancel → downgrade → reclaim seats → review, so only one action (and one saving) is raised per
subscription. `server/analytics.js` exposes `recommendationFor(subscription, thresholds)` and
`buildRecommendations(db, subscriptions, thresholds)`; the sample portfolio uses the defaults.

## Analysis over time

A check-in snapshots spend, utilisation, seats and identified savings for the day. One is
recorded automatically whenever a subscription is added, edited or removed (one per day,
capped at 24), and `Log today's check-in` on `/workspace/analysis` records one on demand. The
analysis page charts spend against savings from those snapshots and projects the 12-month
saving if every current recommendation is actioned.

## API

- `POST /api/auth/signup`, `POST /api/auth/signin`, `POST /api/auth/signout`, `GET /api/auth/me`,
  `DELETE /api/auth/account`
- `GET /api/workspace` — analysis for the signed-in account
- `POST /api/workspace/subscriptions`, `PATCH /api/workspace/subscriptions/:id`,
  `DELETE /api/workspace/subscriptions/:id`
- `PUT /api/workspace/settings`
- `POST /api/workspace/checkins` (optional `{ "date": "YYYY-MM-DD" }` to backfill)
- Sample portfolio: `/api/overview`, `/api/clients`, `/api/subscriptions`, `/api/seats`,
  `/api/alerts`, `/api/alerts/sync`, `/api/approvals`, `/api/counts`

## Tests

```bash
docker compose -f docker-compose.base44.yml exec -T api npm test
```

`server/analytics.test.js` covers value-score, utilisation and recommendation logic;
`server/workspace.test.js` covers configurable thresholds, derived scores, savings totals,
input normalisation and check-in history; `server/auth.test.js` covers password hashing and
session tokens over both cookie and bearer transports.

## Prototype data

`server/seed.js` holds a deterministic snapshot of four SME clients, 19 AI subscriptions and
145 seats. The store lives in the `oversight_data` volume and is rebuilt automatically when
`SEED_VERSION` in `server/seed.js` changes. Alert and approval decisions, accounts and
workspaces persist in that volume.

## Usage alerts

`server/threshold-alerts.js` turns the flagging logic into alerts. On every store load it raises
one alert per subscription that breaches a threshold (critical for cancel, warning for downgrade
and reclaim, info for review), refreshes existing ones, auto-resolves alerts whose usage recovered
and reopens them if it drops again — a manual resolution is respected until then. The Alerts page's
`Re-check usage` button runs the same check on demand via `POST /api/alerts/sync`.
