import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { env } from "./forms";

/**
 * Server-side Supabase klijent sa service role ključem.
 * Koristi se SAMO u /api rutama (koje rade na serveru). Nikad ga ne importuj u komponentu koja ide u browser.
 */
let client: SupabaseClient | null = null;

export function supabaseAdmin(): SupabaseClient {
  if (client) return client;
  const url = env("SUPABASE_URL");
  const key = env("SUPABASE_SERVICE_ROLE_KEY");
  if (!url || !key) {
    throw new Error("Nedostaju SUPABASE_URL i/ili SUPABASE_SERVICE_ROLE_KEY (vidi apps/landing/.env.example).");
  }
  client = createClient(url, key, { auth: { persistSession: false } });
  return client;
}
