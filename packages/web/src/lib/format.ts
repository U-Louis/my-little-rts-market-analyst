import type { PriceSnapshot, ReviewSnapshot } from "./types";

export function latestTwo<T extends { date: string }>(rows: T[]): [T | null, T | null] {
  const sorted = [...rows].sort((a, b) => b.date.localeCompare(a.date));
  return [sorted[0] ?? null, sorted[1] ?? null];
}

export function deltaNumber(
  current: number | null | undefined,
  previous: number | null | undefined,
): number | null {
  if (current == null || previous == null) {
    return null;
  }
  return current - previous;
}

export function formatPct(value: number | null | undefined): string {
  if (value == null) {
    return "—";
  }
  return `${Number(value).toFixed(1)}%`;
}

export function formatPrice(
  price: number | null | undefined,
  currency: string | null | undefined,
): string {
  if (price == null) {
    return "—";
  }
  const code = currency?.trim() || "";
  return code ? `${code} ${Number(price).toFixed(2)}` : Number(price).toFixed(2);
}

export function formatDelta(value: number | null, digits = 1): string {
  if (value == null) {
    return "—";
  }
  const sign = value > 0 ? "+" : "";
  return `${sign}${value.toFixed(digits)}`;
}

export function tagDiff(
  current: { tags: string[] } | null,
  previous: { tags: string[] } | null,
): { added: string[]; removed: string[] } {
  const now = new Set(current?.tags ?? []);
  const then = new Set(previous?.tags ?? []);
  return {
    added: [...now].filter((t) => !then.has(t)).sort(),
    removed: [...then].filter((t) => !now.has(t)).sort(),
  };
}

export function reviewsFor(
  rows: ReviewSnapshot[],
  appid: number,
): ReviewSnapshot[] {
  return rows.filter((r) => r.appid === appid);
}

export function pricesFor(
  rows: PriceSnapshot[],
  appid: number,
): PriceSnapshot[] {
  return rows.filter((p) => p.appid === appid);
}

export function formatWhen(iso: string | null): string {
  if (!iso) {
    return "—";
  }
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) {
    return iso;
  }
  return d.toISOString().replace("T", " ").slice(0, 16) + " UTC";
}
