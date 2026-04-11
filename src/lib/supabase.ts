import { createClient } from "@supabase/supabase-js";
import type { Database } from "./database.types";

// Lazy singleton — createClient is only called on first use, not at module load
// time. This prevents a crash when NEXT_PUBLIC_USE_MOCK=true and the Supabase
// env vars are absent (webpack bundles both repository implementations but only
// one is ever invoked at runtime).
let _client: ReturnType<typeof createClient<Database>> | null = null;

export function getSupabaseClient() {
  if (!_client) {
    _client = createClient<Database>(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
    );
  }
  return _client;
}
