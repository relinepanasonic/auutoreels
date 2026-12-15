import { createClient, SupabaseClient } from "@supabase/supabase-js";

function resolveKey(): string | undefined {
  const srk = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (srk && !srk.startsWith("PASTE_")) return srk;
  const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (anon && !anon.startsWith("PASTE_")) return anon;
  return undefined;
}

export function isSupabaseConfigured(): boolean {
  return Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL && resolveKey());
}

let cachedAdmin: SupabaseClient | null = null;

export function getSupabaseAdmin(): SupabaseClient {
  const key = resolveKey();
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !key) {
    throw new Error(
      "Supabase env vars missing (NEXT_PUBLIC_SUPABASE_URL / NEXT_PUBLIC_SUPABASE_ANON_KEY)."
    );
  }
  if (!cachedAdmin) {
    cachedAdmin = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, key, {
      auth: { persistSession: false },
    });
  }
  return cachedAdmin;
}
