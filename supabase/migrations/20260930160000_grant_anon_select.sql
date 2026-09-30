-- Local Vue viewer reads as anon (RLS SELECT policies already exist).
-- Table GRANTs are still required, same as service_role for writes.

GRANT USAGE ON SCHEMA public TO anon, authenticated;

GRANT SELECT ON TABLE
  public.games,
  public.review_snapshots,
  public.price_snapshots,
  public.ingest_runs
TO anon, authenticated;

ALTER DEFAULT PRIVILEGES IN SCHEMA public
  GRANT SELECT ON TABLES TO anon, authenticated;
