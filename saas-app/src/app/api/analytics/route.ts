import { NextResponse } from "next/server";
import { getSupabaseAdmin, isSupabaseConfigured } from "@/lib/supabase";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const clientId = searchParams.get("clientId");

  if (!isSupabaseConfigured()) {
    return NextResponse.json({
      summary: {
        totalViews: 0,
        totalLikes: 0,
        totalComments: 0,
        totalSaves: 0,
        totalShares: 0,
        avgWatchSeconds: 0,
        publishedCount: 0,
      },
      timeline: [],
      byPillar: [],
      topHooks: [],
    });
  }

  const sb = getSupabaseAdmin();
  let q = sb
    .from("reels_metrics")
    .select(
      "views, likes, comments, shares, saves, avg_watch_seconds, platform, synced_at, reels_queue(id, title, hook_text, pillar, published_at, created_at)"
    )
    .order("views", { ascending: false })
    .limit(50);

  if (clientId) q = q.eq("client_id", clientId);

  const { data: rows, error } = await q;
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  const list = rows || [];
  let totalViews = 0;
  let totalLikes = 0;
  let totalComments = 0;
  let totalSaves = 0;
  let totalShares = 0;
  let watchSum = 0;
  let watchCount = 0;

  const pillarMap: Record<
    string,
    { pillar: string; views: number; likes: number; saves: number; shares: number; count: number }
  > = {};

  for (const r of list) {
    totalViews += r.views || 0;
    totalLikes += r.likes || 0;
    totalComments += r.comments || 0;
    totalSaves += r.saves || 0;
    totalShares += r.shares || 0;
    if (typeof r.avg_watch_seconds === "number") {
      watchSum += r.avg_watch_seconds;
      watchCount++;
    }
    const rq = r.reels_queue as unknown as { pillar?: string } | null;
    const pName = rq?.pillar || "GENERAL";
    if (!pillarMap[pName]) {
      pillarMap[pName] = { pillar: pName, views: 0, likes: 0, saves: 0, shares: 0, count: 0 };
    }
    pillarMap[pName].views += r.views || 0;
    pillarMap[pName].likes += r.likes || 0;
    pillarMap[pName].saves += r.saves || 0;
    pillarMap[pName].shares += r.shares || 0;
    pillarMap[pName].count += 1;
  }

  const timeline = list
    .map((r) => {
      const rq = r.reels_queue as unknown as {
        id?: string;
        title?: string;
        pillar?: string;
        published_at?: string;
        created_at?: string;
      } | null;
      const dateIso = rq?.published_at || rq?.created_at || r.synced_at;
      return {
        title: rq?.title || "Post",
        pillar: rq?.pillar || "GENERAL",
        date: dateIso,
        views: r.views || 0,
        likes: r.likes || 0,
        comments: r.comments || 0,
        saves: r.saves || 0,
        shares: r.shares || 0,
        avgWatch: r.avg_watch_seconds ?? 0,
      };
    })
    .sort((a, b) => (a.date > b.date ? 1 : -1))
    .slice(-14);

  const topHooks = list.slice(0, 12).map((r) => {
    const rq = r.reels_queue as unknown as {
      id?: string;
      title?: string;
      hook_text?: string;
      pillar?: string;
      published_at?: string;
      created_at?: string;
    } | null;
    return {
      title: rq?.title || "Untitled",
      hook: rq?.hook_text || "",
      pillar: rq?.pillar || "GENERAL",
      platform: r.platform,
      date: rq?.published_at || rq?.created_at || r.synced_at,
      views: r.views || 0,
      likes: r.likes || 0,
      comments: r.comments || 0,
      saves: r.saves || 0,
      shares: r.shares || 0,
      avgWatch: r.avg_watch_seconds ?? null,
    };
  });

  return NextResponse.json({
    summary: {
      totalViews,
      totalLikes,
      totalComments,
      totalSaves,
      totalShares,
      avgWatchSeconds: watchCount > 0 ? Number((watchSum / watchCount).toFixed(1)) : 0,
      publishedCount: list.length,
    },
    timeline,
    byPillar: Object.values(pillarMap).sort((a, b) => b.views - a.views),
    topHooks,
  });
}
