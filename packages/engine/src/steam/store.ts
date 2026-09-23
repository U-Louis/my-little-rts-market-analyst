import type { PriceSnapshotRow } from "../types.js";
import { todayUtcDate } from "../util.js";
import { steamGet } from "./http.js";

type StoreGenre = { description?: string };
type StoreCategory = { description?: string };
type PriceOverview = {
  final?: number;
  currency?: string;
};

type StoreData = {
  name?: string;
  price_overview?: PriceOverview;
  is_free?: boolean;
  genres?: StoreGenre[];
  categories?: StoreCategory[];
};

type AppDetailsResponse = Record<
  string,
  { success?: boolean; data?: StoreData }
>;

export type SteamStoreRaw = {
  region: string;
  response: AppDetailsResponse;
};

export async function fetchSteamStoreRaw(
  appid: number,
  region = "us",
): Promise<SteamStoreRaw> {
  const url = `https://store.steampowered.com/api/appdetails?appids=${appid}&cc=${region}&l=en`;
  const response = (await steamGet(url)) as AppDetailsResponse;
  return { region, response };
}

function collectTags(data: StoreData): string[] {
  const tags = new Set<string>();

  for (const genre of data.genres ?? []) {
    if (genre.description) {
      tags.add(genre.description);
    }
  }
  for (const category of data.categories ?? []) {
    if (category.description) {
      tags.add(category.description);
    }
  }

  return [...tags].sort((a, b) => a.localeCompare(b));
}

export function normalizePriceSnapshot(
  appid: number,
  raw: SteamStoreRaw,
): PriceSnapshotRow | null {
  const entry = raw.response[String(appid)];
  if (!entry?.success || !entry.data) {
    return null;
  }

  const data = entry.data;
  const overview = data.price_overview;
  let price: number | null = null;
  let currency: string | null = null;

  if (data.is_free) {
    price = 0;
    currency = overview?.currency ?? "USD";
  } else if (overview?.final != null) {
    price = overview.final / 100;
    currency = overview.currency ?? null;
  }

  return {
    appid,
    date: todayUtcDate(),
    region: raw.region,
    price,
    currency,
    tags: collectTags(data),
  };
}
