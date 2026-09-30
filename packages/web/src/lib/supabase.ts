import { createClient, type SupabaseClient } from "@supabase/supabase-js";

function requireEnv(name: keyof ImportMetaEnv): string {
  const value = import.meta.env[name]?.trim();
  if (!value) {
    throw new Error(
      `Missing ${name}. Set it in the gitignored repo-root .env (Vite envDir is the repo root).`,
    );
  }
  return value;
}

function assertAnonKey(key: string): void {
  const parts = key.split(".");
  if (parts.length < 2) {
    return;
  }
  try {
    const padded = parts[1]!.replace(/-/g, "+").replace(/_/g, "/");
    const pad = "=".repeat((4 - (padded.length % 4)) % 4);
    const payload = JSON.parse(atob(padded + pad));
    if (payload.role === "service_role") {
      throw new Error(
        "VITE_SUPABASE_ANON_KEY is the service_role JWT. Replace it with the anon/public key from Supabase → Settings → API Keys. Never put service_role in a Vite env var.",
      );
    }
  } catch (err) {
    if (err instanceof Error && err.message.includes("service_role")) {
      throw err;
    }
  }
}

const url = requireEnv("VITE_SUPABASE_URL");
const anonKey = requireEnv("VITE_SUPABASE_ANON_KEY");
assertAnonKey(anonKey);

export const supabase: SupabaseClient = createClient(url, anonKey, {
  auth: { persistSession: false, autoRefreshToken: false },
});
