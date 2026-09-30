import { supabase } from "./supabase";
import type { Game, IngestRun, PriceSnapshot, ReviewSnapshot } from "./types";

function throwIfError(error: { message: string } | null): void {
  if (error) {
    throw new Error(error.message);
  }
}

export async function fetchGames(): Promise<Game[]> {
  const { data, error } = await supabase
    .from("games")
    .select("appid, name, first_tracked_date, last_checked_date")
    .order("name");
  throwIfError(error);
  return data ?? [];
}

export async function fetchGame(appid: number): Promise<Game | null> {
  const { data, error } = await supabase
    .from("games")
    .select("appid, name, first_tracked_date, last_checked_date")
    .eq("appid", appid)
    .maybeSingle();
  throwIfError(error);
  return data;
}

export async function fetchReviewSnapshots(
  appid?: number,
): Promise<ReviewSnapshot[]> {
  let query = supabase
    .from("review_snapshots")
    .select(
      "id, appid, date, total_reviews, positive_pct, top_negative_keywords, sample_size",
    )
    .order("date", { ascending: false });
  if (appid != null) {
    query = query.eq("appid", appid);
  }
  const { data, error } = await query;
  throwIfError(error);
  return data ?? [];
}

export async function fetchPriceSnapshots(
  appid?: number,
): Promise<PriceSnapshot[]> {
  let query = supabase
    .from("price_snapshots")
    .select("id, appid, date, region, price, currency, tags")
    .order("date", { ascending: false });
  if (appid != null) {
    query = query.eq("appid", appid);
  }
  const { data, error } = await query;
  throwIfError(error);
  return data ?? [];
}

export async function fetchIngestRuns(limit = 40): Promise<IngestRun[]> {
  const { data, error } = await supabase
    .from("ingest_runs")
    .select(
      "id, source, started_at, finished_at, status, games_processed, error_message",
    )
    .order("started_at", { ascending: false })
    .limit(limit);
  throwIfError(error);
  return data ?? [];
}

export async function countRows(
  table: "games" | "review_snapshots" | "price_snapshots" | "ingest_runs",
): Promise<number> {
  const { count, error } = await supabase
    .from(table)
    .select("*", { count: "exact", head: true });
  throwIfError(error);
  return count ?? 0;
}
