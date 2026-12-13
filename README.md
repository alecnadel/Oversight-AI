# Oversight-AI

Prototyping oversight for managing AI credit for SME B2B potential users for the biz.

Oversight AI shows an SME where every AI subscription, seat and credit is going, which tools
are no longer earning their keep, and what each cancellation, downgrade or reclaimed seat
would save — before the next renewal.

## What's here

- `web/` — React + Vite dashboard: overview, subscriptions, seats, alerts, approvals, clients.
- `server/` — Express API computing spend, utilisation, savings recommendations and alerts
  from a seed-driven JSON store. No external services or credentials needed.

## Run it

```bash
docker compose -f docker-compose.base44.yml up -d
```

Then open <http://localhost:3000>. The dashboard is served on port 3000 and `/api` is proxied
to the API service, so there is a single origin in development.

## Tests

```bash
docker compose -f docker-compose.base44.yml exec -T api npm test
```

`server/analytics.test.js` covers the value-score, utilisation and recommendation logic:
flagging thresholds, savings maths, ordering and idle-seat detection.

## Prototype data

`server/seed.js` holds a deterministic snapshot of four SME clients, 19 AI subscriptions and
145 seats. The store lives in the `oversight_data` volume and is rebuilt automatically when
`SEED_VERSION` in `server/seed.js` changes. Alert and approval decisions persist in that volume.

## Usage alerts

`server/threshold-alerts.js` turns the flagging logic into alerts. On every store load it raises
one alert per subscription that breaches a threshold (critical for cancel, warning for downgrade
and reclaim, info for review), refreshes existing ones, auto-resolves alerts whose usage recovered
and reopens them if it drops again — a manual resolution is respected until then. The Alerts page's
`Re-check usage` button runs the same check on demand via `POST /api/alerts/sync`.
