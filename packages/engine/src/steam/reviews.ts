import { topKeywords } from "../analyze/keywords.js";
import type { ReviewSnapshotRow } from "../types.js";
import { todayUtcDate } from "../util.js";
import { steamGet } from "./http.js";

type QuerySummary = {
  total_reviews?: number;
  total_positive?: number;
  total_negative?: number;
};

type ReviewItem = {
  review?: string;
};

type ReviewsPage = {
  success?: number;
  query_summary?: QuerySummary;
  reviews?: ReviewItem[];
  cursor?: string;
};

const SUMMARY_URL = (appid: number) =>
  `https://store.steampowered.com/appreviews/${appid}?json=1&filter=all&language=all&review_type=all&num_per_page=0&cursor=*`;

const NEGATIVE_PAGE_URL = (appid: number, cursor: string) =>
  `https://store.steampowered.com/appreviews/${appid}?json=1&filter=recent&language=all&review_type=negative&num_per_page=100&cursor=${encodeURIComponent(cursor)}`;

export type SteamReviewsRaw = {
  summary: ReviewsPage;
  negativePages: ReviewsPage[];
};

function asReviewsPage(payload: unknown): ReviewsPage {
  if (!payload || typeof payload !== "object") {
    return {};
  }
  return payload as ReviewsPage;
}

export async function fetchSteamReviewsRaw(
  appid: number,
  maxNegativePages = 3,
): Promise<SteamReviewsRaw> {
  const summary = asReviewsPage(await steamGet(SUMMARY_URL(appid)));

  const negativePages: ReviewsPage[] = [];
  let cursor = "*";

  for (let page = 0; page < maxNegativePages; page++) {
    const pageData = asReviewsPage(
      await steamGet(NEGATIVE_PAGE_URL(appid, cursor)),
    );
    negativePages.push(pageData);

    const reviews = pageData.reviews ?? [];
    if (reviews.length === 0) {
      break;
    }

    const next = pageData.cursor;
    if (!next || next === cursor) {
      break;
    }
    cursor = next;
  }

  return { summary, negativePages };
}

export function normalizeReviewSnapshot(
  appid: number,
  raw: SteamReviewsRaw,
): ReviewSnapshotRow {
  const summary = raw.summary.query_summary ?? {};
  const totalReviews = summary.total_reviews ?? null;
  const totalPositive = summary.total_positive ?? null;

  let positivePct: number | null = null;
  if (totalReviews != null && totalReviews > 0 && totalPositive != null) {
    positivePct = Math.round((totalPositive / totalReviews) * 10000) / 100;
  }

  const negativeTexts = raw.negativePages.flatMap(
    (page) =>
      page.reviews?.map((r) => r.review).filter((t): t is string => !!t) ?? [],
  );

  return {
    appid,
    date: todayUtcDate(),
    total_reviews: totalReviews,
    positive_pct: positivePct,
    top_negative_keywords: topKeywords(negativeTexts),
    sample_size: negativeTexts.length,
  };
}
