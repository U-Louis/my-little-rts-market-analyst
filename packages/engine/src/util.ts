import { existsSync } from "node:fs";
import { readFile, mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

import type { Comp } from "./types.js";

export function todayUtcDate(): string {
  return new Date().toISOString().slice(0, 10);
}

export function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export function repoRoot(): string {
  const fromModule = path.resolve(
    fileURLToPath(new URL(".", import.meta.url)),
    "../../..",
  );
  const candidates = [process.cwd(), path.join(process.cwd(), "../.."), fromModule];
  for (const dir of candidates) {
    if (existsSync(path.join(dir, "data", "comps.json"))) {
      return dir;
    }
  }
  return process.cwd();
}

export async function loadComps(): Promise<Comp[]> {
  const file = path.join(repoRoot(), "data", "comps.json");
  const raw = await readFile(file, "utf8");
  const parsed = JSON.parse(raw) as Comp[];
  if (!Array.isArray(parsed) || parsed.length === 0) {
    throw new Error(`No comps found in ${file}`);
  }
  return parsed;
}

export async function writeRawSnapshot(
  source: string,
  appid: number,
  payload: unknown,
): Promise<string> {
  const dir = path.join(repoRoot(), "raw", source, todayUtcDate());
  await mkdir(dir, { recursive: true });
  const file = path.join(dir, `${appid}.json`);
  await writeFile(file, JSON.stringify(payload, null, 2));
  return file;
}
