-- RLS: anon/authenticated read-only; writes via service role in GH Actions only

ALTER TABLE games ENABLE ROW LEVEL SECURITY;
ALTER TABLE review_snapshots ENABLE ROW LEVEL SECURITY;
ALTER TABLE price_snapshots ENABLE ROW LEVEL SECURITY;
ALTER TABLE ingest_runs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "anon_select_games"
  ON games FOR SELECT
  TO anon, authenticated
  USING (true);

CREATE POLICY "anon_select_review_snapshots"
  ON review_snapshots FOR SELECT
  TO anon, authenticated
  USING (true);

CREATE POLICY "anon_select_price_snapshots"
  ON price_snapshots FOR SELECT
  TO anon, authenticated
  USING (true);

CREATE POLICY "anon_select_ingest_runs"
  ON ingest_runs FOR SELECT
  TO anon, authenticated
  USING (true);
