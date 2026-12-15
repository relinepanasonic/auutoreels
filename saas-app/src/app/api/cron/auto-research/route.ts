import { NextResponse } from "next/server";
import { getSupabaseAdmin, isSupabaseConfigured } from "@/lib/supabase";

/**
 * Daily Vercel Cron (01:00 UTC / 08:00 WIB):
 * Checks each client's upcoming queue depth and flags clients needing fresh episodes.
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
  const { data: clients } = await sb.from("clients").select("id, client_slug, name");
  const summary: Array<Record<string, unknown>> = [];

  for (const c of clients || []) {
    const { count } = await sb
      .from("reels_queue")
      .select("id", { count: "exact", head: true })
      .eq("client_id", c.id)
      .in("status", ["draft", "approved", "rendering", "ready"]);

    summary.push({
      client: c.client_slug,
      queued_episodes: count ?? 0,
      needs_research: (count ?? 0) < 3,
    });
  }

  return NextResponse.json({ ok: true, clients: summary });
}
