export type Game = {
  appid: number;
  name: string;
  first_tracked_date: string;
  last_checked_date: string | null;
};

export type ReviewSnapshot = {
  id: string;
  appid: number;
  date: string;
  total_reviews: number | null;
  positive_pct: number | null;
  top_negative_keywords: string[];
  sample_size: number | null;
};

export type PriceSnapshot = {
  id: string;
  appid: number;
  date: string;
  region: string;
  price: number | null;
  currency: string | null;
  tags: string[];
};

export type IngestRun = {
  id: string;
  source: string;
  started_at: string;
  finished_at: string | null;
  status: "running" | "success" | "failed";
  games_processed: number;
  error_message: string | null;
};
