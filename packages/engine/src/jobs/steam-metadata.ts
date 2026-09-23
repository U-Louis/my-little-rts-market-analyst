import {
  fetchSteamStoreRaw,
  normalizePriceSnapshot,
} from "../steam/store.js";
import { upsertPriceSnapshot } from "../supabase.js";
import { writeRawSnapshot } from "../util.js";
import { runIngestJob } from "./run-ingest.js";

const SOURCE = "steam-metadata";
const REGION = process.env.STEAM_STORE_REGION?.trim() || "us";

await runIngestJob(SOURCE, async ({ comp }) => {
  const raw = await fetchSteamStoreRaw(comp.appid, REGION);
  await writeRawSnapshot(SOURCE, comp.appid, raw);

  const snapshot = normalizePriceSnapshot(comp.appid, raw);
  if (!snapshot) {
    throw new Error("Steam store response missing or unsuccessful");
  }

  await upsertPriceSnapshot(snapshot);

  const priceLabel =
    snapshot.price == null
      ? "n/a"
      : `${snapshot.currency ?? ""} ${snapshot.price}`.trim();

  console.log(
    `[${SOURCE}] ${comp.name}: ${priceLabel}, ${snapshot.tags.length} tags`,
  );
});
