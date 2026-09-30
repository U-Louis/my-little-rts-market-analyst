<script setup lang="ts">
import { computed, onMounted, ref, watch } from "vue";
import { useRoute } from "vue-router";
import { formatPct, formatPrice, latestTwo, tagDiff } from "../lib/format";
import {
  fetchGame,
  fetchPriceSnapshots,
  fetchReviewSnapshots,
} from "../lib/queries";
import type { Game, PriceSnapshot, ReviewSnapshot } from "../lib/types";
import HelpTip from "../components/HelpTip.vue";

const route = useRoute();
const loading = ref(true);
const error = ref<string | null>(null);
const game = ref<Game | null>(null);
const reviews = ref<ReviewSnapshot[]>([]);
const prices = ref<PriceSnapshot[]>([]);

async function load(): Promise<void> {
  loading.value = true;
  error.value = null;
  const appid = Number(route.params.appid);
  if (!Number.isFinite(appid)) {
    error.value = "Invalid appid";
    loading.value = false;
    return;
  }
  try {
    const [g, r, p] = await Promise.all([
      fetchGame(appid),
      fetchReviewSnapshots(appid),
      fetchPriceSnapshots(appid),
    ]);
    game.value = g;
    reviews.value = r;
    prices.value = p;
    if (!g) {
      error.value = `No game with appid ${appid}`;
    }
  } catch (err) {
    error.value = err instanceof Error ? err.message : String(err);
  } finally {
    loading.value = false;
  }
}

onMounted(load);
watch(() => route.params.appid, load);

const latestReview = computed(() => latestTwo(reviews.value)[0]);
const keywords = computed(() => latestReview.value?.top_negative_keywords ?? []);
const priceTags = computed(() => {
  const [now, then] = latestTwo(prices.value);
  return tagDiff(now, then);
});
</script>

<template>
  <section>
    <RouterLink class="back" to="/">← Overview</RouterLink>
    <p v-if="loading" class="muted">Loading comp…</p>
    <p v-else-if="error" class="error">{{ error }}</p>
    <template v-else-if="game">
      <h2 class="heading-row">
        {{ game.name }}
        <HelpTip>
          Drill-down for one Steam appid. Keywords come from sampled negative reviews;
          price and tags from the store API.
        </HelpTip>
      </h2>
      <p class="muted">
        Steam {{ game.appid }} · first tracked {{ game.first_tracked_date }} · last
        checked {{ game.last_checked_date ?? "—" }}
      </p>

      <div class="panel">
        <h2 class="heading-row">
          Negative keywords
          <HelpTip>
            Frequent words in recent negative reviews. A running list of what players
            actually complain about — not sentiment scores.
          </HelpTip>
        </h2>
        <p class="muted" v-if="latestReview">
          {{ formatPct(latestReview.positive_pct) }} positive · sample
          {{ latestReview.sample_size ?? "—" }} · {{ latestReview.date }}
        </p>
        <p v-if="keywords.length === 0" class="muted">No keyword rollup yet.</p>
        <div v-else class="tags">
          <span v-for="word in keywords" :key="word" class="tag">{{ word }}</span>
        </div>
      </div>

      <div class="panel">
        <h2 class="heading-row">
          Tag diff (latest vs previous)
          <HelpTip>
            Store tags that appeared or disappeared since the last metadata ingest.
            Needs two weekly runs to show a diff.
          </HelpTip>
        </h2>
        <p v-if="!priceTags.added.length && !priceTags.removed.length" class="muted">
          No tag change (or only one snapshot).
        </p>
        <div v-else class="tags">
          <span v-for="t in priceTags.added" :key="'a' + t" class="tag add">+ {{ t }}</span>
          <span v-for="t in priceTags.removed" :key="'r' + t" class="tag remove"
            >− {{ t }}</span
          >
        </div>
      </div>

      <div class="panel">
        <h2 class="heading-row">
          Price history
          <HelpTip>
            One US-store snapshot per ingest. Build this log weekly instead of relying
            on SteamDB.
          </HelpTip>
        </h2>
        <p v-if="prices.length === 0" class="muted">No price snapshots yet.</p>
        <table v-else>
          <thead>
            <tr>
              <th>Date</th>
              <th>Region</th>
              <th>Price</th>
              <th>Tags</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="row in prices" :key="row.id">
              <td class="num">{{ row.date }}</td>
              <td>{{ row.region }}</td>
              <td class="num">{{ formatPrice(row.price, row.currency) }}</td>
              <td class="muted">{{ row.tags.join(", ") || "—" }}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </template>
  </section>
</template>
