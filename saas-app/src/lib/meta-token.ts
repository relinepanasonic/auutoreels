import { getSupabaseAdmin, isSupabaseConfigured } from "@/lib/supabase";

/**
 * Resolves the shared Prof Business Meta Suite System User token:
 * 1. META_SYSTEM_USER_TOKEN env var (if configured in Vercel)
 * 2. Fallback to the existing active Instagram System User token already saved in Supabase `social_accounts`
 */
export async function resolveMetaSuiteToken(): Promise<string | null> {
  const envToken = process.env.META_SYSTEM_USER_TOKEN?.trim();
  if (envToken) return envToken;

  if (!isSupabaseConfigured()) return null;
  const sb = getSupabaseAdmin();
  const { data } = await sb
    .from("social_accounts")
    .select("access_token")
    .in("platform", ["instagram", "facebook"])
    .eq("is_active", true)
    .not("access_token", "is", null)
    .order("created_at", { ascending: true })
    .limit(1);

  const token = data?.[0]?.access_token?.trim();
  return token || null;
}
