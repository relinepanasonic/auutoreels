import { NextResponse } from "next/server";
import { getSupabaseAdmin, isSupabaseConfigured } from "@/lib/supabase";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const clientId = searchParams.get("clientId");

  if (!isSupabaseConfigured()) {
    return NextResponse.json({
      summary: { totalViews: 0, totalSaves: 0, totalShares: 0, avgWatchSeconds: 0, publishedCount: 0 },
      byPillar: [],
      topHooks: [],
    });
  }

  const sb = getSupabaseAdmin();
  let q = sb
    .from("reels_metrics")
    .select("views, likes, comments, shares, saves, avg_watch_seconds, platform, synced_at, reels_queue(id, title, hook_text, pillar)")
    .order("views", { ascending: false })
    .limit(50);

  if (clientId) q = q.eq("client_id", clientId);

  const { data: rows, error } = await q;
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  const list = rows || [];
  let totalViews = 0;
  let totalSaves = 0;
  let totalShares = 0;
  let watchSum = 0;
  let watchCount = 0;

  const pillarMap: Record<string, { pillar: string; views: number; saves: number; count: number }> = {};

  for (const r of list) {
    totalViews += r.views || 0;
    totalSaves += r.saves || 0;
    totalShares += r.shares || 0;
    if (typeof r.avg_watch_seconds === "number") {
      watchSum += r.avg_watch_seconds;
      watchCount++;
    }
    const rq = r.reels_queue as unknown as { pillar?: string } | null;
    const pName = rq?.pillar || "GENERAL";
    if (!pillarMap[pName]) pillarMap[pName] = { pillar: pName, views: 0, saves: 0, count: 0 };
    pillarMap[pName].views += r.views || 0;
    pillarMap[pName].saves += r.saves || 0;
    pillarMap[pName].count += 1;
  }

  const topHooks = list.slice(0, 6).map((r) => {
    const rq = r.reels_queue as unknown as { id?: string; title?: string; hook_text?: string; pillar?: string } | null;
    return {
      title: rq?.title || "Untitled",
      hook: rq?.hook_text || "",
      pillar: rq?.pillar || "GENERAL",
      platform: r.platform,
      views: r.views || 0,
      saves: r.saves || 0,
      shares: r.shares || 0,
      avgWatch: r.avg_watch_seconds ?? null,
    };
  });

  return NextResponse.json({
    summary: {
      totalViews,
      totalSaves,
      totalShares,
      avgWatchSeconds: watchCount > 0 ? Number((watchSum / watchCount).toFixed(1)) : 0,
      publishedCount: list.length,
    },
    byPillar: Object.values(pillarMap).sort((a, b) => b.views - a.views),
    topHooks,
  });
}
