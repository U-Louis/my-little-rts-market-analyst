-- service_role bypasses RLS but still needs table GRANTs.
-- Ingest in GitHub Actions writes as service_role.

GRANT USAGE ON SCHEMA public TO service_role;

GRANT SELECT, INSERT, UPDATE ON TABLE
  public.games,
  public.review_snapshots,
  public.price_snapshots,
  public.ingest_runs
TO service_role;

ALTER DEFAULT PRIVILEGES IN SCHEMA public
  GRANT SELECT, INSERT, UPDATE ON TABLES TO service_role;
