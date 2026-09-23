import {
  fetchSteamReviewsRaw,
  normalizeReviewSnapshot,
} from "../steam/reviews.js";
import { upsertReviewSnapshot } from "../supabase.js";
import { writeRawSnapshot } from "../util.js";
import { runIngestJob } from "./run-ingest.js";

const SOURCE = "steam-reviews";

await runIngestJob(SOURCE, async ({ comp }) => {
  const raw = await fetchSteamReviewsRaw(comp.appid);
  await writeRawSnapshot(SOURCE, comp.appid, raw);

  const snapshot = normalizeReviewSnapshot(comp.appid, raw);
  await upsertReviewSnapshot(snapshot);

  console.log(
    `[${SOURCE}] ${comp.name}: ${snapshot.positive_pct ?? "?"}% positive, ${snapshot.sample_size} negative samples`,
  );
});
