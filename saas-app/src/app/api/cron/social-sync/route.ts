import { NextResponse } from "next/server";
import { isSupabaseConfigured } from "@/lib/supabase";
import { syncInstagramMetrics } from "@/lib/analytics-sync";

export const maxDuration = 120;

/**
 * Daily Vercel Cron (15:00 UTC / 22:00 WIB):
 * Pulls live IG Followers + Reels/Feed/Carousel views, likes, comments, shares, saves & avg watch time
 * into `reels_metrics` so the next Auto-Plan cycle learns from winning hooks!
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

  try {
    const result = await syncInstagramMetrics();
    return NextResponse.json({ ok: true, ...result });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Social sync failed" },
      { status: 500 }
    );
  }
}
