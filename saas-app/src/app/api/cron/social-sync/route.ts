import { NextResponse } from "next/server";
import { getSupabaseAdmin, isSupabaseConfigured } from "@/lib/supabase";
import { fetchInstagramReelInsights } from "@/lib/publishers";

/**
 * Daily Vercel Cron (15:00 UTC / 22:00 WIB):
 * Pulls Reels views, saves, shares, and avg watch time into `reels_metrics`
 * so the next Research/Script cycle learns from winning hooks!
 */
export async function GET(req: Request) {
  const cronSecret = process.env.CRON_SECRET;
  const auth = req.headers.get("authorization");
  if (cronSecret && auth !== `Bearer ${cronSecret}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (!isSupabaseConfigured()) {
    return NextResponse.json({ skipped: true, reason: "Supabase not configured" });
  }

  const sb = getSupabaseAdmin();
  const { data: published, error } = await sb
    .from("reels_queue")
    .select("id, client_id, platform_post_ids")
    .eq("status", "published")
    .order("published_at", { ascending: false })
    .limit(20);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  let synced = 0;
  for (const reel of published || []) {
    const igMediaId = (reel.platform_post_ids as Record<string, string> | null)?.instagram;
    if (!igMediaId) continue;

    const { data: acc } = await sb
      .from("social_accounts")
      .select("access_token")
      .eq("client_id", reel.client_id)
      .eq("platform", "instagram")
      .eq("is_active", true)
      .maybeSingle();

    if (!acc?.access_token) continue;

    try {
      const m = await fetchInstagramReelInsights({
        mediaId: igMediaId,
        accessToken: acc.access_token,
      });
      await sb.from("reels_metrics").insert({
        reel_id: reel.id,
        client_id: reel.client_id,
        platform: "instagram",
        ...m,
      });
      synced++;
    } catch {
      // Skip individual failed metric pulls without failing whole cron
    }
  }

  return NextResponse.json({ ok: true, synced });
}
