export type Comp = {
  appid: number;
  name: string;
};

export type ReviewSnapshotRow = {
  appid: number;
  date: string;
  total_reviews: number | null;
  positive_pct: number | null;
  top_negative_keywords: string[];
  sample_size: number;
};

export type PriceSnapshotRow = {
  appid: number;
  date: string;
  region: string;
  price: number | null;
  currency: string | null;
  tags: string[];
};
