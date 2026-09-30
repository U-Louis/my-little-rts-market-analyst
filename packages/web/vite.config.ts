import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import vue from "@vitejs/plugin-vue";
import { defineConfig, loadEnv } from "vite";

const here = dirname(fileURLToPath(import.meta.url));
const repoRoot = resolve(here, "../..");

function jwtRole(key: string): string | null {
  const parts = key.trim().split(".");
  if (parts.length < 2) {
    return null;
  }
  try {
    const padded = parts[1]!.replace(/-/g, "+").replace(/_/g, "/");
    const pad = "=".repeat((4 - (padded.length % 4)) % 4);
    const payload = JSON.parse(Buffer.from(padded + pad, "base64").toString("utf8"));
    return typeof payload.role === "string" ? payload.role : null;
  } catch {
    return null;
  }
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, repoRoot, "VITE_");
  const role = jwtRole(env.VITE_SUPABASE_ANON_KEY ?? "");
  if (role === "service_role") {
    throw new Error(
      "VITE_SUPABASE_ANON_KEY is set, but that JWT's payload role is service_role (not anon). Vite would ship it to the browser. In Supabase → Settings → API Keys, copy the anon / publishable key (legacy JWT with role anon, or sb_publishable_…). Leave service_role in GitHub Secrets only.",
    );
  }

  return {
    plugins: [vue()],
    envDir: repoRoot,
    server: {
      port: 5173,
    },
  };
});
