-- RTS Market Analyst — initial schema (build 1)
-- Flat tables per docs/ars/architecture.md § Supabase schema

-- games
CREATE TABLE games (
  appid BIGINT PRIMARY KEY,
  name TEXT NOT NULL,
  first_tracked_date DATE NOT NULL DEFAULT CURRENT_DATE,
  last_checked_date DATE
);

-- review_snapshots
CREATE TABLE review_snapshots (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  appid BIGINT NOT NULL REFERENCES games (appid) ON DELETE CASCADE,
  date DATE NOT NULL,
  total_reviews INTEGER,
  positive_pct NUMERIC(5, 2),
  top_negative_keywords TEXT[] NOT NULL DEFAULT '{}',
  sample_size INTEGER,
  UNIQUE (appid, date)
);

CREATE INDEX review_snapshots_appid_date_idx ON review_snapshots (appid, date DESC);

-- price_snapshots
CREATE TABLE price_snapshots (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  appid BIGINT NOT NULL REFERENCES games (appid) ON DELETE CASCADE,
  date DATE NOT NULL,
  region TEXT NOT NULL DEFAULT 'us',
  price NUMERIC(10, 2),
  currency TEXT,
  tags TEXT[] NOT NULL DEFAULT '{}',
  UNIQUE (appid, date, region)
);

CREATE INDEX price_snapshots_appid_date_idx ON price_snapshots (appid, date DESC);

-- ingest_runs (pipeline health)
CREATE TABLE ingest_runs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  source TEXT NOT NULL,
  started_at TIMESTAMPTZ NOT NULL,
  finished_at TIMESTAMPTZ,
  status TEXT NOT NULL CHECK (status IN ('running', 'success', 'failed')),
  games_processed INTEGER NOT NULL DEFAULT 0,
  error_message TEXT
);

CREATE INDEX ingest_runs_source_started_at_idx ON ingest_runs (source, started_at DESC);
