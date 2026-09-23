import { createClient, type SupabaseClient } from "@supabase/supabase-js";

import { isDryRun, requireEnv } from "./env.js";
import type { Comp, PriceSnapshotRow, ReviewSnapshotRow } from "./types.js";
import { todayUtcDate } from "./util.js";

let client: SupabaseClient | null = null;

export function getSupabase(): SupabaseClient {
  if (!client) {
    client = createClient(
      requireEnv("SUPABASE_URL"),
      requireEnv("SUPABASE_SERVICE_ROLE_KEY"),
      { auth: { persistSession: false, autoRefreshToken: false } },
    );
  }
  return client;
}

export async function upsertGame(comp: Comp): Promise<void> {
  if (isDryRun()) {
    return;
  }
  const supabase = getSupabase();
  const today = todayUtcDate();

  const { data: existing, error: readError } = await supabase
    .from("games")
    .select("first_tracked_date")
    .eq("appid", comp.appid)
    .maybeSingle();

  if (readError) {
    throw readError;
  }

  const { error } = await supabase.from("games").upsert(
    {
      appid: comp.appid,
      name: comp.name,
      first_tracked_date: existing?.first_tracked_date ?? today,
      last_checked_date: today,
    },
    { onConflict: "appid" },
  );

  if (error) {
    throw error;
  }
}

export async function upsertReviewSnapshot(row: ReviewSnapshotRow): Promise<void> {
  if (isDryRun()) {
    return;
  }
  const { error } = await getSupabase()
    .from("review_snapshots")
    .upsert(row, { onConflict: "appid,date" });

  if (error) {
    throw error;
  }
}

export async function upsertPriceSnapshot(row: PriceSnapshotRow): Promise<void> {
  if (isDryRun()) {
    return;
  }
  const { error } = await getSupabase()
    .from("price_snapshots")
    .upsert(row, { onConflict: "appid,date,region" });

  if (error) {
    throw error;
  }
}

export async function startIngestRun(source: string): Promise<string> {
  const { data, error } = await getSupabase()
    .from("ingest_runs")
    .insert({
      source,
      started_at: new Date().toISOString(),
      status: "running",
      games_processed: 0,
    })
    .select("id")
    .single();

  if (error) {
    throw error;
  }

  return data.id as string;
}

export async function finishIngestRun(
  id: string,
  outcome: {
    status: "success" | "failed";
    games_processed?: number;
    error_message?: string | null;
  },
): Promise<void> {
  const { error } = await getSupabase()
    .from("ingest_runs")
    .update({
      finished_at: new Date().toISOString(),
      status: outcome.status,
      games_processed: outcome.games_processed ?? 0,
      error_message: outcome.error_message ?? null,
    })
    .eq("id", id);

  if (error) {
    throw error;
  }
}
