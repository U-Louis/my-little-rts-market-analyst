import { isDryRun } from "../env.js";
import {
  finishIngestRun,
  startIngestRun,
  upsertGame,
} from "../supabase.js";
import type { Comp } from "../types.js";
import { loadComps, sleep } from "../util.js";

export type IngestGameContext = {
  comp: Comp;
  index: number;
  total: number;
};

export async function runIngestJob(
  source: string,
  processGame: (ctx: IngestGameContext) => Promise<void>,
  options?: { delayMs?: number },
): Promise<void> {
  const dryRun = isDryRun();
  const delayMs =
    options?.delayMs ?? (dryRun ? 300 : 1500);
  const comps = await loadComps();
  if (dryRun) {
    console.log(`[dry-run] ${source}: ${comps.length} comps, Supabase writes skipped`);
  }
  const runId = dryRun ? null : await startIngestRun(source);

  let processed = 0;
  const errors: string[] = [];

  try {
    for (let index = 0; index < comps.length; index++) {
      const comp = comps[index]!;
      try {
        await upsertGame(comp);
        await processGame({ comp, index, total: comps.length });
        processed += 1;
      } catch (err) {
        const message = err instanceof Error ? err.message : String(err);
        errors.push(`${comp.appid}: ${message}`);
        console.error(`Failed ${comp.name} (${comp.appid}):`, message);
      }

      if (index < comps.length - 1) {
        await sleep(delayMs);
      }
    }

    if (processed === 0 && errors.length > 0) {
      if (runId) {
        await finishIngestRun(runId, {
          status: "failed",
          games_processed: 0,
          error_message: errors.join("; "),
        });
      }
      throw new Error(`Ingest failed for all games: ${errors.join("; ")}`);
    }

    if (runId) {
      await finishIngestRun(runId, {
        status: "success",
        games_processed: processed,
        error_message: errors.length > 0 ? errors.join("; ") : null,
      });
    }

    if (errors.length > 0) {
      console.warn(`Completed with partial errors (${processed}/${comps.length})`);
    } else {
      console.log(`Ingest complete: ${processed} games`);
    }
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    if (runId) {
      await finishIngestRun(runId, {
        status: "failed",
        games_processed: processed,
        error_message: message,
      });
    }
    throw err;
  }
}
