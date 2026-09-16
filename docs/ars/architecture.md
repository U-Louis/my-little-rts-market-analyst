# RTS Market Analyst — Architecture

Concise implementation architecture. Data sources, tiers, cadence, and ROI rationale live in [idea.md](./idea.md).

---

## Stack

| Layer | Choice |
|---|---|
| Engine | TypeScript (Node) |
| Scheduling | GitHub Actions — one workflow per source |
| Store | Supabase (Postgres) — normalized rows only |
| Raw snapshots | GitHub Actions artifacts only (not in Supabase) |
| Viewer | Local Vite + Vue — reads Supabase directly |
| AI | None |

**Repo:** public — pipeline code and comp list are visible. Supabase data and all keys stay out of git.

---

## Pipeline

```mermaid
flowchart LR
    COMP[data/comps.json] --> ING[GH Action<br/>TS ingest job]
    SRC[External APIs] --> ING
    ING --> ART[Workflow artifact<br/>raw JSON]
    ING --> NORM[Normalize + analyze]
    NORM --> SB[(Supabase)]
    SB --> VUE[Local Vite/Vue]
```

1. **Ingest** — fetch from source API, write raw response as a workflow artifact.
2. **Normalize** — map to entity schema (Section 7 in idea.md), compute rollups (keyword counts, week-over-week deltas).
3. **Persist** — upsert normalized rows into Supabase via service role.
4. **Present** — local Vue app queries Supabase via anon key.

Jobs are independent: a broken Reddit workflow must not block Steam reviews.

---

## Security

Two channels, no keys in the repo:

| Channel | Keys | Purpose |
|---|---|---|
| **GitHub Secrets** | `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY` | GH Actions ingest → write to Supabase |
| **Local machine** | `SUPABASE_URL`, `SUPABASE_ANON_KEY` in `.env.local` (gitignored) | Vite/Vue viewer → read from Supabase |

- **Writes:** engine in GH Actions only, via service role (bypasses RLS).
- **Reads:** local Vue app only, via anon key + RLS `SELECT` policies.
- **Public repo is fine:** secrets live in GitHub Secrets and on your machine — never committed. Supabase data stays private behind RLS regardless of repo visibility.

---

## Supabase schema

Flat tables matching [idea.md §7](./idea.md#7-data-model-generic-schema-not-tied-to-any-database):

**games**
`appid (pk), name, first_tracked_date, last_checked_date`

**review_snapshots**
`id, appid (fk), date, total_reviews, positive_pct, top_negative_keywords (text[]), sample_size`

**price_snapshots**
`id, appid (fk), date, region, price, currency, tags (text[])`

**ingest_runs** *(supports health view)*
`id, source, started_at, finished_at, status, games_processed, error_message`

Tier 2+ tables (`community_snapshots`, `wishlist_snapshots`) added when those sources ship.

---

## Comp list

`data/comps.json` in repo — version-controlled list of Steam `appid`s. Each ingest job upserts games before fetching.

```json
[
  { "appid": 123456, "name": "Example RTS" }
]
```

---

## GitHub Actions

One workflow per source. Tier 1:

| Workflow | Schedule | Source |
|---|---|---|
| `ingest-steam-reviews.yml` | Weekly (cron) | Steam Reviews API |
| `ingest-steam-metadata.yml` | Weekly (cron) | Steam Store API |

Each run: checkout → `npm ci` → upsert comps → fetch per game → upload raw JSON artifact → normalize → write to Supabase → record `ingest_runs`.

Raw artifacts use GitHub's default retention (~90 days). Re-fetch if older raw data is needed.

---

## Vue viewer (local)

Direct `@supabase/supabase-js` from the browser. Three views in v1:

1. **Overview** — comps × this week vs last week: review %, price, tag changes.
2. **Comp detail** — per-game drill-down: keyword list, price history, tag diff.
3. **Health** — last successful ingest per source, row counts, errors.

Run with `npm run dev` in `packages/web`. Viewer is local-only; Supabase anon key never leaves your machine.

---

## Repo layout

```
data/
  comps.json                 # tracked comp list
packages/
  engine/                    # fetch, normalize, supabase writer
  web/                       # Vite + Vue viewer
supabase/
  migrations/                # schema + RLS policies
.github/workflows/
  ingest-steam-reviews.yml
  ingest-steam-metadata.yml
```

---

## Build order

1. Supabase schema + RLS + `comps.json` seed
2. Engine: Steam reviews ingest → normalize → Supabase
3. Engine: Steam store metadata ingest
4. GH Actions workflows for both
5. Vue: health → overview → comp detail

Tier 2 (Reddit, Twitch) and Tier 3 (IGDB) follow the same pattern once Tier 1 has run reliably for a few weeks. Steamworks CSV import and manual SteamDB notes are out of band until relevant.
