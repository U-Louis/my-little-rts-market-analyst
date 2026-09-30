<script setup lang="ts">
import { computed, onMounted, ref } from "vue";
import {
  deltaNumber,
  formatDelta,
  formatPct,
  formatPrice,
  latestTwo,
  pricesFor,
  reviewsFor,
  tagDiff,
} from "../lib/format";
import {
  fetchGames,
  fetchPriceSnapshots,
  fetchReviewSnapshots,
} from "../lib/queries";
import type { Game, PriceSnapshot, ReviewSnapshot } from "../lib/types";
import HelpTip from "../components/HelpTip.vue";

const loading = ref(true);
const error = ref<string | null>(null);
const games = ref<Game[]>([]);
const reviews = ref<ReviewSnapshot[]>([]);
const prices = ref<PriceSnapshot[]>([]);

onMounted(async () => {
  try {
    const [g, r, p] = await Promise.all([
      fetchGames(),
      fetchReviewSnapshots(),
      fetchPriceSnapshots(),
    ]);
    games.value = g;
    reviews.value = r;
    prices.value = p;
  } catch (err) {
    error.value = err instanceof Error ? err.message : String(err);
  } finally {
    loading.value = false;
  }
});

const rows = computed(() =>
  games.value.map((game) => {
    const [reviewNow, reviewThen] = latestTwo(reviewsFor(reviews.value, game.appid));
    const [priceNow, priceThen] = latestTwo(pricesFor(prices.value, game.appid));
    const pctDelta = deltaNumber(reviewNow?.positive_pct, reviewThen?.positive_pct);
    const priceDelta = deltaNumber(priceNow?.price, priceThen?.price);
    const tags = tagDiff(priceNow, priceThen);
    return {
      game,
      reviewNow,
      pctDelta,
      priceNow,
      priceDelta,
      tags,
    };
  }),
);

function deltaClass(value: number | null): string {
  if (value == null || value === 0) {
    return "num";
  }
  return value > 0 ? "num up" : "num down";
}
</script>

<template>
  <section>
    <h2 class="heading-row">
      Overview
      <HelpTip>
        One row per tracked RTS. Figures are the latest weekly ingest vs the previous
        date. Δ stays “—” until a second run exists.
      </HelpTip>
    </h2>
    <p v-if="loading" class="muted">Loading comps…</p>
    <p v-else-if="error" class="error">{{ error }}</p>
    <div v-else class="panel">
      <p v-if="rows.length === 0" class="muted">No games in Supabase yet.</p>
      <table v-else>
        <thead>
          <tr>
            <th>
              <span class="th-help">
                <span class="th-label">Comp</span>
                <HelpTip>Steam title from the repo comp list. Open for keywords and price history.</HelpTip>
              </span>
            </th>
            <th>
              <span class="th-help">
                <span class="th-label">Positive %</span>
                <HelpTip>Share of all Steam reviews that recommend the game, from the latest review ingest.</HelpTip>
              </span>
            </th>
            <th>
              <span class="th-help">
                <span class="th-label">Δ %</span>
                <HelpTip>Positive % this snapshot minus the previous one. Green up, red down.</HelpTip>
              </span>
            </th>
            <th>
              <span class="th-help">
                <span class="th-label">Price</span>
                <HelpTip>Current US store price from the latest metadata ingest.</HelpTip>
              </span>
            </th>
            <th>
              <span class="th-help">
                <span class="th-label">Δ price</span>
                <HelpTip>Price change vs the previous snapshot. A drop often means a sale.</HelpTip>
              </span>
            </th>
            <th>
              <span class="th-help">
                <span class="th-label">Tag changes</span>
                <HelpTip align="end">Steam tags added (+) or removed (−) vs last week. Empty until two metadata runs.</HelpTip>
              </span>
            </th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="row in rows" :key="row.game.appid">
            <td>
              <RouterLink :to="`/games/${row.game.appid}`">{{
                row.game.name
              }}</RouterLink>
            </td>
            <td class="num">{{ formatPct(row.reviewNow?.positive_pct) }}</td>
            <td :class="deltaClass(row.pctDelta)">
              {{ formatDelta(row.pctDelta) }}
            </td>
            <td class="num">
              {{ formatPrice(row.priceNow?.price, row.priceNow?.currency) }}
            </td>
            <td :class="deltaClass(row.priceDelta)">
              {{ formatDelta(row.priceDelta, 2) }}
            </td>
            <td>
              <span v-if="!row.tags.added.length && !row.tags.removed.length" class="muted"
                >—</span
              >
              <div v-else class="tags">
                <span v-for="t in row.tags.added" :key="'a' + t" class="tag add"
                  >+ {{ t }}</span
                >
                <span v-for="t in row.tags.removed" :key="'r' + t" class="tag remove"
                  >− {{ t }}</span
                >
              </div>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  </section>
</template>
