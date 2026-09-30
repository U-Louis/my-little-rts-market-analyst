<script setup lang="ts">
import { onMounted, ref } from "vue";
import { formatWhen } from "../lib/format";
import { countRows, fetchIngestRuns } from "../lib/queries";
import type { IngestRun } from "../lib/types";
import HelpTip from "../components/HelpTip.vue";

const loading = ref(true);
const error = ref<string | null>(null);
const counts = ref({ games: 0, reviews: 0, prices: 0, runs: 0 });
const latestBySource = ref<IngestRun[]>([]);
const recent = ref<IngestRun[]>([]);

onMounted(async () => {
  try {
    const [games, reviews, prices, runs, ingestRuns] = await Promise.all([
      countRows("games"),
      countRows("review_snapshots"),
      countRows("price_snapshots"),
      countRows("ingest_runs"),
      fetchIngestRuns(),
    ]);
    counts.value = { games, reviews, prices, runs };
    recent.value = ingestRuns;
    const seen = new Set<string>();
    latestBySource.value = ingestRuns.filter((run) => {
      if (seen.has(run.source)) {
        return false;
      }
      seen.add(run.source);
      return true;
    });
  } catch (err) {
    error.value = err instanceof Error ? err.message : String(err);
  } finally {
    loading.value = false;
  }
});
</script>

<template>
  <section>
    <h2 class="heading-row">
      Health
      <HelpTip>
        Pipeline pulse: row counts and whether last week’s GitHub ingest jobs succeeded.
      </HelpTip>
    </h2>
    <p v-if="loading" class="muted">Loading ingest status…</p>
    <p v-else-if="error" class="error">{{ error }}</p>
    <template v-else>
      <div class="grid panel">
        <div class="stat">
          <div class="label">
            Games
            <HelpTip>Tracked comps in the games table (from comps.json, upserted each ingest).</HelpTip>
          </div>
          <div class="value">{{ counts.games }}</div>
        </div>
        <div class="stat">
          <div class="label">
            Review snapshots
            <HelpTip>One row per game per ingest day: review totals, positive %, keyword rollup.</HelpTip>
          </div>
          <div class="value">{{ counts.reviews }}</div>
        </div>
        <div class="stat">
          <div class="label">
            Price snapshots
            <HelpTip>One row per game per ingest day: US price, currency, store tags.</HelpTip>
          </div>
          <div class="value">{{ counts.prices }}</div>
        </div>
        <div class="stat">
          <div class="label">
            Ingest runs
            <HelpTip>Log of GitHub Action jobs (reviews and metadata). Used to spot failures.</HelpTip>
          </div>
          <div class="value">{{ counts.runs }}</div>
        </div>
      </div>

      <div class="panel">
        <h2 class="heading-row">
          Last run per source
          <HelpTip>
            Newest job for each source. steam-reviews vs steam-metadata run independently.
          </HelpTip>
        </h2>
        <p v-if="latestBySource.length === 0" class="muted">No ingest runs yet.</p>
        <table v-else>
          <thead>
            <tr>
              <th>Source</th>
              <th>Status</th>
              <th>Started</th>
              <th>Finished</th>
              <th>Games</th>
              <th>Error</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="run in latestBySource" :key="run.id">
              <td>{{ run.source }}</td>
              <td>
                <span class="badge" :class="run.status">{{ run.status }}</span>
              </td>
              <td class="num">{{ formatWhen(run.started_at) }}</td>
              <td class="num">{{ formatWhen(run.finished_at) }}</td>
              <td class="num">{{ run.games_processed }}</td>
              <td class="muted">{{ run.error_message || "—" }}</td>
            </tr>
          </tbody>
        </table>
      </div>

      <div class="panel">
        <h2 class="heading-row">
          Recent runs
          <HelpTip>Newest 40 ingest attempts. Partial errors still show status success with a message.</HelpTip>
        </h2>
        <table>
          <thead>
            <tr>
              <th>Source</th>
              <th>Status</th>
              <th>Started</th>
              <th>Games</th>
              <th>Error</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="run in recent" :key="run.id">
              <td>{{ run.source }}</td>
              <td>
                <span class="badge" :class="run.status">{{ run.status }}</span>
              </td>
              <td class="num">{{ formatWhen(run.started_at) }}</td>
              <td class="num">{{ run.games_processed }}</td>
              <td class="muted">{{ run.error_message || "—" }}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </template>
  </section>
</template>
